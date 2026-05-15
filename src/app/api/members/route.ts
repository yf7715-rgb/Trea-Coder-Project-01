import prisma from '@/lib/prisma'
import { NextResponse } from 'next/server'

export async function GET() {
  try {
    const members = await prisma.member.findMany({
      orderBy: { createdAt: 'desc' }
    })
    return NextResponse.json(members)
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch members' }, { status: 500 })
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const lastMember = await prisma.member.findFirst({
      orderBy: { memberNumber: 'desc' }
    })
    const nextNumber = lastMember 
      ? `M${String(parseInt(lastMember.memberNumber.slice(1)) + 1).padStart(6, '0')}`
      : 'M000001'

    const member = await prisma.member.create({
      data: {
        ...body,
        memberNumber: nextNumber,
        membershipStart: new Date(body.membershipStart),
        membershipEnd: new Date(body.membershipEnd),
        remainingClasses: body.totalClasses - body.usedClasses
      }
    })
    return NextResponse.json(member)
  } catch (error) {
    return NextResponse.json({ error: 'Failed to create member' }, { status: 500 })
  }
}
