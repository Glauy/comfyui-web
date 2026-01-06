// server/web/src/types/job.ts

// 存储文件信息（数组格式）
export interface StorageFileInfo {
  filename: string
  path: string        // 存储路径（日期分区格式：YYYY/MM/DD/filename_timestamp_random.ext）
  url: string        // 公开访问 URL
  originalUrl?: string // 原始文件 URL（平台返回的）
  nodeId?: string    // 节点ID（可选，用于调试）
  fileType?: string  // 文件类型（可选）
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
  storageFiles?: StorageFileInfo[] // 存储文件信息数组
  errorMessage?: string
}

export interface Job {
  id: string
  jobId: string
  createdAt: string
  // status 已移除，统一使用 jobExecutions[0]?.status
  errorMessage?: string
  jobExecutions?: JobExecution[]
  // 辅助字段：从最新执行记录获取状态（由 Server 端计算返回，便于使用）
  status?: string // 可选，兼容旧代码，实际应该从 jobExecutions[0]?.status 获取
}

export interface LogEntry {
  timestamp: string
  level: string
  message: string
}

// API 响应类型定义
export interface JobResponse {
  jobs: Job[]
  pagination: {
    page: number
    limit: number
    total: number
    pages: number // 后端返回 pages，不是 totalPages
  }
}

export interface CreateJobResponse {
  id: string
  jobId: string
  status: string
  createdAt: string
  workflowId: string
  parameters: any
  clientId?: string
  callerInfo?: any
}

export interface ExecuteJobResponse {
  success: boolean
  message: string
}

export interface CancelJobResponse {
  success: boolean
  message: string
}

export interface JobDetailResponse {
  success: boolean
  data: Job
}
