import { NextResponse } from 'next/server';
import { USER_SESSION_COOKIE, getUserCookieOptions } from '@/lib/userAuth';

export const dynamic = 'force-dynamic';

export async function POST() {
  const response = NextResponse.json({ ok: true });
  response.cookies.set(USER_SESSION_COOKIE, '', {
    ...getUserCookieOptions(),
    maxAge: 0,
  });

  return response;
}
