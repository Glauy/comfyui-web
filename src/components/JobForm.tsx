// server/web/src/components/JobForm.tsx
import React, { useEffect, useMemo, useState } from 'react'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle
} from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Select } from '@/components/ui/select'
import { Label } from '@/components/ui/label'
import { Workflow, WorkflowService } from '@/services/workflowService'
import { FileUploadService } from '@/services/fileUploadService'
import { Play, Zap, Upload, X, Loader2 } from 'lucide-react'

interface JobFormProps {
  onSubmit: (data: {
    jobName: string
    workflowId: string
    parameters: string
  }) => void
  isSubmitting: boolean
}

interface ParameterMapping {
  mappings: Array<{
    inputParam: string
    targetNodeId: string
    targetParam: string
    type: string
    inputType?: 'text' | 'number' | 'file' | 'textarea' | 'select' | 'checkbox'
    required?: boolean
    defaultValue?: any
  }>
  defaults?: Record<string, any>
}

export default function JobForm({ onSubmit, isSubmitting }: JobFormProps) {
  const [jobName, setJobName] = useState('')
  const [workflowId, setWorkflowId] = useState('')
  const [workflows, setWorkflows] = useState<Workflow[]>([])
  const [loadingWorkflows, setLoadingWorkflows] = useState(false)
  const [currentWorkflow, setCurrentWorkflow] = useState<Workflow | null>(null)
  const [formData, setFormData] = useState<Record<string, any>>({})
  const [fileUploads, setFileUploads] = useState<Record<string, File | null>>(
    {}
  )
  const [uploadingFiles, setUploadingFiles] = useState<Record<string, boolean>>(
    {}
  )

  useEffect(() => {
    let mounted = true
    setLoadingWorkflows(true)
    WorkflowService.getWorkflows({ isActive: true, limit: 100 })
      .then((res) => {
        if (!mounted) return
        setWorkflows(res.workflows || [])
        // 默认选中第一个
        if (res.workflows && res.workflows.length > 0) {
          const firstWorkflow = res.workflows[0]
          setWorkflowId(firstWorkflow.workflowId)
          loadWorkflowDetails(firstWorkflow.workflowId)
        }
      })
      .finally(() => setLoadingWorkflows(false))
    return () => {
      mounted = false
    }
  }, [])

  const loadWorkflowDetails = async (wfId: string) => {
    try {
      const workflow = await WorkflowService.getWorkflowById(wfId)
      setCurrentWorkflow(workflow)
      applyParameterTemplate(workflow)
    } catch (error) {
      console.error('加载工作流详情失败:', error)
    }
  }

  const applyParameterTemplate = (wf: Workflow) => {
    const mapping: ParameterMapping = (wf.parameterMapping ||
      {}) as ParameterMapping
    const mappings: any[] = mapping.mappings || []
    const defaults: Record<string, any> = mapping.defaults || {}

    const data: Record<string, any> = {}
    const files: Record<string, File | null> = {}

    // 使用映射中声明的 inputParam 生成模板
    mappings.forEach((m) => {
      const key = m.inputParam || ''
      if (!key) return

      // 文件类型需要特殊处理
      if (m.inputType === 'file') {
        files[key] = null
        data[key] = '' // 文件上传后会设置为文件名
      } else {
        if (defaults && Object.prototype.hasOwnProperty.call(defaults, key)) {
          data[key] = defaults[key]
        } else if (m.defaultValue !== undefined) {
          data[key] = m.defaultValue
        } else {
          switch (m.type) {
            case 'number':
              data[key] = 0
              break
            case 'boolean':
              data[key] = false
              break
            case 'array':
              data[key] = []
              break
            default:
              data[key] = ''
          }
        }
      }
    })

    setFormData(data)
    setFileUploads(files)
  }

  const handleWorkflowChange = (id: string) => {
    setWorkflowId(id)
    setFormData({})
    setFileUploads({})
    setCurrentWorkflow(null)
    if (id) {
      loadWorkflowDetails(id)
    }
  }

  const handleFileChange = async (paramKey: string, file: File | null) => {
    if (!file) {
      setFileUploads((prev) => ({ ...prev, [paramKey]: null }))
      setFormData((prev) => ({ ...prev, [paramKey]: '' }))
      setUploadingFiles((prev) => ({ ...prev, [paramKey]: false }))
      return
    }

    // 开始上传
    setUploadingFiles((prev) => ({ ...prev, [paramKey]: true }))
    setFileUploads((prev) => ({ ...prev, [paramKey]: file }))

    try {
      // 根据工作流的 provider 确定平台类型
      // 如果没有工作流信息，默认使用 comfyui
      const platform = (
        currentWorkflow?.provider || 'comfyui'
      ).toLowerCase() as 'comfyui' | 'runninghub'

      // 使用统一接口上传文件
      const fileName = await FileUploadService.uploadFile(file, platform)

      setFormData((prev) => ({ ...prev, [paramKey]: fileName }))
    } catch (error) {
      console.error('文件上传失败:', error)
      alert(
        `文件上传失败: ${error instanceof Error ? error.message : 'Unknown error'}`
      )
      setFileUploads((prev) => ({ ...prev, [paramKey]: null }))
      setFormData((prev) => ({ ...prev, [paramKey]: '' }))
    } finally {
      setUploadingFiles((prev) => ({ ...prev, [paramKey]: false }))
    }
  }

  const handleInputChange = (paramKey: string, value: any) => {
    setFormData((prev) => ({ ...prev, [paramKey]: value }))
  }

  const handleSubmit = () => {
    if (!jobName || !workflowId) {
      return
    }

    // 验证必填字段
    const mapping: ParameterMapping = (currentWorkflow?.parameterMapping ||
      {}) as ParameterMapping
    const mappings = mapping.mappings || []
    const missingRequired: string[] = []

    mappings.forEach((m) => {
      if (m.required && m.inputParam) {
        const value = formData[m.inputParam]
        if (value === undefined || value === null || value === '') {
          missingRequired.push(m.inputParam)
        }
      }
    })

    if (missingRequired.length > 0) {
      alert(`请填写必填字段: ${missingRequired.join(', ')}`)
      return
    }

    onSubmit({
      jobName,
      workflowId,
      parameters: JSON.stringify(formData)
    })
  }

  // 获取当前工作流的参数映射
  const parameterMappings = useMemo(() => {
    if (!currentWorkflow?.parameterMapping) return []
    const mapping: ParameterMapping =
      currentWorkflow.parameterMapping as ParameterMapping
    return mapping.mappings || []
  }, [currentWorkflow])

  // 渲染单个表单项
  const renderFormField = (mapping: any) => {
    const key = mapping.inputParam
    if (!key) return null

    const inputType = mapping.inputType || 'text'
    const value = formData[key]
    const isRequired = mapping.required || false

    switch (inputType) {
      case 'file':
        return (
          <div key={key}>
            <Label htmlFor={key}>
              {key} {isRequired && <span className="text-red-500">*</span>}
            </Label>
            <div className="mt-1 space-y-2">
              <div className="flex items-center gap-2">
                <Input
                  id={key}
                  type="file"
                  accept="image/*"
                  onChange={(e) => {
                    const file = e.target.files?.[0] || null
                    handleFileChange(key, file)
                  }}
                  className="flex-1"
                  disabled={uploadingFiles[key]}
                />
                {uploadingFiles[key] && (
                  <Loader2 className="h-4 w-4 animate-spin text-gray-500" />
                )}
              </div>
              {fileUploads[key] && !uploadingFiles[key] && (
                <div className="flex items-center justify-between rounded-md border bg-gray-50 p-2">
                  <div className="flex items-center gap-2">
                    <Upload className="h-4 w-4 text-gray-500" />
                    <span className="text-sm text-gray-700">
                      {fileUploads[key]?.name}
                    </span>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => handleFileChange(key, null)}
                    className="h-6 w-6 p-0"
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              )}
              {value && !uploadingFiles[key] && (
                <p className="text-xs text-green-600">✓ 已上传: {value}</p>
              )}
              {uploadingFiles[key] && (
                <p className="text-xs text-blue-600">上传中...</p>
              )}
            </div>
          </div>
        )

      case 'textarea':
        return (
          <div key={key}>
            <Label htmlFor={key}>
              {key} {isRequired && <span className="text-red-500">*</span>}
            </Label>
            <Textarea
              id={key}
              value={value || ''}
              onChange={(e) => handleInputChange(key, e.target.value)}
              placeholder={mapping.defaultValue || `请输入 ${key}`}
              rows={4}
            />
          </div>
        )

      case 'number':
        return (
          <div key={key}>
            <Label htmlFor={key}>
              {key} {isRequired && <span className="text-red-500">*</span>}
            </Label>
            <Input
              id={key}
              type="number"
              value={value || ''}
              onChange={(e) =>
                handleInputChange(
                  key,
                  e.target.value ? Number(e.target.value) : ''
                )
              }
              placeholder={mapping.defaultValue || `请输入 ${key}`}
            />
          </div>
        )

      case 'checkbox':
        return (
          <div key={key} className="flex items-center gap-2">
            <input
              id={key}
              type="checkbox"
              checked={value || false}
              onChange={(e) => handleInputChange(key, e.target.checked)}
              className="h-4 w-4"
            />
            <Label htmlFor={key}>
              {key} {isRequired && <span className="text-red-500">*</span>}
            </Label>
          </div>
        )

      case 'text':
      default:
        return (
          <div key={key}>
            <Label htmlFor={key}>
              {key} {isRequired && <span className="text-red-500">*</span>}
            </Label>
            <Input
              id={key}
              type="text"
              value={value || ''}
              onChange={(e) => handleInputChange(key, e.target.value)}
              placeholder={mapping.defaultValue || `请输入 ${key}`}
            />
          </div>
        )
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Zap className="h-5 w-5" />
          提交新任务
        </CardTitle>
        <CardDescription>填写任务信息并提交到 Job Service</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div>
          <Label htmlFor="jobName">任务名称 *</Label>
          <Input
            id="jobName"
            placeholder="输入任务名称"
            value={jobName}
            onChange={(e) => setJobName(e.target.value)}
          />
        </div>

        <div>
          <Label htmlFor="workflowId">工作流 *</Label>
          <Select
            id="workflowId"
            value={workflowId}
            onChange={(e) => handleWorkflowChange(e.target.value)}
            disabled={loadingWorkflows}
          >
            <option value="">
              {loadingWorkflows ? '加载中...' : '选择工作流'}
            </option>
            {workflows.map((wf) => (
              <option key={wf.workflowId} value={wf.workflowId}>
                {wf.name}
              </option>
            ))}
          </Select>
        </div>

        {/* 动态参数表单 */}
        {currentWorkflow && parameterMappings.length > 0 ? (
          <div className="space-y-4 rounded-lg border p-4">
            <div className="mb-2 flex items-center justify-between">
              <h3 className="text-sm font-medium">工作流参数</h3>
              <span className="text-xs text-gray-500">
                {currentWorkflow.name}
              </span>
            </div>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {parameterMappings.map((mapping) => renderFormField(mapping))}
            </div>
          </div>
        ) : currentWorkflow && parameterMappings.length === 0 ? (
          <div className="rounded-lg border border-yellow-200 bg-yellow-50 p-4">
            <p className="text-sm text-yellow-800">
              当前工作流没有配置参数映射，将使用默认参数
            </p>
          </div>
        ) : null}

        {/* 如果没有参数映射，显示 JSON 编辑器作为后备 */}
        {currentWorkflow && parameterMappings.length === 0 && (
          <div>
            <Label htmlFor="parameters">参数配置 (JSON) *</Label>
            <Textarea
              id="parameters"
              placeholder='{"prompt": "a beautiful landscape", "steps": 20}'
              value={JSON.stringify(formData, null, 2)}
              onChange={(e) => {
                try {
                  const parsed = JSON.parse(e.target.value)
                  setFormData(parsed)
                } catch {
                  // 无效 JSON，保持原样
                }
              }}
              rows={6}
            />
          </div>
        )}

        <Button
          onClick={handleSubmit}
          disabled={
            isSubmitting ||
            !jobName ||
            !workflowId ||
            (parameterMappings.length > 0 && Object.keys(formData).length === 0)
          }
          className="w-full"
        >
          <Play className="mr-2 h-4 w-4" />
          {isSubmitting ? '提交中...' : '提交任务'}
        </Button>
      </CardContent>
    </Card>
  )
}
