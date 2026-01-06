// server/web/src/services/jobService.ts
import { ApiService } from '@/lib/api'
import type {
  Job,
  JobResponse,
  CreateJobResponse,
  ExecuteJobResponse,
  CancelJobResponse,
  JobDetailResponse
} from '@/types/job'

export interface JobListOptions {
  page?: number
  limit?: number
  status?: string
  workflowId?: string
  sortBy?: 'createdAt' | 'status' | 'jobId'
  sortOrder?: 'asc' | 'desc'
}

export interface CreateJobData {
  workflowId: string
  parameters: Record<string, any>
  clientId: string // 必填
  userId: string // 前端虚拟用户ID（管理员）
}

export interface JobExecution {
  id: string
  jobExecutionId: string
  jobId: string
  status: string
  createdAt: string
  updatedAt: string
  startedAt?: string
  finishedAt?: string
  clientId?: string
  promptId?: string
  result?: any
  errorMessage?: string
}

export interface JobDetail {
  id: string
  jobId: string
  createdAt: string
  updatedAt: string
  workflowId: string
  parameters: Record<string, any>
  clientId?: string
  errorMessage?: string
  jobExecutions: JobExecution[]
  // 辅助字段：从最新执行记录获取状态（由 Server 端计算返回，便于使用）
  status?: string // 可选，兼容旧代码，实际应该从 jobExecutions[0]?.status 获取
}

export class JobService {
  /**
   * 获取任务列表
   */
  static async getJobs(options: JobListOptions = {}): Promise<JobResponse> {
    const {
      page = 1,
      limit = 10,
      status,
      workflowId,
      sortBy = 'createdAt',
      sortOrder = 'desc'
    } = options

    const params = new URLSearchParams({
      page: page.toString(),
      limit: limit.toString(),
      sortBy,
      sortOrder
    })

    if (status) params.append('status', status)
    if (workflowId) params.append('workflowId', workflowId)

    const result = await ApiService.get<JobResponse>(`/api/job?${params}`)
    if (!result.success) {
      throw new Error('Failed to get jobs')
    }
    return result.data
  }

  /**
   * 创建任务
   */
  static async createJob(data: CreateJobData): Promise<CreateJobResponse> {
    const result = await ApiService.post<CreateJobResponse>('/api/job', data)
    if (!result.success) {
      throw new Error('Failed to create job')
    }
    return result.data
  }

  /**
   * 执行任务 - 已废弃，任务创建时自动执行
   * @deprecated 任务创建时自动执行，不需要单独调用
   */
  static async executeJob(
    jobId: string,
    clientId?: string
  ): Promise<ExecuteJobResponse> {
    console.warn(
      'executeJob is deprecated. Jobs are executed automatically when created.'
    )
    throw new Error(
      'executeJob is deprecated. Jobs are executed automatically when created.'
    )
  }

  /**
   * 取消任务
   */
  static async cancelJob(jobId: string): Promise<CancelJobResponse> {
    const result = await ApiService.post<CancelJobResponse>(
      `/api/job/${jobId}/cancel`,
      {}
    )
    if (!result.success) {
      throw new Error('Failed to cancel job')
    }
    return result.data
  }

  /**
   * 获取任务详情（包含执行结果）
   */
  static async getJobDetail(jobId: string): Promise<JobDetail> {
    const result = await ApiService.get<JobDetail>(`/api/job/${jobId}`)
    if (!result.success) {
      throw new Error('Failed to get job detail')
    }
    return result.data
  }

  /**
   * 批量获取任务状态
   */
  static async getJobsStatus(jobIds: string[]): Promise<Record<string, Job>> {
    const result = await ApiService.post<Record<string, Job>>(
      '/api/job/status',
      { jobIds }
    )
    if (!result.success) {
      throw new Error('Failed to get jobs status')
    }
    return result.data
  }

  /**
   * 获取任务统计信息
   */
  static async getJobStats(): Promise<{
    total: number
    running: number
    completed: number
    failed: number
    cancelled: number
  }> {
    const result = await ApiService.get<{
      total: number
      running: number
      completed: number
      failed: number
      cancelled: number
    }>('/api/job/stats')
    if (!result.success) {
      throw new Error('Failed to get job stats')
    }
    return result.data
  }
}
