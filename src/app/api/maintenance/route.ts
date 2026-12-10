import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { getMaintenanceRequests, createMaintenance } from '@/services/maintenanceService';
import { getWardenScope } from '@/services/wardenScopeService';

export async function GET(req: NextRequest) {
  const session = await getCurrentUser();
  if (!session) {
    return NextResponse.json({ success: false, message: 'Unauthenticated' }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const status = searchParams.get('status') || undefined;
  const category = searchParams.get('category') || undefined;

  const residentId = session.role === 'RESIDENT' ? (session.residentId || 'NONE') : (searchParams.get('residentId') || undefined);

  let allowedBlockIds: string[] | undefined;
  if (session.role === 'WARDEN') {
    const scope = await getWardenScope(session.userId);
    allowedBlockIds = scope.allowedBlockIds;
  }

  const requests = await getMaintenanceRequests({ residentId, status, category, allowedBlockIds });
  return NextResponse.json({ success: true, requests });
}

export async function POST(req: NextRequest) {
  const session = await getCurrentUser();
  if (!session) {
    return NextResponse.json({ success: false, message: 'Unauthenticated' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const user = {
      role: session.role,
      username: session.username,
      userId: session.userId,
      residentId: session.residentId,
    };

    const result = await createMaintenance(user, {
      residentId: session.role === 'RESIDENT' ? session.residentId : body.residentId,
      category: body.category,
      location: body.location,
      description: body.description,
      priority: body.priority,
      assignedTo: body.assignedTo,
    });

    if (!result.success) {
      return NextResponse.json(result, { status: 400 });
    }

    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    console.error('Maintenance create API error:', error);
    return NextResponse.json({ success: false, message: 'Internal server error' }, { status: 500 });
  }
}
