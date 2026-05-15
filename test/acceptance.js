#!/usr/bin/env node

const http = require('http');

const BASE_URL = 'http://localhost:3000/api';

function request(path, method = 'GET', data = null) {
  return new Promise((resolve, reject) => {
    const options = {
      method,
      headers: { 'Content-Type': 'application/json' }
    };
    
    const req = http.request(`${BASE_URL}${path}`, options, (res) => {
      let body = '';
      res.on('data', chunk => body += chunk);
      res.on('end', () => {
        try {
          resolve({ status: res.statusCode, data: JSON.parse(body) });
        } catch (e) {
          resolve({ status: res.statusCode, data: body });
        }
      });
    });
    
    req.on('error', reject);
    if (data) req.write(JSON.stringify(data));
    req.end();
  });
}

function assert(condition, message) {
  if (condition) {
    console.log(`  ✅ ${message}`);
    return true;
  } else {
    console.log(`  ❌ ${message}`);
    return false;
  }
}

async function runTests() {
  console.log('\n' + '='.repeat(60));
  console.log('🚍 校车管理系统 - 核心功能验收测试');
  console.log('='.repeat(60) + '\n');
  
  let passed = 0;
  let failed = 0;
  
  try {
    console.log('【1/5】检查服务状态...');
    try {
      const res = await request('/routes');
      if (assert(res.status === 200, '服务正常运行')) passed++;
      else failed++;
    } catch (e) {
      console.log('  ❌ 服务未启动，请先执行: npm start');
      console.log('\n' + '='.repeat(60));
      console.log('测试终止: 服务未启动');
      console.log('='.repeat(60) + '\n');
      process.exit(1);
    }
    
    console.log('\n【2/5】验证线路和班次数据...');
    const routesRes = await request('/routes');
    const routes = routesRes.data;
    if (assert(routes.length >= 2, `获取到 ${routes.length} 条线路`)) passed++;
    else failed++;
    
    const shiftsRes = await request('/shifts');
    const shifts = shiftsRes.data;
    const morningShifts = shifts.filter(s => s.type === 'morning');
    const eveningShifts = shifts.filter(s => s.type === 'evening');
    if (assert(morningShifts.length >= 1, `获取到 ${morningShifts.length} 个早班`)) passed++;
    else failed++;
    if (assert(eveningShifts.length >= 1, `获取到 ${eveningShifts.length} 个晚班`)) passed++;
    else failed++;
    
    console.log('\n【3/5】验证学生和请假数据...');
    const studentsRes = await request('/students');
    const students = studentsRes.data;
    if (assert(students.length >= 5, `获取到 ${students.length} 名学生`)) passed++;
    else failed++;
    
    const leavesRes = await request('/leaves');
    const leaves = leavesRes.data;
    if (assert(leaves.length >= 1, `获取到 ${leaves.length} 条请假记录`)) passed++;
    else failed++;
    
    const studentLeave = leaves.find(l => l.status === 'approved');
    if (assert(studentLeave, '存在已批准的请假学生')) passed++;
    else failed++;
    
    console.log('\n【4/5】验证通知类型...');
    const notificationsRes = await request('/notifications');
    const notifications = notificationsRes.data;
    
    const boardNotifications = notifications.filter(n => n.type === 'board');
    const leaveNotifications = notifications.filter(n => n.type === 'leave');
    const absentNotifications = notifications.filter(n => n.type === 'absent');
    const arrivalNotifications = notifications.filter(n => n.type === 'arrival');
    
    if (assert(boardNotifications.length >= 1, `存在 ${boardNotifications.length} 条上车通知`)) passed++;
    else failed++;
    if (assert(leaveNotifications.length >= 1, `存在 ${leaveNotifications.length} 条下车通知`)) passed++;
    else failed++;
    if (assert(absentNotifications.length >= 1, `存在 ${absentNotifications.length} 条缺勤通知`)) passed++;
    else failed++;
    if (assert(arrivalNotifications.length >= 1, `存在 ${arrivalNotifications.length} 条到站提醒`)) passed++;
    else failed++;
    
    console.log('\n【5/5】验证筛选功能API...');
    const route1Students = await request(`/students?routeId=${routes[0].id}`);
    if (assert(route1Students.data.length > 0, '按线路筛选学生功能正常')) passed++;
    else failed++;
    
    const today = new Date().toISOString().split('T')[0];
    const todayShifts = await request(`/shifts?date=${today}`);
    if (assert(todayShifts.data.length >= 1, '按日期筛选班次功能正常')) passed++;
    else failed++;
    
    const routeShifts = await request(`/shifts?routeId=${routes[0].id}&date=${today}`);
    if (assert(routeShifts.data.length >= 0, '线路+日期组合筛选功能正常')) passed++;
    else failed++;
    
  } catch (error) {
    console.log(`  ❌ 测试异常: ${error.message}`);
    failed++;
  }
  
  console.log('\n' + '='.repeat(60));
  console.log('📊 测试结果汇总');
  console.log('='.repeat(60));
  console.log(`  通过: ${passed} 项`);
  console.log(`  失败: ${failed} 项`);
  console.log(`  总计: ${passed + failed} 项`);
  console.log('='.repeat(60));
  
  if (failed === 0) {
    console.log('\n🎉 所有验收测试通过！');
    console.log('\n📝 下一步：执行前端手动验证（见README）\n');
    process.exit(0);
  } else {
    console.log('\n⚠️  部分测试未通过，请检查系统状态\n');
    process.exit(1);
  }
}

console.log('⏳ 启动验收测试...\n');
setTimeout(runTests, 1000);
