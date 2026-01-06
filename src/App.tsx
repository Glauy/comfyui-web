// server/web/src/App.tsx
import React, { useState } from 'react'
import JobSubmission from '@/components/JobSubmission'
import CurrentJobStatus from '@/components/CurrentJobStatus'
import JobStatus from '@/components/JobStatus'
import JobHistory from '@/components/JobHistory'
import ConnectionStatus from '@/components/ConnectionStatus'
import WorkflowManagement from '@/components/WorkflowManagement'
import QueueInfoButton from '@/components/QueueInfoButton'
import { useJob } from '@/hooks/useJob'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Card, CardContent } from '@/components/ui/card'
import { Settings, Zap, History } from 'lucide-react'

export default function App() {
  const [activeTab, setActiveTab] = useState('jobs')

  const {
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

    // 任务操作
    isSubmitting,
    submitJob,
    cancelJob,
    cancelCurrentJob,

    // 当前任务状态
    currentJobId,
    currentJobStatus,
    currentJobProgress,
    currentJob,
    refreshCurrentJob
  } = useJob()

  const handleCancelJob = async () => {
    if (selectedJobId) {
      try {
        await cancelJob(selectedJobId)
        loadJobs() // 刷新列表
        selectJob(selectedJobId) // 刷新详情
      } catch (error) {
        // 错误已在 hook 中处理
      }
    }
  }

  const handleRefreshStatus = () => {
    if (selectedJobId) {
      selectJob(selectedJobId)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-4">
      {/* 队列信息按钮 */}
      <QueueInfoButton />

      <div className="mx-auto max-w-7xl">
        <div className="mb-8 text-center">
          <h1 className="mb-2 text-4xl font-bold text-gray-900">
            🚀 Job Service 测试平台
          </h1>
          <div className="flex items-center justify-center gap-4">
            <p className="text-gray-600">模拟 ComfyUI 任务提交与进度监控</p>
            <ConnectionStatus />
          </div>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="mb-6 grid w-full grid-cols-3">
            <TabsTrigger value="jobs" className="flex items-center gap-2">
              <Zap className="h-4 w-4" />
              任务管理
            </TabsTrigger>
            <TabsTrigger value="history" className="flex items-center gap-2">
              <History className="h-4 w-4" />
              任务历史
            </TabsTrigger>
            <TabsTrigger value="workflows" className="flex items-center gap-2">
              <Settings className="h-4 w-4" />
              工作流管理
            </TabsTrigger>
          </TabsList>

          <TabsContent value="jobs" className="space-y-6">
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              {/* 左侧：提交任务表单 */}
              <div className="space-y-6">
                <JobSubmission
                  onSubmit={submitJob}
                  isSubmitting={isSubmitting}
                  currentJobId={currentJobId}
                  currentJobStatus={currentJobStatus}
                />
              </div>

              {/* 右侧：当前任务状态 */}
              <div className="space-y-6">
                <CurrentJobStatus
                  jobId={currentJobId}
                  jobStatus={currentJobStatus}
                  progress={currentJobProgress}
                  isLoadingJobDetail={isLoadingJobDetail}
                  onCancel={cancelCurrentJob}
                  onRefresh={refreshCurrentJob}
                  selectedJob={currentJob}
                />
              </div>
            </div>
          </TabsContent>

          <TabsContent value="history" className="space-y-6">
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              {/* 左侧：任务历史 */}
              <div className="space-y-6">
                <JobHistory
                  jobs={jobs}
                  selectedJobId={selectedJobId}
                  progressMap={progressMap}
                  onRefresh={loadJobs}
                  onSelectJob={selectJob}
                  isLoadingJobs={isLoadingJobs}
                />
              </div>

              {/* 右侧：选中任务的详细状态 */}
              <div className="space-y-6">
                <JobStatus
                  selectedJob={selectedJob}
                  jobStatus={
                    selectedJob
                      ? selectedJob.jobExecutions &&
                        selectedJob.jobExecutions.length > 0
                        ? selectedJob.jobExecutions[0].status
                        : selectedJob.status || 'PENDING'
                      : ''
                  }
                  progress={
                    selectedJob ? progressMap[selectedJob.jobId] || 0 : 0
                  }
                  isLoadingJobDetail={isLoadingJobDetail}
                  onCancel={handleCancelJob}
                  onRefresh={handleRefreshStatus}
                />
              </div>
            </div>
          </TabsContent>

          <TabsContent value="workflows">
            <WorkflowManagement />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  )
}
