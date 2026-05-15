import { NextResponse } from 'next/server';
import { libraryService } from '@/lib/services';

export async function GET(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const reminders = libraryService.getOverdueReminders(parseInt(params.id));
    return NextResponse.json({ success: true, data: reminders });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: (error as Error).message },
      { status: 500 }
    );
  }
}
