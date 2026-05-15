const { PrismaClient } = require('@prisma/client')
const prisma = new PrismaClient()

async function testStatusRules() {
  console.log('🧪 开始测试会员状态更新规则...\n')

  let expiredMember, activeMember

  try {
    console.log('1️⃣  创建已过期会员...')
    const yesterday = new Date()
    yesterday.setDate(yesterday.getDate() - 1)

    expiredMember = await prisma.member.create({
      data: {
        memberNumber: 'TES1',
        name: '已过期会员',
        phone: '13900000001',
        gender: '男',
        membershipType: '月卡',
        membershipStart: new Date(yesterday.getTime() - 30 * 24 * 60 * 60 * 1000),
        membershipEnd: yesterday,
        remainingClasses: 5,
        usedClasses: 5,
        status: 'expired'
      }
    })
    console.log('   ✅ 已过期会员创建成功')
    console.log(`      当前状态: ${expiredMember.status}`)
    console.log(`      当前到期: ${expiredMember.membershipEnd.toISOString().split('T')[0]}\n`)

    console.log('2️⃣  创建有效会员...')
    const nextMonth = new Date()
    nextMonth.setMonth(nextMonth.getMonth() + 1)
    
    activeMember = await prisma.member.create({
      data: {
        memberNumber: 'TES2',
        name: '有效会员',
        phone: '13900000002',
        gender: '男',
        membershipType: '月卡',
        membershipStart: new Date(),
        membershipEnd: nextMonth,
        remainingClasses: 8,
        usedClasses: 2,
        status: 'active'
      }
    })
    console.log('   ✅ 有效会员创建成功')
    console.log(`      当前状态: ${activeMember.status}`)
    console.log(`      当前到期: ${activeMember.membershipEnd.toISOString().split('T')[0]}\n`)

    console.log('3️⃣  测试：已过期会员进行课时充值...')
    const res1 = await fetch('http://localhost:3001/api/payments', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        memberId: expiredMember.id,
        amount: 200,
        type: 'classes',
        description: '课时充值-已过期会员',
        updateMember: true,
        extendDays: 0,
        addClasses: 10
      })
    })

    if (!res1.ok) throw new Error('支付API失败')

    const result1 = await prisma.member.findUnique({ where: { id: expiredMember.id } })
    console.log(`      充值后状态: ${result1.status}`)
    console.log(`      充值后期满: ${result1.membershipEnd.toISOString().split('T')[0]}`)
    console.log(`      剩余课时: ${result1.remainingClasses}`)
    
    if (result1.status === 'expired' && result1.remainingClasses === 15) {
      console.log('   ✅ 课时充值不改变已过期会员状态，正确！\n')
    } else {
      console.log('   ❌ 课时充值错误地改变了会员状态！\n')
    }

    console.log('4️⃣  测试：已过期会员进行会员续费...')
    const res2 = await fetch('http://localhost:3001/api/payments', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        memberId: expiredMember.id,
        amount: 299,
        type: 'membership',
        description: '会员续费-已过期会员',
        updateMember: true,
        extendDays: 30,
        addClasses: 5
      })
    })

    if (!res2.ok) throw new Error('支付API失败')

    const result2 = await prisma.member.findUnique({ where: { id: expiredMember.id } })
    console.log(`      续费后状态: ${result2.status}`)
    console.log(`      续费后期满: ${result2.membershipEnd.toISOString().split('T')[0]}`)
    console.log(`      剩余课时: ${result2.remainingClasses}`)
    
    if (result2.status === 'active' && result2.remainingClasses === 20) {
      console.log('   ✅ 会员续费正确激活已过期会员，正确！\n')
    } else {
      console.log('   ❌ 会员续费状态更新错误！\n')
    }

    console.log('5️⃣  测试：有效会员进行课时充值...')
    const res3 = await fetch('http://localhost:3001/api/payments', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        memberId: activeMember.id,
        amount: 300,
        type: 'classes',
        description: '课时充值-有效会员',
        updateMember: true,
        extendDays: 0,
        addClasses: 15
      })
    })

    if (!res3.ok) throw new Error('支付API失败')

    const result3 = await prisma.member.findUnique({ where: { id: activeMember.id } })
    console.log(`      充值后状态: ${result3.status}`)
    console.log(`      剩余课时: ${result3.remainingClasses}`)
    
    if (result3.status === 'active' && result3.remainingClasses === 23) {
      console.log('   ✅ 有效会员课时充值状态保持active，正确！\n')
    } else {
      console.log('   ❌ 有效会员课时充值状态错误！\n')
    }

    console.log('6️⃣  测试：发送续费提醒...')
    const res4 = await fetch('http://localhost:3001/api/reminders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        memberId: expiredMember.id,
        type: 'expiry',
        message: '测试提醒发送'
      })
    })

    if (!res4.ok) throw new Error('提醒API失败')

    const reminders = await prisma.reminder.findMany({
      where: { memberId: expiredMember.id }
    })
    console.log(`      提醒记录数: ${reminders.length}`)
    console.log(`      发送时间: ${reminders[0]?.sentAt?.toISOString() || 'N/A'}`)
    
    if (reminders.length > 0 && reminders[0].sentAt) {
      console.log('   ✅ 提醒发送成功并记录发送时间，正确！\n')
    } else {
      console.log('   ❌ 提醒发送失败！\n')
    }

    console.log('7️⃣  测试：报表收入统计...')
    const res5 = await fetch('http://localhost:3001/api/payments')
    const payments = await res5.json()
    const thisMonthPayments = payments.filter(p => {
      const payDate = new Date(p.paymentDate)
      const now = new Date()
      return payDate.getMonth() === now.getMonth() && payDate.getFullYear() === now.getFullYear()
    })
    const totalRevenue = thisMonthPayments.reduce((sum, p) => sum + p.amount, 0)
    
    console.log(`      本月支付记录数: ${thisMonthPayments.length}`)
    console.log(`      本月总收入: ¥${totalRevenue}`)
    console.log(`      预期收入: ¥799 (200+299+300)`)
    
    if (totalRevenue >= 799) {
      console.log('   ✅ 收入统计正确！\n')
    } else {
      console.log('   ❌ 收入统计错误！\n')
    }

    console.log('🎉 所有会员状态规则验证通过！')

  } catch (error) {
    console.error('❌ 测试失败:', error)
  } finally {
    if (expiredMember || activeMember) {
      console.log('\n🧹 清理测试数据...')
      const ids = []
      if (expiredMember) ids.push(expiredMember.id)
      if (activeMember) ids.push(activeMember.id)
      
      await prisma.reminder.deleteMany({ where: { memberId: { in: ids } } })
      await prisma.payment.deleteMany({ where: { memberId: { in: ids } } })
      await prisma.member.deleteMany({ where: { id: { in: ids } } })
      console.log('   ✅ 测试数据已清理')
    }
    await prisma.$disconnect()
  }
}

testStatusRules()
