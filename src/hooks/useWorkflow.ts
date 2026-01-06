// server/web/src/hooks/useWorkflow.ts

import { useState, useEffect, useCallback } from 'react'
import {
  WorkflowService,
  Workflow,
  CreateWorkflowData,
  UpdateWorkflowData
} from '@/services/workflowService'
import { Logger } from '@/lib/logger'

export function useWorkflow() {
  const [workflows, setWorkflows] = useState<Workflow[]>([])
  const [currentWorkflow, setCurrentWorkflow] = useState<Workflow | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 10,
    total: 0,
    pages: 0
  })

  // 加载工作流列表
  const loadWorkflows = useCallback(
    async (page = 1, limit = 10, isActive?: boolean) => {
      setIsLoading(true)
      setError(null)

      try {
        Logger.addLog('正在加载工作流列表...', 'info')
        const result = await WorkflowService.getWorkflows({
          page,
          limit,
          isActive
        })

        // 过滤掉无效的工作流对象
        const validWorkflows = (result.workflows || []).filter(
          (w) => w != null && w.workflowId != null
        )
        setWorkflows(validWorkflows)
        // 确保 pagination 有默认值
        const paginationData = result.pagination
        setPagination(
          paginationData && paginationData.page
            ? paginationData
            : {
                page: page,
                limit: limit,
                total: paginationData?.total || validWorkflows.length,
                pages: Math.ceil(
                  (paginationData?.total || validWorkflows.length) / limit
                )
              }
        )
        Logger.addLog(`成功加载 ${validWorkflows.length} 个工作流`, 'success')
      } catch (err) {
        const errorMessage =
          err instanceof Error ? err.message : '加载工作流失败'
        setError(errorMessage)
        Logger.addLog(`加载工作流失败: ${errorMessage}`, 'error')
      } finally {
        setIsLoading(false)
      }
    },
    []
  )

  // 获取工作流详情
  const getWorkflow = useCallback(async (workflowId: string) => {
    setIsLoading(true)
    setError(null)

    try {
      Logger.addLog(`正在获取工作流详情: ${workflowId}`, 'info')
      const workflow = await WorkflowService.getWorkflowById(workflowId)
      setCurrentWorkflow(workflow)
      Logger.addLog(`成功获取工作流: ${workflow.name}`, 'success')
      return workflow
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : '获取工作流失败'
      setError(errorMessage)
      Logger.addLog(`获取工作流失败: ${errorMessage}`, 'error')
      throw err
    } finally {
      setIsLoading(false)
    }
  }, [])

  // 创建工作流
  const createWorkflow = useCallback(
    async (data: CreateWorkflowData) => {
      setIsSubmitting(true)
      setError(null)

      try {
        Logger.addLog(`正在创建工作流: ${data.name}`, 'info')
        const workflow = await WorkflowService.createWorkflow(data)

        // 刷新列表（使用当前 pagination 或默认值）
        await loadWorkflows(pagination?.page || 1, pagination?.limit || 10)

        Logger.addLog(`工作流创建成功: ${workflow.name}`, 'success')
        return workflow
      } catch (err) {
        const errorMessage =
          err instanceof Error ? err.message : '创建工作流失败'
        setError(errorMessage)
        Logger.addLog(`创建工作流失败: ${errorMessage}`, 'error')
        throw err
      } finally {
        setIsSubmitting(false)
      }
    },
    [loadWorkflows, pagination?.page || 1, pagination?.limit || 10]
  )

  // 更新工作流
  const updateWorkflow = useCallback(
    async (workflowId: string, data: UpdateWorkflowData) => {
      setIsSubmitting(true)
      setError(null)

      try {
        Logger.addLog(`正在更新工作流: ${workflowId}`, 'info')
        const workflow = await WorkflowService.updateWorkflow(workflowId, data)

        // 检查返回的数据
        if (!workflow || !workflow.workflowId) {
          Logger.addLog(
            `更新工作流返回的数据缺少 workflowId: ${JSON.stringify(workflow).substring(0, 200)}`,
            'error'
          )
          throw new Error('更新工作流返回的数据缺少 workflowId')
        }

        // 更新列表中的工作流（过滤掉 undefined/null 元素）
        setWorkflows((prev) =>
          prev
            .filter((w) => w != null && w.workflowId != null)
            .map((w) => {
              return w.workflowId === workflow.workflowId ? workflow : w
            })
        )

        // 如果当前工作流被更新，也要更新
        if (currentWorkflow?.workflowId === workflow.workflowId) {
          setCurrentWorkflow(workflow)
        }

        Logger.addLog(`工作流更新成功: ${workflow.name}`, 'success')
        return workflow
      } catch (err) {
        const errorMessage =
          err instanceof Error ? err.message : '更新工作流失败'
        setError(errorMessage)
        Logger.addLog(`更新工作流失败: ${errorMessage}`, 'error')
        throw err
      } finally {
        setIsSubmitting(false)
      }
    },
    [currentWorkflow]
  )

  // 删除工作流
  const deleteWorkflow = useCallback(
    async (workflowId: string) => {
      setIsSubmitting(true)
      setError(null)

      try {
        Logger.addLog(`正在删除工作流: ${workflowId}`, 'info')
        await WorkflowService.deleteWorkflow(workflowId)

        // 从列表中移除
        setWorkflows((prev) => prev.filter((w) => w.workflowId !== workflowId))

        // 如果当前工作流被删除，清空
        if (currentWorkflow?.workflowId === workflowId) {
          setCurrentWorkflow(null)
        }

        Logger.addLog('工作流删除成功', 'success')
      } catch (err) {
        const errorMessage =
          err instanceof Error ? err.message : '删除工作流失败'
        setError(errorMessage)
        Logger.addLog(`删除工作流失败: ${errorMessage}`, 'error')
        throw err
      } finally {
        setIsSubmitting(false)
      }
    },
    [currentWorkflow]
  )

  // 切换工作流状态
  const toggleWorkflowStatus = useCallback(
    async (workflowId: string, isActive: boolean) => {
      setIsSubmitting(true)
      setError(null)

      try {
        Logger.addLog(
          `正在切换工作流状态: ${workflowId} -> ${isActive ? '激活' : '停用'}`,
          'info'
        )
        const workflow = await WorkflowService.toggleWorkflowStatus(
          workflowId,
          isActive
        )

        if (!workflow) {
          Logger.addLog('切换工作流状态返回的数据为空', 'error')
          throw new Error('切换工作流状态返回的数据为空')
        }

        // 使用 workflowId 作为唯一标识符
        if (!workflow.workflowId) {
          Logger.addLog(
            `切换工作流状态返回的数据缺少 workflowId: ${JSON.stringify(workflow).substring(0, 200)}`,
            'error'
          )
          throw new Error('切换工作流状态返回的数据缺少 workflowId')
        }

        // 更新列表中的工作流（过滤掉 undefined/null 元素）
        setWorkflows((prev) =>
          prev
            .filter((w) => w != null && w.workflowId != null)
            .map((w) => {
              return w.workflowId === workflow.workflowId ? workflow : w
            })
        )

        // 如果当前工作流被更新，也要更新
        if (currentWorkflow?.workflowId === workflow.workflowId) {
          setCurrentWorkflow(workflow)
        }

        Logger.addLog(`工作流状态切换成功: ${workflow.name}`, 'success')
        return workflow
      } catch (err) {
        const errorMessage =
          err instanceof Error ? err.message : '切换工作流状态失败'
        setError(errorMessage)
        Logger.addLog(`切换工作流状态失败: ${errorMessage}`, 'error')
        throw err
      } finally {
        setIsSubmitting(false)
      }
    },
    [currentWorkflow]
  )

  // 初始化加载
  useEffect(() => {
    loadWorkflows()
  }, [loadWorkflows])

  return {
    workflows,
    currentWorkflow,
    isLoading,
    isSubmitting,
    error,
    pagination,
    loadWorkflows,
    getWorkflow,
    createWorkflow,
    updateWorkflow,
    deleteWorkflow,
    toggleWorkflowStatus,
    setCurrentWorkflow
  }
}
