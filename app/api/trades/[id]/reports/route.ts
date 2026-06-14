import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { isValidChoice, sanitizeText, tradeReportReasons } from '@/lib/trade';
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
  const reason = sanitizeText(String(body.reason || ''), 30);
  const description = sanitizeText(String(body.description || ''), 1000);

  if (!isValidChoice(tradeReportReasons, reason)) {
    return NextResponse.json({ error: '신고 사유를 선택해 주세요.' }, { status: 400 });
  }

  const post = await prisma.tradePost.findUnique({ where: { id: postId }, select: { id: true } });
  if (!post) {
    return NextResponse.json({ error: '거래글을 찾을 수 없습니다.' }, { status: 404 });
  }

  const report = await prisma.tradeReport.create({
    data: {
      postId,
      reporterId: user.id,
      reason,
      description,
    },
  });

  return NextResponse.json({ ok: true, report });
}
