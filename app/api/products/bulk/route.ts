import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/adminApi';
import { productCategories } from '@/lib/productCategories';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

function parseIds(value: unknown) {
  if (!Array.isArray(value)) return [];
  return value
    .map((id) => Number.parseInt(String(id), 10))
    .filter((id) => Number.isFinite(id));
}

export async function PATCH(request: Request) {
  const adminError = await requireAdmin();
  if (adminError) return adminError;

  try {
    const body = await request.json();
    const ids = parseIds(body.ids);
    const action = String(body.action || '');

    if (ids.length === 0) {
      return NextResponse.json(
        { error: '선택된 상품이 없습니다.' },
        { status: 400 },
      );
    }

    if (action === 'delete') {
      const result = await prisma.product.deleteMany({
        where: { id: { in: ids } },
      });
      return NextResponse.json({ count: result.count });
    }

    if (action === 'category') {
      const category = String(body.category || '');
      if (!productCategories.includes(category as (typeof productCategories)[number])) {
        return NextResponse.json(
          { error: '올바른 종류를 선택해 주세요.' },
          { status: 400 },
        );
      }
      const result = await prisma.product.updateMany({
        where: { id: { in: ids } },
        data: { category },
      });
      return NextResponse.json({ count: result.count });
    }

    if (action === 'platform') {
      const platform = String(body.platform || '').trim();
      if (!platform) {
        return NextResponse.json(
          { error: '플랫폼명을 입력해 주세요.' },
          { status: 400 },
        );
      }
      const result = await prisma.product.updateMany({
        where: { id: { in: ids } },
        data: { platform },
      });
      return NextResponse.json({ count: result.count });
    }

    if (action === 'clearUnavailable') {
      const result = await prisma.product.updateMany({
        where: { id: { in: ids } },
        data: { unavailableSince: null },
      });
      return NextResponse.json({ count: result.count });
    }

    return NextResponse.json(
      { error: '지원하지 않는 일괄 작업입니다.' },
      { status: 400 },
    );
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : '일괄 작업을 처리하지 못했습니다.',
      },
      { status: 400 },
    );
  }
}
