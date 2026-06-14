import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { sanitizeText } from '@/lib/trade';
import { getCurrentUser } from '@/lib/userAuth';

export const dynamic = 'force-dynamic';

export async function GET(_request: Request, { params }: { params: Promise<{ threadId: string }> }) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: '로그인이 필요합니다.' }, { status: 401 });
  }

  const { threadId } = await params;
  const id = Number.parseInt(threadId, 10);
  const thread = await prisma.tradeChatThread.findUnique({
    where: { id },
    select: { buyerId: true, sellerId: true },
  });

  if (!thread || (thread.buyerId !== user.id && thread.sellerId !== user.id)) {
    return NextResponse.json({ error: '채팅방을 찾을 수 없습니다.' }, { status: 404 });
  }

  const messages = await prisma.tradeChatMessage.findMany({
    where: { threadId: id },
    include: { sender: { select: { id: true, username: true } } },
    orderBy: { createdAt: 'asc' },
  });

  return NextResponse.json({ messages });
}

export async function POST(request: Request, { params }: { params: Promise<{ threadId: string }> }) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: '로그인이 필요합니다.' }, { status: 401 });
  }

  const { threadId } = await params;
  const id = Number.parseInt(threadId, 10);
  const body = await request.json();
  const message = sanitizeText(String(body.message || ''), 1000);

  if (!message) {
    return NextResponse.json({ error: '메시지를 입력해 주세요.' }, { status: 400 });
  }

  const thread = await prisma.tradeChatThread.findUnique({
    where: { id },
    select: { buyerId: true, sellerId: true },
  });

  if (!thread || (thread.buyerId !== user.id && thread.sellerId !== user.id)) {
    return NextResponse.json({ error: '채팅방을 찾을 수 없습니다.' }, { status: 404 });
  }

  const chatMessage = await prisma.tradeChatMessage.create({
    data: {
      threadId: id,
      senderId: user.id,
      message,
    },
    include: { sender: { select: { id: true, username: true } } },
  });

  await prisma.tradeChatThread.update({
    where: { id },
    data: { updatedAt: new Date() },
  });

  return NextResponse.json({ ok: true, message: chatMessage });
}
