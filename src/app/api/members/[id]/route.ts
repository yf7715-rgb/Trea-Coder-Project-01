import prisma from '@/lib/prisma'
import { NextResponse } from 'next/server'

export async function GET(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const member = await prisma.member.findUnique({
      where: { id: params.id },
      include: {
        bookings: {
          include: { schedule: { include: { course: true } } }
        },
        trainingRecords: {
          include: { trainer: true }
        },
        bodyMeasurements: true
      }
    })
    if (!member) {
      return NextResponse.json({ error: 'Member not found' }, { status: 404 })
    }
    return NextResponse.json(member)
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch member' }, { status: 500 })
  }
}

export async function PUT(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const body = await request.json()
    const member = await prisma.member.update({
      where: { id: params.id },
      data: {
        ...body,
        membershipStart: body.membershipStart ? new Date(body.membershipStart) : undefined,
        membershipEnd: body.membershipEnd ? new Date(body.membershipEnd) : undefined,
        remainingClasses: body.totalClasses - body.usedClasses
      }
    })
    return NextResponse.json(member)
  } catch (error) {
    return NextResponse.json({ error: 'Failed to update member' }, { status: 500 })
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    await prisma.booking.deleteMany({ where: { memberId: params.id } })
    await prisma.trainingRecord.deleteMany({ where: { memberId: params.id } })
    await prisma.bodyMeasurement.deleteMany({ where: { memberId: params.id } })
    await prisma.member.delete({ where: { id: params.id } })
    return NextResponse.json({ success: true })
  } catch (error) {
    return NextResponse.json({ error: 'Failed to delete member' }, { status: 500 })
  }
}
