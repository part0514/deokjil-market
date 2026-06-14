import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/adminApi';
import { prisma } from '@/lib/prisma';
import { detectPlatform, inferCreatorName } from '@/lib/marppleCrawler';

export const dynamic = 'force-dynamic';

function parseTargetPayload(body: Record<string, unknown>) {
  const url = String(body.url || '').trim();
  const requestedPlatform = String(body.platform || 'auto').trim();
  const name = String(body.name || '').trim() || inferCreatorName(url);
  const visible = Boolean(body.visible);

  if (!url) {
    throw new Error('저장할 수집 링크를 입력해 주세요.');
  }

  try {
    new URL(url);
  } catch {
    throw new Error('올바른 URL을 입력해 주세요.');
  }

  return {
    name,
    url,
    platform:
      requestedPlatform && requestedPlatform !== 'auto'
        ? requestedPlatform
        : detectPlatform(url),
    visible,
  };
}

export async function POST(request: Request) {
  const adminError = await requireAdmin();
  if (adminError) return adminError;

  try {
    const payload = parseTargetPayload(await request.json());
    const target = await prisma.savedCrawlTarget.upsert({
      where: { url: payload.url },
      update: payload,
      create: payload,
    });

    return NextResponse.json({ target });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : '수집 대상을 저장하지 못했습니다.' },
      { status: 400 },
    );
  }
}
