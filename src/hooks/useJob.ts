// server/web/src/hooks/useJob.ts
import { useState, useEffect, useCallback, useRef } from 'react'
import { JobService } from '@/services/jobService'
import { Logger } from '@/lib/logger'
import { getOrCreateClientId } from '@/lib/client-id'
import { useWebSocket } from './useWebSocket'
import type { Job, JobExecution } from '@/types/job'
import { env } from '@/config/env'

/**
 * 从 Job 获取状态
 * 优先使用 Job.status（与最新 JobExecution 状态同步）
 * 如果没有 status，则从最新执行记录获取（兼容处理）
 */
function getJobStatus(job: Job | null): string {
  if (!job) return 'UNKNOWN'
  // 优先使用 Job.status（Server 端已同步）
  if (job.status) {
    return job.status
  }
  // 兼容处理：如果没有 status，从最新执行记录获取
  if (job.jobExecutions && job.jobExecutions.length > 0) {
    return job.jobExecutions[0].status
  }
  return 'PENDING' // 默认状态
}

/**
 * 从 Job 获取最新执行记录
 */
function getLatestExecution(job: Job | null): JobExecution | null {
  if (!job || !job.jobExecutions || job.jobExecutions.length === 0) {
    return null
  }
  return job.jobExecutions[0]
}

export function useJob() {
  // 任务列表状态
  const [jobs, setJobs] = useState<Job[]>([])
  const [isLoadingJobs, setIsLoadingJobs] = useState(false)
  const [retryCount, setRetryCount] = useState(0)

  // 任务选择状态（仅用于任务历史页面）
  // 在"任务历史"标签页中，用户可以从任务列表中选择一个任务查看详情
  // selectedJobId: 当前选中的任务 ID（用于高亮显示）
  // selectedJob: 当前选中任务的完整信息（包含 jobExecutions 等详细信息）
  // 注意：这与 currentJobId/currentJob 不同，currentJob 用于"任务管理"标签页中当前提交的任务
  const [selectedJobId, setSelectedJobId] = useState<string | null>(null)
  const [selectedJob, setSelectedJob] = useState<Job | null>(null)
  const [isLoadingJobDetail, setIsLoadingJobDetail] = useState(false)

  // 进度监控状态
  // 存储所有任务的执行进度（百分比，0-100）
  // key: jobId（任务 ID）
  // value: 进度百分比（0-100）
  // 示例：{ "JB_1763587235380756556": 75, "JB_1763587235380756557": 50 }
  // 用途：用于在任务历史列表中显示每个任务的实时进度
  const [progressMap, setProgressMap] = useState<Record<string, number>>({})

  // WebSocket 连接（使用环境变量配置）
  const { isConnected, subscribeToJobs, unsubscribeFromJobs, lastMessage } =
    useWebSocket({
      // 不传 url，使用 useWebSocket 内部的默认配置（从环境变量读取）
      autoReconnect: true
    })

  // 任务操作状态
  const [isSubmitting, setIsSubmitting] = useState(false)

  // 当前提交的任务状态
  const [currentJobId, setCurrentJobId] = useState<string | null>(null)
  const [currentJobStatus, setCurrentJobStatus] = useState<string>('')
  const [currentJobProgress, setCurrentJobProgress] = useState<number>(0)
  const [currentJob, setCurrentJob] = useState<Job | null>(null)

  // 加载任务列表
  const loadJobs = useCallback(
    async (retry = false) => {
      setIsLoadingJobs(true)
      try {
        const result = await JobService.getJobs({ page: 1, limit: 10 })
        setJobs(result.jobs)
        setRetryCount(0)

        if (retry) {
          Logger.addLog('任务列表加载成功', 'success')
        }
      } catch (error) {
        const errorMessage =
          error instanceof Error ? error.message : 'Unknown error'
        Logger.addLog(`加载任务列表失败: ${errorMessage}`, 'error')

        // 自动重试逻辑
        if (retryCount < 3 && !retry) {
          setRetryCount((prev) => prev + 1)
          Logger.addLog(`将在 3 秒后重试 (${retryCount + 1}/3)`, 'info')
          setTimeout(() => {
            loadJobs(true)
          }, 3000)
        }
      } finally {
        setIsLoadingJobs(false)
      }
    },
    [retryCount]
  )

  // 启动进度监控 - 支持多任务
  // 注意：服务器端会在创建 job 时自动订阅，这里只需要记录本地状态
  const startProgressMonitoring = useCallback(
    (jobIds: string | string[]) => {
      const jobIdList = Array.isArray(jobIds) ? jobIds : [jobIds]

      // 记录本地订阅列表（服务器端已自动订阅）
      subscribeToJobs(jobIdList)
      Logger.addLog(
        `开始监控任务进度: ${jobIdList.join(', ')} (服务器端已自动订阅)`,
        'info'
      )
    },
    [subscribeToJobs]
  )

  // 停止进度监控
  // 注意：服务器端会自动管理订阅，这里只需要清空本地进度状态
  const stopProgressMonitoring = useCallback(() => {
    setProgressMap({})
    Logger.addLog('停止监控任务进度 (服务器端自动管理订阅)', 'info')
  }, [])

  // 处理 WebSocket 消息
  useEffect(() => {
    if (!lastMessage) return

    console.log('useJob', '📨 收到 WebSocket 消息:', lastMessage)

    switch (lastMessage.type) {
      case 'status':
        // 处理 Server 内部状态消息
        // 这是 server 端状态更新的主要消息，应该优先处理
        if (lastMessage.jobId && lastMessage.data) {
          const status = lastMessage.data.status
          const message = lastMessage.data.message

          console.log('useJob', `📊 Server 状态更新: ${status} - ${message}`, {
            jobId: lastMessage.jobId,
            jobExecutionId: lastMessage.jobExecutionId,
            status,
            message
          })

          // 如果是当前提交的任务，更新当前任务状态
          if (lastMessage.jobId === currentJobId) {
            setCurrentJobStatus(status)
            // 更新 currentJob.status（如果 currentJob 存在）
            // 注意：如果 currentJob 为空，后续可以通过 getJobDetail 加载
            setCurrentJob((prev) => {
              if (!prev) return prev
              return { ...prev, status }
            })

            // 根据状态更新进度
            // 注意：状态枚举与后端保持一致（PENDING, SUBMITTING, QUEUED, RUNNING, COMPLETED, FAILED, CANCELED）
            switch (status) {
              case 'PENDING':
              case 'SUBMITTING':
              case 'QUEUED':
                // 这些状态不表示进度，保持为 0
                setCurrentJobProgress(0)
                break
              case 'RUNNING':
                // 运行中，进度由 progress 消息更新，这里保持当前进度或设为 0
                // 如果已经有进度值，保持不变
                break
              case 'COMPLETED':
                // 执行成功，进度应为 100
                setCurrentJobProgress(100)
                break
              case 'FAILED':
              case 'CANCELED':
                // 失败或取消，进度为 0
                setCurrentJobProgress(0)
                break
              default:
                setCurrentJobProgress(0)
            }
          }

          // 同时更新 selectedJob（如果当前选中的任务与消息中的任务匹配）
          if (lastMessage.jobId === selectedJobId && selectedJob) {
            setSelectedJob((prev) => {
              if (!prev) return prev
              const latestExecution = getLatestExecution(prev)
              const updatedExecutions = prev.jobExecutions
                ? [...prev.jobExecutions]
                : []
              if (latestExecution && updatedExecutions.length > 0) {
                updatedExecutions[0] = { ...latestExecution, status }
              }
              return { ...prev, jobExecutions: updatedExecutions }
            })
          }
        }
        break

      case 'execution_start':
        // 处理第三方平台开始执行任务
        // 注意：server 端会先发送 status 消息更新状态，这里只处理事件消息
        if (lastMessage.jobId && lastMessage.data) {
          console.log('useJob', `🚀 任务开始执行: ${lastMessage.jobId}`)

          // 如果是当前提交的任务，更新当前任务状态并同步 selectedJob
          if (lastMessage.jobId === currentJobId) {
            // 状态应该已经通过 status 消息更新，这里确保进度为 0
            setCurrentJobProgress(0)
            // 更新 currentJob 的最新执行记录状态
            setCurrentJob((prev) => {
              if (!prev) return prev
              const latestExecution = getLatestExecution(prev)
              const updatedExecutions = prev.jobExecutions
                ? [...prev.jobExecutions]
                : []
              if (latestExecution && updatedExecutions.length > 0) {
                updatedExecutions[0] = { ...latestExecution, status: 'RUNNING' }
              }
              return { ...prev, jobExecutions: updatedExecutions }
            })
          }
        }
        break

      case 'progress':
        // 处理第三方平台执行进度
        if (lastMessage.jobId && lastMessage.data) {
          const node = lastMessage.data.node || 'unknown'
          // progress 消息格式：{ value: number, max: number }
          // 计算进度百分比：value / max * 100
          const value = lastMessage.data.value || 0
          const max = lastMessage.data.max || 1
          const progress = max > 0 ? Math.round((value / max) * 100) : 0

          console.log(
            'useJob',
            `📊 进度更新: node=${node}, value=${value}/${max}, progress=${progress}%`
          )

          setProgressMap((prev) => ({
            ...prev,
            [lastMessage.jobId!]: progress
          }))

          // 如果是当前提交的任务，更新当前任务状态
          if (lastMessage.jobId === currentJobId) {
            // 使用计算后的进度百分比
            setCurrentJobProgress(progress)
            setCurrentJobStatus('RUNNING')
          }
        }
        break

      case 'execution_success':
        // 处理第三方平台执行成功
        // 注意：server 端会先发送 status 消息更新状态，这里处理事件消息并更新数据
        if (lastMessage.jobId) {
          console.log('useJob', `✅ 任务执行成功: ${lastMessage.jobId}`)

          // 如果是当前提交的任务，更新状态并同步 selectedJob
          if (lastMessage.jobId === currentJobId) {
            // 状态应该已经通过 status 消息更新为 COMPLETED，这里确保进度为 100
            setCurrentJobProgress(100)
            setCurrentJobStatus('COMPLETED')
            // 更新 currentJob 的最新执行记录状态
            setCurrentJob((prev) => {
              if (!prev) return prev
              const latestExecution = getLatestExecution(prev)
              const updatedExecutions = prev.jobExecutions
                ? [...prev.jobExecutions]
                : []
              if (latestExecution && updatedExecutions.length > 0) {
                updatedExecutions[0] = {
                  ...latestExecution,
                  status: 'COMPLETED'
                }
              }
              return { ...prev, jobExecutions: updatedExecutions }
            })

            // 更新 currentJob 数据
            try {
              JobService.getJobDetail(lastMessage.jobId)
                .then((jobDetail) => {
                  setCurrentJob(jobDetail)
                  // 确保状态同步（从最新执行记录获取）
                  setCurrentJobStatus(getJobStatus(jobDetail))
                })
                .catch((error) => {
                  console.error('更新任务详情失败:', error)
                })
            } catch (error) {
              console.error('更新任务详情失败:', error)
            }
          }

          loadJobs() // 刷新任务列表
        }
        break

      case 'execution_error':
        // 处理第三方平台执行失败
        if (lastMessage.jobId) {
          console.log('useJob', `❌ 任务执行失败: ${lastMessage.jobId}`)

          // 如果是当前提交的任务，更新状态并同步 selectedJob 和错误信息
          if (lastMessage.jobId === currentJobId) {
            setCurrentJobStatus('FAILED')
            setCurrentJobProgress(0)
            // 更新 currentJob 的最新执行记录状态
            setCurrentJob((prev) => {
              if (!prev) return prev
              const latestExecution = getLatestExecution(prev)
              const updatedExecutions = prev.jobExecutions
                ? [...prev.jobExecutions]
                : []
              if (latestExecution && updatedExecutions.length > 0) {
                updatedExecutions[0] = {
                  ...latestExecution,
                  status: 'FAILED',
                  errorMessage:
                    (lastMessage as any).data?.error_message ||
                    (lastMessage as any).data?.message ||
                    latestExecution.errorMessage
                }
              }
              return { ...prev, jobExecutions: updatedExecutions }
            })
          }

          loadJobs() // 刷新任务列表
        }
        break

      default:
        console.log('useJob', '未处理的消息类型:', lastMessage.type)
    }
  }, [lastMessage, loadJobs, currentJobId])

  // 选择任务
  const selectJob = useCallback(
    async (jobId: string) => {
      setIsLoadingJobDetail(true)
      setSelectedJobId(jobId)

      try {
        const job = await JobService.getJobDetail(jobId)
        setSelectedJob(job)
        Logger.addLog(`已选择任务: ${jobId}`, 'info')

        // 如果任务正在运行，启动 WebSocket 监控
        const jobStatus = getJobStatus(job)
        if (jobStatus === 'RUNNING') {
          startProgressMonitoring(jobId)
        }
      } catch (error) {
        const errorMessage =
          error instanceof Error ? error.message : 'Unknown error'
        Logger.addLog(`获取任务详情失败: ${errorMessage}`, 'error')
        setSelectedJob(null)
      } finally {
        setIsLoadingJobDetail(false)
      }
    },
    [startProgressMonitoring]
  )

  // 提交任务
  const submitJob = useCallback(
    async (data: {
      jobName: string
      workflowId: string
      parameters: string
    }) => {
      setIsSubmitting(true)
      try {
        const clientId = getOrCreateClientId() // 使用一致的 clientId

        const result = await JobService.createJob({
          workflowId: data.workflowId,
          parameters: JSON.parse(data.parameters),
          clientId: clientId, // 使用一致的 clientId
          userId: env.USER_ID // 虚拟用户ID
        })

        Logger.addLog(`任务提交成功! Job ID: ${result.jobId}`, 'success')

        // 设置当前任务 ID
        setCurrentJobId(result.jobId)

        // 立即使用返回的 status（Job.status 字段）
        setCurrentJobStatus(result.status || 'PENDING')
        setCurrentJobProgress(0)

        // 可选：立即获取完整 Job 详情（包含 jobExecutions）
        // 注意：此时可能还没有 JobExecution，但 Job 已创建
        try {
          const jobDetail = await JobService.getJobDetail(result.jobId)
          setCurrentJob(jobDetail)
          // 使用 Job.status（与最新 JobExecution 状态同步）
          if (jobDetail.status) {
            setCurrentJobStatus(jobDetail.status)
          }
        } catch (error) {
          console.error('获取任务详情失败:', error)
          // 如果获取失败，使用返回的 status
          // currentJob 保持为 null，后续通过 WebSocket 消息更新
        }

        // 刷新任务列表
        loadJobs()

        // 启动 WebSocket 进度监控
        startProgressMonitoring(result.jobId)

        return result.jobId
      } catch (error) {
        const errorMessage =
          error instanceof Error ? error.message : 'Unknown error'
        Logger.addLog(`任务提交失败: ${errorMessage}`, 'error')
        throw error
      } finally {
        setIsSubmitting(false)
      }
    },
    [loadJobs, startProgressMonitoring, currentJobId]
  )

  // 取消任务
  const cancelJob = useCallback(
    async (jobId: string) => {
      try {
        await JobService.cancelJob(jobId)
        Logger.addLog(`任务 ${jobId} 取消成功`, 'success')

        loadJobs() // 刷新任务列表
      } catch (error) {
        const errorMessage =
          error instanceof Error ? error.message : 'Unknown error'
        Logger.addLog(`取消任务失败: ${errorMessage}`, 'error')
        throw error
      }
    },
    [loadJobs, currentJobId]
  )

  // 刷新当前任务状态
  const refreshCurrentJob = useCallback(async () => {
    if (!currentJobId) {
      console.warn('没有当前任务，无法刷新')
      return
    }

    try {
      console.log('刷新当前任务:', currentJobId)
      const jobDetail = await JobService.getJobDetail(currentJobId)

      // 同步更新所有当前任务相关状态
      setCurrentJob(jobDetail)
      const jobStatus = getJobStatus(jobDetail)
      setCurrentJobStatus(jobStatus)

      // 根据状态更新进度
      if (jobStatus === 'COMPLETED') {
        setCurrentJobProgress(100)
      } else if (jobStatus === 'FAILED' || jobStatus === 'CANCELED') {
        setCurrentJobProgress(0)
      }
      // RUNNING 状态的进度由 WebSocket 消息更新

      console.log('当前任务状态已更新:', jobStatus)
      Logger.addLog(`任务状态已刷新: ${jobStatus}`, 'info')
    } catch (error) {
      console.error('刷新任务状态失败:', error)
      const errorMessage =
        error instanceof Error ? error.message : 'Unknown error'
      Logger.addLog(`刷新任务状态失败: ${errorMessage}`, 'error')
    }
  }, [currentJobId])

  // 取消当前任务
  const cancelCurrentJob = useCallback(async () => {
    if (currentJobId) {
      try {
        console.log('开始取消任务:', currentJobId)
        await cancelJob(currentJobId)
        console.log('取消任务请求已发送')

        // 立即更新当前任务相关状态
        setCurrentJobStatus('CANCELED')
        setCurrentJobProgress(0)

        // 更新 currentJob 数据
        try {
          const jobDetail = await JobService.getJobDetail(currentJobId)
          setCurrentJob(jobDetail)
          const jobStatus = getJobStatus(jobDetail)
          setCurrentJobStatus(jobStatus)
          console.log('当前任务状态已更新:', jobStatus)
        } catch (error) {
          console.error('更新任务详情失败:', error)
        }

        // 状态更新将在 WebSocket 消息处理中完成
      } catch (error) {
        console.error('取消任务失败:', error)
        // 错误处理已在 cancelJob 中处理
      }
    }
  }, [currentJobId, cancelJob])

  // 重新执行任务
  const reexecuteJob = useCallback(
    async (jobId: string) => {
      try {
        const clientId = getOrCreateClientId() // 使用一致的 clientId

        const result = await JobService.createJob({
          workflowId: '', // 需要从原任务获取
          parameters: {}, // 需要从原任务获取
          clientId: clientId,
          userId: env.USER_ID
        })

        Logger.addLog(`任务重新执行成功! Job ID: ${result.jobId}`, 'success')
        loadJobs() // 刷新任务列表

        // 启动 WebSocket 进度监控
        startProgressMonitoring(result.jobId)

        return result.jobId
      } catch (error) {
        const errorMessage =
          error instanceof Error ? error.message : 'Unknown error'
        Logger.addLog(`重新执行任务失败: ${errorMessage}`, 'error')
        throw error
      }
    },
    [loadJobs, startProgressMonitoring]
  )

  // 初始化加载任务列表
  useEffect(() => {
    loadJobs()
  }, [loadJobs])

  return {
    // 任务列表
    jobs,
    isLoadingJobs,
    loadJobs,

    // 任务选择
    selectedJobId,
    selectedJob,
    isLoadingJobDetail,
    selectJob,

    // 进度监控
    progressMap,
    startProgressMonitoring,
    stopProgressMonitoring,

    // 任务操作
    isSubmitting,
    submitJob,
    cancelJob,
    cancelCurrentJob,
    reexecuteJob,

    // 当前任务状态
    currentJobId,
    currentJobStatus,
    currentJobProgress,
    currentJob,
    refreshCurrentJob, // 新增：刷新当前任务

    // WebSocket 状态
    isConnected
  }
}
