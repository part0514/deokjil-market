import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/adminApi';
import { getCrawlJob } from '@/lib/crawlJobs';

export const dynamic = 'force-dynamic';

export async function GET() {
  const adminError = await requireAdmin();
  if (adminError) return adminError;

  return NextResponse.json(getCrawlJob());
}
