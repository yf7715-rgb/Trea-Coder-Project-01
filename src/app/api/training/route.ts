import prisma from '@/lib/prisma'
import { NextResponse } from 'next/server'

export async function GET() {
  try {
    const records = await prisma.trainingRecord.findMany({
      include: { member: true, trainer: true },
      orderBy: { date: 'desc' }
    })
    return NextResponse.json(records)
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch records' }, { status: 500 })
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const record = await prisma.trainingRecord.create({
      data: {
        ...body,
        date: new Date(body.date)
      },
      include: { member: true, trainer: true }
    })
    return NextResponse.json(record)
  } catch (error) {
    return NextResponse.json({ error: 'Failed to create record' }, { status: 500 })
  }
}
