// server/web/src/components/ImageGallery.tsx
import React, { useState } from 'react'
import { Download, ZoomIn } from 'lucide-react'
import { Button } from '@/components/ui/button'
import ImageModal from './ImageModal'
import type { StorageFileInfo } from '@/types/job'

interface ImageGalleryProps {
  files: StorageFileInfo[]
  className?: string
}

/**
 * 图片画廊组件
 *
 * UI效果说明：
 * - 结果展示区域大小固定（固定高度，超出部分滚动）
 * - 单张图片：居中显示，保持原始宽高比，不压缩
 * - 多张图片：网格布局展示，默认两列，xl以上（≥1280px）显示三列，图片自适应压缩填充（object-cover）
 * - 图片容器固定尺寸（aspect-square），网格布局时图片会裁剪以适应容器
 * - 固定高度容器，内容超出时出现滚动条，避免撑开影响整体布局
 * - 支持点击图片打开全屏预览模态框（使用 Carousel 实现平滑切换）
 * - 支持下载功能（右上角下载按钮，悬停显示）
 * - 支持键盘快捷键（ESC关闭，左右箭头切换）
 *
 * 使用场景：
 * - AI生成图片结果展示
 * - 任务执行结果展示
 * - 图片列表展示
 *
 * @example
 * ```tsx
 * <ImageGallery files={storageFiles} />
 * ```
 */
export default function ImageGallery({
  files,
  className = ''
}: ImageGalleryProps) {
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null)

  // 过滤出图片文件（根据文件扩展名）
  const imageFiles = files.filter((file) => {
    const ext = file.filename?.split('.').pop()?.toLowerCase() || ''
    return ['jpg', 'jpeg', 'png', 'gif', 'webp', 'bmp'].includes(ext)
  })

  if (imageFiles.length === 0) {
    return null
  }

  const handleImageClick = (index: number) => {
    if (index >= 0 && index < imageFiles.length) {
      setSelectedIndex(index)
    }
  }

  const handleCloseModal = () => {
    setSelectedIndex(null)
  }

  const handleDownload = async (file: StorageFileInfo, e: React.MouseEvent) => {
    e.stopPropagation()
    try {
      const response = await fetch(file.url)
      const blob = await response.blob()
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = file.filename || 'image.png'
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      window.URL.revokeObjectURL(url)
    } catch (error) {
      console.error('下载图片失败:', error)
      window.open(file.url, '_blank')
    }
  }

  const isSingleImage = imageFiles.length === 1

  return (
    <>
      {/* 图片展示区域 - 固定高度，单张居中，多张网格 */}
      <div
        className={`w-full ${className}`}
        style={{
          // 固定结果展示区域高度，超出部分滚动
          maxHeight: '500px',
          overflowY: 'auto',
          overflowX: 'hidden'
        }}
      >
        {isSingleImage ? (
          // 单张图片：居中显示，保持原始宽高比
          <div className="flex items-center justify-center py-4">
            <div
              className="group relative aspect-square w-full max-w-md overflow-hidden rounded-lg border border-gray-200 bg-gray-50 transition-all hover:shadow-lg"
              onClick={() => handleImageClick(0)}
            >
              <div className="flex h-full w-full cursor-pointer items-center justify-center p-2">
                <img
                  src={imageFiles[0].url}
                  alt={imageFiles[0].filename || 'Image'}
                  className="pointer-events-none h-full w-full object-contain"
                  loading="lazy"
                  onError={(e) => {
                    const target = e.target as HTMLImageElement
                    target.style.display = 'none'
                    const parent = target.parentElement
                    if (parent) {
                      parent.innerHTML = `
                        <div class="flex h-full w-full items-center justify-center text-gray-400">
                          <span>图片加载失败</span>
                        </div>
                      `
                    }
                  }}
                />
              </div>

              {/* 右上角下载按钮 */}
              <Button
                variant="secondary"
                size="sm"
                className="absolute top-2 right-2 z-20 h-8 w-8 rounded-full bg-white/90 p-0 opacity-0 shadow-md transition-opacity group-hover:opacity-100 hover:bg-white"
                onClick={(e) => {
                  e.stopPropagation()
                  handleDownload(imageFiles[0], e)
                }}
                title="下载图片"
              >
                <Download className="h-4 w-4" />
              </Button>

              {/* 悬浮提示 - 点击放大 */}
              <div className="absolute inset-0 z-10 flex cursor-pointer items-center justify-center bg-black/0 transition-colors group-hover:bg-black/5">
                <div className="rounded-full bg-white/90 p-2 opacity-0 shadow-lg transition-opacity group-hover:opacity-100">
                  <ZoomIn className="h-5 w-5 text-gray-700" />
                </div>
              </div>
            </div>
          </div>
        ) : (
          // 多张图片：网格布局，默认两列，xl以上三列，图片自适应压缩
          <div className="grid grid-cols-2 gap-4 xl:grid-cols-3">
            {imageFiles.map((file, index) => (
              <div
                key={file.filename || index}
                className="group relative aspect-square overflow-hidden rounded-lg border border-gray-200 bg-gray-50 transition-all hover:shadow-lg"
                onClick={() => handleImageClick(index)}
              >
                {/* 图片容器 - 固定尺寸，图片自适应压缩填充 */}
                <div className="flex h-full w-full cursor-pointer items-center justify-center">
                  <img
                    src={file.url}
                    alt={file.filename || `Image ${index + 1}`}
                    className="pointer-events-none h-full w-full object-cover"
                    loading="lazy"
                    onError={(e) => {
                      const target = e.target as HTMLImageElement
                      target.style.display = 'none'
                      const parent = target.parentElement
                      if (parent) {
                        parent.innerHTML = `
                          <div class="flex h-full w-full items-center justify-center text-gray-400">
                            <span>图片加载失败</span>
                          </div>
                        `
                      }
                    }}
                  />
                </div>

                {/* 右上角下载按钮 */}
                <Button
                  variant="secondary"
                  size="sm"
                  className="absolute top-2 right-2 z-20 h-8 w-8 rounded-full bg-white/90 p-0 opacity-0 shadow-md transition-opacity group-hover:opacity-100 hover:bg-white"
                  onClick={(e) => {
                    e.stopPropagation()
                    handleDownload(file, e)
                  }}
                  title="下载图片"
                >
                  <Download className="h-4 w-4" />
                </Button>

                {/* 悬浮提示 - 点击放大 */}
                <div className="absolute inset-0 z-10 flex cursor-pointer items-center justify-center bg-black/0 transition-colors group-hover:bg-black/5">
                  <div className="rounded-full bg-white/90 p-2 opacity-0 shadow-lg transition-opacity group-hover:opacity-100">
                    <ZoomIn className="h-5 w-5 text-gray-700" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* 图片计数提示 - 多张图片时显示 */}
        {!isSingleImage && (
          <div className="mt-2 text-center text-xs text-gray-500">
            {imageFiles.length} 张图片
          </div>
        )}
      </div>

      {/* 全屏预览模态框 */}
      {selectedIndex !== null &&
        selectedIndex >= 0 &&
        selectedIndex < imageFiles.length && (
          <ImageModal
            files={imageFiles}
            initialIndex={selectedIndex}
            onClose={handleCloseModal}
          />
        )}
    </>
  )
}
