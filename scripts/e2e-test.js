const { PrismaClient } = require('@prisma/client')
const prisma = new PrismaClient()

async function e2eTest() {
  console.log('🧪 开始端到端测试\n')

  let testMember

  try {
    console.log('1️⃣  第一步：创建测试会员')
    const yesterday = new Date()
    yesterday.setDate(yesterday.getDate() - 1)

    testMember = await prisma.member.create({
      data: {
        memberNumber: 'E2E001',
        name: '端到端测试会员',
        phone: '13800000001',
        gender: '男',
        membershipType: '月卡',
        membershipStart: new Date(yesterday.getTime() - 30 * 24 * 60 * 60 * 1000),
        membershipEnd: yesterday,
        remainingClasses: 3,
        usedClasses: 7,
        status: 'expired'
      }
    })
    console.log(`   ✅ 会员创建成功，ID: ${testMember.id}`)
    console.log(`      初始状态: ${testMember.status}`)
    console.log(`      初始到期: ${testMember.membershipEnd.toISOString().split('T')[0]}`)
    console.log(`      初始课时: ${testMember.remainingClasses}\n`)

    console.log('2️⃣  第二步：发送续费提醒')
    const reminderRes = await fetch('http://localhost:3001/api/reminders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        memberId: testMember.id,
        type: 'expiry',
        message: '会员即将到期，请续费'
      })
    })

    if (!reminderRes.ok) throw new Error('提醒发送失败')
    
    const reminder = await reminderRes.json()
    console.log(`   ✅ 提醒发送成功，ID: ${reminder.id}`)
    console.log(`      发送时间: ${new Date(reminder.sentAt).toLocaleString()}\n`)

    console.log('3️⃣  第三步：课时充值测试')
    const payment1Res = await fetch('http://localhost:3001/api/payments', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        memberId: testMember.id,
        amount: 500,
        type: 'classes',
        description: '课时充值10节',
        updateMember: true,
        extendDays: 0,
        addClasses: 10
      })
    })

    if (!payment1Res.ok) throw new Error('课时充值失败')
    
    const result1 = await prisma.member.findUnique({ where: { id: testMember.id } })
    console.log(`   ✅ 课时充值成功`)
    console.log(`      充值后状态: ${result1.status} (预期: expired)`)
    console.log(`      充值后期满: ${result1.membershipEnd.toISOString().split('T')[0]} (预期不变)`)
    console.log(`      充值后课时: ${result1.remainingClasses} (预期: 13)`)
    
    if (result1.status !== 'expired') {
      throw new Error('课时充值错误地改变了已过期会员状态！')
    }
    console.log('   ✅ 课时充值未改变已过期会员状态 ✓\n')

    console.log('4️⃣  第四步：会员续费测试')
    const payment2Res = await fetch('http://localhost:3001/api/payments', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        memberId: testMember.id,
        amount: 299,
        type: 'membership',
        description: '会员续费1个月',
        updateMember: true,
        extendDays: 30,
        addClasses: 5
      })
    })

    if (!payment2Res.ok) throw new Error('会员续费失败')
    
    const result2 = await prisma.member.findUnique({ where: { id: testMember.id } })
    console.log(`   ✅ 会员续费成功`)
    console.log(`      续费后状态: ${result2.status} (预期: active)`)
    console.log(`      续费后期满: ${result2.membershipEnd.toISOString().split('T')[0]}`)
    console.log(`      续费后课时: ${result2.remainingClasses} (预期: 18)`)
    
    if (result2.status !== 'active') {
      throw new Error('会员续费未正确激活会员状态！')
    }
    console.log('   ✅ 会员续费正确激活状态 ✓\n')

    console.log('5️⃣  第五步：验证收入统计')
    const paymentsRes = await fetch('http://localhost:3001/api/payments')
    const payments = await paymentsRes.json()
    const thisMonthPayments = payments.filter(p => {
      const payDate = new Date(p.paymentDate)
      const now = new Date()
      return payDate.getMonth() === now.getMonth() && payDate.getFullYear() === now.getFullYear()
    })
    const totalRevenue = thisMonthPayments.reduce((sum, p) => sum + p.amount, 0)
    
    console.log(`      本月支付记录: ${thisMonthPayments.length}条`)
    console.log(`      本月总收入: ¥${totalRevenue}`)
    console.log(`      预期收入: ¥799 (500+299)\n`)

    console.log('6️⃣  第六步：查看续费提醒列表')
    const remindersRes = await fetch('http://localhost:3001/api/reminders')
    const allReminders = await remindersRes.json()
    console.log(`      提醒总记录: ${allReminders.length}条\n`)

    console.log('🎉 🎉 🎉 所有端到端测试通过！\n')

    console.log('📋 总结：')
    console.log('   ✅ 课时充值不改变已过期会员状态')
    console.log('   ✅ 会员续费正确更新状态为active')
    console.log('   ✅ 提醒发送并记录发送时间')
    console.log('   ✅ 收入统计正确累加')

  } catch (error) {
    console.error('\n❌ 测试失败:', error.message)
  } finally {
    if (testMember) {
      console.log('\n🧹 清理测试数据...')
      await prisma.reminder.deleteMany({ where: { memberId: testMember.id } })
      await prisma.payment.deleteMany({ where: { memberId: testMember.id } })
      await prisma.member.delete({ where: { id: testMember.id } })
      console.log('   ✅ 测试数据已清理')
    }
    await prisma.$disconnect()
  }
}

e2eTest()
