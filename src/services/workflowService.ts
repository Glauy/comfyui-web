// server/web/src/services/workflowService.ts

import { ApiService } from '@/lib/api'

export interface Workflow {
  id: string
  workflowId: string // Server 平台内部使用的 ID
  providerWorkflowId?: string // 第三方平台提供的 ComfyUI workflow ID
  provider?: string // 第三方平台标识
  name: string
  description?: string
  version: string
  isActive: boolean
  createdAt: string
  updatedAt: string
  definition: Record<string, any>
  parameterMapping?: Record<string, any>
}

export interface CreateWorkflowData {
  // workflowId 由后端自动生成，不需要传递
  providerWorkflowId?: string // 第三方平台提供的 ComfyUI workflow ID
  provider?: string // 第三方平台标识
  name: string
  description?: string
  version?: string
  definition: Record<string, any>
  parameterMapping?: Record<string, any>
}

export interface UpdateWorkflowData {
  workflowId?: string // Server 平台内部使用的 ID
  providerWorkflowId?: string // 第三方平台提供的 ComfyUI workflow ID
  provider?: string // 第三方平台标识
  name?: string
  description?: string
  version?: string
  definition?: Record<string, any>
  parameterMapping?: Record<string, any>
  isActive?: boolean
}

export interface WorkflowListOptions {
  page?: number
  limit?: number
  isActive?: boolean
}

export interface WorkflowListResponse {
  workflows: Workflow[]
  pagination: {
    page: number
    limit: number
    total: number
    pages: number
  }
}

export class WorkflowService {
  /**
   * 获取工作流列表
   */
  static async getWorkflows(
    options: WorkflowListOptions = {}
  ): Promise<WorkflowListResponse> {
    const params = new URLSearchParams()
    if (options.page) params.append('page', options.page.toString())
    if (options.limit) params.append('limit', options.limit.toString())
    if (options.isActive !== undefined)
      params.append('isActive', options.isActive.toString())

    // 后端返回格式: { success: true, data: { workflows: [...], pagination: {...} } }
    const response = await ApiService.get<WorkflowListResponse>(
      `/api/workflows?${params.toString()}`
    )

    // response.data 已经是 { workflows: [...], pagination: {...} } 格式
    return response.data
  }

  /**
   * 获取工作流详情
   */
  static async getWorkflowById(workflowId: string): Promise<Workflow> {
    const response = await ApiService.get<Workflow>(
      `/api/workflows/${workflowId}`
    )
    return response.data
  }

  /**
   * 创建新工作流
   */
  static async createWorkflow(data: CreateWorkflowData): Promise<Workflow> {
    const response = await ApiService.post<Workflow>('/api/workflows', data)
    return response.data
  }

  /**
   * 更新工作流
   */
  static async updateWorkflow(
    workflowId: string,
    data: UpdateWorkflowData
  ): Promise<Workflow> {
    const response = await ApiService.put<Workflow>(
      `/api/workflows/${workflowId}`,
      data
    )
    return response.data
  }

  /**
   * 删除工作流
   */
  static async deleteWorkflow(workflowId: string): Promise<void> {
    await ApiService.delete(`/api/workflows/${workflowId}`)
  }

  /**
   * 切换工作流状态
   */
  static async toggleWorkflowStatus(
    workflowId: string,
    isActive: boolean
  ): Promise<Workflow> {
    const response = await ApiService.patch<Workflow>(
      `/api/workflows/${workflowId}/status`,
      {
        isActive
      }
    )
    return response.data
  }
}
