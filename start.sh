#!/bin/bash

# Web 前端启动脚本

echo "🚀 启动 Web 前端..."

# 检查是否安装了依赖
if [ ! -d "node_modules" ]; then
    echo "📦 安装依赖..."
    pnpm install
fi

# 检查 Job Server 是否运行
echo "🔍 检查 Job Server..."
if curl -s http://localhost:8056/health > /dev/null; then
    echo "✅ Job Server 运行正常"
else
    echo "⚠️ Job Server 未运行，请先启动:"
    echo "   cd ../server && pnpm run dev"
    echo ""
    echo "继续启动 Web 前端..."
fi

# 检查 ComfyUI Mock 是否运行
echo "🔍 检查 ComfyUI Mock..."
if curl -s http://localhost:8188/system_stats > /dev/null; then
    echo "✅ ComfyUI Mock 运行正常"
else
    echo "⚠️ ComfyUI Mock 未运行，请先启动:"
    echo "   cd ../../comfyui-mock && pnpm run dev"
    echo ""
    echo "继续启动 Web 前端..."
fi

# 启动开发服务器
echo "🔧 启动 Web 前端..."
pnpm run dev
