# 环境变量配置说明

## 概述

Web 客户端使用 Vite 的环境变量系统，支持通过 `.env` 文件配置不同环境的参数。

## 环境变量文件

在 `server/web/` 目录下创建以下文件（按优先级排序）：

1. `.env.local` - 本地开发配置（不提交到 Git，最高优先级）
2. `.env.development` - 开发环境配置
3. `.env.production` - 生产环境配置
4. `.env` - 所有环境的默认配置

## 可配置变量

### VITE_API_BASE_URL

HTTP API 服务器地址

- **默认值**: `http://localhost:8056`
- **示例**:

  ```bash
  # 开发环境
  VITE_API_BASE_URL=http://localhost:8056

  # 生产环境
  VITE_API_BASE_URL=https://api.yourapp.com
  ```

### VITE_WS_BASE_URL

WebSocket 服务器地址

- **默认值**: `ws://localhost:8056`
- **示例**:

  ```bash
  # 开发环境
  VITE_WS_BASE_URL=ws://localhost:8056

  # 生产环境（使用 wss）
  VITE_WS_BASE_URL=wss://api.yourapp.com
  ```

## 配置示例

### 开发环境配置

创建 `.env.development` 文件：

```bash
# 开发环境配置
VITE_API_BASE_URL=http://localhost:8056
VITE_WS_BASE_URL=ws://localhost:8056
```

### 生产环境配置

创建 `.env.production` 文件：

```bash
# 生产环境配置
VITE_API_BASE_URL=https://api.yourapp.com
VITE_WS_BASE_URL=wss://api.yourapp.com
```

### 本地开发覆盖配置

创建 `.env.local` 文件（不会被提交到 Git）：

```bash
# 本地开发配置，连接到远程测试服务器
VITE_API_BASE_URL=http://192.168.1.100:8056
VITE_WS_BASE_URL=ws://192.168.1.100:8056
```

## 使用方式

### 在代码中使用

环境变量已统一在 `src/config/env.ts` 中导出：

```typescript
import { env } from '@/config/env'

// 使用 API 地址
console.log(env.API_BASE_URL)

// 使用 WebSocket 地址
console.log(env.WS_BASE_URL)

// 检查是否是生产环境
if (env.IS_PROD) {
  // 生产环境逻辑
}
```

### 直接访问环境变量

也可以直接访问 Vite 的环境变量：

```typescript
const apiUrl = import.meta.env.VITE_API_BASE_URL
const wsUrl = import.meta.env.VITE_WS_BASE_URL
```

## 运行命令

```bash
# 开发模式（使用 .env.development）
pnpm dev

# 生产构建（使用 .env.production）
pnpm build

# 预览生产构建
pnpm preview
```

## 注意事项

1. **环境变量必须以 `VITE_` 开头**才能在客户端代码中访问
2. **不要在环境变量中存储敏感信息**（如密钥），这些会暴露在客户端代码中
3. **`.env.local` 文件应添加到 `.gitignore`**，不要提交到版本控制
4. 修改环境变量后需要**重启开发服务器**才能生效

## WebSocket 连接格式

最终的 WebSocket URL 格式：

```
{VITE_WS_BASE_URL}/ws?clientId={生成的无横杠UUID}
```

示例：

```
ws://localhost:8056/ws?clientId=7b80d56d27674af384ef4a5270efa590
```

## 相关文件

- `src/config/env.ts` - 环境变量配置导出
- `src/lib/client-id.ts` - WebSocket URL 生成
- `src/hooks/useWebSocket.ts` - WebSocket 连接管理
- `vite.config.ts` - Vite 配置（包含 API 代理）

## 故障排除

### 问题：环境变量不生效

**解决方案**：

1. 检查变量名是否以 `VITE_` 开头
2. 重启开发服务器
3. 清除浏览器缓存

### 问题：WebSocket 连接失败

**解决方案**：

1. 检查 `VITE_WS_BASE_URL` 配置是否正确
2. 确认后端服务器正在运行
3. 检查浏览器控制台的 WebSocket 连接日志
4. 生产环境确保使用 `wss://`（HTTPS 站点必须使用安全的 WebSocket）
