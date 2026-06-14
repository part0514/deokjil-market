import { NextResponse } from 'next/server';
import { isAdminAuthenticated } from '@/lib/adminAuth';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/userAuth';
import {
  getAllowedSalePrice,
  getTradeSetting,
  isValidChoice,
  parsePositiveInt,
  sanitizeText,
  tradeConditions,
  tradeStatuses,
} from '@/lib/trade';

export const dynamic = 'force-dynamic';

function parseId(value: string) {
  return Number.parseInt(value, 10);
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  const isAdmin = await isAdminAuthenticated();
  if (!user && !isAdmin) {
    return NextResponse.json({ error: '권한이 없습니다.' }, { status: 401 });
  }

  const { id } = await params;
  const postId = parseId(id);
  if (!Number.isFinite(postId)) {
    return NextResponse.json({ error: '거래글 ID가 올바르지 않습니다.' }, { status: 400 });
  }

  const post = await prisma.tradePost.findUnique({ where: { id: postId }, select: { sellerId: true } });
  if (!post) {
    return NextResponse.json({ error: '거래글을 찾을 수 없습니다.' }, { status: 404 });
  }
  if (!isAdmin && post.sellerId !== user?.id) {
    return NextResponse.json({ error: '본인 거래글만 수정할 수 있습니다.' }, { status: 403 });
  }

  const body = await request.json();
  const setting = await getTradeSetting();
  const originalPrice = parsePositiveInt(body.originalPrice);
  const salePrice = parsePositiveInt(body.salePrice);
  const condition = sanitizeText(String(body.condition || ''), 20);
  const status = sanitizeText(String(body.status || ''), 20);

  if (salePrice && originalPrice && salePrice > getAllowedSalePrice(originalPrice, setting.maxSalePricePercent)) {
    return NextResponse.json(
      { error: '덕질마켓은 웃돈 거래를 제한합니다. 허용 판매가를 초과했습니다.' },
      { status: 400 },
    );
  }
  if (condition && !isValidChoice(tradeConditions, condition)) {
    return NextResponse.json({ error: '상품 상태를 올바르게 선택해 주세요.' }, { status: 400 });
  }
  if (status && !isValidChoice(tradeStatuses, status)) {
    return NextResponse.json({ error: '판매 상태를 올바르게 선택해 주세요.' }, { status: 400 });
  }

  const updated = await prisma.tradePost.update({
    where: { id: postId },
    data: {
      title: body.title ? sanitizeText(String(body.title), 80) : undefined,
      category: body.category ? sanitizeText(String(body.category), 30) : undefined,
      creatorName: body.creatorName ? sanitizeText(String(body.creatorName), 40) : undefined,
      originalPrice: originalPrice || undefined,
      originalPriceSource:
        body.originalPriceSource !== undefined ? sanitizeText(String(body.originalPriceSource), 300) : undefined,
      salePrice: salePrice || undefined,
      condition: condition || undefined,
      description: body.description ? sanitizeText(String(body.description), 2000) : undefined,
      region: body.region ? sanitizeText(String(body.region), 40) : undefined,
      status: status || undefined,
      isHidden: typeof body.isHidden === 'boolean' && isAdmin ? body.isHidden : undefined,
    },
  });

  return NextResponse.json({ ok: true, post: updated });
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  const isAdmin = await isAdminAuthenticated();
  if (!user && !isAdmin) {
    return NextResponse.json({ error: '권한이 없습니다.' }, { status: 401 });
  }

  const { id } = await params;
  const postId = parseId(id);
  const post = await prisma.tradePost.findUnique({ where: { id: postId }, select: { sellerId: true } });
  if (!post) {
    return NextResponse.json({ error: '거래글을 찾을 수 없습니다.' }, { status: 404 });
  }
  if (!isAdmin && post.sellerId !== user?.id) {
    return NextResponse.json({ error: '본인 거래글만 삭제할 수 있습니다.' }, { status: 403 });
  }

  await prisma.tradePost.delete({ where: { id: postId } });
  return NextResponse.json({ ok: true });
}
