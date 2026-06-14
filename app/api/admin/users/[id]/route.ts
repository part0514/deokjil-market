import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/adminApi';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

function validateUsername(username: string) {
  if (username.length < 2 || username.length > 20) {
    return '닉네임은 2자 이상 20자 이하로 입력해 주세요.';
  }

  return null;
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const adminError = await requireAdmin();
  if (adminError) return adminError;

  const { id } = await params;
  const userId = Number.parseInt(id, 10);
  const body = await request.json();
  const username = String(body.username || '').trim();

  if (Number.isNaN(userId)) {
    return NextResponse.json({ error: '회원 ID가 올바르지 않습니다.' }, { status: 400 });
  }

  const validationError = validateUsername(username);
  if (validationError) {
    return NextResponse.json({ error: validationError }, { status: 400 });
  }

  const duplicate = await prisma.user.findFirst({
    where: { username, NOT: { id: userId } },
    select: { id: true },
  });

  if (duplicate) {
    return NextResponse.json({ error: '이미 사용 중인 닉네임입니다.' }, { status: 409 });
  }

  try {
    const user = await prisma.user.update({
      where: { id: userId },
      data: { username },
      select: { id: true, email: true, username: true, createdAt: true, updatedAt: true },
    });

    return NextResponse.json({ ok: true, user });
  } catch {
    return NextResponse.json({ error: '회원을 찾을 수 없습니다.' }, { status: 404 });
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const adminError = await requireAdmin();
  if (adminError) return adminError;

  const { id } = await params;
  const userId = Number.parseInt(id, 10);

  if (Number.isNaN(userId)) {
    return NextResponse.json({ error: '회원 ID가 올바르지 않습니다.' }, { status: 400 });
  }

  try {
    await prisma.user.delete({ where: { id: userId } });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: '회원을 찾을 수 없습니다.' }, { status: 404 });
  }
}
