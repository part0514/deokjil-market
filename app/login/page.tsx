import Link from 'next/link';
import { redirect } from 'next/navigation';
import LoginForm from '@/app/login/LoginForm';
import { isAdminAuthenticated } from '@/lib/adminAuth';
import { getCurrentUser } from '@/lib/userAuth';

export const dynamic = 'force-dynamic';

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const [{ next }, currentUser, isAdmin] = await Promise.all([
    searchParams,
    getCurrentUser(),
    isAdminAuthenticated(),
  ]);

  if (isAdmin && (next?.startsWith('/admin') || !next)) {
    redirect(next || '/admin/products');
  }

  if (currentUser && !next?.startsWith('/admin')) {
    redirect(next || '/');
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-10 text-slate-950">
      <div className="w-full max-w-md">
        <div className="mb-6">
          <p className="mb-1 text-sm font-bold text-blue-600">통합 로그인</p>
          <h1 className="text-3xl font-extrabold">덕질마켓 로그인</h1>
          <p className="mt-2 text-sm text-slate-500">
            일반 회원과 관리자가 같은 화면에서 로그인합니다.
          </p>
        </div>

        <LoginForm />

        <Link href="/" className="mt-4 inline-block text-sm font-bold text-slate-500 hover:text-blue-600">
          메인으로 돌아가기
        </Link>
      </div>
    </main>
  );
}
