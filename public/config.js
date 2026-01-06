/**
 * 运行时配置文件
 *
 * 此文件在部署后可直接修改，无需重新构建
 * 会被 index.html 自动加载
 */
window.__APP_CONFIG__ = {
  // API 服务器地址
  // 留空则使用当前页面域名（适用于前后端统一部署）
  apiBaseUrl: '',

  // WebSocket 服务器地址
  // 留空则自动推导: ws://当前域名:当前端口
  wsBaseUrl: '',

  // 其他运行时配置
  enableDebug: false,
  maxRetries: 3,

  // 默认用户ID（前端作为管理端的虚拟用户）
  defaultUserId: 'web-admin'
}
