import { NextResponse } from 'next/server';
import { isAdminAuthenticated } from '@/lib/adminAuth';

export async function requireAdmin() {
  if (await isAdminAuthenticated()) return null;

  return NextResponse.json(
    { error: '관리자 로그인이 필요합니다.' },
    { status: 401 },
  );
}
