import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/adminApi';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

function parseIds(value: unknown) {
  if (!Array.isArray(value)) return [];
  return value.map((id) => Number.parseInt(String(id), 10)).filter((id) => Number.isFinite(id));
}

export async function DELETE(request: Request) {
  const adminError = await requireAdmin();
  if (adminError) return adminError;

  const body = await request.json();
  const ids = parseIds(body.ids);
  if (!ids.length) {
    return NextResponse.json({ error: '선택된 회원이 없습니다.' }, { status: 400 });
  }

  const result = await prisma.user.deleteMany({ where: { id: { in: ids } } });
  return NextResponse.json({ ok: true, count: result.count });
}
