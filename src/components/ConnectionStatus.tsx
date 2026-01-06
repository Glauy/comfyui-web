// server/web/src/components/ConnectionStatus.tsx
import React, { useState, useEffect } from 'react'
import { Badge } from '@/components/ui/badge'
import {
  Wifi,
  WifiOff,
  Server,
  Zap,
  Database,
  HardDrive,
  Activity
} from 'lucide-react'
import { ApiService } from '@/lib/api'
import { useWebSocket } from '@/hooks/useWebSocket'

interface HealthResponse {
  status: 'healthy' | 'unhealthy' | 'error'
  timestamp: string
  service: string
  services: {
    server: {
      status: 'online' | 'offline'
      uptime: number
      memory: NodeJS.MemoryUsage
      version: string
    }
    database: {
      status: 'online' | 'offline'
      type: string
    }
    comfyui: {
      status: 'online' | 'offline'
      endpoint: string
      info?: any
    }
    minio: {
      status: 'online' | 'offline'
      endpoint: string
      bucket: string
    }
    redis: {
      status: 'online' | 'offline'
      endpoint: string
      db: string
    }
    platforms: {
      total: number
      connected: number
      hasConnection: boolean
      details: Array<{
        platformId: string
        type: string
        name: string
        connected: boolean
      }>
    }
  }
  error?: string
}

export default function ConnectionStatus() {
  const [isOnline, setIsOnline] = useState(navigator.onLine)
  const [healthStatus, setHealthStatus] = useState<HealthResponse | null>(null)
  const [isChecking, setIsChecking] = useState(true)

  // 监听 WebSocket 连接状态
  const { isConnected: wsConnected } = useWebSocket({
    autoConnect: true,
    autoReconnect: true
  })

  useEffect(() => {
    const checkHealth = async () => {
      if (!isOnline) return

      setIsChecking(true)
      try {
        const response = await ApiService.get<HealthResponse>('/api/health')
        setHealthStatus(response.data)
      } catch (error) {
        setHealthStatus(null)
      } finally {
        setIsChecking(false)
      }
    }

    checkHealth()
    const interval = setInterval(checkHealth, 30000) // 每30秒检查一次

    return () => clearInterval(interval)
  }, [isOnline])

  useEffect(() => {
    const handleOnline = () => setIsOnline(true)
    const handleOffline = () => setIsOnline(false)

    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)

    return () => {
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('offline', handleOffline)
    }
  }, [])

  const getOverallStatus = () => {
    if (!isOnline) return 'offline'
    if (isChecking) return 'checking'
    if (!healthStatus) return 'offline'
    return healthStatus.status === 'healthy' ? 'online' : 'offline'
  }

  const getStatusColor = () => {
    const status = getOverallStatus()
    if (status === 'offline') return 'destructive'
    if (status === 'online') return 'default'
    return 'secondary'
  }

  const getStatusText = () => {
    if (!isOnline) return '网络离线'
    if (isChecking) return '检查中...'
    if (!healthStatus) return '服务离线'
    if (healthStatus.status === 'healthy') return '服务正常'
    if (healthStatus.status === 'unhealthy') return '服务异常'
    return '服务错误'
  }

  const getStatusIcon = () => {
    if (!isOnline || getOverallStatus() === 'offline') {
      return <WifiOff className="h-3 w-3" />
    }
    return <Wifi className="h-3 w-3" />
  }

  return (
    <div className="flex items-center gap-2">
      {/* ===== 基础服务状态 ===== */}
      {/* WebSocket 连接状态 */}
      <Badge
        variant={wsConnected ? 'default' : 'destructive'}
        className="flex items-center gap-1"
      >
        {wsConnected ? (
          <Wifi className="h-3 w-3" />
        ) : (
          <WifiOff className="h-3 w-3" />
        )}
        WS
      </Badge>

      {/* 后端服务状态 */}
      <Badge
        variant={
          healthStatus?.services?.server?.status === 'online'
            ? 'default'
            : 'destructive'
        }
        className="flex items-center gap-1"
      >
        <Server className="h-3 w-3" />
        后端
      </Badge>

      {/* 数据库状态 */}
      <Badge
        variant={
          healthStatus?.services?.database?.status === 'online'
            ? 'default'
            : 'destructive'
        }
        className="flex items-center gap-1"
      >
        <Database className="h-3 w-3" />
        数据库
      </Badge>

      {/* MinIO 服务状态 */}
      <Badge
        variant={
          healthStatus?.services?.minio?.status === 'online'
            ? 'default'
            : 'destructive'
        }
        className="flex items-center gap-1"
      >
        <HardDrive className="h-3 w-3" />
        MinIO
      </Badge>

      {/* Redis 服务状态 */}
      <Badge
        variant={
          healthStatus?.services?.redis?.status === 'online'
            ? 'default'
            : 'destructive'
        }
        className="flex items-center gap-1"
      >
        <Activity className="h-3 w-3" />
        Redis
      </Badge>

      {/* ===== 分隔线 ===== */}
      {healthStatus?.services?.platforms &&
        healthStatus.services.platforms.total > 0 && (
          <div className="mx-1 h-4 w-px bg-gray-300" />
        )}

      {/* ===== 第三方平台状态（详细显示每个平台） ===== */}
      {healthStatus?.services?.platforms?.details?.map((platform) => (
        <Badge
          key={platform.platformId}
          variant={platform.connected ? 'default' : 'secondary'}
          className="flex items-center gap-1"
        >
          <Zap className="h-3 w-3" />
          {platform.name}
        </Badge>
      ))}
    </div>
  )
}
