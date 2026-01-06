// server/web/src/components/JobStatus.tsx
import React, { useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import { Badge } from '@/components/ui/badge'
import {
  RefreshCw,
  Square,
  FileText,
  Play,
  CheckCircle,
  XCircle,
  Clock,
  X
} from 'lucide-react'
import type { Job, JobExecution } from '@/types/job'
import AuditLogViewer from '@/components/AuditLogViewer'
import ImageGallery from './ImageGallery'

interface JobStatusProps {
  selectedJob?: Job | null
  jobStatus: string
  progress: number
  isLoadingJobDetail: boolean
  onCancel: () => void
  onRefresh: () => void
  title?: string
  jobId?: string
}

export default function JobStatus({
  selectedJob,
  jobStatus,
  progress,
  isLoadingJobDetail,
  onCancel,
  onRefresh,
  title = '任务状态',
  jobId
}: JobStatusProps) {
  const [showAuditLogs, setShowAuditLogs] = useState(false)
  const [auditJobId, setAuditJobId] = useState<string | undefined>()
  const [auditJobExecutionId, setAuditJobExecutionId] = useState<
    string | undefined
  >()

  const handleViewAuditLogs = () => {
    if (selectedJob) {
      setAuditJobId(selectedJob.jobId)
      const execution =
        selectedJob.jobExecutions && selectedJob.jobExecutions.length > 0
          ? selectedJob.jobExecutions[0]
          : null
      setAuditJobExecutionId(execution?.jobExecutionId)
      setShowAuditLogs(true)
    }
  }

  // 获取状态图标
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

  // 获取状态颜色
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

  // 获取显示状态（优先使用 jobStatus，其次从 selectedJob 获取）
  const displayStatus =
    jobStatus ||
    (selectedJob?.jobExecutions && selectedJob.jobExecutions.length > 0
      ? selectedJob.jobExecutions[0].status
      : 'PENDING')

  if (!selectedJob) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <RefreshCw className="h-5 w-5" />
            {title}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="py-8 text-center text-gray-500">
            请选择一个任务查看状态
          </p>
        </CardContent>
      </Card>
    )
  }

  return (
    <>
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              {getStatusIcon(displayStatus)}
              {title}
            </CardTitle>
            {/* 状态显示 - 放在标题右侧 */}
            <Badge
              variant="secondary"
              className={getStatusColor(displayStatus)}
            >
              {displayStatus}
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* 任务基本信息 */}
          <div className="space-y-2">
            <div className="text-sm font-medium">
              任务 ID: {jobId || selectedJob?.jobId}
            </div>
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
                  (exec) =>
                    exec.status === 'COMPLETED' &&
                    exec.storageFiles &&
                    exec.storageFiles.length > 0
                )
                .map((execution) => (
                  <div key={execution.id} className="space-y-3">
                    {/* 使用图片画廊组件展示 */}
                    <ImageGallery files={execution.storageFiles || []} />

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

      {/* 审计日志查看器 */}
      {showAuditLogs && (
        <AuditLogViewer
          jobId={auditJobId}
          jobExecutionId={auditJobExecutionId}
          onClose={() => setShowAuditLogs(false)}
        />
      )}
    </>
  )
}
