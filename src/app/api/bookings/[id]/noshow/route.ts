import prisma from '@/lib/prisma'
import { NextResponse } from 'next/server'

export async function POST(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const booking = await prisma.booking.update({
      where: { id: params.id },
      data: { status: 'noShow', noShowCount: { increment: 1 } },
      include: { member: true, schedule: { include: { course: true } } }
    })
    return NextResponse.json(booking)
  } catch (error) {
    return NextResponse.json({ error: 'Failed to mark as no show' }, { status: 500 })
  }
}
