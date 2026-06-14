import Link from 'next/link';
import { redirect } from 'next/navigation';
import AdminUsersTable from '@/app/admin/users/AdminUsersTable';
import LogoutButton from '@/components/LogoutButton';
import { isAdminAuthenticated } from '@/lib/adminAuth';
import { formatKoreaDateTime } from '@/lib/dateFormat';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export default async function AdminUsersPage() {
  if (!(await isAdminAuthenticated())) {
    redirect('/admin/login?next=/admin/users');
  }

  const users = await prisma.user.findMany({
    select: {
      id: true,
      email: true,
      username: true,
      createdAt: true,
      updatedAt: true,
    },
    orderBy: { createdAt: 'desc' },
  });

  const todayCount = users.filter((user) => {
    const now = new Date();
    return (
      user.createdAt.getFullYear() === now.getFullYear() &&
      user.createdAt.getMonth() === now.getMonth() &&
      user.createdAt.getDate() === now.getDate()
    );
  }).length;
  const cleanUsers = users.map((user) => ({
    ...user,
    createdAt: user.createdAt.toISOString(),
    updatedAt: user.updatedAt.toISOString(),
  }));

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-8 text-slate-950">
      <div className="mx-auto max-w-7xl">
        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="mb-1 text-sm font-bold text-blue-600">관리자</p>
            <h1 className="text-3xl font-extrabold">회원 관리</h1>
            <p className="mt-2 text-sm text-slate-500">
              일반 회원으로 가입한 사용자 정보를 확인하고 닉네임을 변경하거나 회원을 삭제합니다.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              href="/admin/products"
              className="w-fit rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-bold hover:bg-slate-100"
            >
              운영 콘솔
            </Link>
            <Link
              href="/"
              className="w-fit rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-bold hover:bg-slate-100"
            >
              메인으로
            </Link>
            <LogoutButton />
          </div>
        </div>

        <section className="mb-6 grid gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-sm font-bold text-slate-500">전체 회원</p>
            <p className="mt-2 text-3xl font-extrabold">{users.length.toLocaleString()}</p>
          </div>
          <div className="rounded-xl border border-blue-200 bg-blue-50 p-5 shadow-sm">
            <p className="text-sm font-bold text-blue-700">오늘 가입</p>
            <p className="mt-2 text-3xl font-extrabold">{todayCount.toLocaleString()}</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-sm font-bold text-slate-500">최근 가입</p>
            <p className="mt-2 text-lg font-extrabold">
              {users[0] ? formatKoreaDateTime(users[0].createdAt) : '없음'}
            </p>
          </div>
        </section>

        <AdminUsersTable users={cleanUsers} />
      </div>
    </main>
  );
}
