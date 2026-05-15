const { PrismaClient } = require('@prisma/client')
const prisma = new PrismaClient()

async function test() {
  try {
    const members = await prisma.member.findMany({ take: 1 })
    if (members.length === 0) {
      console.log('没有会员数据，创建一个...')
      const member = await prisma.member.create({
        data: {
          memberNumber: 'TEST01',
          name: '测试会员',
          phone: '13812345678',
          gender: '男',
          membershipType: '月卡',
          membershipStart: new Date(),
          membershipEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
          remainingClasses: 10,
          usedClasses: 0,
          status: 'active'
        }
      })
      console.log('创建成功:', member.id)
    }

    const member = await prisma.member.findFirst()
    
    console.log('尝试创建提醒...')
    const reminder = await prisma.reminder.create({
      data: {
        memberId: member.id,
        type: 'expiry',
        message: '测试提醒',
        sent: true,
        sentAt: new Date()
      }
    })
    console.log('✅ 提醒创建成功:', reminder.id)
    console.log('发送时间:', reminder.sentAt)

    console.log('\n尝试创建支付...')
    const payment = await prisma.payment.create({
      data: {
        memberId: member.id,
        amount: 299,
        type: 'membership',
        description: '测试续费',
        status: 'paid',
        paymentDate: new Date()
      }
    })
    console.log('✅ 支付创建成功:', payment.id)

    await prisma.reminder.delete({ where: { id: reminder.id } })
    await prisma.payment.delete({ where: { id: payment.id } })
    await prisma.member.delete({ where: { id: member.id } })
    console.log('\n✅ 测试完成，数据已清理')

  } catch (error) {
    console.error('❌ 错误:', error)
  } finally {
    await prisma.$disconnect()
  }
}

test()
