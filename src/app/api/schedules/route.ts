import prisma from '@/lib/prisma'
import { NextResponse } from 'next/server'

export async function GET() {
  try {
    const schedules = await prisma.schedule.findMany({
      include: { course: true, trainer: true },
      orderBy: { date: 'desc' }
    })
    return NextResponse.json(schedules)
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch schedules' }, { status: 500 })
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const schedule = await prisma.schedule.create({
      data: {
        ...body,
        date: new Date(body.date),
        bookedCount: 0
      },
      include: { course: true, trainer: true }
    })
    return NextResponse.json(schedule)
  } catch (error) {
    return NextResponse.json({ error: 'Failed to create schedule' }, { status: 500 })
  }
}
