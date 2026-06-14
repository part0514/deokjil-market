import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/userAuth';
import { prisma } from '@/lib/prisma';
import {
  getAllowedSalePrice,
  getTradeSetting,
  isValidChoice,
  parsePositiveInt,
  sanitizeText,
  tradeConditions,
  tradeMethods,
  tradeStatuses,
} from '@/lib/trade';
import { saveTradeImage } from '@/lib/tradeImages';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: '로그인한 사용자만 거래글을 등록할 수 있습니다.' }, { status: 401 });
  }

  try {
    const setting = await getTradeSetting();
    const formData = await request.formData();
    const title = sanitizeText(String(formData.get('title') || ''), 80);
    const category = sanitizeText(String(formData.get('category') || ''), 30);
    const creatorName = sanitizeText(String(formData.get('creatorName') || ''), 40);
    const originalPrice = parsePositiveInt(formData.get('originalPrice'));
    const salePrice = parsePositiveInt(formData.get('salePrice'));
    const originalPriceSource = sanitizeText(String(formData.get('originalPriceSource') || ''), 300);
    const condition = sanitizeText(String(formData.get('condition') || ''), 20);
    const description = sanitizeText(String(formData.get('description') || ''), 2000);
    const tradeMethod = sanitizeText(String(formData.get('tradeMethod') || '택배'), 20);
    const region = sanitizeText(String(formData.get('region') || ''), 40);
    const status = sanitizeText(String(formData.get('status') || '판매중'), 20);
    const linkedProductId = parsePositiveInt(formData.get('linkedProductId')) || null;

    if (!title || !category || !creatorName || !description || !region) {
      return NextResponse.json({ error: '필수 정보를 모두 입력해 주세요.' }, { status: 400 });
    }
    if (!originalPrice || !salePrice) {
      return NextResponse.json({ error: '원가와 판매가를 올바르게 입력해 주세요.' }, { status: 400 });
    }
    if (!isValidChoice(tradeConditions, condition)) {
      return NextResponse.json({ error: '상품 상태를 올바르게 선택해 주세요.' }, { status: 400 });
    }
    if (!isValidChoice(tradeMethods, tradeMethod)) {
      return NextResponse.json({ error: '현재 거래 방식은 택배만 지원합니다.' }, { status: 400 });
    }
    if (!isValidChoice(tradeStatuses, status)) {
      return NextResponse.json({ error: '판매 상태를 올바르게 선택해 주세요.' }, { status: 400 });
    }

    const allowedPrice = getAllowedSalePrice(originalPrice, setting.maxSalePricePercent);
    if (salePrice > allowedPrice) {
      return NextResponse.json(
        { error: '덕질마켓은 웃돈 거래를 제한합니다. 허용 판매가를 초과했습니다.' },
        { status: 400 },
      );
    }

    const files = formData
      .getAll('images')
      .filter((value): value is File => value instanceof File && value.size > 0)
      .slice(0, 5);
    const imageUrls = [];
    for (const file of files) {
      imageUrls.push(await saveTradeImage(file, setting.maxImageSizeMb));
    }

    const post = await prisma.tradePost.create({
      data: {
        sellerId: user.id,
        linkedProductId,
        title,
        category,
        creatorName,
        originalPrice,
        originalPriceSource,
        salePrice,
        condition,
        description,
        tradeMethod,
        region,
        status,
        images: {
          create: imageUrls.map((url, index) => ({ url, sortOrder: index })),
        },
      },
      select: { id: true },
    });

    return NextResponse.json({ ok: true, id: post.id });
  } catch (error) {
    console.error('Trade create failed:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : '거래글을 등록하지 못했습니다.' },
      { status: 500 },
    );
  }
}
