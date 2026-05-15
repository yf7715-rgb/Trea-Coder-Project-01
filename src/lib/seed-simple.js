const { PrismaClient } = require('@prisma/client')
const prisma = new PrismaClient()

async function main() {
  await prisma.trainer.createMany({
    data: [
      { name: '张教练', phone: '13800138001', specialty: '力量训练', experience: 8 },
      { name: '李教练', phone: '13800138002', specialty: '瑜伽', experience: 6 },
      { name: '王教练', phone: '13800138003', specialty: '有氧搏击', experience: 5 },
      { name: '陈教练', phone: '13800138004', specialty: '康复训练', experience: 10 }
    ]
  })

  await prisma.course.createMany({
    data: [
      { name: '动感单车', description: '高强度有氧训练', duration: 45, capacity: 20, type: '团课', color: '#3b82f6' },
      { name: '瑜伽入门', description: '基础瑜伽姿势教学', duration: 60, capacity: 15, type: '团课', color: '#8b5cf6' },
      { name: '力量训练', description: '器械力量训练指导', duration: 60, capacity: 10, type: '私教', color: '#f59e0b' },
      { name: '有氧搏击', description: '燃脂搏击课程', duration: 50, capacity: 25, type: '团课', color: '#ef4444' },
      { name: '普拉提', description: '核心力量训练', duration: 55, capacity: 12, type: '团课', color: '#10b981' }
    ]
  })

  const today = new Date()
  const courses = await prisma.course.findMany()
  const trainers = await prisma.trainer.findMany()

  for (let i = 0; i < 14; i++) {
    const date = new Date(today)
    date.setDate(date.getDate() + i)
    
    const course = courses[i % courses.length]
    const trainer = trainers[i % trainers.length]

    await prisma.schedule.create({
      data: {
        courseId: course.id,
        trainerId: trainer.id,
        date: date,
        startTime: `${9 + (i % 6)}:00`,
        endTime: `${10 + (i % 6)}:00`,
        capacity: course.capacity,
        bookedCount: Math.floor(Math.random() * course.capacity)
      }
    })
  }

  await prisma.member.createMany({
    data: [
      {
        memberNumber: 'M20240001',
        name: '张三',
        phone: '13900139001',
        email: 'zhangsan@example.com',
        gender: '男',
        membershipType: '年卡',
        membershipStart: new Date('2024-01-01'),
        membershipEnd: new Date('2025-01-01'),
        totalClasses: 100,
        usedClasses: 45,
        remainingClasses: 55,
        status: 'active'
      },
      {
        memberNumber: 'M20240002',
        name: '李四',
        phone: '13900139002',
        email: 'lisi@example.com',
        gender: '女',
        membershipType: '季卡',
        membershipStart: new Date('2024-03-01'),
        membershipEnd: new Date('2025-06-01'),
        totalClasses: 30,
        usedClasses: 28,
        remainingClasses: 2,
        status: 'active'
      },
      {
        memberNumber: 'M20240003',
        name: '王五',
        phone: '13900139003',
        gender: '男',
        membershipType: '月卡',
        membershipStart: new Date('2024-05-01'),
        membershipEnd: new Date('2025-06-01'),
        totalClasses: 10,
        usedClasses: 8,
        remainingClasses: 2,
        status: 'active'
      },
      {
        memberNumber: 'M20240004',
        name: '赵六',
        phone: '13900139004',
        gender: '女',
        membershipType: '年卡',
        membershipStart: new Date('2023-12-01'),
        membershipEnd: new Date('2025-12-01'),
        totalClasses: 120,
        usedClasses: 80,
        remainingClasses: 40,
        status: 'active'
      },
      {
        memberNumber: 'M20240005',
        name: '钱七',
        phone: '13900139005',
        gender: '男',
        membershipType: '次卡',
        membershipStart: new Date('2024-01-01'),
        membershipEnd: new Date('2025-12-31'),
        totalClasses: 50,
        usedClasses: 48,
        remainingClasses: 2,
        status: 'active'
      }
    ]
  })

  const members = await prisma.member.findMany()
  const schedules = await prisma.schedule.findMany()

  for (let i = 0; i < 20; i++) {
    const member = members[i % members.length]
    const schedule = schedules[i % schedules.length]
    
    await prisma.booking.create({
      data: {
        memberId: member.id,
        scheduleId: schedule.id,
        status: i % 5 === 0 ? 'noShow' : i % 3 === 0 ? 'checkedIn' : 'booked'
      }
    })
  }

  console.log('种子数据创建完成！')
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
