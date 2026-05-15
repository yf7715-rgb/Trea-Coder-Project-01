import { NextResponse } from 'next/server';
import { libraryService } from '@/lib/services';

export async function GET() {
  try {
    const records = libraryService.getOverdueRecords();
    return NextResponse.json({ success: true, data: records });
  } catch (error) {
    return NextResponse.json({ success: false, error: (error as Error).message }, { status: 500 });
  }
}
