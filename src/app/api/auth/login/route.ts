import { NextRequest, NextResponse } from 'next/server';
import { login } from '@/services/authService';
import { COOKIE_NAME } from '@/lib/auth';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { username, password, expectedRole } = body;
    const ip = req.headers.get('x-forwarded-for') || req.ip || undefined;

    const result = await login(username, password, ip, expectedRole);

    if (!result.success) {
      return NextResponse.json(
        { success: false, code: result.code, message: result.message },
        {
          status:
            result.code === 'ERR_INACTIVE' || result.code === 'ERR_ROLE_MISMATCH'
              ? 403
              : result.code === 'ERR_MANDATORY'
              ? 400
              : 401,
        }
      );
    }

    const response = NextResponse.json({
      success: true,
      message: result.message,
      user: result.user,
    });

    if (result.token) {
      response.cookies.set({
        name: COOKIE_NAME,
        value: result.token,
        httpOnly: true,
        path: '/',
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: 60 * 60 * 24, // 24 hours
      });
    }

    return response;
  } catch (error) {
    console.error('Login error:', error);
    return NextResponse.json(
      { success: false, code: 'SERVER_ERROR', message: 'An internal server error occurred' },
      { status: 500 }
    );
  }
}
