import { NextResponse } from 'next/server';
import {
  createVerificationCode,
  createVerificationExpiry,
  getVerificationTtlMinutes,
  hashVerificationCode,
  normalizeEmail,
} from '@/lib/emailVerification';
import { sendVerificationEmail } from '@/lib/mailer';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const email = normalizeEmail(String(body.email || ''));

    if (!email || !email.includes('@')) {
      return NextResponse.json({ error: '이메일을 올바르게 입력해 주세요.' }, { status: 400 });
    }

    const existingUser = await prisma.user.findUnique({
      where: { email },
      select: { id: true },
    });

    if (existingUser) {
      return NextResponse.json({ error: '이미 가입된 이메일입니다.' }, { status: 409 });
    }

    const recentCode = await prisma.emailVerificationCode.findFirst({
      where: {
        email,
        consumedAt: null,
        createdAt: { gt: new Date(Date.now() - 60 * 1000) },
      },
      select: { id: true },
    });

    if (recentCode) {
      return NextResponse.json({ error: '인증번호는 1분 뒤에 다시 요청할 수 있습니다.' }, { status: 429 });
    }

    const code = createVerificationCode();

    const verification = await prisma.emailVerificationCode.create({
      data: {
        email,
        codeHash: hashVerificationCode(email, code),
        expiresAt: createVerificationExpiry(),
      },
    });

    try {
      await sendVerificationEmail({
        to: email,
        code,
        ttlMinutes: getVerificationTtlMinutes(),
      });
    } catch (error) {
      await prisma.emailVerificationCode.delete({ where: { id: verification.id } }).catch(() => undefined);
      throw error;
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('Email verification failed:', error);
    return NextResponse.json(
      { error: '인증 메일을 보내지 못했습니다. 잠시 후 다시 시도해 주세요.' },
      { status: 500 },
    );
  }
}
