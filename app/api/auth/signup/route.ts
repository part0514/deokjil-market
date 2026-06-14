import { NextResponse } from 'next/server';
import {
  USER_SESSION_COOKIE,
  createUserSessionValue,
  getUserCookieOptions,
  hashUserPassword,
} from '@/lib/userAuth';
import { hashVerificationCode, normalizeEmail } from '@/lib/emailVerification';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const email = normalizeEmail(String(body.email || ''));
    const username = String(body.username || '').trim();
    const password = String(body.password || '');
    const verificationCode = String(body.verificationCode || '').trim();
    const termsAgreed = Boolean(body.termsAgreed);
    const privacyAgreed = Boolean(body.privacyAgreed);
    const emailMarketingConsent = Boolean(body.emailMarketingConsent);
    const smsMarketingConsent = Boolean(body.smsMarketingConsent);

    if (!email || !email.includes('@')) {
      return NextResponse.json({ error: '이메일을 올바르게 입력해 주세요.' }, { status: 400 });
    }

    if (username.length < 2 || username.length > 20) {
      return NextResponse.json({ error: '닉네임은 2자 이상 20자 이하로 입력해 주세요.' }, { status: 400 });
    }

    if (password.length < 6) {
      return NextResponse.json({ error: '비밀번호는 6자 이상이어야 합니다.' }, { status: 400 });
    }

    if (!/^\d{6}$/.test(verificationCode)) {
      return NextResponse.json({ error: '이메일 인증번호 6자리를 입력해 주세요.' }, { status: 400 });
    }

    if (!termsAgreed || !privacyAgreed) {
      return NextResponse.json({ error: '필수 약관에 동의해 주세요.' }, { status: 400 });
    }

    const existingUser = await prisma.user.findFirst({
      where: { OR: [{ email }, { username }] },
      select: { email: true, username: true },
    });

    if (existingUser?.email === email) {
      return NextResponse.json({ error: '이미 가입된 이메일입니다.' }, { status: 409 });
    }

    if (existingUser?.username === username) {
      return NextResponse.json({ error: '이미 사용 중인 닉네임입니다.' }, { status: 409 });
    }

    const verification = await prisma.emailVerificationCode.findFirst({
      where: {
        email,
        codeHash: hashVerificationCode(email, verificationCode),
        consumedAt: null,
        expiresAt: { gt: new Date() },
      },
      orderBy: { createdAt: 'desc' },
      select: { id: true },
    });

    if (!verification) {
      return NextResponse.json({ error: '이메일 인증번호가 올바르지 않거나 만료되었습니다.' }, { status: 400 });
    }

    const now = new Date();
    const user = await prisma.$transaction(async (tx) => {
      const createdUser = await tx.user.create({
        data: {
          email,
          username,
          passwordHash: hashUserPassword(password),
          emailVerifiedAt: now,
          termsAgreedAt: now,
          privacyAgreedAt: now,
          emailMarketingConsent,
          smsMarketingConsent,
        },
        select: { id: true, username: true, email: true },
      });

      await tx.emailVerificationCode.update({
        where: { id: verification.id },
        data: { consumedAt: now },
      });

      return createdUser;
    });

    const response = NextResponse.json({ ok: true, user });
    response.cookies.set(USER_SESSION_COOKIE, createUserSessionValue(user), getUserCookieOptions());

    return response;
  } catch (error) {
    console.error('Signup failed:', error);
    return NextResponse.json({ error: '회원가입하지 못했습니다.' }, { status: 500 });
  }
}
