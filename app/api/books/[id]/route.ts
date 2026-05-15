import { NextResponse } from 'next/server';
import { libraryService } from '@/lib/services';

export async function GET(request: Request, { params }: { params: { id: string } }) {
  try {
    const book = libraryService.getBookById(parseInt(params.id));
    if (!book) {
      return NextResponse.json({ success: false, error: '图书不存在' }, { status: 404 });
    }
    return NextResponse.json({ success: true, data: book });
  } catch (error) {
    return NextResponse.json({ success: false, error: (error as Error).message }, { status: 500 });
  }
}

export async function PUT(request: Request, { params }: { params: { id: string } }) {
  try {
    const body = await request.json();
    const success = libraryService.updateBook(parseInt(params.id), body);
    return NextResponse.json({ success });
  } catch (error) {
    return NextResponse.json({ success: false, error: (error as Error).message }, { status: 500 });
  }
}
