// server/web/src/services/fileUploadService.ts

import { ApiService } from '@/lib/api'
import { buildApiUrl } from '@/lib/url'

export interface UploadFileResponse {
  fileName: string // 平台返回的文件名（用于在工作流中使用）
  fileType: string // 文件类型（通常为 "input"）
}

/**
 * 文件上传服务
 * 使用统一的后端接口上传文件到指定平台（ComfyUI 或 RunningHub）
 */
export class FileUploadService {
  /**
   * 上传文件到指定平台
   * @param file 要上传的文件
   * @param platform 平台类型：'comfyui' 或 'runninghub'
   * @returns 上传后的文件名（用于在工作流参数中使用）
   */
  static async uploadFile(
    file: File,
    platform: 'comfyui' | 'runninghub' = 'comfyui'
  ): Promise<string> {
    const formData = new FormData()
    formData.append('platform', platform)
    formData.append('file', file)

    try {
      // 使用 fetch 发送 multipart/form-data 请求
      // 注意：不能使用 ApiService.post，因为它只支持 JSON
      const fullUrl = this.buildUrl('/api/platform/upload')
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

      if (!result.data || !result.data.fileName) {
        throw new Error('服务器返回的数据格式不正确：缺少 fileName')
      }

      // 返回 fileName，用于工作流参数
      return result.data.fileName
    } catch (error) {
      console.error('文件上传失败:', error)
      throw new Error(
        `文件上传失败: ${error instanceof Error ? error.message : 'Unknown error'}`
      )
    }
  }

  /**
   * 上传图片到 ComfyUI（使用统一接口）
   * @param file 要上传的文件
   * @returns 上传后的文件名
   */
  static async uploadImageToComfyUI(file: File): Promise<string> {
    return this.uploadFile(file, 'comfyui')
  }

  /**
   * 上传图片到 RunningHub（使用统一接口）
   * @param file 要上传的文件
   * @returns 上传后的文件名
   */
  static async uploadImageToRunningHub(file: File): Promise<string> {
    return this.uploadFile(file, 'runninghub')
  }

  /**
   * 构建完整的请求 URL
   * 与 ApiService.buildUrl 逻辑一致
   */
  private static buildUrl(url: string): string {
    // 如果已经是完整 URL，直接返回
    if (url.startsWith('http://') || url.startsWith('https://')) {
      return url
    }

    // 开发环境下，使用 Vite 代理（相对路径）
    if (import.meta.env.MODE === 'development' && url.startsWith('/api')) {
      return url
    }

    // 使用统一的 URL 处理工具
    return buildApiUrl(url)
  }
}
