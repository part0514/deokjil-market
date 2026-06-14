import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/adminApi';
import { prisma } from '@/lib/prisma';
import { startCrawlJob } from '@/lib/crawlJobs';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  const adminError = await requireAdmin();
  if (adminError) return adminError;

  try {
    const body = await request.json();
    const targetId = Number.parseInt(String(body.targetId || ''), 10);

    if (!Number.isNaN(targetId)) {
      const target = await prisma.savedCrawlTarget.findUnique({
        where: { id: targetId },
      });

      if (!target) {
        return NextResponse.json(
          { error: '저장된 수집 대상을 찾을 수 없습니다.' },
          { status: 404 },
        );
      }

      const job = startCrawlJob({
        url: target.url,
        name: target.name,
        platform: target.platform,
        visible: target.visible,
      });

      return NextResponse.json(job);
    }

    const job = startCrawlJob({
      url: String(body.url || ''),
      name: body.name ? String(body.name) : undefined,
      platform: body.platform,
      visible: Boolean(body.visible),
    });

    return NextResponse.json(job);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : '수집을 시작하지 못했습니다.' },
      { status: 400 },
    );
  }
}
