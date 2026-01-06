// web/src/services/auditService.ts
import { ApiService } from '@/lib/api'

export interface AuditEvent {
  id?: string
  event_type: string
  event_category: string
  service: string
  user_id?: string
  resource_id?: string
  resource_type?: string
  action: string
  status: string
  message?: string
  metadata?: Record<string, any>
  request_id?: string
  trace_id?: string
  ip?: string
  user_agent?: string
  created_at: string
}

export interface GetAuditLogsParams {
  jobId?: string
  jobExecutionId?: string
  limit?: number
}

export class AuditService {
  /**
   * 查询审计日志
   * @param params 查询参数（jobId 和 jobExecutionId 必须至少提供一个）
   */
  static async getAuditLogs(
    params: GetAuditLogsParams
  ): Promise<AuditEvent[]> {
    const queryParams = new URLSearchParams()
    if (params.jobId) {
      queryParams.append('jobId', params.jobId)
    }
    if (params.jobExecutionId) {
      queryParams.append('jobExecutionId', params.jobExecutionId)
    }
    if (params.limit) {
      queryParams.append('limit', params.limit.toString())
    }

    const response = await ApiService.get<AuditEvent[]>(
      `/api/admin/audit/logs?${queryParams.toString()}`
    )
    return response.data
  }
}

