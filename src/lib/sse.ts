// server/web/src/lib/sse.ts
import { Logger } from './logger'

export interface SSEMessage {
  type: string
  data: any
  [key: string]: any
}

export interface SSECallbacks {
  onMessage?: (message: SSEMessage) => void
  onOpen?: () => void
  onError?: (error: string) => void
  onClose?: () => void
}

export class SSEClient {
  private eventSource: EventSource | null = null
  private callbacks: SSECallbacks
  private connected = false
  private url: string

  constructor(url: string, callbacks: SSECallbacks = {}) {
    this.url = url
    this.callbacks = callbacks
  }

  /**
   * 开始连接
   */
  connect(): void {
    this.disconnect()

    const es = new EventSource(this.url)
    this.eventSource = es

    es.onopen = () => {
      this.connected = true
      Logger.addLog('SSE 连接已建立', 'info')
      this.callbacks.onOpen?.()
    }

    es.onmessage = (event) => {
      try {
        const data: SSEMessage = JSON.parse(event.data)
        this.callbacks.onMessage?.(data)
      } catch (error) {
        const errorMessage =
          error instanceof Error ? error.message : 'Unknown error'
        Logger.addLog(`解析 SSE 数据失败: ${errorMessage}`, 'error')
        this.callbacks.onError?.(errorMessage)
      }
    }

    es.onerror = () => {
      this.connected = false
      Logger.addLog('SSE 连接错误', 'error')
      this.callbacks.onError?.('SSE 连接错误')
      es.close()
    }
  }

  /**
   * 断开连接
   */
  disconnect(): void {
    if (this.eventSource) {
      this.eventSource.close()
      this.eventSource = null
      this.connected = false
      this.callbacks.onClose?.()
    }
  }

  /**
   * 检查是否正在连接
   */
  isConnected(): boolean {
    return this.eventSource !== null && this.connected
  }

  /**
   * 获取连接状态
   */
  getConnectionStatus(): 'disconnected' | 'connecting' | 'connected' {
    if (!this.eventSource) return 'disconnected'
    if (!this.connected) return 'connecting'
    return 'connected'
  }

  /**
   * 更新 URL
   */
  updateUrl(newUrl: string): void {
    this.url = newUrl
  }
}
