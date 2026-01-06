// web/src/services/queueService.ts
import { ApiService } from '@/lib/api'

export interface QueueStatus {
  isRunning: boolean
  pendingQueueSize: number
  processingQueueSize: number
  maxConcurrentJobs: number
  currentJobCount: number
  utilizationRate: number
  lastPollTime?: string
  lastRecoveryTime?: string
}

export interface QueueMetrics {
  status: QueueStatus
  health: 'healthy' | 'warning' | 'critical'
  healthMessage: string
  recommendations: string[]
}

export class QueueService {
  /**
   * 获取队列状态
   */
  static async getQueueStatus(): Promise<QueueStatus> {
    const response = await ApiService.get<QueueStatus>(
      '/api/admin/queue/status'
    )
    return response.data
  }

  /**
   * 获取队列指标
   */
  static async getQueueMetrics(): Promise<QueueMetrics> {
    const response = await ApiService.get<QueueMetrics>(
      '/api/admin/queue/metrics'
    )
    return response.data
  }
}
