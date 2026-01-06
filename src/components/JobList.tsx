// server/web/src/components/JobList.tsx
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
  Clock
} from 'lucide-react'

interface Job {
  id: string
  jobId: string
  status: string
  createdAt: string
  errorMessage?: string
}

interface JobListProps {
  jobs: Job[]
  selectedJobId?: string | null
  progressMap?: Record<string, number>
  onRefresh: () => void
  onSelectJob: (jobId: string) => void
}

export default function JobList({
  jobs,
  selectedJobId,
  progressMap = {},
  onRefresh,
  onSelectJob
}: JobListProps) {
  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'RUNNING':
        return <Play className="h-4 w-4 text-blue-500" />
      case 'COMPLETED':
        return <CheckCircle className="h-4 w-4 text-green-500" />
      case 'FAILED':
        return <XCircle className="h-4 w-4 text-red-500" />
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
      default:
        return 'bg-gray-100 text-gray-800'
    }
  }
  return (
    <Card className="">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <List className="h-5 w-5" />
          任务列表
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="max-h-[580px] space-y-3 overflow-y-auto">
          {jobs.length === 0 ? (
            <p className="py-4 text-center text-gray-500">暂无任务</p>
          ) : (
            jobs.map((job) => {
              const progress = progressMap[job.jobId] || 0
              const isRunning = job.status === 'RUNNING'

              return (
                <div
                  key={job.id}
                  className={`cursor-pointer rounded-lg border p-3 transition-colors ${
                    selectedJobId === job.jobId
                      ? 'border-blue-300 bg-blue-50'
                      : 'bg-white hover:bg-gray-50'
                  }`}
                  onClick={() => onSelectJob(job.jobId)}
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        {getStatusIcon(job.status)}
                        <div>
                          <p className="font-medium">{job.jobId}</p>
                          <p className="text-sm text-gray-500">
                            {new Date(job.createdAt).toLocaleString()}
                          </p>
                        </div>
                      </div>
                      <Badge
                        variant="secondary"
                        className={getStatusColor(job.status)}
                      >
                        {job.status}
                      </Badge>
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

                    {job.errorMessage && (
                      <p className="text-sm text-red-600">{job.errorMessage}</p>
                    )}
                  </div>
                </div>
              )
            })
          )}
        </div>
        <Button variant="outline" onClick={onRefresh} className="mt-4 w-full">
          <RefreshCw className="mr-2 h-4 w-4" />
          刷新列表
        </Button>
      </CardContent>
    </Card>
  )
}
