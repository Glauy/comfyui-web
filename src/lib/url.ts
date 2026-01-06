// server/web/src/lib/url.ts
/**
 * URL 处理工具
 * 统一处理 API 和静态资源的 URL 拼接
 */

import { env } from '@/config/env'

/**
 * 构建 API 请求 URL
 * - 开发环境：使用 Vite 代理（相对路径 /api/...）
 * - 生产环境：拼接完整的 API_BASE_URL
 */
export function buildApiUrl(path: string): string {
  // 如果已经是完整 URL，直接返回
  if (path.startsWith('http://') || path.startsWith('https://')) {
    return path
  }

  // 如果 API_BASE_URL 为空，直接使用相对路径（同源）
  if (!env.API_BASE_URL || env.API_BASE_URL.trim() === '') {
    const urlPath = path.startsWith('/') ? path : `/${path}`
    return urlPath
  }

  // 开发环境下，使用 Vite 代理（相对路径）
  if (env.MODE === 'development' && path.startsWith('/api')) {
    return path
  }

  // 生产环境或非 /api 路径，拼接基础 URL
  const baseUrl = env.API_BASE_URL.replace(/\/$/, '') // 移除末尾的斜杠
  const urlPath = path.startsWith('/') ? path : `/${path}`
  return `${baseUrl}${urlPath}`
}

/**
 * 构建静态资源 URL（如上传的图片、文件等）
 * - 开发环境：直接访问后端服务的静态资源路径
 * - 生产环境：使用 API_BASE_URL（因为静态资源也在后端服务上）
 */
export function buildStaticUrl(path: string): string {
  // 如果已经是完整 URL，直接返回
  if (path.startsWith('http://') || path.startsWith('https://')) {
    return path
  }

  // 如果 API_BASE_URL 为空，直接使用相对路径（同源）
  if (!env.API_BASE_URL || env.API_BASE_URL.trim() === '') {
    const urlPath = path.startsWith('/') ? path : `/${path}`
    return urlPath
  }

  // 开发环境：静态资源需要直接访问后端（不走 Vite 代理）
  // 生产环境：静态资源也在后端服务上
  const baseUrl = env.API_BASE_URL.replace(/\/$/, '')
  const urlPath = path.startsWith('/') ? path : `/${path}`
  return `${baseUrl}${urlPath}`
}

/**
 * 构建图片 URL（用于显示图片）
 * 自动判断是静态资源还是完整 URL
 */
export function buildImageUrl(url?: string): string {
  if (!url) return ''

  // 如果已经是完整 URL，直接返回
  if (url.startsWith('http://') || url.startsWith('https://')) {
    return url
  }

  // 使用静态资源 URL 构建
  return buildStaticUrl(url)
}
