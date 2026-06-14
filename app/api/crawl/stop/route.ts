import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/adminApi';
import { stopCrawlJob } from '@/lib/crawlJobs';

export const dynamic = 'force-dynamic';

export async function POST() {
  const adminError = await requireAdmin();
  if (adminError) return adminError;

  return NextResponse.json(stopCrawlJob());
}
