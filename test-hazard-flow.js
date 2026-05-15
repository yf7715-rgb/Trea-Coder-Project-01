const assert = require('assert');
const http = require('http');

const BASE_URL = 'http://localhost:8080/api';

function request(options, body = null) {
  return new Promise((resolve, reject) => {
    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => data += chunk);
      res.on('end', () => {
        try {
          resolve({
            statusCode: res.statusCode,
            data: JSON.parse(data)
          });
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

function get(path) {
  return request({
    method: 'GET',
    hostname: 'localhost',
    port: 8080,
    path: '/api' + path,
    headers: { 'Content-Type': 'application/json' }
  });
}

function post(path, body) {
  return request({
    method: 'POST',
    hostname: 'localhost',
    port: 8080,
    path: '/api' + path,
    headers: { 'Content-Type': 'application/json' }
  }, body);
}

function put(path, body) {
  return request({
    method: 'PUT',
    hostname: 'localhost',
    port: 8080,
    path: '/api' + path,
    headers: { 'Content-Type': 'application/json' }
  }, body);
}

function del(path) {
  return request({
    method: 'DELETE',
    hostname: 'localhost',
    port: 8080,
    path: '/api' + path,
    headers: { 'Content-Type': 'application/json' }
  });
}

async function runTests() {
  console.log('========================================');
  console.log('🚀 施工现场安全巡查系统 - Hazard 流程测试');
  console.log('========================================\n');

  let hazardId = null;
  let rectificationId = null;

  try {
    console.log('📋 测试 1: 健康检查');
    const health = await get('/health');
    assert.strictEqual(health.statusCode, 200, '健康检查应该返回 200');
    console.log('   ✅ 健康检查通过\n');

    console.log('⚠️ 测试 2: 隐患上报 - 成功');
    const newHazard = {
      planId: 'IP001',
      title: '测试隐患-脚手架安全',
      description: '脚手架搭设不符合规范，缺少扫地杆',
      area: 'A区主楼西侧',
      riskLevel: 'high',
      discoverer: '张安全',
      discovererRole: '安全员',
      discoverDate: '2026-05-15',
      responsiblePerson: '刘施工',
      responsiblePersonRole: '施工班组长',
      deadline: '2026-05-20'
    };
    const createResult = await post('/hazards', newHazard);
    assert.strictEqual(createResult.statusCode, 200, '创建隐患应该返回 200');
    assert.strictEqual(createResult.data.success, true, '创建应该成功');
    assert.ok(createResult.data.data.id, '应该返回隐患ID');
    assert.strictEqual(createResult.data.data.status, 'rectifying', '初始状态应该是整改中');
    assert.strictEqual(createResult.data.data.deadline, '2026-05-20', '截止日期应该正确保存');
    assert.strictEqual(createResult.data.data.planId, 'IP001', '关联计划ID应该正确保存');
    hazardId = createResult.data.data.id;
    console.log(`   ✅ 隐患上报成功 ID: ${hazardId}`);
    console.log(`   ✅ 状态: ${createResult.data.data.status}`);
    console.log(`   ✅ deadline: ${createResult.data.data.deadline}\n`);

    console.log('⚠️ 测试 3: 隐患上报 - 必填项缺失报错');
    const badHazard = {
      title: '不完整的隐患',
      area: '测试区域'
    };
    const badResult = await post('/hazards', badHazard);
    assert.strictEqual(badResult.statusCode, 400, '缺失必填项应该返回 400');
    assert.strictEqual(badResult.data.success, false, '应该返回失败');
    console.log('   ✅ 必填项校验通过，正确返回错误');
    console.log(`   ✅ 错误信息: ${badResult.data.message}\n`);

    console.log('⚠️ 测试 4: 获取隐患详情');
    const detailResult = await get(`/hazards/${hazardId}`);
    assert.strictEqual(detailResult.statusCode, 200, '获取详情应该返回 200');
    assert.strictEqual(detailResult.data.success, true, '获取详情应该成功');
    assert.strictEqual(detailResult.data.data.id, hazardId, 'ID应该匹配');
    assert.ok(Array.isArray(detailResult.data.data.rectifications), '应该包含整改记录数组');
    assert.ok(Array.isArray(detailResult.data.data.reviews), '应该包含复验记录数组');
    console.log('   ✅ 隐患详情获取成功');
    console.log(`   ✅ 包含整改记录字段: ${Array.isArray(detailResult.data.data.rectifications)}`);
    console.log(`   ✅ 包含复验记录字段: ${Array.isArray(detailResult.data.data.reviews)}\n`);

    console.log('⚠️ 测试 5: 隐患编辑');
    const updateData = {
      title: '测试隐患-脚手架安全（已更新）',
      description: '脚手架搭设不符合规范，缺少扫地杆和连墙件',
      deadline: '2026-05-21'
    };
    const updateResult = await put(`/hazards/${hazardId}`, updateData);
    assert.strictEqual(updateResult.statusCode, 200, '更新应该返回 200');
    assert.strictEqual(updateResult.data.success, true, '更新应该成功');
    assert.strictEqual(updateResult.data.data.title, updateData.title, '标题应该更新');
    assert.strictEqual(updateResult.data.data.deadline, '2026-05-21', '截止日期应该更新');
    console.log('   ✅ 隐患编辑成功');
    console.log(`   ✅ 新标题: ${updateResult.data.data.title}`);
    console.log(`   ✅ 新截止日期: ${updateResult.data.data.deadline}\n`);

    console.log('⚠️ 测试 6: 提交整改');
    const rectificationData = {
      description: '已按规范要求增设扫地杆和连墙件，完成整改',
      rectifier: '刘施工',
      rectifierRole: '施工班组长'
    };
    const rectifyResult = await post(`/hazards/${hazardId}/rectify`, rectificationData);
    assert.strictEqual(rectifyResult.statusCode, 200, '提交整改应该返回 200');
    assert.strictEqual(rectifyResult.data.success, true, '提交整改应该成功');
    assert.ok(rectifyResult.data.data.id, '应该返回整改记录ID');
    assert.strictEqual(rectifyResult.data.data.hazardId, hazardId, '整改记录应该关联正确的隐患');
    assert.strictEqual(rectifyResult.data.data.status, 'pending_review', '整改记录状态应该是待复验');
    rectificationId = rectifyResult.data.data.id;
    console.log(`   ✅ 整改提交成功 ID: ${rectificationId}`);
    console.log(`   ✅ 整改状态: ${rectifyResult.data.data.status}\n`);

    console.log('⚠️ 测试 7: 复验 - 使用正确的整改ID');
    const reviewData = {
      rectificationId: rectificationId,
      result: 'pass',
      description: '整改合格，脚手架搭设符合安全规范要求',
      reviewer: '张安全',
      reviewerRole: '安全员'
    };
    const reviewResult = await post(`/hazards/${hazardId}/review`, reviewData);
    assert.strictEqual(reviewResult.statusCode, 200, '复验应该返回 200');
    assert.strictEqual(reviewResult.data.success, true, '复验应该成功');
    assert.ok(reviewResult.data.data.id, '应该返回复验记录ID');
    assert.strictEqual(reviewResult.data.data.rectificationId, rectificationId, '应该关联正确的整改记录');
    console.log(`   ✅ 复验成功 ID: ${reviewResult.data.data.id}`);
    console.log(`   ✅ 关联整改ID: ${reviewResult.data.data.rectificationId}\n`);

    console.log('⚠️ 测试 8: 验证闭环后状态');
    const closedDetail = await get(`/hazards/${hazardId}`);
    assert.strictEqual(closedDetail.data.data.status, 'closed', '隐患状态应该变为已闭环');
    assert.strictEqual(closedDetail.data.data.rectifications.length, 1, '应该有1条整改记录');
    assert.strictEqual(closedDetail.data.data.rectifications[0].status, 'approved', '整改记录应该已通过');
    assert.strictEqual(closedDetail.data.data.reviews.length, 1, '应该有1条复验记录');
    console.log('   ✅ 隐患状态已闭环');
    console.log(`   ✅ 整改记录状态: ${closedDetail.data.data.rectifications[0].status}`);
    console.log(`   ✅ 复验记录数量: ${closedDetail.data.data.reviews.length}\n`);

    console.log('⚠️ 测试 9: 复验 - 整改记录不存在报错');
    const badReviewData = {
      rectificationId: 'RT-NON-EXISTENT',
      result: 'pass',
      description: '测试',
      reviewer: '张安全',
      reviewerRole: '安全员'
    };
    const badReviewResult = await post(`/hazards/${hazardId}/review`, badReviewData);
    assert.strictEqual(badReviewResult.statusCode, 404, '整改记录不存在应该返回 404');
    assert.strictEqual(badReviewResult.data.success, false, '应该返回失败');
    console.log('   ✅ 不存在整改记录校验通过');
    console.log(`   ✅ 错误信息: ${badReviewResult.data.message}\n`);

    console.log('⚠️ 测试 10: 复验 - 整改记录与隐患不匹配');
    const wrongHazardReviewData = {
      rectificationId: rectificationId,
      result: 'pass',
      description: '测试',
      reviewer: '张安全',
      reviewerRole: '安全员'
    };
    const mismatchResult = await post('/hazards/HZ002/review', wrongHazardReviewData);
    assert.strictEqual(mismatchResult.statusCode, 400, '整改记录与隐患不匹配应该返回 400');
    console.log('   ✅ 整改记录与隐患匹配校验通过');
    console.log(`   ✅ 错误信息: ${mismatchResult.data.message}\n`);

    console.log('⚠️ 测试 11: 复验 - 重复审核报错');
    const repeatReviewData = {
      rectificationId: rectificationId,
      result: 'pass',
      description: '重复审核测试',
      reviewer: '张安全',
      reviewerRole: '安全员'
    };
    const repeatResult = await post(`/hazards/${hazardId}/review`, repeatReviewData);
    assert.strictEqual(repeatResult.statusCode, 400, '重复审核应该返回 400');
    console.log('   ✅ 重复审核校验通过');
    console.log(`   ✅ 错误信息: ${repeatResult.data.message}\n`);

    console.log('⚠️ 测试 12: 获取隐患列表和统计');
    const listResult = await get('/hazards');
    const statsResult = await get('/hazards/statistics/summary');
    assert.strictEqual(listResult.statusCode, 200, '获取列表应该返回 200');
    assert.strictEqual(statsResult.statusCode, 200, '获取统计应该返回 200');
    assert.ok(listResult.data.data.length >= 1, '列表中应该有数据');
    assert.ok(statsResult.data.data.totalHazards >= 1, '统计中应该有数据');
    console.log(`   ✅ 隐患列表数量: ${listResult.data.data.length}`);
    console.log(`   ✅ 统计总数: ${statsResult.data.data.totalHazards}\n`);

    console.log('⚠️ 测试 13: 获取逾期隐患列表');
    const overdueResult = await get('/hazards?status=overdue');
    assert.strictEqual(overdueResult.statusCode, 200, '获取逾期列表应该返回 200');
    const allOverdue = overdueResult.data.data.every(h => h.status === 'overdue');
    assert.ok(allOverdue, '返回的应该都是逾期状态的隐患');
    console.log(`   ✅ 逾期隐患数量: ${overdueResult.data.data.length}`);
    console.log(`   ✅ 全部为逾期状态: ${allOverdue}\n`);

    console.log('========================================');
    console.log('✅ 所有测试通过！');
    console.log('========================================');
    console.log('\n📊 测试汇总:');
    console.log('   - 隐患上报: ✅');
    console.log('   - 必填项校验: ✅');
    console.log('   - 隐患详情: ✅');
    console.log('   - 隐患编辑: ✅');
    console.log('   - 整改提交: ✅');
    console.log('   - 复验审核: ✅');
    console.log('   - 状态闭环: ✅');
    console.log('   - 错误处理: ✅');
    console.log('   - 列表/统计: ✅');
    console.log('   - 逾期提醒: ✅');

  } catch (error) {
    console.error('\n❌ 测试失败:');
    console.error('   错误信息:', error.message);
    console.error('   堆栈:', error.stack);
    process.exit(1);
  }
}

runTests();
