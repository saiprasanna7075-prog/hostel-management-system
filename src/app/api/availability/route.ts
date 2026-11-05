import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { getAvailability, type ComputedBedStatus } from '@/services/availabilityService';

export async function GET(req: NextRequest) {
  const session = await getCurrentUser();
  if (!session) {
    return NextResponse.json({ success: false, message: 'Unauthenticated' }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const hostelId = searchParams.get('hostelId') || undefined;
  const blockId = searchParams.get('blockId') || undefined;
  const floorId = searchParams.get('floorId') || undefined;
  const roomId = searchParams.get('roomId') || undefined;
  const status = (searchParams.get('status') as ComputedBedStatus) || undefined;

  const beds = await getAvailability({ hostelId, blockId, floorId, roomId, status });

  // If caller is resident, hide other residents' personal info
  if (session.role === 'RESIDENT') {
    const masked = beds.map((b) => {
      if (b.currentAllocation && b.currentAllocation.residentId !== session.residentId) {
        return {
          ...b,
          currentAllocation: {
            id: b.currentAllocation.id,
            residentId: 'MASKED',
            residentName: 'Occupied',
            studentId: 'MASKED',
            checkInDate: null,
            allocationDate: b.currentAllocation.allocationDate,
          },
        };
      }
      return b;
    });
    return NextResponse.json({ success: true, beds: masked });
  }

  return NextResponse.json({ success: true, beds });
}
