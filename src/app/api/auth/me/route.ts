import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import prisma from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export async function GET() {
  const session = await getCurrentUser();
  if (!session) {
    return NextResponse.json(
      { success: false, message: 'Unauthenticated' },
      { status: 401, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    include: {
      resident: {
        include: {
          allocations: {
            where: { status: 'ACTIVE' },
            include: {
              bed: {
                include: {
                  room: {
                    include: {
                      floor: {
                        include: {
                          block: {
                            include: {
                              hostel: true,
                            },
                          },
                        },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
    },
  });

  if (!user || user.status !== 'ACTIVE') {
    return NextResponse.json({ success: false, message: 'User inactive or not found' }, { status: 403 });
  }

  return NextResponse.json(
    {
      success: true,
      user: {
        userId: user.id,
        username: user.username,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        resident: user.resident,
      },
    },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}
