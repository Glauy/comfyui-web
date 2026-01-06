// server/web/src/components/JobHistory.tsx
import React from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import {
  List,
  RefreshCw,
  Play,
  CheckCircle,
  XCircle,
  Clock,
  Eye
} from 'lucide-react'
import type { Job } from '@/types/job'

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

interface JobHistoryProps {
  jobs: Job[]
  selectedJobId?: string | null
  progressMap?: Record<string, number>
  onRefresh: () => void
  onSelectJob: (jobId: string) => void
  isLoadingJobs?: boolean
}

export default function JobHistory({
  jobs,
  selectedJobId,
  progressMap = {},
  onRefresh,
  onSelectJob,
  isLoadingJobs = false
}: JobHistoryProps) {
  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'RUNNING':
        return <Play className="h-4 w-4 text-blue-500" />
      case 'COMPLETED':
        return <CheckCircle className="h-4 w-4 text-green-500" />
      case 'FAILED':
        return <XCircle className="h-4 w-4 text-red-500" />
      case 'CANCELED':
        return <Clock className="h-4 w-4 text-gray-500" />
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

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <List className="h-5 w-5" />
          任务历史
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div style={{ height: '520px' }} className="space-y-3 overflow-y-auto">
          {isLoadingJobs ? (
            <div className="py-8 text-center text-gray-500">
              <RefreshCw className="mx-auto mb-3 h-8 w-8 animate-spin" />
              <p>加载任务列表中...</p>
            </div>
          ) : jobs.length === 0 ? (
            <div className="py-8 text-center text-gray-500">
              <List className="mx-auto mb-3 h-8 w-8 opacity-50" />
              <p>暂无任务历史</p>
              <p className="text-sm">提交任务后，历史记录将显示在这里</p>
            </div>
          ) : (
            jobs.map((job) => {
              const jobStatus = getJobStatus(job) // 从 jobExecution 获取状态
              const progress = progressMap[job.jobId] || 0
              const isRunning = jobStatus === 'RUNNING'
              const isSelected = selectedJobId === job.jobId

              return (
                <div
                  key={job.id}
                  className={`cursor-pointer rounded-lg border p-3 transition-colors ${
                    isSelected
                      ? 'border-blue-300 bg-blue-50'
                      : 'bg-white hover:bg-gray-50'
                  }`}
                  onClick={() => onSelectJob(job.jobId)}
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        {getStatusIcon(jobStatus)}
                        <div>
                          <p className="font-medium">{job.jobId}</p>
                          <p className="text-sm text-gray-500">
                            {new Date(job.createdAt).toLocaleString()}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge
                          variant="secondary"
                          className={getStatusColor(jobStatus)}
                        >
                          {jobStatus}
                        </Badge>
                        {isSelected && (
                          <Eye className="h-4 w-4 text-blue-500" />
                        )}
                      </div>
                    </div>

                    {isRunning && progress > 0 && (
                      <div className="space-y-1">
                        <div className="flex justify-between text-sm">
                          <span className="text-gray-600">进度</span>
                          <span className="font-medium">{progress}%</span>
                        </div>
                        <Progress value={progress} className="h-2" />
                      </div>
                    )}

                    {(() => {
                      const latestExecution =
                        job.jobExecutions && job.jobExecutions.length > 0
                          ? job.jobExecutions[0]
                          : null
                      const errorMsg =
                        latestExecution?.errorMessage || job.errorMessage
                      return errorMsg ? (
                        <p className="text-sm text-red-600">{errorMsg}</p>
                      ) : null
                    })()}
                  </div>
                </div>
              )
            })
          )}
        </div>

        <Button
          variant="outline"
          onClick={onRefresh}
          className="mt-4 w-full"
          disabled={isLoadingJobs}
        >
          <RefreshCw
            className={`mr-2 h-4 w-4 ${isLoadingJobs ? 'animate-spin' : ''}`}
          />
          刷新列表
        </Button>
      </CardContent>
    </Card>
  )
}
