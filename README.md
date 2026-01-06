# Job Server Web Client

基于 React + TypeScript + Vite 的 Job Server Web 客户端界面。

## 快速开始

### 1. 安装依赖

```bash
pnpm install
```

### 2. 配置环境变量

复制环境变量模板：

```bash
cp env.template .env.local
```

编辑 `.env.local` 文件，配置服务器地址：

```bash
# API 服务器地址
VITE_API_BASE_URL=http://localhost:8056

# WebSocket 服务器地址
VITE_WS_BASE_URL=ws://localhost:8056
```

> 详细配置说明请查看 [ENV.md](./ENV.md)

### 3. 启动开发服务器

```bash
pnpm dev
```

访问 http://localhost:5656

### 4. 构建生产版本

```bash
pnpm build
```

构建产物在 `dist/` 目录。

## 功能特性

### ✅ 任务管理

- 创建和提交任务
- 查看任务列表
- 查看任务详情
- 取消运行中的任务
- 重新执行失败的任务

### ✅ 实时监控

- WebSocket 实时连接状态
- 任务执行进度实时更新
- 任务状态变更通知

### ✅ 工作流管理

- 查看可用工作流
- 查看工作流详情
- 基于工作流创建任务

## 项目结构

```
server/web/
├── src/
│   ├── components/        # React 组件
│   │   ├── ui/           # UI 基础组件（shadcn/ui）
│   │   ├── JobForm.tsx   # 任务提交表单
│   │   ├── JobList.tsx   # 任务列表
│   │   └── ...
│   ├── hooks/            # React Hooks
│   │   ├── useJob.ts     # 任务状态管理
│   │   ├── useWebSocket.ts # WebSocket 连接
│   │   └── useWorkflow.ts # 工作流管理
│   ├── services/         # API 服务
│   │   ├── jobService.ts
│   │   └── workflowService.ts
│   ├── lib/              # 工具库
│   │   ├── api.ts        # API 客户端
│   │   ├── client-id.ts  # Client ID 管理
│   │   ├── websocket-client.ts # WebSocket 客户端
│   │   └── utils.ts
│   ├── config/           # 配置文件
│   │   └── env.ts        # 环境变量配置
│   ├── types/            # TypeScript 类型定义
│   └── App.tsx           # 主应用组件
├── docs/                 # 文档
│   └── websocket-config.md
├── ENV.md               # 环境变量配置说明
├── env.template         # 环境变量模板
├── vite.config.ts       # Vite 配置
└── package.json
```

## 核心技术栈

- **框架**: React 18
- **构建工具**: Vite 6
- **语言**: TypeScript
- **样式**: TailwindCSS
- **UI 组件**: shadcn/ui
- **状态管理**: React Hooks
- **API 通信**: Fetch API
- **实时通信**: WebSocket

## 开发指南

### 环境变量

所有环境相关配置通过环境变量管理，不在代码中硬编码。

详细说明：[ENV.md](./ENV.md)

### WebSocket 连接

Web 客户端使用 WebSocket 与服务器保持实时连接，监听任务状态变更。

- **连接地址**: 通过 `VITE_WS_BASE_URL` 配置
- **Client ID**: 自动生成并存储在 localStorage
- **自动重连**: 连接断开后自动重连

详细说明：[docs/websocket-config.md](./docs/websocket-config.md)

### API 调用

HTTP API 调用使用 Vite 的代理功能（开发环境）和环境变量配置（生产环境）。

在 `vite.config.ts` 中配置了 API 代理：

```typescript
server: {
  port: 5656,
  proxy: {
    '/api': {
      target: 'http://localhost:8056',
      changeOrigin: true
    }
  }
}
```

### 添加新功能

1. **添加新的 UI 组件**

   ```bash
   # 在 src/components/ 下创建新组件
   ```

2. **添加新的 API 服务**

   ```typescript
   // src/services/yourService.ts
   import { ApiService } from '@/lib/api'

   export class YourService {
     static async getData() {
       return ApiService.get('/api/your-endpoint')
     }
   }
   ```

3. **添加新的 Hook**
   ```typescript
   // src/hooks/useYourHook.ts
   export function useYourHook() {
     // ...
   }
   ```

## 生产部署

### 1. 配置生产环境变量

创建 `.env.production` 文件：

```bash
VITE_API_BASE_URL=https://api.yourapp.com
VITE_WS_BASE_URL=wss://api.yourapp.com
```

### 2. 构建

```bash
pnpm build
```

### 3. 部署

将 `dist/` 目录部署到静态文件服务器（如 Nginx、CDN）。

**Nginx 配置示例**：

```nginx
server {
    listen 80;
    server_name yourapp.com;

    root /path/to/dist;
    index index.html;

    # SPA 路由支持
    location / {
        try_files $uri $uri/ /index.html;
    }

    # API 代理
    location /api/ {
        proxy_pass http://localhost:8056;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
    }

    # WebSocket 代理
    location /ws {
        proxy_pass http://localhost:8056;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
    }
}
```

## 故障排除

### WebSocket 连接失败

1. 检查环境变量配置是否正确
2. 确认后端服务器正在运行
3. 检查浏览器控制台的 WebSocket 日志
4. HTTPS 站点必须使用 `wss://`

### API 调用失败

1. 检查 `VITE_API_BASE_URL` 配置
2. 确认后端服务器正在运行
3. 检查网络请求（浏览器开发者工具 Network 面板）
4. 检查 CORS 配置

### 环境变量不生效

1. 确保变量名以 `VITE_` 开头
2. 重启开发服务器
3. 清除浏览器缓存

## 相关文档

- [环境变量配置](./ENV.md)
- [WebSocket 配置](./docs/websocket-config.md)
- [Server 端文档](../README.md)

## 许可证

MIT License
