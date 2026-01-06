// server/web/src/components/WorkflowManagement.tsx

import React, { useState } from 'react'
import { useWorkflow } from '@/hooks/useWorkflow'
import { WorkflowList } from './WorkflowList'
import WorkflowForm from './WorkflowForm'
import { WorkflowDetail } from './WorkflowDetail'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle
} from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Plus, Settings, List, Eye } from 'lucide-react'
import { Logger } from '@/lib/logger'

export default function WorkflowManagement() {
  const {
    workflows,
    currentWorkflow,
    isLoading,
    isSubmitting,
    error,
    pagination,
    loadWorkflows,
    getWorkflow,
    createWorkflow,
    updateWorkflow,
    deleteWorkflow,
    toggleWorkflowStatus,
    setCurrentWorkflow
  } = useWorkflow()

  const [activeTab, setActiveTab] = useState('list')
  const [showCreateForm, setShowCreateForm] = useState(false)
  const [editingWorkflow, setEditingWorkflow] = useState<any>(null)

  // 处理创建工作流
  const handleCreateWorkflow = async (data: any) => {
    try {
      const workflow = await createWorkflow(data)
      setShowCreateForm(false)
      setEditingWorkflow(null)
      if (workflow && workflow.id) {
        // 先设置当前工作流
        setCurrentWorkflow(workflow)
        // 使用 setTimeout 确保 state 更新后再切换 tab
        setTimeout(() => {
          setActiveTab('detail')
        }, 0)
        Logger.addLog('工作流创建成功，已跳转到详情', 'success')
      } else {
        Logger.addLog('工作流创建成功', 'success')
        setActiveTab('list')
      }
    } catch (error) {
      Logger.addLog(`创建工作流失败: ${error}`, 'error')
    }
  }

  // 处理更新工作流
  const handleUpdateWorkflow = async (workflowId: string, data: any) => {
    try {
      const workflow = await updateWorkflow(workflowId, data)
      setEditingWorkflow(null)
      if (workflow && workflow.id) {
        // 确保 currentWorkflow 已更新（hook 中已更新，但这里显式设置以确保）
        setCurrentWorkflow(workflow)
        // 使用 setTimeout 确保 state 更新后再切换 tab
        setTimeout(() => {
          setActiveTab('detail')
        }, 0)
        Logger.addLog('工作流更新成功，已跳转到详情', 'success')
      } else {
        Logger.addLog('工作流更新成功', 'success')
        setActiveTab('list')
      }
    } catch (error) {
      Logger.addLog(`更新工作流失败: ${error}`, 'error')
    }
  }

  // 处理删除工作流
  const handleDeleteWorkflow = async (workflowId: string) => {
    if (window.confirm('确定要删除这个工作流吗？')) {
      try {
        await deleteWorkflow(workflowId)
        Logger.addLog('工作流删除成功', 'success')
      } catch (error) {
        Logger.addLog(`删除工作流失败: ${error}`, 'error')
      }
    }
  }

  // 处理切换工作流状态
  const handleToggleStatus = async (workflowId: string, isActive: boolean) => {
    try {
      await toggleWorkflowStatus(workflowId, isActive)
      Logger.addLog(
        `工作流状态切换成功: ${isActive ? '激活' : '停用'}`,
        'success'
      )
    } catch (error) {
      Logger.addLog(`切换工作流状态失败: ${error}`, 'error')
    }
  }

  // 处理查看工作流详情
  const handleViewWorkflow = async (workflowId: string) => {
    try {
      await getWorkflow(workflowId)
      setActiveTab('detail')
    } catch (error) {
      Logger.addLog(`获取工作流详情失败: ${error}`, 'error')
    }
  }

  // 处理编辑工作流
  const handleEditWorkflow = (workflow: any) => {
    setEditingWorkflow(workflow)
    setActiveTab('form')
  }

  return (
    <div className="container mx-auto p-6">
      <div className="mb-6">
        <h1 className="mb-2 text-3xl font-bold">工作流管理</h1>
        <p className="text-gray-600">管理 ComfyUI 工作流模板和参数映射</p>
      </div>

      {error && (
        <Card className="mb-6 border-red-200 bg-red-50">
          <CardContent className="pt-6">
            <p className="text-red-600">{error}</p>
          </CardContent>
        </Card>
      )}

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="list" className="flex items-center gap-2">
            <List className="h-4 w-4" />
            工作流列表
          </TabsTrigger>
          <TabsTrigger value="form" className="flex items-center gap-2">
            <Plus className="h-4 w-4" />
            {editingWorkflow ? '编辑工作流' : '创建工作流'}
          </TabsTrigger>
          <TabsTrigger value="detail" className="flex items-center gap-2">
            <Eye className="h-4 w-4" />
            工作流详情
          </TabsTrigger>
          <TabsTrigger value="settings" className="flex items-center gap-2">
            <Settings className="h-4 w-4" />
            设置
          </TabsTrigger>
        </TabsList>

        <TabsContent value="list" className="mt-6">
          <WorkflowList
            workflows={workflows}
            isLoading={isLoading}
            pagination={pagination}
            onLoadWorkflows={loadWorkflows}
            onViewWorkflow={handleViewWorkflow}
            onEditWorkflow={handleEditWorkflow}
            onDeleteWorkflow={handleDeleteWorkflow}
            onToggleStatus={handleToggleStatus}
            onCreateNew={() => {
              setEditingWorkflow(null)
              setActiveTab('form')
            }}
          />
        </TabsContent>

        <TabsContent value="form" className="mt-6">
          <WorkflowForm
            workflow={editingWorkflow}
            onSubmit={
              editingWorkflow
                ? (data) =>
                    handleUpdateWorkflow(editingWorkflow.workflowId, data)
                : handleCreateWorkflow
            }
            isSubmitting={isSubmitting}
            onCancel={() => {
              setEditingWorkflow(null)
              setActiveTab('list')
            }}
          />
        </TabsContent>

        <TabsContent value="detail" className="mt-6">
          {currentWorkflow ? (
            <WorkflowDetail
              workflow={currentWorkflow}
              onEdit={() => handleEditWorkflow(currentWorkflow)}
              onBack={() => setActiveTab('list')}
            />
          ) : (
            <Card>
              <CardContent className="pt-6">
                <p className="text-center text-gray-500">
                  请选择一个工作流查看详情
                </p>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="settings" className="mt-6">
          <Card>
            <CardHeader>
              <CardTitle>工作流设置</CardTitle>
              <CardDescription>管理工作流相关配置</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div>
                  <h3 className="mb-2 font-medium">批量操作</h3>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      onClick={() => loadWorkflows(1, 10, true)}
                    >
                      只显示激活的工作流
                    </Button>
                    <Button
                      variant="outline"
                      onClick={() => loadWorkflows(1, 10, false)}
                    >
                      只显示停用的工作流
                    </Button>
                    <Button variant="outline" onClick={() => loadWorkflows()}>
                      显示所有工作流
                    </Button>
                  </div>
                </div>

                <div>
                  <h3 className="mb-2 font-medium">统计信息</h3>
                  <div className="grid grid-cols-3 gap-4 text-sm">
                    <div className="rounded bg-blue-50 p-3">
                      <div className="font-medium text-blue-900">总工作流</div>
                      <div className="text-blue-700">{pagination.total}</div>
                    </div>
                    <div className="rounded bg-green-50 p-3">
                      <div className="font-medium text-green-900">激活</div>
                      <div className="text-green-700">
                        {workflows.filter((w) => w.isActive).length}
                      </div>
                    </div>
                    <div className="rounded bg-gray-50 p-3">
                      <div className="font-medium text-gray-900">停用</div>
                      <div className="text-gray-700">
                        {workflows.filter((w) => !w.isActive).length}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
