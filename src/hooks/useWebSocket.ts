// server/web/src/hooks/useWebSocket.ts

import { useEffect, useRef, useState, useCallback } from 'react'
import { WebSocketClient } from '@/lib/websocket-client'
import { getWebSocketUrl } from '@/lib/client-id'

/**
 * Server WebSocket 业务消息格式
 * 隐藏 ComfyUI 细节，提供业务层抽象
 */

// 客户端发送的消息
// 注意：subscribe/unsubscribe 消息已移除，服务器端会在创建 job 时自动订阅
export interface ClientWebSocketMessage {
  type: 'subscribe' | 'unsubscribe' | 'ping' // subscribe/unsubscribe 保留用于类型兼容，但不发送
  jobIds?: string[]
  timestamp?: string
}

// 服务器发送的消息
export interface ServerWebSocketMessage {
  type:
    | 'connected'
    | 'status' // Server 内部状态
    | 'execution_start' // 第三方平台开始执行
    | 'execution_success' // 第三方平台执行成功
    | 'execution_error' // 第三方平台执行失败
    | 'execution_interrupted' // 第三方平台执行中断
    | 'execution_cached' // 第三方平台使用缓存
    | 'progress' // 第三方平台执行进度
    | 'executed' // 第三方平台节点执行完成
    | 'executing' // 第三方平台节点执行中
    | 'b_preview' // 第三方平台二进制预览
    | 'pong'
    | 'error'
    | 'connection_status'
  jobId?: string
  jobExecutionId?: string
  data?: any
  timestamp: string
}

// 连接状态消息
export interface ConnectionMessage extends ServerWebSocketMessage {
  type: 'connected' | 'pong' | 'connection_status'
  data?: {
    clientId?: string
    serverTime?: string
    status?: string
    error?: string
  }
}

// 错误消息
export interface ErrorMessage extends ServerWebSocketMessage {
  type: 'error'
  data: {
    message: string
    code?: string
  }
}

export interface UseWebSocketOptions {
  url?: string // 可选，如果不提供则使用默认 URL
  autoConnect?: boolean
  autoReconnect?: boolean
  reconnectInterval?: number
}

export function useWebSocket(options: UseWebSocketOptions) {
  const [isConnected, setIsConnected] = useState(false)
  const [lastMessage, setLastMessage] = useState<ServerWebSocketMessage | null>(
    null
  )
  const [error, setError] = useState<string | null>(null)
  const [connectionStatus, setConnectionStatus] =
    useState<string>('disconnected')
  const wsClientRef = useRef<WebSocketClient | null>(null)
  const subscribedJobIdsRef = useRef<Set<string>>(new Set())

  const connect = useCallback(() => {
    if (wsClientRef.current?.isConnected()) {
      console.log('useWebSocket', 'Already connected')
      return
    }

    // 使用 clientId 管理器获取 WebSocket URL
    const wsUrl = options.url || getWebSocketUrl()
    console.log('useWebSocket', `Connecting to: ${wsUrl}`)

    wsClientRef.current = new WebSocketClient({
      url: wsUrl,
      autoReconnect: options.autoReconnect ?? true,
      reconnectInterval: options.reconnectInterval ?? 3000,
      onOpen: () => {
        setIsConnected(true)
        setError(null)
        console.log('useWebSocket', '✅ Connected to WebSocket')

        // 注意：服务器端会在创建 job 时自动订阅，不需要客户端发送订阅消息
        // 这里只保留本地订阅列表记录，用于后续可能的查询
      },
      onMessage: (message: ServerWebSocketMessage) => {
        setLastMessage(message)
        console.log('useWebSocket', '📨 Received message:', message)

        // 处理连接状态消息
        if (message.type === 'connection_status') {
          setConnectionStatus(message.data?.status || 'unknown')
        }
      },
      onError: (event) => {
        setError('WebSocket connection error')
        console.error('useWebSocket', '❌ WebSocket error:', event)
      },
      onClose: () => {
        setIsConnected(false)
        console.log('useWebSocket', '🔌 WebSocket disconnected')
      }
    })

    wsClientRef.current.connect()
  }, [options.url, options.autoReconnect, options.reconnectInterval])

  const disconnect = useCallback(() => {
    wsClientRef.current?.close()
    setIsConnected(false)
  }, [])

  const sendMessage = useCallback((message: any) => {
    if (wsClientRef.current?.isConnected()) {
      wsClientRef.current.send(message)
    } else {
      console.warn('useWebSocket', 'Cannot send message: not connected')
    }
  }, [])

  const subscribeToJobs = useCallback((jobIds: string[]) => {
    // 注意：服务器端会在创建 job 时自动订阅，客户端不需要发送订阅消息
    // 这里只保留本地订阅列表记录，用于日志和调试
    jobIds.forEach((jobId) => subscribedJobIdsRef.current.add(jobId))

    console.log(
      'useWebSocket',
      `📝 记录本地订阅列表: ${jobIds.join(', ')} (服务器端已自动订阅)`
    )
  }, [])

  const unsubscribeFromJobs = useCallback((jobIds: string[]) => {
    // 注意：服务器端会自动管理订阅，客户端不需要发送取消订阅消息
    // 这里只从本地订阅列表移除，用于日志和调试
    jobIds.forEach((jobId) => subscribedJobIdsRef.current.delete(jobId))

    console.log('useWebSocket', `📝 从本地订阅列表移除: ${jobIds.join(', ')}`)
  }, [])

  const ping = useCallback(() => {
    sendMessage({ type: 'ping' })
  }, [sendMessage])

  // 自动连接
  useEffect(() => {
    if (options.autoConnect !== false) {
      connect()
    }

    return () => {
      disconnect()
    }
  }, [connect, disconnect, options.autoConnect])

  return {
    isConnected,
    lastMessage,
    error,
    connectionStatus,
    connect,
    disconnect,
    sendMessage,
    subscribeToJobs,
    unsubscribeFromJobs,
    ping
  }
}
