import { NextResponse } from 'next/server';
import { libraryService } from '@/lib/services';

export async function DELETE(
  request: Request,
  { params }: { params: { id: string; participantId: string } }
) {
  try {
    libraryService.cancelActivityRegistration(
      parseInt(params.id),
      parseInt(params.participantId)
    );
    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: (error as Error).message },
      { status: 500 }
    );
  }
}
