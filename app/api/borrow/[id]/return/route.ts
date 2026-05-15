import { NextResponse } from 'next/server';
import { libraryService } from '@/lib/services';

export async function POST(request: Request, { params }: { params: { id: string } }) {
  try {
    const body = await request.json();
    libraryService.returnBook(parseInt(params.id), body.damageType, body.damageDescription);
    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ success: false, error: (error as Error).message }, { status: 400 });
  }
}
