import { NextResponse } from 'next/server';
import { isAdminAuthenticated } from '@/lib/adminAuth';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/userAuth';

export const dynamic = 'force-dynamic';

export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  const isAdmin = await isAdminAuthenticated();

  if (!user) {
    if (isAdmin) {
      return NextResponse.json({ ok: true, favorited: false, admin: true });
    }
    return NextResponse.json({ error: '로그인이 필요합니다.' }, { status: 401 });
  }

  const { id } = await params;
  const postId = Number.parseInt(id, 10);
  if (!Number.isFinite(postId)) {
    return NextResponse.json({ error: '거래글 ID가 올바르지 않습니다.' }, { status: 400 });
  }

  const existing = await prisma.tradeFavorite.findUnique({
    where: { userId_postId: { userId: user.id, postId } },
  });

  if (existing) {
    await prisma.tradeFavorite.delete({ where: { userId_postId: { userId: user.id, postId } } });
    return NextResponse.json({ ok: true, favorited: false });
  }

  await prisma.tradeFavorite.create({ data: { userId: user.id, postId } });
  return NextResponse.json({ ok: true, favorited: true });
}
