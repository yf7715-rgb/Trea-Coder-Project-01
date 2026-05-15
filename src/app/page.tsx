import { Users, CalendarCheck, CreditCard, TrendingUp, Clock, AlertTriangle } from 'lucide-react'
import StatsCard from '@/components/StatsCard'
import prisma from '@/lib/prisma'
import { formatDate, getStatusColor, getStatusText } from '@/lib/utils'
import Link from 'next/link'

export const dynamic = 'force-dynamic'

export default async function Home() {
  const [members, schedules, bookings, upcomingRenewals] = await Promise.all([
    prisma.member.count(),
    prisma.schedule.count({ where: { date: { gte: new Date() } } }),
    prisma.booking.count({ where: { status: 'booked' } }),
    prisma.member.findMany({
      where: {
        membershipEnd: {
          gte: new Date(),
          lte: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
        }
      },
      take: 5,
      orderBy: { membershipEnd: 'asc' }
    })
  ])

  const recentBookings = await prisma.booking.findMany({
    take: 5,
    orderBy: { createdAt: 'desc' },
    include: { member: true, schedule: { include: { course: true } } }
  })

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">概览</h1>
        <p className="text-gray-500 mt-1">欢迎使用健身房会员管理系统</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatsCard
          title="会员总数"
          value={members}
          icon={Users}
          trend={5.2}
          trendLabel="较上月"
          color="bg-blue-500"
        />
        <StatsCard
          title="待上课程"
          value={schedules}
          icon={CalendarCheck}
          color="bg-green-500"
        />
        <StatsCard
          title="已预约课程"
          value={bookings}
          icon={Clock}
          color="bg-purple-500"
        />
        <StatsCard
          title="待续费会员"
          value={upcomingRenewals.length}
          icon={CreditCard}
          color="bg-orange-500"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-900">即将到期会员</h2>
            <Link
              href="/renewals"
              className="text-sm text-primary-600 hover:text-primary-700 font-medium"
            >
              查看全部
            </Link>
          </div>
          {upcomingRenewals.length === 0 ? (
            <p className="text-gray-500 text-center py-8">暂无即将到期的会员</p>
          ) : (
            <div className="space-y-3">
              {upcomingRenewals.map((member) => (
                <div
                  key={member.id}
                  className="flex items-center justify-between p-3 bg-orange-50 rounded-lg"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-orange-200 flex items-center justify-center">
                      <AlertTriangle className="w-5 h-5 text-orange-600" />
                    </div>
                    <div>
                      <p className="font-medium text-gray-900">{member.name}</p>
                      <p className="text-sm text-gray-500">{member.memberNumber}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-sm text-gray-900 font-medium">
                      {formatDate(member.membershipEnd)} 到期
                    </p>
                    <p className="text-xs text-orange-600">剩余 {Math.ceil((member.membershipEnd.getTime() - Date.now()) / (24 * 60 * 60 * 1000))} 天</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-900">最近预约</h2>
            <Link
              href="/bookings"
              className="text-sm text-primary-600 hover:text-primary-700 font-medium"
            >
              查看全部
            </Link>
          </div>
          {recentBookings.length === 0 ? (
            <p className="text-gray-500 text-center py-8">暂无预约记录</p>
          ) : (
            <div className="space-y-3">
              {recentBookings.map((booking) => (
                <div
                  key={booking.id}
                  className="flex items-center justify-between p-3 rounded-lg hover:bg-gray-50"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center">
                      <Users className="w-5 h-5 text-blue-600" />
                    </div>
                    <div>
                      <p className="font-medium text-gray-900">{booking.member.name}</p>
                      <p className="text-sm text-gray-500">{booking.schedule.course.name}</p>
                    </div>
                  </div>
                  <span className={`badge ${getStatusColor(booking.status)}`}>
                    {getStatusText(booking.status)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
