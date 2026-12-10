import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { getComplaints, submitComplaint } from '@/services/complaintService';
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

  const complaints = await getComplaints({ residentId, status, category, allowedBlockIds });
  return NextResponse.json({ success: true, complaints });
}

export async function POST(req: NextRequest) {
  const session = await getCurrentUser();
  if (!session) {
    return NextResponse.json({ success: false, message: 'Unauthenticated' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const caller = {
      role: session.role,
      username: session.username,
      userId: session.userId,
      residentId: session.residentId,
    };

    const targetResidentId = session.role === 'RESIDENT' ? session.residentId : body.residentId;
    if (!targetResidentId) {
      return NextResponse.json(
        { success: false, code: 'ERR_MANDATORY', message: 'Resident identifier is required' },
        { status: 400 }
      );
    }

    const result = await submitComplaint(caller, {
      residentId: targetResidentId,
      category: body.category,
      title: body.title,
      description: body.description,
      priority: body.priority,
    });

    if (!result.success) {
      const status = result.code === 'DENIED' ? 403 : 400;
      return NextResponse.json(result, { status });
    }

    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    console.error('Complaint submit API error:', error);
    return NextResponse.json({ success: false, message: 'Internal server error' }, { status: 500 });
  }
}
