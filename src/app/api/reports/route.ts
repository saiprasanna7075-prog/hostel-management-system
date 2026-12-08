import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { getReportData, convertToCSV } from '@/services/reportService';
import { getWardenScope } from '@/services/wardenScopeService';

export async function GET(req: NextRequest) {
  const session = await getCurrentUser();
  if (!session) {
    return NextResponse.json({ success: false, message: 'Unauthenticated' }, { status: 401 });
  }

  // Residents cannot access administrative reports
  if (session.role === 'RESIDENT') {
    return NextResponse.json(
      { success: false, code: 'DENIED', message: 'Unauthorized: Administrative reports are restricted to staff' },
      { status: 403 }
    );
  }

  const { searchParams } = new URL(req.url);
  const type = searchParams.get('type') || 'occupancy';
  const format = searchParams.get('format') || 'json';

  try {
    let allowedBlockIds: string[] | undefined;
    if (session.role === 'WARDEN') {
      const scope = await getWardenScope(session.userId);
      allowedBlockIds = scope.allowedBlockIds;
    }

    const data = await getReportData(type, allowedBlockIds);

    if (format === 'csv') {
      const arrayData = Array.isArray(data) ? data : (data as any).breakdownByBlock || [data];
      const csv = convertToCSV(arrayData);
      return new NextResponse(csv, {
        headers: {
          'Content-Type': 'text/csv; charset=utf-8',
          'Content-Disposition': `attachment; filename="hms_report_${type}_${new Date().toISOString().slice(0, 10)}.csv"`,
        },
      });
    }

    return NextResponse.json({ success: true, reportType: type, data });
  } catch (error: any) {
    console.error('Report API error:', error);
    return NextResponse.json(
      { success: false, message: error.message || 'Failed to generate report' },
      { status: 400 }
    );
  }
}
