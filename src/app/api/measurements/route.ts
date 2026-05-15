import prisma from '@/lib/prisma'
import { NextResponse } from 'next/server'

export async function GET() {
  try {
    const measurements = await prisma.bodyMeasurement.findMany({
      include: { member: true },
      orderBy: { date: 'desc' }
    })
    return NextResponse.json(measurements)
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch measurements' }, { status: 500 })
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const measurement = await prisma.bodyMeasurement.create({
      data: {
        ...body,
        date: new Date(body.date)
      },
      include: { member: true }
    })
    return NextResponse.json(measurement)
  } catch (error) {
    return NextResponse.json({ error: 'Failed to create measurement' }, { status: 500 })
  }
}
