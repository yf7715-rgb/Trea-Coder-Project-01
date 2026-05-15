const http = require('http');

function request(method, path, body = null) {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: 'localhost',
      port: 8080,
      path: '/api' + path,
      method: method,
      headers: { 'Content-Type': 'application/json' }
    };
    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => data += chunk);
      res.on('end', () => {
        try {
          resolve({ statusCode: res.statusCode, data: JSON.parse(data) });
        } catch (e) {
          resolve({ statusCode: res.statusCode, data: data });
        }
      });
    });
    req.on('error', reject);
    if (body) req.write(JSON.stringify(body));
    req.end();
  });
}

async function runTests() {
  console.log('🏗️ 施工现场安全巡查系统 - 最小冒烟测试\n');
  
  let hazardId = null;
  let rectId = null;
  
  try {
    // 1. 健康检查
    console.log('✅ 1. 健康检查');
    const health = await request('GET', '/health');
    if (health.statusCode !== 200) throw new Error('健康检查失败');
    console.log('   ✓ 通过');
    
    // 2. 获取巡查计划列表
    console.log('\n✅ 2. 巡查计划列表');
    const plans = await request('GET', '/plans');
    if (!plans.data.success) throw new Error('获取计划列表失败');
    console.log(`   ✓ 共 ${plans.data.data.length} 个计划`);
    
    // 3. 获取隐患列表
    console.log('\n✅ 3. 隐患列表');
    const hazards = await request('GET', '/hazards');
    if (!hazards.data.success) throw new Error('获取隐患列表失败');
    console.log(`   ✓ 共 ${hazards.data.data.length} 个隐患`);
    
    // 4. 创建新隐患
    console.log('\n✅ 4. 创建新隐患');
    const newHazard = {
      planId: 'IP001',
      title: '测试-临边防护缺失',
      description: '现场测试临边防护缺失情况',
      area: '测试区域',
      riskLevel: 'medium',
      discoverer: '张安全',
      discovererRole: '安全员',
      discoverDate: '2026-05-15',
      responsiblePerson: '刘施工',
      responsiblePersonRole: '施工班组长',
      deadline: '2026-05-20'
    };
    const createHazard = await request('POST', '/hazards', newHazard);
    if (!createHazard.data.success) throw new Error('创建隐患失败');
    hazardId = createHazard.data.data.id;
    console.log(`   ✓ 隐患ID: ${hazardId}`);
    console.log(`   ✓ 关联计划: ${createHazard.data.data.planId}`);
    console.log(`   ✓ 截止日期: ${createHazard.data.data.deadline}`);
    
    // 5. 获取隐患详情
    console.log('\n✅ 5. 隐患详情');
    const detail = await request('GET', `/hazards/${hazardId}`);
    if (!detail.data.success) throw new Error('获取隐患详情失败');
    console.log(`   ✓ 状态: ${detail.data.data.status}`);
    console.log(`   ✓ 含整改记录: ${Array.isArray(detail.data.data.rectifications)}`);
    console.log(`   ✓ 含复验记录: ${Array.isArray(detail.data.data.reviews)}`);
    
    // 6. 提交整改
    console.log('\n✅ 6. 提交整改');
    const rectification = {
      description: '测试整改完成，已按要求修复',
      rectifier: '刘施工',
      rectifierRole: '施工班组长'
    };
    const submitRect = await request('POST', `/hazards/${hazardId}/rectify`, rectification);
    if (!submitRect.data.success) throw new Error('提交整改失败');
    rectId = submitRect.data.data.id;
    console.log(`   ✓ 整改ID: ${rectId}`);
    
    // 7. 复验审核
    console.log('\n✅ 7. 复验审核');
    const review = {
      rectificationId: rectId,
      result: 'pass',
      description: '整改合格，验收通过',
      reviewer: '张安全',
      reviewerRole: '安全员'
    };
    const submitReview = await request('POST', `/hazards/${hazardId}/review`, review);
    if (!submitReview.data.success) throw new Error('复验审核失败');
    console.log('   ✓ 复验通过');
    
    // 8. 验证闭环
    console.log('\n✅ 8. 验证闭环');
    const closed = await request('GET', `/hazards/${hazardId}`);
    if (closed.data.data.status !== 'closed') throw new Error('隐患状态未闭环');
    console.log(`   ✓ 最终状态: ${closed.data.data.status}`);
    console.log(`   ✓ 整改记录数: ${closed.data.data.rectifications.length}`);
    console.log(`   ✓ 复验记录数: ${closed.data.data.reviews.length}`);
    
    // 9. 统计概览
    console.log('\n✅ 9. 统计概览');
    const stats = await request('GET', '/hazards/statistics/summary');
    if (!stats.data.success) throw new Error('获取统计失败');
    console.log(`   ✓ 总隐患: ${stats.data.data.totalHazards}`);
    console.log(`   ✓ 已闭环: ${stats.data.data.closed}`);
    
    // 10. 逾期提醒
    console.log('\n✅ 10. 逾期提醒');
    const overdue = await request('GET', '/hazards?status=overdue');
    console.log(`   ✓ 逾期隐患: ${overdue.data.data.length} 个`);
    
    console.log('\n════════════════════════════════════════');
    console.log('🎉 所有最小冒烟测试通过！');
    console.log('════════════════════════════════════════');
    
  } catch (error) {
    console.error('\n❌ 测试失败:', error.message);
    process.exit(1);
  }
}

runTests();
