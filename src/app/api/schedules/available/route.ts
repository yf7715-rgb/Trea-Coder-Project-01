import prisma from '@/lib/prisma'
import { NextResponse } from 'next/server'

export async function GET() {
  try {
    const schedules = await prisma.schedule.findMany({
      where: {
        date: { gte: new Date() },
        status: 'scheduled'
      },
      include: { course: true },
      orderBy: { date: 'asc' }
    })
    return NextResponse.json(schedules)
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch schedules' }, { status: 500 })
  }
}
