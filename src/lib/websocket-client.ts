// server/web/src/lib/websocket-client.ts

export interface WebSocketClientOptions {
  url: string
  onOpen?: () => void
  onMessage?: (data: any) => void
  onError?: (error: Event) => void
  onClose?: () => void
  autoReconnect?: boolean
  reconnectInterval?: number
}

export class WebSocketClient {
  private ws: WebSocket | null = null
  private options: WebSocketClientOptions
  private reconnectAttempts = 0
  private maxReconnectAttempts = 10
  private reconnectTimer: NodeJS.Timeout | null = null
  private isManuallyClosed = false

  constructor(options: WebSocketClientOptions) {
    this.options = {
      reconnectInterval: 3000,
      ...options
    }
  }

  public connect(): WebSocket {
    if (
      this.ws &&
      (this.ws.readyState === WebSocket.OPEN ||
        this.ws.readyState === WebSocket.CONNECTING)
    ) {
      console.warn(
        'WebSocketClient',
        `Already connected or connecting to ${this.options.url}`
      )
      return this.ws
    }

    this.isManuallyClosed = false
    console.log(
      'WebSocketClient',
      `🔗 Connecting to WebSocket: ${this.options.url}`
    )
    this.ws = new WebSocket(this.options.url)

    this.ws.onopen = () => {
      console.log(
        'WebSocketClient',
        `✅ WebSocket connected to ${this.options.url}`
      )
      this.reconnectAttempts = 0
      this.options.onOpen?.()
    }

    this.ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data)
        this.options.onMessage?.(data)
      } catch (error) {
        console.error('WebSocketClient', 'Failed to parse message:', error)
      }
    }

    this.ws.onerror = (event) => {
      console.error(
        'WebSocketClient',
        `❌ WebSocket error on ${this.options.url}:`,
        event
      )
      this.options.onError?.(event)
    }

    this.ws.onclose = (event) => {
      console.warn(
        'WebSocketClient',
        `🔌 WebSocket closed from ${this.options.url}. Code: ${event.code}, Reason: ${event.reason}`
      )
      this.options.onClose?.()

      if (this.options.autoReconnect && !this.isManuallyClosed) {
        if (this.reconnectAttempts < this.maxReconnectAttempts) {
          this.reconnectAttempts++
          console.log(
            'WebSocketClient',
            `🔄 Attempting to reconnect in ${this.options.reconnectInterval! / 1000}s (Attempt ${this.reconnectAttempts}/${this.maxReconnectAttempts})`
          )
          this.reconnectTimer = setTimeout(() => {
            this.connect()
          }, this.options.reconnectInterval)
        } else {
          console.error(
            'WebSocketClient',
            `❌ Max reconnect attempts reached for ${this.options.url}. Giving up.`
          )
        }
      }
    }
    return this.ws
  }

  public close() {
    this.isManuallyClosed = true
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer)
      this.reconnectTimer = null
    }
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      console.log(
        'WebSocketClient',
        `🔌 Manually closing WebSocket to ${this.options.url}`
      )
      this.ws.close()
    } else if (this.ws) {
      console.log(
        'WebSocketClient',
        `WebSocket to ${this.options.url} is not open, current state: ${this.ws.readyState}`
      )
      this.ws = null
    }
  }

  public send(data: any) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(data))
    } else {
      console.warn(
        'WebSocketClient',
        `⚠️ WebSocket to ${this.options.url} is not open. Cannot send data.`
      )
    }
  }

  public getReadyState(): number | undefined {
    return this.ws?.readyState
  }

  public isConnected(): boolean {
    return this.ws?.readyState === WebSocket.OPEN
  }
}
