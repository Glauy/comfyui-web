// web/src/components/AuditLogViewer.tsx
import React, { useEffect, useState, useRef } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { X, RefreshCw, Download } from 'lucide-react'
import { AuditService, AuditEvent } from '@/services/auditService'

interface AuditLogViewerProps {
  jobId?: string
  jobExecutionId?: string
  onClose?: () => void
}

export default function AuditLogViewer({
  jobId,
  jobExecutionId,
  onClose
}: AuditLogViewerProps) {
  const [logs, setLogs] = useState<AuditEvent[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const logContainerRef = useRef<HTMLDivElement>(null)

  const loadLogs = async () => {
    if (!jobId && !jobExecutionId) {
      setError('jobId 和 jobExecutionId 必须至少提供一个')
      return
    }

    setIsLoading(true)
    setError(null)

    try {
      const data = await AuditService.getAuditLogs({
        jobId,
        jobExecutionId,
        limit: 500
      })
      setLogs(data)
      // 自动滚动到底部
      setTimeout(() => {
        if (logContainerRef.current) {
          logContainerRef.current.scrollTop =
            logContainerRef.current.scrollHeight
        }
      }, 100)
    } catch (err) {
      setError(err instanceof Error ? err.message : '加载审计日志失败')
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    loadLogs()
  }, [jobId, jobExecutionId])

  const formatTimestamp = (timestamp: string) => {
    const date = new Date(timestamp)
    return date.toLocaleString('zh-CN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      fractionalSecondDigits: 3
    })
  }

  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case 'success':
        return 'text-green-400'
      case 'failed':
      case 'error':
        return 'text-red-400'
      case 'pending':
        return 'text-yellow-400'
      default:
        return 'text-blue-400'
    }
  }

  const getActionColor = (action: string) => {
    switch (action.toLowerCase()) {
      case 'create':
        return 'text-cyan-400'
      case 'update':
        return 'text-blue-400'
      case 'delete':
        return 'text-red-400'
      case 'success':
        return 'text-green-400'
      case 'failed':
        return 'text-red-400'
      default:
        return 'text-gray-400'
    }
  }

  const exportLogs = () => {
    const logText = logs
      .map((log) => {
        const timestamp = formatTimestamp(log.created_at)
        const status = log.status.toUpperCase().padEnd(8)
        const action = log.action.toUpperCase().padEnd(10)
        const message = log.message || ''
        const metadata = log.metadata
          ? JSON.stringify(log.metadata, null, 2)
          : ''
        return `[${timestamp}] [${status}] [${action}] ${message}${
          metadata ? `\n  Metadata: ${metadata}` : ''
        }`
      })
      .join('\n')

    const blob = new Blob([logText], { type: 'text/plain' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `audit-logs-${jobId || jobExecutionId}-${Date.now()}.txt`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }

  return (
    <Card className="fixed inset-4 z-50 flex flex-col bg-gray-900 text-white shadow-2xl">
      <CardHeader className="flex flex-row items-center justify-between border-b border-gray-700 pb-4">
        <CardTitle className="text-xl font-bold">
          审计日志
          {(jobId || jobExecutionId) && (
            <span className="ml-2 text-sm font-normal text-gray-400">
              {jobId ? `Job: ${jobId}` : `Execution: ${jobExecutionId}`}
            </span>
          )}
        </CardTitle>
        <div className="flex gap-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={exportLogs}
            disabled={logs.length === 0}
            className="text-gray-300 hover:text-white"
          >
            <Download className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={loadLogs}
            disabled={isLoading}
            className="text-gray-300 hover:text-white"
          >
            <RefreshCw
              className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`}
            />
          </Button>
          {onClose && (
            <Button
              variant="ghost"
              size="sm"
              onClick={onClose}
              className="text-gray-300 hover:text-white"
            >
              <X className="h-4 w-4" />
            </Button>
          )}
        </div>
      </CardHeader>
      <CardContent className="flex-1 overflow-hidden p-0">
        {error && <div className="p-4 text-red-400">{error}</div>}
        <div
          ref={logContainerRef}
          className="h-full overflow-y-auto p-4 font-mono text-xs"
          style={{
            backgroundColor: '#1e1e1e',
            color: '#d4d4d4'
          }}
        >
          {isLoading && logs.length === 0 ? (
            <div className="text-gray-500">加载中...</div>
          ) : logs.length === 0 ? (
            <div className="text-gray-500">暂无日志</div>
          ) : (
            logs.map((log, index) => (
              <div
                key={log.id || index}
                className="mb-1 break-words whitespace-pre-wrap"
              >
                <span className="text-gray-500">
                  [{formatTimestamp(log.created_at)}]
                </span>
                <span className={`ml-2 ${getStatusColor(log.status)}`}>
                  [{log.status.toUpperCase().padEnd(8)}]
                </span>
                <span className={`ml-2 ${getActionColor(log.action)}`}>
                  [{log.action.toUpperCase().padEnd(10)}]
                </span>
                <span className="ml-2 text-cyan-300">[{log.event_type}]</span>
                {log.message && (
                  <span className="ml-2 text-white">{log.message}</span>
                )}
                {log.metadata && Object.keys(log.metadata).length > 0 && (
                  <div className="mt-1 ml-8 text-gray-400">
                    {JSON.stringify(log.metadata, null, 2)}
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </CardContent>
    </Card>
  )
}
