import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/adminApi';
import { prisma } from '@/lib/prisma';
import { detectPlatform, inferCreatorName } from '@/lib/marppleCrawler';

export const dynamic = 'force-dynamic';

function parseId(id: string) {
  const targetId = Number.parseInt(id, 10);

  if (Number.isNaN(targetId)) {
    throw new Error('올바른 수집 대상 ID가 아닙니다.');
  }

  return targetId;
}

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

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const adminError = await requireAdmin();
  if (adminError) return adminError;

  try {
    const { id } = await params;
    const target = await prisma.savedCrawlTarget.update({
      where: { id: parseId(id) },
      data: parseTargetPayload(await request.json()),
    });

    return NextResponse.json({ target });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : '수집 대상을 수정하지 못했습니다.' },
      { status: 400 },
    );
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const adminError = await requireAdmin();
  if (adminError) return adminError;

  try {
    const { id } = await params;
    await prisma.savedCrawlTarget.delete({ where: { id: parseId(id) } });

    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : '수집 대상을 삭제하지 못했습니다.' },
      { status: 400 },
    );
  }
}
