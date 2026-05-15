import { NextResponse } from 'next/server';
import { libraryService } from '@/lib/services';

export async function POST(request: Request, { params }: { params: { id: string } }) {
  try {
    let body = {};
    try {
      body = await request.json();
    } catch (e) {
      // 空body是允许的
    }
    libraryService.returnBook(parseInt(params.id), (body as any).damageType, (body as any).damageDescription);
    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ success: false, error: (error as Error).message }, { status: 400 });
  }
}
