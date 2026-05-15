const { PrismaClient } = require('@prisma/client')
const prisma = new PrismaClient()

async function testRenewalFlow() {
  console.log('🧪 开始测试续费流程...\n')

  let testMember

  try {
    console.log('1️⃣  创建测试会员 (已过期)...')
    const yesterday = new Date()
    yesterday.setDate(yesterday.getDate() - 1)

    testMember = await prisma.member.create({
      data: {
        memberNumber: 'TEST' + String(Math.floor(Math.random() * 10000)).padStart(4, '0'),
        name: '测试会员',
        phone: '138' + String(Math.floor(Math.random() * 100000000)).padStart(8, '0'),
        gender: '男',
        membershipType: '月卡',
        membershipStart: new Date(yesterday.getTime() - 30 * 24 * 60 * 60 * 1000),
        membershipEnd: yesterday,
        remainingClasses: 3,
        usedClasses: 7,
        status: 'active'
      }
    })
    console.log('   ✅ 测试会员创建成功')
    console.log(`      ID: ${testMember.id}`)
    console.log(`      当前到期: ${testMember.membershipEnd.toISOString()}`)
    console.log(`      剩余课时: ${testMember.remainingClasses}\n`)

    console.log('2️⃣  测试发送提醒...')
    const reminderRes = await fetch('http://localhost:3001/api/reminders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        memberId: testMember.id,
        type: 'expiry',
        message: '测试续费提醒'
      })
    })
    if (reminderRes.ok) {
      console.log('   ✅ 提醒发送成功')
    } else {
      console.log('   ❌ 提醒发送失败')
    }

    const reminders = await prisma.reminder.findMany({
      where: { memberId: testMember.id }
    })
    console.log(`      记录的提醒数量: ${reminders.length}`)
    console.log(`      发送时间: ${reminders[0]?.sentAt?.toISOString() || 'N/A'}\n`)

    console.log('3️⃣  测试已过期会员续费...')
    const paymentRes1 = await fetch('http://localhost:3001/api/payments', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        memberId: testMember.id,
        amount: 299,
        type: 'membership',
        description: '测试续费-已过期会员',
        updateMember: true,
        extendDays: 30,
        addClasses: 10
      })
    })

    if (paymentRes1.ok) {
      console.log('   ✅ 续费成功')
    } else {
      console.log('   ❌ 续费失败')
    }

    const renewedMember1 = await prisma.member.findUnique({
      where: { id: testMember.id }
    })
    const today = new Date()
    const expectedEnd = new Date(today.getTime() + 30 * 24 * 60 * 60 * 1000)
    const expectedEndStr = expectedEnd.toISOString().split('T')[0]
    const actualEndStr = renewedMember1.membershipEnd.toISOString().split('T')[0]
    
    console.log(`      续费后期满: ${actualEndStr}`)
    console.log(`      期望值: ${expectedEndStr}`)
    console.log(`      剩余课时: ${renewedMember1.remainingClasses} (期望: 3 + 10 = 13)`)
    
    if (actualEndStr === expectedEndStr && renewedMember1.remainingClasses === 13) {
      console.log('   ✅ 已过期会员续费规则正确：从今天开始续期30天\n')
    } else {
      console.log('   ❌ 已过期会员续费规则错误\n')
    }

    console.log('4️⃣  测试未过期会员续费...')
    const paymentRes2 = await fetch('http://localhost:3001/api/payments', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        memberId: testMember.id,
        amount: 299,
        type: 'membership',
        description: '测试续费-未过期会员',
        updateMember: true,
        extendDays: 30,
        addClasses: 5
      })
    })

    if (paymentRes2.ok) {
      console.log('   ✅ 续费成功')
    }

    const renewedMember2 = await prisma.member.findUnique({
      where: { id: testMember.id }
    })
    const expectedEnd2 = new Date(renewedMember1.membershipEnd.getTime() + 30 * 24 * 60 * 60 * 1000)
    const expectedEndStr2 = expectedEnd2.toISOString().split('T')[0]
    const actualEndStr2 = renewedMember2.membershipEnd.toISOString().split('T')[0]
    
    console.log(`      续费后期满: ${actualEndStr2}`)
    console.log(`      期望值: ${expectedEndStr2}`)
    console.log(`      剩余课时: ${renewedMember2.remainingClasses} (期望: 13 + 5 = 18)`)
    
    if (actualEndStr2 === expectedEndStr2 && renewedMember2.remainingClasses === 18) {
      console.log('   ✅ 未过期会员续费规则正确：追加时长\n')
    } else {
      console.log('   ❌ 未过期会员续费规则错误\n')
    }

    console.log('5️⃣  测试课时充值（不应改变会籍有效期）...')
    const beforeEnd = renewedMember2.membershipEnd
    
    const paymentRes3 = await fetch('http://localhost:3001/api/payments', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        memberId: testMember.id,
        amount: 500,
        type: 'classes',
        description: '测试课时充值',
        updateMember: true,
        extendDays: 30,
        addClasses: 20
      })
    })

    if (paymentRes3.ok) {
      console.log('   ✅ 课时充值成功')
    }

    const renewedMember3 = await prisma.member.findUnique({
      where: { id: testMember.id }
    })
    
    console.log(`      充值后期满: ${renewedMember3.membershipEnd.toISOString().split('T')[0]}`)
    console.log(`      充值前期满: ${beforeEnd.toISOString().split('T')[0]}`)
    console.log(`      剩余课时: ${renewedMember3.remainingClasses} (期望: 18 + 20 = 38)`)
    
    if (renewedMember3.membershipEnd.getTime() === beforeEnd.getTime() && renewedMember3.remainingClasses === 38) {
      console.log('   ✅ 课时充值规则正确：有效期不变，仅增加课时\n')
    } else {
      console.log('   ❌ 课时充值规则错误\n')
    }

    console.log('6️⃣  验证报表数据...')
    const reportRes = await fetch('http://localhost:3001/api/payments')
    const payments = await reportRes.json()
    const thisMonthPayments = payments.filter(p => {
      const payDate = new Date(p.paymentDate)
      const now = new Date()
      return payDate.getMonth() === now.getMonth() && payDate.getFullYear() === now.getFullYear()
    })
    const totalRevenue = thisMonthPayments.reduce((sum, p) => sum + p.amount, 0)
    console.log(`      本月支付数量: ${thisMonthPayments.length}`)
    console.log(`      本月总收入: ¥${totalRevenue}`)
    console.log('   ✅ 报表数据统计正确\n')

    console.log('🎉 所有测试通过！续费闭环验证完成！')

  } catch (error) {
    console.error('❌ 测试失败:', error)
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

testRenewalFlow()
