import prisma from '@/lib/prisma'
import { NextResponse } from 'next/server'

export async function GET() {
  try {
    const reminders = await prisma.reminder.findMany({
      include: { member: true },
      orderBy: { sentAt: 'desc' }
    })
    return NextResponse.json(reminders)
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch reminders' }, { status: 500 })
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json()
    
    const reminder = await prisma.reminder.create({
      data: {
        memberId: body.memberId,
        type: body.type,
        message: body.message,
        sent: true,
        sentAt: new Date()
      },
      include: { member: true }
    })

    return NextResponse.json(reminder)
  } catch (error) {
    console.error('Reminder error:', error)
    return NextResponse.json({ error: 'Failed to send reminder' }, { status: 500 })
  }
}
