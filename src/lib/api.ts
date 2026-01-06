// server/web/src/lib/api.ts
import { env } from '@/config/env'

interface ApiResponse<T = any> {
  success: boolean
  data: T
  error?: string
  message?: string
}

interface ApiErrorData {
  message: string
  status?: number
  statusText?: string
}

class ApiError extends Error {
  status?: number
  statusText?: string

  constructor({ message, status, statusText }: ApiErrorData) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.statusText = statusText
  }
}

import { buildApiUrl } from './url'

export class ApiService {
  /**
   * 构建完整的请求 URL
   * 使用统一的 URL 处理工具
   */
  private static buildUrl(url: string): string {
    return buildApiUrl(url)
  }
  private static async handleResponse<T>(
    response: Response
  ): Promise<ApiResponse<T>> {
    // 检查响应状态
    if (!response.ok) {
      const errorText = await response.text()
      let errorMessage = `HTTP ${response.status}: ${response.statusText}`

      // 尝试解析错误信息
      try {
        const errorJson = JSON.parse(errorText)
        errorMessage = errorJson.error || errorJson.message || errorMessage
      } catch {
        // 如果不是 JSON，检查是否是 HTML 错误页面
        if (errorText.includes('<!DOCTYPE') || errorText.includes('<html')) {
          errorMessage = `服务器返回了错误页面 (${response.status})`
        } else if (errorText) {
          errorMessage = errorText
        }
      }

      throw new ApiError({
        message: errorMessage,
        status: response.status,
        statusText: response.statusText
      })
    }

    // 检查 Content-Type
    const contentType = response.headers.get('content-type')
    if (!contentType || !contentType.includes('application/json')) {
      const text = await response.text()
      throw new ApiError({
        message: `服务器返回了非 JSON 响应: ${contentType || 'unknown'}`,
        status: response.status
      })
    }

    // 解析 JSON
    try {
      const data = await response.json()
      return data
    } catch (error) {
      throw new ApiError({
        message: '响应数据格式错误，无法解析 JSON'
      })
    }
  }

  static async get<T>(url: string): Promise<ApiResponse<T>> {
    try {
      const fullUrl = this.buildUrl(url)
      const response = await fetch(fullUrl, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json'
        }
      })
      return await this.handleResponse<T>(response)
    } catch (error) {
      if (error instanceof ApiError) {
        throw error
      }
      throw new ApiError({
        message: `网络请求失败: ${error instanceof Error ? error.message : 'Unknown error'}`
      })
    }
  }

  static async post<T>(url: string, data: any): Promise<ApiResponse<T>> {
    try {
      const fullUrl = this.buildUrl(url)
      const response = await fetch(fullUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(data)
      })
      return await this.handleResponse<T>(response)
    } catch (error) {
      if (error instanceof ApiError) {
        throw error
      }
      throw new ApiError({
        message: `网络请求失败: ${error instanceof Error ? error.message : 'Unknown error'}`
      })
    }
  }

  static async put<T>(url: string, data: any): Promise<ApiResponse<T>> {
    try {
      const fullUrl = this.buildUrl(url)
      const response = await fetch(fullUrl, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(data)
      })
      return await this.handleResponse<T>(response)
    } catch (error) {
      if (error instanceof ApiError) {
        throw error
      }
      throw new ApiError({
        message: `网络请求失败: ${error instanceof Error ? error.message : 'Unknown error'}`
      })
    }
  }

  static async patch<T>(url: string, data: any): Promise<ApiResponse<T>> {
    try {
      const fullUrl = this.buildUrl(url)
      const response = await fetch(fullUrl, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(data)
      })
      return await this.handleResponse<T>(response)
    } catch (error) {
      if (error instanceof ApiError) {
        throw error
      }
      throw new ApiError({
        message: `网络请求失败: ${error instanceof Error ? error.message : 'Unknown error'}`
      })
    }
  }

  static async delete<T>(url: string): Promise<ApiResponse<T>> {
    try {
      const fullUrl = this.buildUrl(url)
      const response = await fetch(fullUrl, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json'
        }
      })
      return await this.handleResponse<T>(response)
    } catch (error) {
      if (error instanceof ApiError) {
        throw error
      }
      throw new ApiError({
        message: `网络请求失败: ${error instanceof Error ? error.message : 'Unknown error'}`
      })
    }
  }
}

export { ApiError }
