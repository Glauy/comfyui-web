// server/web/src/lib/logger.ts
import type { LogEntry } from '@/types/job'

export class Logger {
  private static logs: LogEntry[] = []
  private static maxLogs = 50

  static addLog(message: string, level: 'info' | 'success' | 'error' = 'info') {
    const timestamp = new Date().toLocaleTimeString()
    const newLog: LogEntry = { timestamp, level, message }

    this.logs = [...this.logs.slice(-(this.maxLogs - 1)), newLog]
    return newLog
  }

  static getLogs(): LogEntry[] {
    return [...this.logs]
  }

  static clearLogs() {
    this.logs = []
  }

  static getLogCount(): number {
    return this.logs.length
  }
}
