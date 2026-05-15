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
    
    const member = await prisma.member.findUnique({
      where: { id: body.memberId }
    })
    
    if (!member) {
      return NextResponse.json({ error: 'Member not found' }, { status: 404 })
    }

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
      const now = new Date()
      const currentEnd = new Date(member.membershipEnd)
      const extendDays = parseInt(body.extendDays || '0')
      const addClasses = parseInt(body.addClasses || '0')
      
      let newMembershipEnd: Date
      let newStatus: string
      
      if (body.type === 'classes') {
        newMembershipEnd = currentEnd
        newStatus = currentEnd < now ? 'expired' : 'active'
      } else {
        if (currentEnd < now) {
          newMembershipEnd = new Date(now.getTime() + extendDays * 24 * 60 * 60 * 1000)
        } else {
          newMembershipEnd = new Date(currentEnd.getTime() + extendDays * 24 * 60 * 60 * 1000)
        }
        newStatus = newMembershipEnd >= now ? 'active' : 'expired'
      }

      await prisma.member.update({
        where: { id: body.memberId },
        data: {
          membershipEnd: newMembershipEnd,
          remainingClasses: { increment: addClasses },
          status: newStatus
        }
      })
    }

    return NextResponse.json(payment)
  } catch (error) {
    console.error('Payment error:', error)
    return NextResponse.json({ error: 'Failed to create payment' }, { status: 500 })
  }
}
