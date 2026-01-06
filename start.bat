@echo off
echo 🚀 启动 Web 前端...

REM 检查是否安装了依赖
if not exist "node_modules" (
    echo 📦 安装依赖...
    pnpm install
)

REM 检查 Job Server 是否运行
echo 🔍 检查 Job Server...
curl -s http://localhost:8056/health > nul 2>&1
if %errorlevel% equ 0 (
    echo ✅ Job Server 运行正常
) else (
    echo ⚠️ Job Server 未运行，请先启动:
    echo    cd ../server ^&^& pnpm run dev
    echo.
    echo 继续启动 Web 前端...
)

REM 检查 ComfyUI Mock 是否运行
echo 🔍 检查 ComfyUI Mock...
curl -s http://localhost:8188/system_stats > nul 2>&1
if %errorlevel% equ 0 (
    echo ✅ ComfyUI Mock 运行正常
) else (
    echo ⚠️ ComfyUI Mock 未运行，请先启动:
    echo    cd ../../comfyui-mock ^&^& pnpm run dev
    echo.
    echo 继续启动 Web 前端...
)

REM 启动开发服务器
echo 🔧 启动 Web 前端...
pnpm run dev

pause
