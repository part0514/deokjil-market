import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/adminApi';
import { changeAdminPassword } from '@/lib/adminAuth';

export const dynamic = 'force-dynamic';

export async function PATCH(request: Request) {
  const adminError = await requireAdmin();
  if (adminError) return adminError;

  try {
    const body = await request.json();
    const currentPassword = String(body.currentPassword || '');
    const nextPassword = String(body.nextPassword || '');
    const confirmPassword = String(body.confirmPassword || '');

    if (nextPassword !== confirmPassword) {
      return NextResponse.json(
        { error: '새 비밀번호 확인이 일치하지 않습니다.' },
        { status: 400 },
      );
    }

    await changeAdminPassword(currentPassword, nextPassword);

    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : '비밀번호를 변경하지 못했습니다.',
      },
      { status: 400 },
    );
  }
}
