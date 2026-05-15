import prisma from '@/lib/prisma'
import { NextResponse } from 'next/server'

export async function DELETE(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const booking = await prisma.booking.findUnique({ where: { id: params.id } })
    await prisma.booking.update({
      where: { id: params.id },
      data: { status: 'cancelled' }
    })
    if (booking) {
      await prisma.schedule.update({
        where: { id: booking.scheduleId },
        data: { bookedCount: { decrement: 1 } }
      })
    }
    return NextResponse.json({ success: true })
  } catch (error) {
    return NextResponse.json({ error: 'Failed to cancel booking' }, { status: 500 })
  }
}
