// server/web/src/components/ImageModal.tsx
import React, { useEffect, useCallback } from 'react'
import { X, Download, Heart } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
  type CarouselApi
} from '@/components/ui/carousel'
import type { StorageFileInfo } from '@/types/job'

interface ImageModalProps {
  files: StorageFileInfo[]
  initialIndex: number
  onClose: () => void
}

/**
 * 图片全屏预览模态框组件
 *
 * UI效果说明：
 * - 对话框式模态效果，点击空白区域可关闭
 * - 黑色半透明背景 + 强模糊效果，完全遮挡下方内容，有明显层次感
 * - 图片内容垂直水平居中显示，使用 Carousel 实现左右滑动
 * - 右上角关闭按钮
 * - 左右导航按钮固定位置，位于图片两侧（多张图片时显示），不跟随图片动画
 * - 图片底部中间位置有下载和收藏按钮（覆盖在图片上，固定位置）
 * - 底部显示图片计数信息
 * - 支持键盘快捷键（ESC关闭，左右箭头切换）
 *
 * @param files 图片文件数组
 * @param initialIndex 初始显示的图片索引（从0开始）
 * @param onClose 关闭模态框的回调
 */
export default function ImageModal({
  files,
  initialIndex,
  onClose
}: ImageModalProps) {
  const [api, setApi] = React.useState<CarouselApi>()
  const [current, setCurrent] = React.useState(initialIndex + 1)
  const [isFavorited, setIsFavorited] = React.useState(false)

  // 同步 Carousel API 的当前索引
  useEffect(() => {
    if (!api) {
      return
    }

    // 跳转到初始索引
    try {
      api.scrollTo(initialIndex)
      setCurrent(initialIndex + 1)
    } catch (error) {
      console.error('跳转到初始索引失败:', error)
      setCurrent(initialIndex + 1)
    }

    const onSelect = () => {
      setCurrent(api.selectedScrollSnap() + 1)
    }

    api.on('select', onSelect)

    return () => {
      api.off('select', onSelect)
    }
  }, [api, initialIndex])

  // 键盘事件处理
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose()
      } else if (e.key === 'ArrowLeft' && api) {
        api.scrollPrev()
      } else if (e.key === 'ArrowRight' && api) {
        api.scrollNext()
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [api, onClose])

  const handleDownload = useCallback(async () => {
    if (!api) return
    const currentIndex = api.selectedScrollSnap()
    const currentFile = files[currentIndex]
    if (!currentFile) return

    try {
      const response = await fetch(currentFile.url)
      const blob = await response.blob()
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = currentFile.filename || 'image.png'
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      window.URL.revokeObjectURL(url)
    } catch (error) {
      console.error('下载图片失败:', error)
      window.open(currentFile.url, '_blank')
    }
  }, [api, files])

  const handleFavorite = useCallback(() => {
    setIsFavorited((prev) => !prev)
    // TODO: 实现收藏功能
  }, [])

  const currentFile = files[current - 1]

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/95 backdrop-blur-md"
      onClick={onClose}
    >
      {/* 关闭按钮 - 右上角 */}
      <Button
        variant="ghost"
        size="icon"
        className="absolute top-4 right-4 z-50 h-10 w-10 rounded-full bg-white/10 text-white transition-all hover:scale-110 hover:bg-white/20"
        onClick={(e) => {
          e.stopPropagation()
          onClose()
        }}
        title="关闭 (ESC)"
      >
        <X className="h-6 w-6" />
      </Button>

      {/* 对话框容器 - 居中显示，最大宽度限制，高度全屏 */}
      <div
        className="relative my-auto flex w-full max-w-2xl items-center justify-center px-16"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Carousel 容器 - 对话框内容，垂直水平居中 */}
        <Carousel
          setApi={setApi}
          opts={{
            startIndex: initialIndex,
            loop: files.length > 1,
            align: 'center',
            dragFree: false,
            containScroll: 'trimSnaps'
          }}
          className="relative h-full w-full"
        >
          <CarouselContent className="-ml-0 h-full">
            {files.map((file, index) => (
              <CarouselItem
                key={file.filename || index}
                className="basis-full pl-0"
              >
                <div className="flex h-full items-center justify-center">
                  <div className="relative inline-block">
                    <img
                      src={file.url}
                      alt={file.filename || `Preview ${index + 1}`}
                      className="max-h-[85vh] max-w-full object-contain"
                      loading="eager"
                      draggable={false}
                    />
                    {index === current - 1 && (
                      <div className="absolute right-4 bottom-4 flex gap-2">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-10 w-10 rounded-full bg-black/70 text-white backdrop-blur-sm transition-all hover:scale-105 hover:bg-black/90"
                          onClick={(e) => {
                            e.stopPropagation()
                            handleDownload()
                          }}
                          title="下载图片"
                        >
                          <Download className="h-5 w-5" />
                          <span className="sr-only">下载</span>
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className={`h-10 w-10 rounded-full backdrop-blur-sm transition-all hover:scale-105 hover:bg-black/90 ${
                            isFavorited
                              ? 'bg-red-500/30 text-red-400'
                              : 'bg-black/70 text-white'
                          }`}
                          onClick={(e) => {
                            e.stopPropagation()
                            handleFavorite()
                          }}
                          title="收藏图片"
                        >
                          <Heart
                            className={`h-5 w-5 ${
                              isFavorited ? 'fill-current' : ''
                            }`}
                          />
                          <span className="sr-only">收藏</span>
                        </Button>
                      </div>
                    )}
                  </div>
                </div>
              </CarouselItem>
            ))}
          </CarouselContent>

          {/* 左右导航按钮 - 固定位置，位于图片两侧，不跟随图片动画 */}
          {files.length > 1 && (
            <>
              <CarouselPrevious className="left-4 h-12 w-12 border-2 border-white/40 bg-black/60 text-white shadow-xl transition-all hover:scale-110 hover:border-white/60 hover:bg-black/80" />
              <CarouselNext className="right-4 h-12 w-12 border-2 border-white/40 bg-black/60 text-white shadow-xl transition-all hover:scale-110 hover:border-white/60 hover:bg-black/80" />
            </>
          )}
        </Carousel>

        {/* 图片计数信息 - 底部居中 */}
        {currentFile && files.length > 1 && (
          <div className="absolute bottom-4 left-1/2 -translate-x-1/2 rounded-lg bg-black/80 px-4 py-2 text-white shadow-xl backdrop-blur-sm">
            <div className="text-xs text-white/80">
              {current} / {files.length}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
