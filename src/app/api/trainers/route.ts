import prisma from '@/lib/prisma'
import { NextResponse } from 'next/server'

export async function GET() {
  try {
    const trainers = await prisma.trainer.findMany({
      where: { status: 'active' },
      orderBy: { name: 'asc' }
    })
    return NextResponse.json(trainers)
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch trainers' }, { status: 500 })
  }
}
