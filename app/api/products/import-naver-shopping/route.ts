import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/adminApi';
import { inferProductCategory } from '@/lib/productCategories';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

type NaverShoppingItem = {
  title?: string;
  link?: string;
  image?: string;
  lprice?: string;
  mallName?: string;
};

function stripTags(value: string) {
  return value.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
}

function normalizeImageUrl(url: string | undefined) {
  if (!url) return '';
  if (url.startsWith('//')) return `https:${url}`;
  return url;
}

function getNaverShoppingApiKeys() {
  const clientId = process.env['NAVER_SHOPPING_CLIENT_ID'];
  const clientSecret = process.env['NAVER_SHOPPING_CLIENT_SECRET'];

  if (!clientId || !clientSecret) {
    throw new Error('네이버 쇼핑 검색 API 키가 서버에 설정되어 있지 않습니다.');
  }

  return { clientId, clientSecret };
}

export async function POST(request: Request) {
  const adminError = await requireAdmin();
  if (adminError) return adminError;

  try {
    const body = await request.json();
    const query = String(body.query || '').trim();
    const creatorName = String(body.creatorName || '').trim();
    const platform = String(body.platform || 'smartstore').trim() || 'smartstore';
    const display = Math.min(100, Math.max(1, Number.parseInt(String(body.display || '30'), 10)));
    const smartstoreOnly = Boolean(body.smartstoreOnly);

    if (!query) {
      throw new Error('검색어를 입력해 주세요.');
    }

    const { clientId, clientSecret } = getNaverShoppingApiKeys();
    const apiUrl = new URL('https://openapi.naver.com/v1/search/shop.json');
    apiUrl.searchParams.set('query', query);
    apiUrl.searchParams.set('display', String(display));
    apiUrl.searchParams.set('sort', 'date');

    const response = await fetch(apiUrl, {
      headers: {
        'X-Naver-Client-Id': clientId,
        'X-Naver-Client-Secret': clientSecret,
      },
      cache: 'no-store',
    });

    if (!response.ok) {
      throw new Error('네이버 쇼핑 검색 API 호출에 실패했습니다.');
    }

    const payload = (await response.json()) as { items?: NaverShoppingItem[] };
    const items = (payload.items || [])
      .map((item) => ({
        name: stripTags(item.title || ''),
        productUrl: item.link || '',
        image: normalizeImageUrl(item.image),
        price: Number.parseInt(item.lprice || '0', 10),
        creatorName: creatorName || item.mallName || query,
      }))
      .filter((item) => item.name && item.productUrl && item.price > 0)
      .filter((item) => !smartstoreOnly || item.productUrl.includes('smartstore.naver.com'));

    const creatorMap = new Map<string, Awaited<ReturnType<typeof prisma.creator.upsert>>>();
    let savedCount = 0;
    let newCount = 0;
    let existingCount = 0;
    let priceChangedCount = 0;

    for (const item of items) {
      let creator = creatorMap.get(item.creatorName);

      if (!creator) {
        creator = await prisma.creator.upsert({
          where: {
            id:
              (
                await prisma.creator.findFirst({
                  where: { name: item.creatorName },
                  select: { id: true },
                })
              )?.id || 0,
          },
          update: {
            platform,
            url: item.productUrl,
          },
          create: {
            name: item.creatorName,
            platform,
            url: item.productUrl,
          },
        });
        creatorMap.set(item.creatorName, creator);
      }

      const existingProduct = await prisma.product.findUnique({
        where: { productUrl: item.productUrl },
        select: { price: true, category: true },
      });
      const priceChanged = Boolean(existingProduct) && existingProduct?.price !== item.price;

      if (existingProduct) existingCount++;
      else newCount++;
      if (priceChanged) priceChangedCount++;

      await prisma.product.upsert({
        where: { productUrl: item.productUrl },
        update: {
          creatorId: creator.id,
          name: item.name,
          category: inferProductCategory(item.name, existingProduct?.category || null),
          price: item.price,
          previousPrice: priceChanged ? existingProduct?.price : undefined,
          priceChangedAt: priceChanged ? new Date() : undefined,
          image: item.image || null,
          platform,
          lastSeenAt: new Date(),
          unavailableSince: null,
        },
        create: {
          creatorId: creator.id,
          name: item.name,
          category: inferProductCategory(item.name),
          price: item.price,
          image: item.image || null,
          productUrl: item.productUrl,
          platform,
          lastSeenAt: new Date(),
          unavailableSince: null,
        },
      });

      savedCount++;
    }

    return NextResponse.json({
      foundCount: items.length,
      savedCount,
      newCount,
      existingCount,
      priceChangedCount,
    });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : '네이버 쇼핑 검색 결과를 가져오지 못했습니다.',
      },
      { status: 400 },
    );
  }
}
