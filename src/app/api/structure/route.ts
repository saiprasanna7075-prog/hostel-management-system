import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import {
  getHostelStructure,
  saveHostel,
  saveBlock,
  saveFloor,
  saveRoom,
  saveBed,
} from '@/services/structureService';

export async function GET() {
  const session = await getCurrentUser();
  if (!session) {
    return NextResponse.json({ success: false, message: 'Unauthenticated' }, { status: 401 });
  }

  const structure = await getHostelStructure();
  return NextResponse.json({ success: true, structure });
}

export async function POST(req: NextRequest) {
  const session = await getCurrentUser();
  if (!session) {
    return NextResponse.json({ success: false, message: 'Unauthenticated' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const { type, data } = body;
    const staff = { role: session.role, username: session.username, userId: session.userId };

    let result;
    switch (type) {
      case 'HOSTEL':
        result = await saveHostel(staff, data);
        break;
      case 'BLOCK':
        result = await saveBlock(staff, data);
        break;
      case 'FLOOR':
        result = await saveFloor(staff, data);
        break;
      case 'ROOM':
        result = await saveRoom(staff, data);
        break;
      case 'BED':
        result = await saveBed(staff, data);
        break;
      default:
        return NextResponse.json({ success: false, message: 'Invalid entity type' }, { status: 400 });
    }

    if (!result.success) {
      const status = result.code === 'DENIED' ? 403 : result.code === 'ERR_DUPLICATE' ? 409 : 400;
      return NextResponse.json(result, { status });
    }

    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    console.error('Structure API error:', error);
    return NextResponse.json({ success: false, message: 'Internal server error' }, { status: 500 });
  }
}
