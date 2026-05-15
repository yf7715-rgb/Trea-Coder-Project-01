import prisma from '@/lib/prisma'
import { NextResponse } from 'next/server'

export async function GET() {
  try {
    const payments = await prisma.payment.findMany({
      include: { member: true },
      orderBy: { createdAt: 'desc' }
    })
    return NextResponse.json(payments)
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch payments' }, { status: 500 })
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json()
    
    const payment = await prisma.payment.create({
      data: {
        memberId: body.memberId,
        amount: body.amount,
        type: body.type,
        description: body.description,
        status: 'paid',
        paymentDate: new Date()
      },
      include: { member: true }
    })

    if (body.updateMember) {
      await prisma.member.update({
        where: { id: body.memberId },
        data: {
          membershipEnd: new Date(body.newMembershipEnd),
          remainingClasses: { increment: body.addClasses || 0 },
          status: 'active'
        }
      })
    }

    return NextResponse.json(payment)
  } catch (error) {
    console.error('Payment error:', error)
    return NextResponse.json({ error: 'Failed to create payment' }, { status: 500 })
  }
}
