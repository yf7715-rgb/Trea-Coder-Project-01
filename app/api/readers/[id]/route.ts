import { NextResponse } from 'next/server';
import { libraryService } from '@/lib/services';

export async function GET(request: Request, { params }: { params: { id: string } }) {
  try {
    const reader = libraryService.getReaderById(parseInt(params.id));
    if (!reader) {
      return NextResponse.json({ success: false, error: '读者不存在' }, { status: 404 });
    }
    return NextResponse.json({ success: true, data: reader });
  } catch (error) {
    return NextResponse.json({ success: false, error: (error as Error).message }, { status: 500 });
  }
}

export async function PUT(request: Request, { params }: { params: { id: string } }) {
  try {
    const body = await request.json();
    libraryService.updateReader(parseInt(params.id), body);
    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ success: false, error: (error as Error).message }, { status: 500 });
  }
}

export async function POST(request: Request, { params }: { params: { id: string } }) {
  try {
    const body = await request.json();
    if (body.action === 'addTag') {
      libraryService.addReaderTag(parseInt(params.id), body.tag);
    } else if (body.action === 'removeTag') {
      libraryService.removeReaderTag(parseInt(params.id), body.tag);
    }
    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ success: false, error: (error as Error).message }, { status: 500 });
  }
}
