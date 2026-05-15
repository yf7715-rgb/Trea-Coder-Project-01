import prisma from '@/lib/prisma'
import { NextResponse } from 'next/server'

export async function GET() {
  try {
    const bookings = await prisma.booking.findMany({
      include: {
        member: true,
        schedule: { include: { course: true } }
      },
      orderBy: { createdAt: 'desc' }
    })
    return NextResponse.json(bookings)
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch bookings' }, { status: 500 })
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const booking = await prisma.booking.create({
      data: {
        memberId: body.memberId,
        scheduleId: body.scheduleId,
        status: 'booked'
      },
      include: { member: true, schedule: { include: { course: true } } }
    })
    await prisma.schedule.update({
      where: { id: body.scheduleId },
      data: { bookedCount: { increment: 1 } }
    })
    return NextResponse.json(booking)
  } catch (error) {
    return NextResponse.json({ error: 'Failed to create booking' }, { status: 500 })
  }
}
