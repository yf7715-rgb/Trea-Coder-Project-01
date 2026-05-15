import { NextResponse } from 'next/server';
import { libraryService } from '@/lib/services';

export async function GET(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const participants = libraryService.getActivityParticipants(parseInt(params.id));
    return NextResponse.json({ success: true, data: participants });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: (error as Error).message },
      { status: 500 }
    );
  }
}
