// server/web/src/components/CurrentJobStatus.tsx
import React from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import { Badge } from '@/components/ui/badge'
import { Alert, AlertDescription } from '@/components/ui/alert'
import {
  RefreshCw,
  Square,
  Play,
  CheckCircle,
  XCircle,
  Clock,
  X,
  AlertCircle
} from 'lucide-react'
import type { Job } from '@/types/job'
import ImageGallery from './ImageGallery'

/**
 * 从 Job 获取最新执行记录的状态
 * Server 端已移除 Job.status，统一使用 JobExecution 管理状态
 */
function getJobStatus(job: Job | null): string {
  if (!job) return 'UNKNOWN'
  // 优先使用最新执行记录的状态
  if (job.jobExecutions && job.jobExecutions.length > 0) {
    return job.jobExecutions[0].status
  }
  // 兼容处理：如果 API 返回了 status 字段（由 Server 端计算）
  if (job.status) {
    return job.status
  }
  return 'PENDING' // 默认状态
}

interface CurrentJobStatusProps {
  jobId: string | null
  jobStatus: string
  progress: number
  isLoadingJobDetail: boolean
  onCancel: () => void
  onRefresh: () => void
  selectedJob?: any // 当前任务的详细信息
}

export default function CurrentJobStatus({
  jobId,
  jobStatus,
  progress,
  isLoadingJobDetail,
  onCancel,
  onRefresh,
  selectedJob
}: CurrentJobStatusProps) {
  // 优先使用当前实时的 jobStatus，其次使用 selectedJob 的状态（从 jobExecution 获取）
  const displayStatus =
    jobStatus || (selectedJob ? getJobStatus(selectedJob) : '') || ''
  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'RUNNING':
        return <Play className="h-4 w-4 text-blue-500" />
      case 'COMPLETED':
        return <CheckCircle className="h-4 w-4 text-green-500" />
      case 'FAILED':
        return <XCircle className="h-4 w-4 text-red-500" />
      case 'CANCELED':
        return <X className="h-4 w-4 text-gray-500" />
      default:
        return <Clock className="h-4 w-4 text-gray-500" />
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'RUNNING':
        return 'bg-blue-100 text-blue-800'
      case 'COMPLETED':
        return 'bg-green-100 text-green-800'
      case 'FAILED':
        return 'bg-red-100 text-red-800'
      case 'CANCELED':
        return 'bg-gray-100 text-gray-800'
      default:
        return 'bg-gray-100 text-gray-800'
    }
  }

  if (!jobId) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center py-12">
          <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-gray-100">
            <Play className="h-6 w-6 text-gray-400" />
          </div>
          <h3 className="mb-2 text-lg font-medium text-gray-900">
            等待任务提交
          </h3>
          <p className="text-center text-gray-500">
            提交任务后，状态将显示在这里
          </p>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            {getStatusIcon(displayStatus)}
            当前任务状态
          </CardTitle>
          {/* 状态显示 - 放在标题右侧 */}
          <Badge variant="secondary" className={getStatusColor(displayStatus)}>
            {displayStatus}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* 任务基本信息 */}
        <div className="space-y-2">
          <div className="text-sm font-medium">任务 ID: {jobId}</div>
          <div className="text-xs text-gray-500">
            创建时间:{' '}
            {selectedJob
              ? new Date(selectedJob.createdAt).toLocaleString()
              : '未知'}
          </div>
        </div>

        {/* 进度条 - 只在运行状态时显示 */}
        {displayStatus === 'RUNNING' && (
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span>进度</span>
              <span>{progress}%</span>
            </div>
            <Progress value={progress} />
          </div>
        )}

        {/* 执行结果 - 只在完成状态时显示 */}
        {displayStatus === 'COMPLETED' && selectedJob?.jobExecutions && (
          <div className="space-y-4">
            <h4 className="text-sm font-medium text-gray-700">生成结果</h4>
            {selectedJob.jobExecutions
              .filter(
                (exec: any) =>
                  exec.status === 'COMPLETED' &&
                  exec.storageFiles &&
                  exec.storageFiles.length > 0
              )
              .map((execution: any) => (
                <div key={execution.id} className="space-y-3">
                  {/* 使用图片画廊组件展示 */}
                  <ImageGallery files={execution.storageFiles} />

                  {/* 完成时间 */}
                  {execution.finishedAt && (
                    <div className="text-xs text-gray-500">
                      完成时间:{' '}
                      {new Date(execution.finishedAt).toLocaleString()}
                    </div>
                  )}
                </div>
              ))}
          </div>
        )}

        {/* 错误信息 */}
        {(() => {
          const latestExecution =
            selectedJob?.jobExecutions && selectedJob.jobExecutions.length > 0
              ? selectedJob.jobExecutions[0]
              : null
          const errorMsg =
            latestExecution?.errorMessage || selectedJob?.errorMessage
          return errorMsg ? (
            <div className="rounded-lg border border-red-200 bg-red-50 p-3">
              <p className="text-sm text-red-800">错误: {errorMsg}</p>
            </div>
          ) : null
        })()}

        {/* 状态提示 */}
        {displayStatus === 'FAILED' && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              任务执行失败，请检查参数配置或重试
            </AlertDescription>
          </Alert>
        )}

        {displayStatus === 'COMPLETED' && (
          <Alert>
            <CheckCircle className="h-4 w-4" />
            <AlertDescription>
              任务执行完成！您可以查看结果或提交新任务
            </AlertDescription>
          </Alert>
        )}

        <div className="flex gap-2">
          <Button
            variant="destructive"
            onClick={onCancel}
            disabled={displayStatus !== 'RUNNING' || isLoadingJobDetail}
            className="flex-1"
          >
            <Square className="mr-2 h-4 w-4" />
            取消任务
          </Button>
          <Button
            variant="outline"
            onClick={onRefresh}
            className="flex-1"
            disabled={isLoadingJobDetail}
          >
            <RefreshCw
              className={`mr-2 h-4 w-4 ${isLoadingJobDetail ? 'animate-spin' : ''}`}
            />
            刷新状态
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
