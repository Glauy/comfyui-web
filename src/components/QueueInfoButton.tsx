// web/src/components/QueueInfoButton.tsx
import React, { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { X, Activity, RefreshCw } from 'lucide-react'
import { QueueService, QueueMetrics } from '@/services/queueService'

export default function QueueInfoButton() {
  const [isOpen, setIsOpen] = useState(false)
  const [metrics, setMetrics] = useState<QueueMetrics | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // 防止 body 滚动
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden'
    } else {
      document.body.style.overflow = ''
    }
    return () => {
      document.body.style.overflow = ''
    }
  }, [isOpen])

  const loadMetrics = async () => {
    setIsLoading(true)
    setError(null)
    try {
      const data = await QueueService.getQueueMetrics()
      setMetrics(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : '加载队列信息失败')
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    if (isOpen) {
      loadMetrics()
      // 每 5 秒自动刷新
      const interval = setInterval(loadMetrics, 5000)
      return () => clearInterval(interval)
    }
  }, [isOpen])

  const getHealthColor = (health: string) => {
    switch (health) {
      case 'healthy':
        return 'bg-green-500'
      case 'warning':
        return 'bg-yellow-500'
      case 'critical':
        return 'bg-red-500'
      default:
        return 'bg-gray-500'
    }
  }

  const getHealthTextColor = (health: string) => {
    switch (health) {
      case 'healthy':
        return 'text-green-600'
      case 'warning':
        return 'text-yellow-600'
      case 'critical':
        return 'text-red-600'
      default:
        return 'text-gray-600'
    }
  }

  return (
    <>
      {/* Fixed 按钮 */}
      <Button
        onClick={() => setIsOpen(true)}
        className="fixed top-4 right-4 z-40 flex items-center gap-2 shadow-lg"
        size="sm"
      >
        <Activity className="h-4 w-4" />
        队列信息
      </Button>

      {/* 队列信息弹窗 - 使用对话框模式，不占据主内容区域 */}
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0 }}
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setIsOpen(false)
            }
          }}
        >
          <Card
            className="w-full max-w-2xl bg-white shadow-xl"
            onClick={(e) => e.stopPropagation()}
            style={{ maxHeight: '90vh', overflow: 'auto' }}
          >
            <CardHeader className="flex flex-row items-center justify-between border-b pb-4">
              <CardTitle className="flex items-center gap-2">
                <Activity className="h-5 w-5" />
                队列信息
              </CardTitle>
              <div className="flex items-center gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={loadMetrics}
                  disabled={isLoading}
                >
                  <RefreshCw
                    className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`}
                  />
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setIsOpen(false)}
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            </CardHeader>
            <CardContent className="pt-6">
              {error && (
                <div className="mb-4 rounded bg-red-50 p-3 text-red-600">
                  {error}
                </div>
              )}
              {isLoading && !metrics ? (
                <div className="text-center text-gray-500">加载中...</div>
              ) : metrics ? (
                <div className="space-y-4">
                  {/* 健康状态 */}
                  <div className="flex items-center gap-2">
                    <span className="font-medium">健康状态:</span>
                    <Badge
                      className={`${getHealthColor(metrics.health)} text-white`}
                    >
                      {metrics.health}
                    </Badge>
                    <span className={getHealthTextColor(metrics.health)}>
                      {metrics.healthMessage}
                    </span>
                  </div>

                  {/* 队列状态 */}
                  <div className="grid grid-cols-2 gap-4">
                    <div className="rounded-lg border p-3">
                      <div className="text-sm text-gray-600">待处理队列</div>
                      <div className="text-2xl font-bold">
                        {metrics.status.pendingQueueSize}
                      </div>
                    </div>
                    <div className="rounded-lg border p-3">
                      <div className="text-sm text-gray-600">处理中队列</div>
                      <div className="text-2xl font-bold">
                        {metrics.status.processingQueueSize}
                      </div>
                    </div>
                    <div className="rounded-lg border p-3">
                      <div className="text-sm text-gray-600">当前执行数</div>
                      <div className="text-2xl font-bold">
                        {metrics.status.currentJobCount} /{' '}
                        {metrics.status.maxConcurrentJobs}
                      </div>
                    </div>
                    <div className="rounded-lg border p-3">
                      <div className="text-sm text-gray-600">资源利用率</div>
                      <div className="text-2xl font-bold">
                        {metrics.status.utilizationRate.toFixed(1)}%
                      </div>
                    </div>
                  </div>

                  {/* 运行状态 */}
                  <div className="flex items-center gap-2">
                    <span className="font-medium">运行状态:</span>
                    <Badge
                      variant={
                        metrics.status.isRunning ? 'default' : 'destructive'
                      }
                    >
                      {metrics.status.isRunning ? '运行中' : '已停止'}
                    </Badge>
                  </div>

                  {/* 优化建议 */}
                  {metrics.recommendations.length > 0 && (
                    <div>
                      <div className="mb-2 font-medium">优化建议:</div>
                      <ul className="list-inside list-disc space-y-1 text-sm text-gray-600">
                        {metrics.recommendations.map((rec, index) => (
                          <li key={index}>{rec}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              ) : null}
            </CardContent>
          </Card>
        </div>
      )}
    </>
  )
}
