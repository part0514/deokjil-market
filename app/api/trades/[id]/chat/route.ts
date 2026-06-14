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

  if (!Number.isFinite(postId)) {
    return NextResponse.json({ error: '거래글 ID가 올바르지 않습니다.' }, { status: 400 });
  }
  if (!message) {
    return NextResponse.json({ error: '메시지를 입력해 주세요.' }, { status: 400 });
  }

  const post = await prisma.tradePost.findUnique({
    where: { id: postId },
    select: { sellerId: true, isHidden: true },
  });

  if (!post || post.isHidden) {
    return NextResponse.json({ error: '채팅할 수 없는 거래글입니다.' }, { status: 404 });
  }
  if (post.sellerId === user.id) {
    return NextResponse.json({ error: '본인 거래글에는 구매 문의 채팅을 시작할 수 없습니다.' }, { status: 400 });
  }

  const thread = await prisma.tradeChatThread.upsert({
    where: { postId_buyerId: { postId, buyerId: user.id } },
    update: {},
    create: {
      postId,
      buyerId: user.id,
      sellerId: post.sellerId,
    },
    select: { id: true },
  });

  const chatMessage = await prisma.tradeChatMessage.create({
    data: {
      threadId: thread.id,
      senderId: user.id,
      message,
    },
    include: { sender: { select: { id: true, username: true } } },
  });

  return NextResponse.json({ ok: true, threadId: thread.id, message: chatMessage });
}
