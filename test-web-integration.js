// server/web/test-web-integration.js
const axios = require('axios')

const SERVER_URL = 'http://localhost:8056'
const WEB_URL = 'http://localhost:5656'

async function testWebIntegration() {
  console.log('🧪 测试 Web 前端集成...')

  try {
    // 1. 测试 Server 健康状态
    console.log('\n1️⃣ 测试 Server 健康状态...')
    try {
      const serverHealth = await axios.get(`${SERVER_URL}/health`)
      console.log('✅ Server 运行正常')
    } catch (error) {
      console.log('❌ Server 未运行，请先启动 Server')
      console.log('   启动命令: cd server && pnpm run dev')
      return
    }

    // 2. 测试 Web 前端是否可访问
    console.log('\n2️⃣ 测试 Web 前端...')
    try {
      const webResponse = await axios.get(`${WEB_URL}`)
      console.log('✅ Web 前端运行正常')
    } catch (error) {
      console.log('❌ Web 前端未运行，请先启动 Web 前端')
      console.log('   启动命令: cd server/web && pnpm run dev')
      return
    }

    // 3. 测试任务提交
    console.log('\n3️⃣ 测试任务提交...')
    const jobData = {
      jobId: `web_test_job_${Date.now()}`,
      workflowId: 'test_workflow',
      parameters: {
        prompt: 'a beautiful landscape from web test',
        steps: 20,
        cfg: 8.0
      },
      clientId: 'web_test_client',
      callerInfo: {
        name: 'Web Integration Test',
        timestamp: new Date().toISOString()
      }
    }

    const submitResult = await axios.post(`${SERVER_URL}/api/job`, jobData)
    console.log('✅ 任务提交成功:', JSON.stringify(submitResult.data, null, 2))

    const jobId = submitResult.data.data.jobId
    const promptId = submitResult.data.data.execution.promptId

    // 4. 测试任务详情获取
    console.log('\n4️⃣ 测试任务详情获取...')
    try {
      const jobDetail = await axios.get(`${SERVER_URL}/api/job/${jobId}`)
      console.log(
        '✅ 任务详情获取成功:',
        JSON.stringify(jobDetail.data, null, 2)
      )
    } catch (error) {
      console.log('⚠️ 获取任务详情失败:', error.response?.data || error.message)
    }

    // 5. 测试任务列表获取
    console.log('\n5️⃣ 测试任务列表获取...')
    try {
      const jobList = await axios.get(`${SERVER_URL}/api/job`)
      console.log('✅ 任务列表获取成功:', JSON.stringify(jobList.data, null, 2))
    } catch (error) {
      console.log('⚠️ 获取任务列表失败:', error.response?.data || error.message)
    }

    // 6. 测试 SSE 进度监控
    console.log('\n6️⃣ 测试 SSE 进度监控...')
    console.log(`   监控任务: ${jobId}`)
    console.log(`   ComfyUI Prompt ID: ${promptId}`)

    // 等待一段时间让任务开始执行
    await new Promise((resolve) => setTimeout(resolve, 3000))

    // 7. 测试任务取消
    console.log('\n7️⃣ 测试任务取消...')
    try {
      const cancelResult = await axios.delete(`${SERVER_URL}/api/job/${jobId}`)
      console.log(
        '✅ 任务取消成功:',
        JSON.stringify(cancelResult.data, null, 2)
      )
    } catch (error) {
      console.log('⚠️ 取消任务失败:', error.response?.data || error.message)
    }

    // 8. 测试 Web 前端 API 代理
    console.log('\n8️⃣ 测试 Web 前端 API 代理...')
    try {
      const proxyResponse = await axios.get(`${WEB_URL}/api/job`)
      console.log(
        '✅ Web 前端 API 代理正常:',
        JSON.stringify(proxyResponse.data, null, 2)
      )
    } catch (error) {
      console.log(
        '⚠️ Web 前端 API 代理失败:',
        error.response?.data || error.message
      )
    }

    console.log('\n🎉 Web 前端集成测试完成!')
  } catch (error) {
    console.error(
      '❌ Web 前端集成测试失败:',
      error.response?.data || error.message
    )
  }
}

// 运行测试
testWebIntegration()
