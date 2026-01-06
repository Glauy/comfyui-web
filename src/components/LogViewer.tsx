// server/web/src/components/LogViewer.tsx
import React from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { List } from 'lucide-react'

interface LogEntry {
  timestamp: string
  level: string
  message: string
}

interface LogViewerProps {
  logs: LogEntry[]
}

export default function LogViewer({ logs }: LogViewerProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <List className="h-5 w-5" />
          实时日志
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="h-64 overflow-y-auto rounded-lg bg-gray-900 p-4 font-mono text-xs text-green-400">
          {logs.map((log, index) => (
            <div key={index} className="mb-1">
              <span className="text-gray-500">[{log.timestamp}]</span>
              <span
                className={`ml-2 ${
                  log.level === 'error'
                    ? 'text-red-400'
                    : log.level === 'success'
                      ? 'text-green-400'
                      : 'text-blue-400'
                }`}
              >
                [{log.level.toUpperCase()}]
              </span>
              <span className="ml-2">{log.message}</span>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}
