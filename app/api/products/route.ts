import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/adminApi';
import { prisma } from '@/lib/prisma';
import { inferProductCategory } from '@/lib/productCategories';

export const dynamic = 'force-dynamic';

function parseProductPayload(body: Record<string, unknown>) {
  const name = String(body.name || '').trim();
  const creatorName = String(body.creatorName || '').trim();
  const productUrl = String(body.productUrl || '').trim();
  const platform = String(body.platform || '기타').trim();
  const requestedCategory = String(body.category || '').trim();
  const price = Number.parseInt(String(body.price || '0'), 10);
  const image = String(body.image || '').trim();
  const description = String(body.description || '').trim();

  if (!name || !creatorName || !productUrl) {
    throw new Error('상품명, 크리에이터 이름, 구매 링크는 필수입니다.');
  }

  if (!Number.isFinite(price) || price < 0) {
    throw new Error('가격은 0 이상의 숫자로 입력해 주세요.');
  }

  try {
    new URL(productUrl);
    if (image) new URL(image);
  } catch {
    throw new Error('구매 링크와 이미지 링크는 올바른 URL이어야 합니다.');
  }

  return {
    name,
    creatorName,
    productUrl,
    platform,
    category: inferProductCategory(name, requestedCategory || null),
    price,
    image: image || null,
    description: description || null,
  };
}

export async function POST(request: Request) {
  const adminError = await requireAdmin();
  if (adminError) return adminError;

  try {
    const payload = parseProductPayload(await request.json());
    const existingCreator = await prisma.creator.findFirst({
      where: { name: payload.creatorName },
    });
    const creator = existingCreator
      ? await prisma.creator.update({
          where: { id: existingCreator.id },
          data: { platform: payload.platform, url: payload.productUrl },
        })
      : await prisma.creator.create({
          data: {
            name: payload.creatorName,
            platform: payload.platform,
            url: payload.productUrl,
          },
        });
    const existingProduct = await prisma.product.findUnique({
      where: { productUrl: payload.productUrl },
      select: { price: true },
    });
    const priceChanged =
      Boolean(existingProduct) && existingProduct?.price !== payload.price;
    const product = await prisma.product.upsert({
      where: { productUrl: payload.productUrl },
      update: {
        creatorId: creator.id,
        name: payload.name,
        category: payload.category,
        price: payload.price,
        previousPrice: priceChanged ? existingProduct?.price : undefined,
        priceChangedAt: priceChanged ? new Date() : undefined,
        image: payload.image,
        description: payload.description,
        platform: payload.platform,
        lastSeenAt: new Date(),
        unavailableSince: null,
      },
      create: {
        creatorId: creator.id,
        name: payload.name,
        category: payload.category,
        price: payload.price,
        image: payload.image,
        description: payload.description,
        productUrl: payload.productUrl,
        platform: payload.platform,
        lastSeenAt: new Date(),
        unavailableSince: null,
      },
    });

    return NextResponse.json({ product });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : '상품을 저장하지 못했습니다.' },
      { status: 400 },
    );
  }
}
