import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { getAvailability, type ComputedBedStatus } from '@/services/availabilityService';

export async function GET(req: NextRequest) {
  const session = await getCurrentUser();
  if (!session) {
    return NextResponse.json({ success: false, message: 'Unauthenticated' }, { status: 401 });
  }

  if (session.role !== 'ADMIN' && session.role !== 'WARDEN') {
    return NextResponse.json(
      { success: false, code: 'DENIED', message: 'Unauthorized: Only Admin and Warden can view hostel bed availability' },
      { status: 403 }
    );
  }

  const { searchParams } = new URL(req.url);
  const hostelId = searchParams.get('hostelId') || undefined;
  const blockId = searchParams.get('blockId') || undefined;
  const floorId = searchParams.get('floorId') || undefined;
  const roomId = searchParams.get('roomId') || undefined;
  const status = (searchParams.get('status') as ComputedBedStatus) || undefined;

  const beds = await getAvailability({ hostelId, blockId, floorId, roomId, status });
  return NextResponse.json({ success: true, beds });
}
