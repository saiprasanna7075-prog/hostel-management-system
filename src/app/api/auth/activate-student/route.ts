import { NextRequest, NextResponse } from 'next/server';
import { activateStudentAccount } from '@/services/authService';
import { z } from 'zod';

const ActivateStudentSchema = z
  .object({
    rollNumber: z.string().min(1, 'Roll Number is required'),
    verification: z.string().optional(),
    email: z.string().optional(),
    password: z.string().min(6, 'Password must be at least 6 characters long'),
  })
  .refine((d) => Boolean((d.verification && d.verification.trim()) || (d.email && d.email.trim())), {
    message: 'Please enter your Full Name or Registered Email for verification',
  });

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = ActivateStudentSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          code: 'ERR_VALIDATION',
          message: parsed.error.issues[0]?.message || 'Invalid registration details',
        },
        { status: 400 }
      );
    }

    const result = await activateStudentAccount(parsed.data);

    if (!result.success) {
      const status =
        result.code === 'ERR_NOT_FOUND'
          ? 404
          : result.code === 'ERR_ALREADY_ACTIVATED'
          ? 409
          : result.code === 'ERR_INACTIVE'
          ? 403
          : result.code === 'ERR_INVALID'
          ? 401
          : 400;
      return NextResponse.json(result, { status });
    }

    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    console.error('Activate student API error:', error);
    return NextResponse.json({ success: false, message: 'Internal server error' }, { status: 500 });
  }
}
