import { NextResponse } from 'next/server';
import { initDb } from '@/lib/db';
import { seedDatabase } from '@/scripts/seed-db';

export async function POST() {
  try {
    initDb();
    seedDatabase();
    return NextResponse.json({ success: true, message: '数据库初始化成功，示例数据已导入' });
  } catch (error) {
    return NextResponse.json({ success: false, error: (error as Error).message }, { status: 500 });
  }
}
