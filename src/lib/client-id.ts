// server/web/src/lib/client-id.ts

import { v4 as uuidv4 } from 'uuid'
import { env } from '@/config/env'

/**
 * 生成客户端 ID
 * 使用 UUID v4 确保唯一性，去掉横杠
 */
export function generateClientId(): string {
  return uuidv4().replace(/-/g, '')
}

/**
 * 获取或生成客户端 ID
 * 如果 localStorage 中有则使用，否则生成新的
 */
export function getOrCreateClientId(): string {
  const STORAGE_KEY = 'client_id'

  let clientId = localStorage.getItem(STORAGE_KEY)
  if (!clientId) {
    clientId = generateClientId()
    localStorage.setItem(STORAGE_KEY, clientId)
  }

  return clientId
}

/**
 * 重置客户端 ID
 * 清除 localStorage 中的 clientId
 */
export function resetClientId(): void {
  const STORAGE_KEY = 'client_id'
  localStorage.removeItem(STORAGE_KEY)
}

/**
 * 获取 WebSocket URL，携带 clientId 参数
 * @param baseUrl WebSocket 服务器地址，默认从环境变量读取
 */
export function getWebSocketUrl(baseUrl?: string): string {
  const wsBaseUrl = baseUrl || env.WS_BASE_URL
  const clientId = getOrCreateClientId()
  return `${wsBaseUrl}/ws?clientId=${clientId}`
}
