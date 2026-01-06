pnpm add @dnd-kit/core @dnd-kit/sortable @dnd-kit/utilities
npm install @dnd-kit/core @dnd-kit/sortable @dnd-kit/utilities
上面两个依赖没有用，直接用原生方式

实现的功能

1. 拖拽排序
   使用原生 HTML5 drag and drop API，无需额外依赖
   支持拖拽调整参数映射的顺序
   拖拽时显示视觉反馈
2. 视觉反馈
   拖拽手柄：悬停时显示 GripVertical 图标
   拖拽中：被拖拽项半透明显示，带蓝色边框和阴影
   放置指示：拖拽到其他项上方时，显示蓝色指示线（上方或下方）
   悬停效果：未拖拽时，悬停显示边框和背景色
3. 用户体验
   标题提示：在"参数映射"标题旁显示"（拖拽调整顺序）"
   拖拽手柄提示：鼠标悬停显示"拖拽调整顺序"
   平滑过渡：所有状态变化都有过渡动画
4. 功能特点
   拖拽后自动保存顺序到 formData.parameterMapping.mappings
   顺序会保存到数据库，提交任务时按此顺序渲染表单
   支持拖拽到任意位置
