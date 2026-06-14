import Link from 'next/link';
import { redirect } from 'next/navigation';
import AccountForm from '@/app/account/AccountForm';
import SiteHeader from '@/components/SiteHeader';
import { isAdminAuthenticated } from '@/lib/adminAuth';
import { getCurrentUser } from '@/lib/userAuth';

export const dynamic = 'force-dynamic';

export default async function AccountPage() {
  const user = await getCurrentUser();

  if (!user) {
    redirect('/login?next=/account');
  }

  const isAdmin = await isAdminAuthenticated();

  return (
    <main className="min-h-screen bg-slate-50 text-slate-950">
      <SiteHeader
        isAdmin={isAdmin}
        eyebrow="내 계정"
        title="계정 설정"
        description="덕질마켓에서 사용할 닉네임을 관리합니다."
      />

      <div className="mx-auto max-w-xl px-4 py-8 sm:px-6">
        <AccountForm user={user} />

        <Link href="/" className="mt-4 inline-block text-sm font-bold text-slate-500 hover:text-blue-600">
          메인으로 돌아가기
        </Link>
      </div>
    </main>
  );
}
