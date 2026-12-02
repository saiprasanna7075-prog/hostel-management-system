import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { changePassword } from '@/services/authService';
import { z } from 'zod';

const ChangePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: z.string().min(6, 'New password must be at least 6 characters'),
});

export async function POST(req: NextRequest) {
  const session = await getCurrentUser();
  if (!session) {
    return NextResponse.json({ success: false, message: 'Unauthenticated' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const parsed = ChangePasswordSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          code: 'ERR_VALIDATION',
          message: parsed.error.issues[0]?.message || 'Invalid password input',
        },
        { status: 400 }
      );
    }

    const result = await changePassword(
      session.userId,
      parsed.data.currentPassword,
      parsed.data.newPassword
    );

    if (!result.success) {
      const status = result.code === 'ERR_INVALID' ? 401 : result.code === 'NOT_FOUND' ? 404 : 400;
      return NextResponse.json(result, { status });
    }

    return NextResponse.json(result);
  } catch (error) {
    console.error('Change password API error:', error);
    return NextResponse.json({ success: false, message: 'Internal server error' }, { status: 500 });
  }
}
