const http = require('http');

const API_HOST = 'localhost';
const API_PORT = 3000;

let testResults = [];
let assertions = [];

function logTest(name, passed, message = '') {
  const status = passed ? '✅ PASS' : '❌ FAIL';
  console.log(`${status}: ${name}`);
  if (message) console.log(`   ${message}`);
  testResults.push({ name, passed, message });
}

function assert(name, actual, expected, description = '') {
  const passed = actual === expected;
  assertions.push({ name, actual, expected, passed });
  logTest(name, passed, description || `期望: ${expected}, 实际: ${actual}`);
  return passed;
}

function assertContains(name, str, substring, description = '') {
  const passed = str && str.toString().includes(substring);
  assertions.push({ name, actual: str, expected: `包含 "${substring}"`, passed });
  logTest(name, passed, description || `期望包含: "${substring}", 实际: "${str}"`);
  return passed;
}

function assertGreater(name, actual, expected, description = '') {
  const passed = actual > expected;
  assertions.push({ name, actual, expected: `> ${expected}`, passed });
  logTest(name, passed, description || `期望: > ${expected}, 实际: ${actual}`);
  return passed;
}

function request(method, path, body = null) {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: API_HOST,
      port: API_PORT,
      path: '/api' + path,
      method: method,
      headers: {
        'Content-Type': 'application/json'
      }
    };

    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          resolve({ statusCode: res.statusCode, data: JSON.parse(data) });
        } catch (e) {
          resolve({ statusCode: res.statusCode, data });
        }
      });
    });

    req.on('error', reject);
    if (body) req.write(JSON.stringify(body));
    req.end();
  });
}

async function runFullFlowTest() {
  console.log('\n' + '='.repeat(60));
  console.log('餐饮门店管理系统 - 完整业务链路验收测试');
  console.log('='.repeat(60));

  try {
    console.log('\n📋 步骤 0: 检查系统健康状态');
    const tablesRes = await request('GET', '/tables');
    assert('系统可访问', tablesRes.statusCode, 200);
    assert('桌台数据返回成功', tablesRes.data.success, true);
    assert('桌台数量正确', tablesRes.data.data.length, 8);

    const dishesRes = await request('GET', '/dishes');
    assert('菜品数据返回成功', dishesRes.data.success, true);

    const dishes = dishesRes.data.data;
    const dish1 = dishes.find(d => d.name === '宫保鸡丁'); 
    const dish2 = dishes.find(d => d.name === '麻婆豆腐');
    const dish3 = dishes.find(d => d.name === '米饭');
    const dish4 = dishes.find(d => d.name === '红烧肉');

    console.log('\n' + '-'.repeat(60));
    console.log('👨‍💼 服务员端 - 开单下单流程');
    console.log('-'.repeat(60));

    const tableId = 1;
    const openRes = await request('POST', `/tables/${tableId}/open`);
    assert('开单成功', openRes.data.success, true);
    const orderId = openRes.data.data.order.id;
    console.log(`   创建订单ID: ${orderId}`);

    const orderItems = [
      { dishId: dish1.id, quantity: 1 },
      { dishId: dish2.id, quantity: 1 },
      { dishId: dish3.id, quantity: 2 }
    ];
    const createOrderRes = await request('POST', '/orders', {
      tableId,
      items: orderItems
    });
    assert('下单成功', createOrderRes.data.success, true);
    assert('订单包含3个菜品', createOrderRes.data.data.items.length, 3);

    const orderRes = await request('GET', `/orders/${tableId}`);
    assert('订单查询成功', orderRes.data.success, true);
    assert('订单状态正确 (pending)', orderRes.data.data.status, 'pending');

    const stock1After = (await request('GET', '/dishes')).data.data.find(d => d.id === dish1.id).stock;
    console.log(`   ${dish1.name} 下单后库存: ${stock1After}`);

    console.log('\n' + '-'.repeat(60));
    console.log('👨‍🍳 后厨端 - 接单与标记缺菜流程');
    console.log('-'.repeat(60));

    const items = orderRes.data.data.items;
    const item1 = items.find(i => i.dishId === dish1.id);
    const item2 = items.find(i => i.dishId === dish2.id);
    const item3 = items.find(i => i.dishId === dish3.id);

    const acceptRes = await request('POST', `/orders/${orderId}/items/${item1.id}/accept`);
    assert('后厨接单成功', acceptRes.data.success, true);

    const orderRes2 = await request('GET', `/orders/${tableId}`);
    const acceptedItem = orderRes2.data.data.items.find(i => i.id === item1.id);
    assert('菜品状态变为制作中', acceptedItem.status, 'preparing');

    const missingRes = await request('POST', `/orders/${orderId}/items/${item2.id}/missing`);
    assert('标记缺菜成功', missingRes.data.success, true);

    const orderRes3 = await request('GET', `/orders/${tableId}`);
    const missingItem = orderRes3.data.data.items.find(i => i.id === item2.id);
    assert('缺菜状态正确 (missing_pending)', missingItem.status, 'missing_pending');
    assert('订单状态变为有问题', orderRes3.data.data.status, 'has_issue');

    console.log('\n' + '-'.repeat(60));
    console.log('👨‍💼 服务员端 - 处理缺菜 (退菜+换菜)');
    console.log('-'.repeat(60));

    const refundRes = await request('POST', `/orders/${orderId}/items/${item2.id}/handle-missing`, {
      action: 'refund'
    });
    assert('退菜处理成功', refundRes.data.success, true);

    const orderRes4 = await request('GET', `/orders/${tableId}`);
    const refundedItem = orderRes4.data.data.items.find(i => i.id === item2.id);
    assert('退菜后状态正确', refundedItem.status, 'missing');

    const stock2Refund = (await request('GET', '/dishes')).data.data.find(d => d.id === dish2.id).stock;
    assert('退菜后库存已返还', stock2Refund, dish2.stock);

    const missing2Res = await request('POST', `/orders/${orderId}/items/${item3.id}/missing`);
    assert('标记第二道菜品缺菜成功', missing2Res.data.success, true);

    const exchangeRes = await request('POST', `/orders/${orderId}/items/${item3.id}/handle-missing`, {
      action: 'exchange',
      newDishId: dish4.id
    });
    assert('换菜处理成功', exchangeRes.data.success, true);

    const orderRes5 = await request('GET', `/orders/${tableId}`);
    const exchangedItem = orderRes5.data.data.items.find(i => i.id === item3.id);
    assert('换出菜品状态正确', exchangedItem.status, 'exchanged');

    const newItem = orderRes5.data.data.items.find(i => i.dishId === dish4.id);
    assert('换入新菜品已添加', !!newItem, true);
    assert('新菜品状态正确', newItem.status, 'pending');
    assert('新菜品来源标记正确', newItem.exchangedFromName, dish3.name);

    const stock3Exchange = (await request('GET', '/dishes')).data.data.find(d => d.id === dish3.id).stock;
    const stock4Exchange = (await request('GET', '/dishes')).data.data.find(d => d.id === dish4.id).stock;
    assert('换出菜品库存已返还', stock3Exchange, dish3.stock);
    assert('换入菜品库存已扣减', stock4Exchange, dish4.stock - 2);

    console.log('\n' + '-'.repeat(60));
    console.log('👨‍🍳 后厨端 - 完成所有菜品');
    console.log('-'.repeat(60));

    const complete1Res = await request('POST', `/orders/${orderId}/items/${item1.id}/complete`);
    assert('宫保鸡丁出餐完成', complete1Res.data.success, true);

    const complete2Res = await request('POST', `/orders/${orderId}/items/${newItem.id}/accept`);
    assert('新换菜品接单成功', complete2Res.data.success, true);

    const complete3Res = await request('POST', `/orders/${orderId}/items/${newItem.id}/complete`);
    assert('新换菜品出餐完成', complete3Res.data.success, true);

    const orderRes6 = await request('GET', `/orders/${tableId}`);
    assert('订单状态变为就绪', orderRes6.data.data.status, 'ready');

    console.log('\n' + '-'.repeat(60));
    console.log('💰 收银员端 - 账单校验与结账');
    console.log('-'.repeat(60));

    const billRes = await request('GET', `/bills/${tableId}`);
    assert('账单查询成功', billRes.data.success, true);

    const bill = billRes.data.data;
    assert('可以结账 (canCheckout)', bill.canCheckout, true);
    assert('账单包含正确数量的有效菜品', bill.items.length, 2);
    assert('已换出菜品单独记录', bill.exchangedOutItems.length, 1);

    const expectedAmount = (dish1.price * 1) + (dish4.price * 2);
    assert(`账单金额正确 (退菜已扣除、换菜按新菜计价)`, bill.totalAmount, expectedAmount);
    console.log(`   账单总金额: ¥${bill.totalAmount} = ${dish1.name}¥${dish1.price} + ${dish4.name}¥${dish4.price}×2`);

    const payRes = await request('POST', `/bills/${tableId}/pay`, { paymentMethod: 'cash' });
    assert('结账支付成功', payRes.data.success, true);
    assert('订单状态变为完成', payRes.data.data.status, 'completed');

    const tablesAfterPay = await request('GET', '/tables');
    const tableAfterPay = tablesAfterPay.data.data.find(t => t.id === tableId);
    assert('结账后桌台状态变为空闲', tableAfterPay.status, 'available');

    console.log('\n' + '-'.repeat(60));
    console.log('👨‍💻 店长端 - 数据统计验证');
    console.log('-'.repeat(60));

    const statsRes = await request('GET', '/stats');
    assert('统计数据查询成功', statsRes.data.success, true);

    const stats = statsRes.data.data;
    assert('今日营业额统计正确', stats.totalRevenue, expectedAmount);
    assert('已完成订单数正确', stats.completedOrders, 1);
    assert('桌台占用数量正确', stats.occupiedTables, 0);
    console.log(`   今日营业额: ¥${stats.totalRevenue}`);

    console.log('\n' + '='.repeat(60));
    console.log('📊 测试结果汇总');
    console.log('='.repeat(60));
    
    const passed = assertions.filter(a => a.passed).length;
    const total = assertions.length;
    const failed = total - passed;

    console.log(`\n总测试数: ${total}`);
    console.log(`✅ 通过: ${passed}`);
    console.log(`❌ 失败: ${failed}`);
    console.log(`通过率: ${((passed / total) * 100).toFixed(1)}%`);

    if (failed > 0) {
      console.log('\n❌ 失败的断言:');
      assertions.filter(a => !a.passed).forEach(a => {
        console.log(`   - ${a.name}: 期望 "${a.expected}", 实际 "${a.actual}"`);
      });
      process.exit(1);
    } else {
      console.log('\n🎉 所有测试通过！完整业务链路验收成功！');
      console.log('\n✅ 验证的链路节点:');
      console.log('   1. 服务员开单 → 下单');
      console.log('   2. 后厨接单 → 标记缺菜');
      console.log('   3. 服务员退菜处理 (库存返还、不计费)');
      console.log('   4. 服务员换菜处理 (库存调整、新菜下单)');
      console.log('   5. 后厨完成所有菜品');
      console.log('   6. 收银账单校验 (金额正确、可结账)');
      console.log('   7. 收银结账支付 (桌台释放、订单完成)');
      console.log('   8. 店长数据统计 (营业额计算正确)');
      process.exit(0);
    }

  } catch (error) {
    console.error('\n❌ 测试执行出错:', error.message);
    console.error(error.stack);
    process.exit(1);
  }
}

runFullFlowTest();
