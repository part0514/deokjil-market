import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { sanitizeText } from '@/lib/trade';
import { getCurrentUser } from '@/lib/userAuth';

export const dynamic = 'force-dynamic';

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: '로그인이 필요합니다.' }, { status: 401 });
  }

  const { id } = await params;
  const postId = Number.parseInt(id, 10);
  const body = await request.json();
  const message = sanitizeText(String(body.message || ''), 1000);

  if (!message) {
    return NextResponse.json({ error: '문의 내용을 입력해 주세요.' }, { status: 400 });
  }

  const post = await prisma.tradePost.findUnique({ where: { id: postId }, select: { sellerId: true } });
  if (!post || post.sellerId === user.id) {
    return NextResponse.json({ error: '문의할 수 없는 거래글입니다.' }, { status: 400 });
  }

  const inquiry = await prisma.tradeInquiry.create({
    data: {
      postId,
      buyerId: user.id,
      sellerId: post.sellerId,
      message,
    },
  });

  return NextResponse.json({ ok: true, inquiry });
}
