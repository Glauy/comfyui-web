/**
 * 应用配置
 *
 * 配置优先级（从高到低）：
 * 1. 运行时配置（public/config.js）- 部署后可修改
 * 2. 环境变量（.env 文件）- 构建时配置
 * 3. 默认值 - 硬编码的后备值
 */

// 声明全局配置类型
declare global {
  interface Window {
    __APP_CONFIG__?: {
      apiBaseUrl?: string
      wsBaseUrl?: string
      enableDebug?: boolean
      maxRetries?: number
      reconnectInterval?: number
      defaultUserId?: string
    }
  }
}

// 获取运行时配置
const runtimeConfig = window.__APP_CONFIG__ || {}

export const env = {
  // API 服务器地址（HTTP）
  // 优先级: 运行时配置 > 环境变量 > 默认值(自动推导)
  // 注意：空字符串表示使用相对路径（同源）
  API_BASE_URL: (() => {
    // 优先使用运行时配置（即使它是空字符串）
    if (runtimeConfig.apiBaseUrl !== undefined) {
      return runtimeConfig.apiBaseUrl
    }
    // 其次使用环境变量
    if (import.meta.env.VITE_API_BASE_URL) {
      return import.meta.env.VITE_API_BASE_URL
    }
    // 默认返回空字符串（表示使用相对路径）
    return ''
  })(),

  // WebSocket 服务器地址
  // 注意：空字符串表示使用当前域名的 WebSocket（同源）
  WS_BASE_URL: (() => {
    // 优先使用运行时配置（即使它是空字符串）
    if (runtimeConfig.wsBaseUrl !== undefined) {
      // 如果为空字符串，自动推导为当前域名的 WebSocket
      if (runtimeConfig.wsBaseUrl === '' && typeof window !== 'undefined') {
        return `${window.location.protocol === 'https:' ? 'wss:' : 'ws:'}//${window.location.host}`
      }
      return runtimeConfig.wsBaseUrl
    }
    // 其次使用环境变量
    if (import.meta.env.VITE_WS_BASE_URL) {
      return import.meta.env.VITE_WS_BASE_URL
    }
    // 默认：自动推导为当前域名的 WebSocket
    if (typeof window !== 'undefined') {
      return `${window.location.protocol === 'https:' ? 'wss:' : 'ws:'}//${window.location.host}`
    }
    // SSR 环境的后备值
    return 'ws://localhost:8056'
  })(),

  // 是否开启调试模式
  DEBUG:
    runtimeConfig.enableDebug !== undefined
      ? runtimeConfig.enableDebug
      : import.meta.env.DEV || false,

  // 最大重试次数
  MAX_RETRIES: runtimeConfig.maxRetries || 3,

  // 重连间隔（毫秒）
  RECONNECT_INTERVAL: runtimeConfig.reconnectInterval || 3000,

  // 默认用户ID（前端作为管理端的虚拟用户）
  USER_ID:
    runtimeConfig.defaultUserId ||
    (import.meta.env.VITE_DEFAULT_USER_ID as string) ||
    'web-admin',

  // 环境类型
  MODE: import.meta.env.MODE || 'development',

  // 是否是生产环境
  IS_PROD: import.meta.env.PROD || false
} as const

// 打印配置（仅开发环境）
if (env.DEBUG || env.MODE === 'development') {
  console.log('🔧 App Configuration:')
  console.log(
    '  Source: ',
    runtimeConfig.apiBaseUrl !== undefined
      ? 'Runtime config.js'
      : 'Environment variables / Default'
  )
  console.log(
    '  API URL:',
    env.API_BASE_URL || '(使用相对路径，通过 Vite 代理)'
  )
  console.log('  WS URL:', env.WS_BASE_URL)
  console.log('  Mode:', env.MODE)
  console.log('  Debug:', env.DEBUG)
  if (env.MODE === 'development' && !env.API_BASE_URL) {
    console.log(
      '  💡 开发环境提示: API 请求将通过 Vite 代理转发到 http://localhost:8056'
    )
    console.log('  💡 请确保后端服务运行在 http://localhost:8056')
  }
}
