// server/web/src/services/workflowPresetService.ts

import { buildApiUrl } from '@/lib/url'

export interface UploadPresetImageResponse {
  fileName: string // 平台返回的文件名（用于在工作流中使用）
  fileType: string // 文件类型（通常为 "input"）
  localPath: string // 本地存储路径（用于预览）
  imageUrl: string // 图片访问URL（用于前端显示）
  uploadedAt: string // 上传时间
}

export interface UploadPresetImageApiResponse {
  success: boolean
  data: UploadPresetImageResponse
  message?: string
  error?: string
}

export class WorkflowPresetService {
  /**
   * 上传预设图片到服务端并同步到平台
   * @param file 图片文件
   * @param platform 平台类型（comfyui, runninghub）
   * @returns 上传结果，包含平台文件名和图片URL
   */
  static async uploadPresetImage(
    file: File,
    platform: 'comfyui' | 'runninghub'
  ): Promise<UploadPresetImageResponse> {
    const formData = new FormData()
    formData.append('file', file)
    formData.append('platform', platform)

    try {
      // 使用 fetch 发送 multipart/form-data 请求
      const fullUrl = this.buildUrl('/api/workflow/upload-preset-image')
      const response = await fetch(fullUrl, {
        method: 'POST',
        body: formData
        // 不设置 Content-Type，让浏览器自动设置（包含 boundary）
      })

      if (!response.ok) {
        const errorText = await response.text()
        let errorMessage = `上传失败: ${response.statusText}`

        // 尝试解析错误信息
        try {
          const errorJson = JSON.parse(errorText)
          errorMessage = errorJson.message || errorJson.error || errorMessage
        } catch {
          if (errorText) {
            errorMessage = errorText
          }
        }

        throw new Error(errorMessage)
      }

      // 解析响应
      const result = await response.json()

      if (!result.success) {
        throw new Error(result.message || result.error || '上传失败')
      }

      if (!result.data) {
        throw new Error('服务器返回的数据格式不正确：缺少 data')
      }

      return result.data
    } catch (error) {
      console.error(`预设图片上传到 ${platform} 失败:`, error)
      throw new Error(
        `图片上传失败: ${error instanceof Error ? error.message : 'Unknown error'}`
      )
    }
  }

  /**
   * 构建完整的请求 URL
   * 使用统一的 URL 处理工具
   */
  private static buildUrl(url: string): string {
    return buildApiUrl(url)
  }
}
