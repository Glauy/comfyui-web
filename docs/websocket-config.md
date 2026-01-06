# WebSocket 配置说明

## 连接配置

### 默认配置

- **Server 端口**: `8056`
- **WebSocket URL**: `ws://localhost:8056/ws`
- **协议**: HTTP 协议升级（HTTP Upgrade）

### Client ID 格式

Client ID 使用 UUID v4 生成，**去掉横杠**，格式示例：

```
7b80d56d27674af384ef4a5270efa590
1cb2136f-a10e-4c24-85d4-15e10aed8a89
```

而不是：

```
7b80d56d-2767-4af3-84ef-4a5270efa590
```

### 完整 WebSocket URL 示例

```
ws://localhost:8056/ws?clientId=7b80d56d27674af384ef4a5270efa590
```

## 实现细节

### Client ID 生成

Client ID 在前端自动生成并存储在 `localStorage` 中，确保同一浏览器会话使用相同的 ID。

相关文件：

- `server/web/src/lib/client-id.ts` - Client ID 生成和管理

### WebSocket 连接

前端使用两种方式连接 WebSocket：

1. **通过 `useWebSocket` Hook**（推荐）

   ```typescript
   import { useWebSocket } from '@/hooks/useWebSocket'

   const { isConnected, subscribeToJobs } = useWebSocket({
     autoReconnect: true
   })
   ```

2. **手动指定 URL**

   ```typescript
   import { getWebSocketUrl } from '@/lib/client-id'

   const wsUrl = getWebSocketUrl() // ws://localhost:8056/ws?clientId=xxx
   ```

相关文件：

- `server/web/src/hooks/useWebSocket.ts` - WebSocket Hook
- `server/web/src/hooks/useJob.ts` - Job 状态管理（使用 WebSocket）

## 环境配置

Web 客户端使用环境变量配置，**不再硬编码在代码中**。

### 配置方式

1. **通过环境变量文件**（推荐）

   创建 `.env.local` 文件（不会提交到 Git）：

   ```bash
   VITE_API_BASE_URL=http://localhost:8056
   VITE_WS_BASE_URL=ws://localhost:8056
   ```

2. **查看模板文件**

   参考 `env.template` 文件获取完整配置示例

3. **详细文档**

   查看 [ENV.md](../ENV.md) 获取完整的环境变量配置说明

### 开发环境

默认配置（在 `src/config/env.ts` 中定义）：

- `VITE_API_BASE_URL`: `http://localhost:8056`
- `VITE_WS_BASE_URL`: `ws://localhost:8056`

### 生产环境

创建 `.env.production` 文件：

```bash
VITE_API_BASE_URL=https://api.yourapp.com
VITE_WS_BASE_URL=wss://api.yourapp.com
```

## 与 Server 端的对应关系

| 配置项         | Server            | Web Client        |
| -------------- | ----------------- | ----------------- |
| HTTP 端口      | `8056`            | API Proxy: `8056` |
| WebSocket 端口 | `8056` (协议升级) | `8056`            |
| WebSocket 路径 | `/ws`             | `/ws`             |
| Client ID 格式 | 无横杠 UUID       | 无横杠 UUID       |

## 相关文档

- [Server WebSocket 文档](../../docs/websocket.md)
- [Server README](../../README.md)
