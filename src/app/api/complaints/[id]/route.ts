import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { updateComplaintStatus } from '@/services/complaintService';

export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getCurrentUser();
  if (!session) {
    return NextResponse.json({ success: false, message: 'Unauthenticated' }, { status: 401 });
  }

  // Resident cannot update complaint status (WB-RQ-03)
  if (session.role === 'RESIDENT') {
    return NextResponse.json(
      { success: false, code: 'DENIED', message: 'Residents cannot resolve or update complaint status' },
      { status: 403 }
    );
  }

  try {
    const body = await req.json();
    const staff = { role: session.role, username: session.username, userId: session.userId };
    const { status, resolutionNotes } = body;

    const result = await updateComplaintStatus(staff, params.id, status, resolutionNotes);

    if (!result.success) {
      const respStatus = result.code === 'DENIED' ? 403 : result.code === 'NOT_FOUND' ? 404 : 400;
      return NextResponse.json(result, { status: respStatus });
    }

    return NextResponse.json(result);
  } catch (error) {
    console.error('Complaint update API error:', error);
    return NextResponse.json({ success: false, message: 'Internal server error' }, { status: 500 });
  }
}
