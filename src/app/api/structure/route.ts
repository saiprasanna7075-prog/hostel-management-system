import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import prisma from '@/lib/prisma';
import {
  getHostelStructure,
  saveHostel,
  saveBlock,
  saveFloor,
  saveRoom,
  saveBed,
  bulkGenerateStructure,
  bulkAddBedsToRoom,
} from '@/services/structureService';
import { canStaffAccessBlock, getWardenScope } from '@/services/wardenScopeService';

export async function GET() {
  const session = await getCurrentUser();
  if (!session) {
    return NextResponse.json({ success: false, message: 'Unauthenticated' }, { status: 401 });
  }

  let allowedBlockIds: string[] | undefined;
  let wardenScope = null;
  if (session.role === 'WARDEN') {
    wardenScope = await getWardenScope(session.userId);
    allowedBlockIds = wardenScope.allowedBlockIds;
  }

  const structure = await getHostelStructure(allowedBlockIds);
  return NextResponse.json({ success: true, structure, wardenScope });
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

    // Only Administrators can create Buildings (HOSTEL) or Blocks (BLOCK)
    if (session.role === 'WARDEN' && (type === 'HOSTEL' || type === 'BLOCK')) {
      return NextResponse.json(
        {
          success: false,
          code: 'DENIED',
          message: 'Access Denied: Adding Buildings and Blocks is restricted to Administrator only',
        },
        { status: 403 }
      );
    }

    if (session.role === 'WARDEN') {
      let targetBlockId: string | null = null;
      if ((type === 'FLOOR' || type === 'BULK_GENERATE') && data?.blockId) {
        targetBlockId = data.blockId;
      } else if (type === 'ROOM' && data?.floorId) {
        const fl = await prisma.floor.findUnique({ where: { id: data.floorId } });
        targetBlockId = fl?.blockId || null;
      } else if ((type === 'BED' || type === 'BULK_BEDS') && data?.roomId) {
        const rm = await prisma.room.findUnique({ where: { id: data.roomId }, include: { floor: true } });
        targetBlockId = rm?.floor?.blockId || null;
      }
      if (!targetBlockId || !(await canStaffAccessBlock(session, targetBlockId))) {
        return NextResponse.json(
          {
            success: false,
            code: 'DENIED',
            message: 'Access Denied: You can only manage infrastructure inside your assigned block/building',
          },
          { status: 403 }
        );
      }
    }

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
      case 'BULK_GENERATE':
        result = await bulkGenerateStructure(staff, data);
        break;
      case 'BULK_BEDS':
        result = await bulkAddBedsToRoom(staff, data);
        break;
      default:
        return NextResponse.json({ success: false, message: 'Invalid entity type' }, { status: 400 });
    }

    if (!result.success) {
      const status = result.code === 'DENIED' ? 403 : result.code === 'ERR_DUPLICATE' ? 409 : 400;
      return NextResponse.json(result, { status });
    }

    return NextResponse.json(result, { status: 201 });
  } catch (error: any) {
    console.error('Structure API error:', error);
    if (error?.code === 'P2002') {
      return NextResponse.json(
        { success: false, code: 'ERR_DUPLICATE', message: 'A record with that name or code already exists here.' },
        { status: 409 }
      );
    }
    return NextResponse.json(
      { success: false, message: error?.message || 'Internal server error' },
      { status: 500 }
    );
  }
}
