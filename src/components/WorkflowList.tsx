// server/web/src/components/WorkflowList.tsx

import React from 'react'
import { Workflow } from '@/services/workflowService'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle
} from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Eye,
  Edit,
  Trash2,
  Play,
  Pause,
  Plus,
  Calendar,
  Code,
  Settings
} from 'lucide-react'

interface WorkflowListProps {
  workflows: Workflow[]
  isLoading: boolean
  pagination: {
    page: number
    limit: number
    total: number
    pages: number
  }
  onLoadWorkflows: (page: number, limit?: number, isActive?: boolean) => void
  onViewWorkflow: (workflowId: string) => void
  onEditWorkflow: (workflow: Workflow) => void
  onDeleteWorkflow: (workflowId: string) => void
  onToggleStatus: (workflowId: string, isActive: boolean) => void
  onCreateNew: () => void
}

export function WorkflowList({
  workflows,
  isLoading,
  pagination,
  onLoadWorkflows,
  onViewWorkflow,
  onEditWorkflow,
  onDeleteWorkflow,
  onToggleStatus,
  onCreateNew
}: WorkflowListProps) {
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('zh-CN', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  const getStatusBadge = (isActive: boolean) => {
    return (
      <Badge variant={isActive ? 'default' : 'secondary'}>
        {isActive ? '激活' : '停用'}
      </Badge>
    )
  }

  if (isLoading) {
    return (
      <div className="space-y-4">
        {Array.from({ length: 3 }).map((_, i) => (
          <Card key={i}>
            <CardHeader>
              <Skeleton className="h-6 w-1/3" />
              <Skeleton className="h-4 w-1/2" />
            </CardHeader>
            <CardContent>
              <div className="flex gap-2">
                <Skeleton className="h-8 w-16" />
                <Skeleton className="h-8 w-16" />
                <Skeleton className="h-8 w-16" />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* 操作栏 */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <h2 className="text-xl font-semibold">工作流列表</h2>
          <Badge variant="outline">共 {pagination.total} 个工作流</Badge>
        </div>
        <Button onClick={onCreateNew} className="flex items-center gap-2">
          <Plus className="h-4 w-4" />
          创建工作流
        </Button>
      </div>

      {/* 工作流列表 */}
      {workflows.length === 0 ? (
        <Card>
          <CardContent className="pt-6">
            <div className="py-8 text-center">
              <Code className="mx-auto mb-4 h-12 w-12 text-gray-400" />
              <h3 className="mb-2 text-lg font-medium text-gray-900">
                暂无工作流
              </h3>
              <p className="mb-4 text-gray-500">
                开始创建你的第一个 ComfyUI 工作流模板
              </p>
              <Button onClick={onCreateNew}>
                <Plus className="mr-2 h-4 w-4" />
                创建工作流
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4">
          {workflows.map((workflow, index) => (
            <Card
              key={workflow.workflowId || `workflow-${index}`}
              className="transition-shadow hover:shadow-md"
            >
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <CardTitle className="flex items-center gap-2 text-lg">
                      {workflow.name}
                      {getStatusBadge(workflow.isActive)}
                    </CardTitle>
                    <CardDescription className="mt-1">
                      {workflow.description || '暂无描述'}
                    </CardDescription>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => onViewWorkflow(workflow.workflowId)}
                    >
                      <Eye className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => onEditWorkflow(workflow)}
                    >
                      <Edit className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() =>
                        onToggleStatus(workflow.workflowId, !workflow.isActive)
                      }
                    >
                      {workflow.isActive ? (
                        <Pause className="h-4 w-4" />
                      ) : (
                        <Play className="h-4 w-4" />
                      )}
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => onDeleteWorkflow(workflow.workflowId)}
                      className="text-red-600 hover:text-red-700"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="pt-0">
                <div className="grid grid-cols-2 gap-4 text-sm md:grid-cols-4">
                  <div className="flex items-center gap-2">
                    <Code className="h-4 w-4 text-gray-400" />
                    <span className="text-gray-600">ID:</span>
                    <span className="font-mono text-xs">
                      {workflow.workflowId}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Settings className="h-4 w-4 text-gray-400" />
                    <span className="text-gray-600">版本:</span>
                    <span>{workflow.version}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Calendar className="h-4 w-4 text-gray-400" />
                    <span className="text-gray-600">创建:</span>
                    <span>{formatDate(workflow.createdAt)}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Calendar className="h-4 w-4 text-gray-400" />
                    <span className="text-gray-600">更新:</span>
                    <span>{formatDate(workflow.updatedAt)}</span>
                  </div>
                </div>

                {/* Provider 信息 */}
                {workflow.provider && (
                  <div className="mt-3 border-t pt-3">
                    <div className="flex items-center gap-2 text-sm">
                      <Settings className="h-4 w-4 text-gray-400" />
                      <span className="text-gray-600">第三方平台:</span>
                      <Badge variant="outline" className="text-xs">
                        {workflow.provider}
                      </Badge>
                      {workflow.providerWorkflowId && (
                        <>
                          <span className="text-gray-400">|</span>
                          <span className="text-gray-600">Provider ID:</span>
                          <span className="font-mono text-xs">
                            {workflow.providerWorkflowId}
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* 分页 */}
      {pagination.pages > 1 && (
        <div className="flex items-center justify-center gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={pagination.page === 1}
            onClick={() => onLoadWorkflows(pagination.page - 1)}
          >
            上一页
          </Button>
          <span className="text-sm text-gray-600">
            第 {pagination.page} 页，共 {pagination.pages} 页
          </span>
          <Button
            variant="outline"
            size="sm"
            disabled={pagination.page === pagination.pages}
            onClick={() => onLoadWorkflows(pagination.page + 1)}
          >
            下一页
          </Button>
        </div>
      )}
    </div>
  )
}
