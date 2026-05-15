import { NextResponse } from 'next/server';
import { libraryService } from '@/lib/services';

export async function POST(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const body = await request.json();
    const reminderId = libraryService.addOverdueReminder(
      parseInt(params.id),
      body.type,
      body.note
    );
    return NextResponse.json({ success: true, data: { id: reminderId } });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: (error as Error).message },
      { status: 500 }
    );
  }
}
