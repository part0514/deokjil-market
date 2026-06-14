import { NextResponse } from 'next/server';
import {
  ADMIN_SESSION_COOKIE,
  createAdminSessionValue,
  getAdminCookieOptions,
  verifyAdminLogin,
} from '@/lib/adminAuth';
import {
  USER_SESSION_COOKIE,
  createUserSessionValue,
  getUserCookieOptions,
  verifyUserPassword,
} from '@/lib/userAuth';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  const body = await request.json();
  const loginId = String(body.loginId || '').trim();
  const password = String(body.password || '');

  if (await verifyAdminLogin(loginId, password)) {
    const response = NextResponse.json({
      ok: true,
      role: 'admin',
      redirectTo: '/admin/products',
    });

    response.cookies.set(
      ADMIN_SESSION_COOKIE,
      createAdminSessionValue(loginId),
      getAdminCookieOptions(),
    );
    response.cookies.set(USER_SESSION_COOKIE, '', {
      ...getUserCookieOptions(),
      maxAge: 0,
    });

    return response;
  }

  const user = await prisma.user.findFirst({
    where: {
      OR: [{ email: loginId.toLowerCase() }, { username: loginId }],
    },
  });

  if (!user || !verifyUserPassword(password, user.passwordHash)) {
    return NextResponse.json(
      { error: '아이디, 이메일, 닉네임 또는 비밀번호가 올바르지 않습니다.' },
      { status: 401 },
    );
  }

  const response = NextResponse.json({
    ok: true,
    role: 'user',
    redirectTo: '/',
    user: { id: user.id, username: user.username, email: user.email },
  });
  response.cookies.set(USER_SESSION_COOKIE, createUserSessionValue(user), getUserCookieOptions());

  return response;
}
