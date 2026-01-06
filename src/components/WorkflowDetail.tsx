// server/web/src/components/WorkflowDetail.tsx

import React, { useState } from 'react'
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  ArrowLeft,
  Edit,
  Code,
  Settings,
  Calendar,
  Copy,
  Eye,
  EyeOff
} from 'lucide-react'

interface WorkflowDetailProps {
  workflow: Workflow
  onEdit: () => void
  onBack: () => void
}

export function WorkflowDetail({
  workflow,
  onEdit,
  onBack
}: WorkflowDetailProps) {
  const [activeTab, setActiveTab] = useState('overview')
  const [showFullDefinition, setShowFullDefinition] = useState(false)

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('zh-CN', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text)
    // 这里可以添加一个 toast 提示
  }

  const getNodeCount = () => {
    if (!workflow.definition || typeof workflow.definition !== 'object') {
      return 0
    }
    return Object.keys(workflow.definition).length
  }

  const getMappingCount = () => {
    return workflow.parameterMapping?.mappings?.length || 0
  }

  return (
    <div className="mx-auto max-w-6xl">
      {/* 头部信息 */}
      <div className="mb-6">
        <div className="mb-4 flex items-center gap-4">
          <Button variant="outline" onClick={onBack}>
            <ArrowLeft className="mr-2 h-4 w-4" />
            返回列表
          </Button>
          <Button onClick={onEdit}>
            <Edit className="mr-2 h-4 w-4" />
            编辑工作流
          </Button>
        </div>

        <div className="flex items-start justify-between">
          <div>
            <h1 className="mb-2 text-3xl font-bold">{workflow.name}</h1>
            <p className="mb-4 text-gray-600">
              {workflow.description || '暂无描述'}
            </p>
            <div className="flex items-center gap-4">
              <Badge variant={workflow.isActive ? 'default' : 'secondary'}>
                {workflow.isActive ? '激活' : '停用'}
              </Badge>
              <Badge variant="outline">版本 {workflow.version}</Badge>
              <Badge variant="outline">ID: {workflow.workflowId}</Badge>
              {workflow.provider && (
                <Badge variant="outline">提供者: {workflow.provider}</Badge>
              )}
            </div>
          </div>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="overview">概览</TabsTrigger>
          <TabsTrigger value="definition">工作流定义</TabsTrigger>
          <TabsTrigger value="mapping">参数映射</TabsTrigger>
          <TabsTrigger value="info">详细信息</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="mt-6">
          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {/* 统计信息 */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Code className="h-5 w-5" />
                  工作流统计
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex justify-between">
                    <span className="text-gray-600">节点数量</span>
                    <Badge variant="outline">{getNodeCount()}</Badge>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">参数映射</span>
                    <Badge variant="outline">{getMappingCount()}</Badge>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">状态</span>
                    <Badge
                      variant={workflow.isActive ? 'default' : 'secondary'}
                    >
                      {workflow.isActive ? '激活' : '停用'}
                    </Badge>
                  </div>
                  {workflow.provider && (
                    <div className="flex justify-between">
                      <span className="text-gray-600">提供者</span>
                      <Badge variant="outline">{workflow.provider}</Badge>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* 节点类型 */}
            <Card>
              <CardHeader>
                <CardTitle>节点类型</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {Object.values(workflow.definition).map(
                    (node: any, index) => (
                      <div
                        key={index}
                        className="flex items-center justify-between"
                      >
                        <span className="text-sm">{node.class_type}</span>
                        <Badge variant="outline" className="text-xs">
                          {Object.keys(workflow.definition).find(
                            (key) => workflow.definition[key] === node
                          )}
                        </Badge>
                      </div>
                    )
                  )}
                </div>
              </CardContent>
            </Card>

            {/* 参数映射概览 */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Settings className="h-5 w-5" />
                  参数映射
                </CardTitle>
              </CardHeader>
              <CardContent>
                {workflow.parameterMapping?.mappings?.length > 0 ? (
                  <div className="space-y-2">
                    {workflow.parameterMapping?.mappings
                      .slice(0, 5)
                      .map((mapping: any, index: number) => (
                        <div key={index} className="text-sm">
                          <span className="font-medium">
                            {mapping.inputParam}
                          </span>
                          <span className="mx-1 text-gray-400">→</span>
                          <span className="text-gray-600">
                            {mapping.targetNodeId}.{mapping.targetParam}
                          </span>
                          <Badge variant="outline" className="ml-2 text-xs">
                            {mapping.type}
                          </Badge>
                        </div>
                      ))}
                    {workflow.parameterMapping?.mappings.length > 5 && (
                      <p className="text-xs text-gray-500">
                        还有 {workflow.parameterMapping?.mappings?.length - 5}{' '}
                        个映射...
                      </p>
                    )}
                  </div>
                ) : (
                  <p className="text-sm text-gray-500">暂无参数映射</p>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="definition" className="mt-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Code className="h-5 w-5" />
                  工作流定义
                </div>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setShowFullDefinition(!showFullDefinition)}
                  >
                    {showFullDefinition ? (
                      <EyeOff className="mr-2 h-4 w-4" />
                    ) : (
                      <Eye className="mr-2 h-4 w-4" />
                    )}
                    {showFullDefinition ? '折叠' : '展开'}
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      copyToClipboard(
                        JSON.stringify(workflow.definition, null, 2)
                      )
                    }
                  >
                    <Copy className="mr-2 h-4 w-4" />
                    复制
                  </Button>
                </div>
              </CardTitle>
              <CardDescription>ComfyUI 工作流的完整 JSON 定义</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="overflow-auto rounded-lg bg-gray-50 p-4">
                <pre className="font-mono text-sm whitespace-pre-wrap">
                  {showFullDefinition
                    ? JSON.stringify(workflow.definition, null, 2)
                    : JSON.stringify(workflow.definition, null, 2).substring(
                        0,
                        500
                      ) + '...'}
                </pre>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="mapping" className="mt-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Settings className="h-5 w-5" />
                参数映射配置
              </CardTitle>
              <CardDescription>
                简化参数到 ComfyUI 节点参数的映射规则
              </CardDescription>
            </CardHeader>
            <CardContent>
              {workflow.parameterMapping?.mappings?.length > 0 ? (
                <div className="space-y-4">
                  {workflow.parameterMapping?.mappings.map(
                    (mapping: any, index: number) => (
                      <div key={index} className="rounded-lg border p-4">
                        <div className="mb-3 flex items-center justify-between">
                          <Badge variant="outline">映射 {index + 1}</Badge>
                          <div className="flex gap-2">
                            <Badge variant="secondary">{mapping.type}</Badge>
                            {mapping.required && (
                              <Badge variant="destructive">必需</Badge>
                            )}
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-4 text-sm md:grid-cols-4">
                          <div>
                            <span className="text-gray-600">输入参数:</span>
                            <p className="font-medium">{mapping.inputParam}</p>
                          </div>
                          <div>
                            <span className="text-gray-600">目标节点:</span>
                            <p className="font-medium">
                              {mapping.targetNodeId}
                            </p>
                          </div>
                          <div>
                            <span className="text-gray-600">目标参数:</span>
                            <p className="font-medium">{mapping.targetParam}</p>
                          </div>
                          <div>
                            <span className="text-gray-600">参数类型:</span>
                            <p className="font-medium">{mapping.type}</p>
                          </div>
                        </div>
                      </div>
                    )
                  )}
                </div>
              ) : (
                <div className="py-8 text-center text-gray-500">
                  <Settings className="mx-auto mb-4 h-12 w-12 opacity-50" />
                  <p>暂无参数映射配置</p>
                  <p className="text-sm">编辑工作流以添加参数映射</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="info" className="mt-6">
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Calendar className="h-5 w-5" />
                  时间信息
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div>
                    <span className="text-gray-600">创建时间:</span>
                    <p className="font-medium">
                      {formatDate(workflow.createdAt)}
                    </p>
                  </div>
                  <div>
                    <span className="text-gray-600">更新时间:</span>
                    <p className="font-medium">
                      {formatDate(workflow.updatedAt)}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>基本信息</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div>
                    <span className="text-gray-600">工作流 ID:</span>
                    <p className="font-mono text-sm">{workflow.workflowId}</p>
                  </div>
                  <div>
                    <span className="text-gray-600">版本:</span>
                    <p className="font-medium">{workflow.version}</p>
                  </div>
                  <div>
                    <span className="text-gray-600">状态:</span>
                    <Badge
                      variant={workflow.isActive ? 'default' : 'secondary'}
                    >
                      {workflow.isActive ? '激活' : '停用'}
                    </Badge>
                  </div>
                  {workflow.provider && (
                    <div>
                      <span className="text-gray-600">提供者:</span>
                      <Badge variant="outline" className="ml-2">
                        {workflow.provider}
                      </Badge>
                    </div>
                  )}
                  {workflow.providerWorkflowId && (
                    <div>
                      <span className="text-gray-600">提供者 ID:</span>
                      <p className="font-mono text-sm">
                        {workflow.providerWorkflowId}
                      </p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  )
}
