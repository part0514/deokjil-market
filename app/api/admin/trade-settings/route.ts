import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/adminApi';
import { getTradeSetting } from '@/lib/trade';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export async function PATCH(request: Request) {
  const adminError = await requireAdmin();
  if (adminError) return adminError;

  const body = await request.json();
  const maxSalePricePercent = Number.parseInt(String(body.maxSalePricePercent || ''), 10);

  if (![100, 110, 120].includes(maxSalePricePercent)) {
    return NextResponse.json({ error: '허용 비율은 100%, 110%, 120% 중에서 선택해 주세요.' }, { status: 400 });
  }

  const setting = await prisma.tradeSetting.upsert({
    where: { id: 1 },
    update: { maxSalePricePercent },
    create: { id: 1, maxSalePricePercent },
  });

  return NextResponse.json({ ok: true, setting });
}

export async function GET() {
  const setting = await getTradeSetting();
  return NextResponse.json({ setting });
}
