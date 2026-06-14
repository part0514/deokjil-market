import { NextResponse } from 'next/server';
import {
  USER_SESSION_COOKIE,
  createUserSessionValue,
  getCurrentUser,
  getUserCookieOptions,
} from '@/lib/userAuth';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export async function PATCH(request: Request) {
  const currentUser = await getCurrentUser();

  if (!currentUser) {
    return NextResponse.json({ error: '로그인이 필요합니다.' }, { status: 401 });
  }

  const body = await request.json();
  const username = String(body.username || '').trim();

  if (username.length < 2 || username.length > 20) {
    return NextResponse.json(
      { error: '닉네임은 2자 이상 20자 이하로 입력해 주세요.' },
      { status: 400 },
    );
  }

  const duplicate = await prisma.user.findFirst({
    where: { username, NOT: { id: currentUser.id } },
    select: { id: true },
  });

  if (duplicate) {
    return NextResponse.json({ error: '이미 사용 중인 닉네임입니다.' }, { status: 409 });
  }

  const user = await prisma.user.update({
    where: { id: currentUser.id },
    data: { username },
    select: { id: true, email: true, username: true },
  });

  const response = NextResponse.json({ ok: true, user });
  response.cookies.set(USER_SESSION_COOKIE, createUserSessionValue(user), getUserCookieOptions());

  return response;
}
