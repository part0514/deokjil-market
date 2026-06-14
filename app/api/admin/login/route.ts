import { NextResponse } from 'next/server';
import {
  ADMIN_SESSION_COOKIE,
  createAdminSessionValue,
  getAdminCookieOptions,
  verifyAdminLogin,
} from '@/lib/adminAuth';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  const body = await request.json();
  const inputUsername = String(body.username || '');
  const inputPassword = String(body.password || '');

  if (!(await verifyAdminLogin(inputUsername, inputPassword))) {
    return NextResponse.json(
      { error: '아이디 또는 비밀번호가 올바르지 않습니다.' },
      { status: 401 },
    );
  }

  const response = NextResponse.json({ ok: true });
  response.cookies.set(
    ADMIN_SESSION_COOKIE,
    createAdminSessionValue(inputUsername),
    getAdminCookieOptions(),
  );

  return response;
}
