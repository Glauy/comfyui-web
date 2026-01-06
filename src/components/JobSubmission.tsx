// server/web/src/components/JobSubmission.tsx
import React, { useState, useMemo, useEffect } from 'react'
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
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { Alert, AlertDescription } from '@/components/ui/alert'
import {
  Zap,
  Play,
  AlertCircle,
  RefreshCw,
  Upload,
  X,
  Loader2,
  Image as ImageIcon
} from 'lucide-react'
import { useWorkflow } from '@/hooks/useWorkflow'
import { WorkflowService } from '@/services/workflowService'
import { FileUploadService } from '@/services/fileUploadService'
import { buildImageUrl } from '@/lib/url'

interface JobSubmissionProps {
  onSubmit: (data: {
    jobName: string
    workflowId: string
    parameters: string
  }) => Promise<string>
  isSubmitting: boolean
  currentJobId?: string | null
  currentJobStatus?: string
}

/**
 * 判断任务状态是否为终态（可以提交新任务的状态）
 */
const isTerminalStatus = (status: string | undefined): boolean => {
  if (!status) return true // 没有状态，可以提交
  return status === 'COMPLETED' || status === 'FAILED' || status === 'CANCELED'
}

/**
 * 判断是否有正在进行的任务（非终态）
 */
const hasActiveJob = (
  jobId: string | null | undefined,
  jobStatus: string | undefined
): boolean => {
  return !!(jobId && jobStatus && !isTerminalStatus(jobStatus))
}

interface ParameterMappingOption {
  value: string // 提交给后端的值
  label: string // 显示标签
  imageUrl?: string // 图片URL（用于图片选择器）
  description?: string // 可选描述
}

interface ParameterMapping {
  mappings: Array<{
    inputParam: string
    targetNodeId: string
    targetParam: string
    type: string
    inputType?:
      | 'text'
      | 'number'
      | 'file'
      | 'image'
      | 'textarea'
      | 'select'
      | 'checkbox'
      | 'image-select'
    options?: ParameterMappingOption[] // 预设选项（用于 select、image-select 等）
    required?: boolean
    defaultValue?: any
  }>
  defaults?: Record<string, any>
}

export default function JobSubmission({
  onSubmit,
  isSubmitting,
  currentJobId,
  currentJobStatus
}: JobSubmissionProps) {
  const [formData, setFormData] = useState({
    jobName: '',
    workflowId: '',
    parameters: '{}'
  })
  const [parameterValues, setParameterValues] = useState<Record<string, any>>(
    {}
  )
  const [fileUploads, setFileUploads] = useState<Record<string, File | null>>(
    {}
  )
  const [uploadingFiles, setUploadingFiles] = useState<Record<string, boolean>>(
    {}
  )
  const [previewUrls, setPreviewUrls] = useState<Record<string, string>>({})
  const [currentWorkflow, setCurrentWorkflow] = useState<any>(null)

  const { workflows } = useWorkflow()

  // 统一计算是否禁用表单（提交中或有正在进行的任务）
  const isFormDisabled =
    isSubmitting || hasActiveJob(currentJobId, currentJobStatus)

  // 判断是否显示提交限制提示
  const showSubmissionAlert = hasActiveJob(currentJobId, currentJobStatus)

  // 获取参数映射
  const parameterMappings = useMemo(() => {
    if (!currentWorkflow?.parameterMapping) return []
    const mapping: ParameterMapping =
      currentWorkflow.parameterMapping as ParameterMapping
    return mapping.mappings || []
  }, [currentWorkflow])

  // 管理预览 URL：当文件变化时更新预览
  useEffect(() => {
    const newPreviewUrls: Record<string, string> = {}

    // 为所有有文件的字段创建预览 URL
    Object.keys(fileUploads).forEach((key) => {
      const file = fileUploads[key]
      if (file) {
        // 如果已经有预览 URL，先释放旧的
        if (previewUrls[key]) {
          URL.revokeObjectURL(previewUrls[key])
        }
        newPreviewUrls[key] = URL.createObjectURL(file)
      }
    })

    // 释放不再需要的预览 URL
    Object.keys(previewUrls).forEach((key) => {
      if (!fileUploads[key]) {
        URL.revokeObjectURL(previewUrls[key])
      }
    })

    setPreviewUrls(newPreviewUrls)

    // 清理函数：组件卸载时释放所有预览 URL
    return () => {
      Object.values(newPreviewUrls).forEach((url) => {
        URL.revokeObjectURL(url)
      })
    }
  }, [fileUploads])

  // 渲染文件上传组件（独占区域，支持图片预览）
  const renderFileUploadField = (mapping: any) => {
    const key = mapping.inputParam
    if (!key) return null

    const value = parameterValues[key]
    const isRequired = mapping.required || false
    const file = fileUploads[key]
    const isUploading = uploadingFiles[key]
    const previewUrl = previewUrls[key] || null

    return (
      <div key={key} className="space-y-3">
        <Label htmlFor={key} className="text-base font-medium">
          {key} {isRequired && <span className="text-red-500">*</span>}
        </Label>

        {/* 文件上传区域 */}
        <div className="relative rounded-lg border-2 border-dashed border-gray-300 bg-gray-50/50 p-6 transition-colors hover:border-gray-400 hover:bg-gray-100/50">
          {previewUrl ? (
            // 已选择文件，显示预览
            <div className="space-y-4">
              <div className="group relative">
                <img
                  src={previewUrl}
                  alt="预览"
                  className="mx-auto h-64 w-full rounded-lg object-contain"
                />
                <div className="absolute inset-0 flex items-center justify-center rounded-lg bg-black/50 opacity-0 transition-opacity group-hover:opacity-100">
                  <Button
                    type="button"
                    variant="destructive"
                    size="sm"
                    onClick={() => handleFileChange(key, null)}
                    disabled={isFormDisabled}
                    className="gap-2"
                  >
                    <X className="h-4 w-4" />
                    移除图片
                  </Button>
                </div>
              </div>
              <div className="flex items-center justify-between rounded-md bg-white p-3">
                <div className="flex items-center gap-2">
                  <ImageIcon className="h-5 w-5 text-gray-500" />
                  <span className="text-sm font-medium text-gray-700">
                    {file?.name}
                  </span>
                  {value && (
                    <span className="text-xs text-green-600">✓ 已上传</span>
                  )}
                </div>
                {isUploading && (
                  <div className="flex items-center gap-2">
                    <Loader2 className="h-4 w-4 animate-spin text-blue-500" />
                    <span className="text-xs text-blue-600">上传中...</span>
                  </div>
                )}
              </div>
            </div>
          ) : (
            // 未选择文件，显示上传区域
            <label
              htmlFor={key}
              className="flex cursor-pointer flex-col items-center justify-center py-8"
            >
              <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-gray-100 transition-colors hover:bg-gray-200">
                <Upload className="h-8 w-8 text-gray-400" />
              </div>
              <span className="mb-2 text-sm font-medium text-gray-700 hover:text-gray-900">
                点击选择图片或拖拽到此处
              </span>
              <p className="text-xs text-gray-500">
                支持 JPG、PNG、JPEG、WEBP 格式
              </p>
              <Input
                id={key}
                type="file"
                accept="image/*"
                onChange={(e) => {
                  const selectedFile = e.target.files?.[0] || null
                  handleFileChange(key, selectedFile)
                }}
                className="hidden"
                disabled={isFormDisabled || isUploading}
              />
            </label>
          )}
        </div>

        {/* 上传状态提示 */}
        {isUploading && (
          <div className="flex items-center gap-2 rounded-md bg-blue-50 p-3">
            <Loader2 className="h-4 w-4 animate-spin text-blue-500" />
            <span className="text-sm text-blue-700">正在上传图片...</span>
          </div>
        )}
      </div>
    )
  }

  // 渲染多行输入组件（独占区域）
  const renderTextareaField = (mapping: any) => {
    const key = mapping.inputParam
    if (!key) return null

    const value = parameterValues[key]
    const isRequired = mapping.required || false

    return (
      <div key={key} className="space-y-2">
        <Label htmlFor={key} className="text-base font-medium">
          {key} {isRequired && <span className="text-red-500">*</span>}
        </Label>
        <Textarea
          id={key}
          value={value || ''}
          onChange={(e) => handleParameterChange(key, e.target.value)}
          placeholder={mapping.defaultValue || `请输入 ${key}`}
          rows={6}
          className="font-mono text-sm"
          disabled={isFormDisabled}
        />
      </div>
    )
  }

  // 渲染普通表单项（用于 grid 布局）
  const renderFormField = (mapping: any) => {
    const key = mapping.inputParam
    if (!key) return null

    const inputType = mapping.inputType || 'text'
    const value = parameterValues[key]
    const isRequired = mapping.required || false

    switch (inputType) {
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
                handleParameterChange(
                  key,
                  e.target.value ? Number(e.target.value) : ''
                )
              }
              placeholder={mapping.defaultValue || `请输入 ${key}`}
              disabled={isFormDisabled}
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
              onChange={(e) => handleParameterChange(key, e.target.checked)}
              className="h-4 w-4"
              disabled={isFormDisabled}
            />
            <Label htmlFor={key}>
              {key} {isRequired && <span className="text-red-500">*</span>}
            </Label>
          </div>
        )

      case 'select':
        return (
          <div key={key}>
            <Label htmlFor={key}>
              {key} {isRequired && <span className="text-red-500">*</span>}
            </Label>
            <select
              id={key}
              value={value || ''}
              onChange={(e) => handleParameterChange(key, e.target.value)}
              className="border-input bg-background ring-offset-background placeholder:text-muted-foreground focus-visible:ring-ring flex h-10 w-full rounded-md border px-3 py-2 text-sm file:border-0 file:bg-transparent file:text-sm file:font-medium focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50"
              disabled={isFormDisabled}
            >
              <option value="">请选择...</option>
              {(mapping.options || []).map((option: ParameterMappingOption) => (
                <option key={option.value} value={option.value}>
                  {option.label || option.value}
                </option>
              ))}
            </select>
          </div>
        )

      case 'image-select':
        return (
          <div key={key} className="space-y-3">
            <Label htmlFor={key} className="text-base font-medium">
              选择图片对应的参考样式风格{' '}
              {isRequired && <span className="text-red-500">*</span>}
            </Label>
            <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
              {(mapping.options || []).map((option: ParameterMappingOption) => {
                const isSelected = value === option.value
                // 使用统一的图片URL处理工具
                const displayImageUrl = buildImageUrl(option.imageUrl)

                return (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => handleParameterChange(key, option.value)}
                    disabled={isFormDisabled}
                    className={`group relative overflow-hidden rounded-lg border-2 transition-all ${
                      isSelected
                        ? 'border-blue-500 ring-2 ring-blue-200'
                        : 'border-gray-200 hover:border-gray-300'
                    } ${isFormDisabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer'}`}
                  >
                    {displayImageUrl ? (
                      <div className="aspect-square w-full overflow-hidden bg-gray-100">
                        <img
                          src={displayImageUrl}
                          alt={option.label || option.value}
                          className="h-full w-full object-cover transition-transform group-hover:scale-105"
                          onError={(e) => {
                            console.error(
                              '图片加载失败:',
                              displayImageUrl,
                              '原始URL:',
                              option.imageUrl
                            )
                            // 隐藏图片，显示占位符
                            ;(e.target as HTMLImageElement).style.display =
                              'none'
                            const parent = (e.target as HTMLImageElement)
                              .parentElement
                            if (parent) {
                              parent.innerHTML = `<div class="flex aspect-square items-center justify-center bg-gray-100"><span class="text-xs text-gray-500">${option.label || option.value}</span></div>`
                            }
                          }}
                        />
                      </div>
                    ) : (
                      <div className="flex aspect-square items-center justify-center bg-gray-100">
                        <span className="text-xs text-gray-500">
                          {option.label || option.value}
                        </span>
                      </div>
                    )}
                    {isSelected && (
                      <div className="absolute top-1 right-1 rounded-full bg-blue-500 p-1">
                        <svg
                          className="h-3 w-3 text-white"
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M5 13l4 4L19 7"
                          />
                        </svg>
                      </div>
                    )}
                    {option.label && (
                      <div className="bg-white/90 p-2 text-center">
                        <p className="text-xs font-medium text-gray-900">
                          {option.label}
                        </p>
                        {option.description && (
                          <p className="mt-1 text-xs text-gray-500">
                            {option.description}
                          </p>
                        )}
                      </div>
                    )}
                  </button>
                )
              })}
            </div>
            {!mapping.options || mapping.options.length === 0 ? (
              <p className="text-sm text-gray-500">
                当前没有可用的选项，请联系管理员配置
              </p>
            ) : null}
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
              onChange={(e) => handleParameterChange(key, e.target.value)}
              placeholder={mapping.defaultValue || `请输入 ${key}`}
              disabled={isFormDisabled}
            />
          </div>
        )
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!formData.jobName.trim()) {
      alert('请输入任务名称')
      return
    }

    if (!formData.workflowId) {
      alert('请选择工作流')
      return
    }

    // 验证必填字段
    if (parameterMappings.length > 0) {
      const missingRequired: string[] = []
      parameterMappings.forEach((m) => {
        if (m.required && m.inputParam) {
          const value = parameterValues[m.inputParam]
          if (value === undefined || value === null || value === '') {
            missingRequired.push(m.inputParam)
          }
        }
      })

      if (missingRequired.length > 0) {
        alert(`请填写必填字段: ${missingRequired.join(', ')}`)
        return
      }
    }

    try {
      await onSubmit(formData)
      // 提交成功后清空表单
      setFormData({
        jobName: '',
        workflowId: '',
        parameters: '{}'
      })
      setParameterValues({})
      setFileUploads({})
      setCurrentWorkflow(null)
    } catch (error) {
      // 错误处理已在父组件中处理
    }
  }

  // 加载工作流详情
  useEffect(() => {
    if (formData.workflowId) {
      WorkflowService.getWorkflowById(formData.workflowId)
        .then((workflow) => {
          setCurrentWorkflow(workflow)
          applyParameterTemplate(workflow)
        })
        .catch((error) => {
          console.error('加载工作流详情失败:', error)
          setCurrentWorkflow(null)
        })
    } else {
      setCurrentWorkflow(null)
      setParameterValues({})
      setFileUploads({})
    }
  }, [formData.workflowId])

  // 应用参数模板
  const applyParameterTemplate = (workflow: any) => {
    const mapping: ParameterMapping = (workflow.parameterMapping ||
      {}) as ParameterMapping
    const mappings: any[] = mapping.mappings || []
    const defaults: Record<string, any> = mapping.defaults || {}

    const data: Record<string, any> = {}
    const files: Record<string, File | null> = {}

    mappings.forEach((m) => {
      const key = m.inputParam || ''
      if (!key) return

      if (m.inputType === 'file' || m.inputType === 'image') {
        files[key] = null
        data[key] = ''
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

    setParameterValues(data)
    setFileUploads(files)
    // 同步更新 formData.parameters
    setFormData((prev) => ({
      ...prev,
      parameters: JSON.stringify(data, null, 2)
    }))
  }

  // 处理工作流切换
  const handleWorkflowChange = (workflowId: string) => {
    setFormData((prev) => ({
      ...prev,
      workflowId
    }))
  }

  // 处理文件上传
  const handleFileChange = async (paramKey: string, file: File | null) => {
    if (!file) {
      setFileUploads((prev) => ({ ...prev, [paramKey]: null }))
      setParameterValues((prev) => {
        const updated = { ...prev, [paramKey]: '' }
        setFormData((formPrev) => ({
          ...formPrev,
          parameters: JSON.stringify(updated, null, 2)
        }))
        return updated
      })
      setUploadingFiles((prev) => ({ ...prev, [paramKey]: false }))
      return
    }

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
      setParameterValues((prev) => {
        const updated = { ...prev, [paramKey]: fileName }
        setFormData((formPrev) => ({
          ...formPrev,
          parameters: JSON.stringify(updated, null, 2)
        }))
        return updated
      })
    } catch (error) {
      console.error('文件上传失败:', error)
      alert(
        `文件上传失败: ${error instanceof Error ? error.message : 'Unknown error'}`
      )
      setFileUploads((prev) => ({ ...prev, [paramKey]: null }))
      setParameterValues((prev) => {
        const updated = { ...prev, [paramKey]: '' }
        setFormData((formPrev) => ({
          ...formPrev,
          parameters: JSON.stringify(updated, null, 2)
        }))
        return updated
      })
    } finally {
      setUploadingFiles((prev) => ({ ...prev, [paramKey]: false }))
    }
  }

  // 处理参数值变化
  const handleParameterChange = (paramKey: string, value: any) => {
    setParameterValues((prev) => {
      const updated = { ...prev, [paramKey]: value }
      // 同步更新 formData.parameters
      setFormData((formPrev) => ({
        ...formPrev,
        parameters: JSON.stringify(updated, null, 2)
      }))
      return updated
    })
  }

  // 当 parameterValues 变化时更新 formData.parameters
  useEffect(() => {
    setFormData((prev) => ({
      ...prev,
      parameters: JSON.stringify(parameterValues, null, 2)
    }))
  }, [parameterValues])

  return (
    <div className="space-y-6">
      {/* 提交任务表单 */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Zap className="h-5 w-5" />
            提交新任务
          </CardTitle>
          <CardDescription>填写任务信息并提交到 Job Service</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <Label htmlFor="jobName">任务名称 *</Label>
              <Input
                id="jobName"
                value={formData.jobName}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, jobName: e.target.value }))
                }
                placeholder="输入任务名称"
                disabled={isFormDisabled}
              />
            </div>

            <div>
              <Label htmlFor="workflowId">工作流 ID *</Label>
              <Select
                id="workflowId"
                value={formData.workflowId}
                onChange={(e) => handleWorkflowChange(e.target.value)}
                disabled={isFormDisabled}
              >
                <option value="">选择工作流</option>
                {workflows.map((workflow) => (
                  <option key={workflow.workflowId} value={workflow.workflowId}>
                    {workflow.name} ({workflow.workflowId})
                  </option>
                ))}
              </Select>
            </div>

            {/* 参数配置区域 */}
            <div>
              <div className="mb-2 flex items-center justify-between">
                <Label htmlFor="workflow-parameters">工作流参数</Label>
                {currentWorkflow && (
                  <span className="text-xs text-gray-500">
                    {currentWorkflow.name}
                  </span>
                )}
              </div>
              {!formData.workflowId ? (
                // 没有选择工作流，显示固定高度的提示
                <div className="border-input bg-background text-muted-foreground mt-1 flex h-64 items-center justify-center rounded-md border text-sm">
                  请先选择工作流，然后配置参数
                </div>
              ) : currentWorkflow && parameterMappings.length > 0 ? (
                // 有工作流且有参数映射，显示动态表单
                // 按照参数映射的顺序渲染，文件上传和 textarea 独占区域，其他使用 grid
                <div className="border-input bg-background mt-1 space-y-6 rounded-md border p-4">
                  {(() => {
                    // 分离独占区域和 grid 区域的参数，保持原始顺序
                    const standaloneFields: any[] = []
                    const gridFields: any[] = []

                    parameterMappings.forEach((mapping) => {
                      const inputType = mapping.inputType || 'text'
                      if (
                        inputType === 'file' ||
                        inputType === 'image' ||
                        inputType === 'textarea'
                      ) {
                        standaloneFields.push(mapping)
                      } else {
                        gridFields.push(mapping)
                      }
                    })

                    return (
                      <>
                        {/* 按照原始顺序渲染独占区域的字段 */}
                        {standaloneFields.map((mapping) => {
                          const inputType = mapping.inputType || 'text'
                          if (inputType === 'file' || inputType === 'image') {
                            return renderFileUploadField(mapping)
                          }
                          if (inputType === 'textarea') {
                            return renderTextareaField(mapping)
                          }
                          if (inputType === 'image-select') {
                            return renderFormField(mapping) // 使用 renderFormField 中的 image-select 处理
                          }
                          return null
                        })}

                        {/* 普通表单项使用 grid 布局 */}
                        {gridFields.length > 0 && (
                          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                            {gridFields.map((mapping) =>
                              renderFormField(mapping)
                            )}
                          </div>
                        )}
                      </>
                    )
                  })()}
                </div>
              ) : currentWorkflow && parameterMappings.length === 0 ? (
                // 有工作流但没有参数映射，显示错误提示
                <div className="mt-1 flex h-64 items-center justify-center rounded-md border border-red-200 bg-red-50/50">
                  <div className="flex flex-col items-center gap-2 text-center">
                    <AlertCircle className="h-5 w-5 text-red-500" />
                    <p className="text-sm font-medium text-red-700">
                      当前工作流未配置参数映射
                    </p>
                    <p className="text-xs text-red-600">
                      请联系管理员配置工作流参数映射
                    </p>
                  </div>
                </div>
              ) : (
                // 工作流加载中
                <div className="border-input bg-background mt-1 flex h-64 items-center justify-center rounded-md border">
                  <div className="flex items-center gap-2">
                    <Loader2 className="h-4 w-4 animate-spin text-gray-400" />
                    <p className="text-sm text-gray-500">
                      正在加载工作流信息...
                    </p>
                  </div>
                </div>
              )}
            </div>

            <Button type="submit" disabled={isFormDisabled} className="w-full">
              {isSubmitting ? (
                <>
                  <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                  提交中...
                </>
              ) : (
                <>
                  <Play className="mr-2 h-4 w-4" />
                  提交任务
                </>
              )}
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* 提交限制提示 */}
      {showSubmissionAlert && (
        <Alert>
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            当前有任务正在处理中（{currentJobStatus}
            ），请等待完成后再提交新任务
          </AlertDescription>
        </Alert>
      )}
    </div>
  )
}
