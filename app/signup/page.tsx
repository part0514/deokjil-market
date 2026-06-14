import Link from 'next/link';
import { redirect } from 'next/navigation';
import SignupForm from '@/app/signup/SignupForm';
import { getCurrentUser } from '@/lib/userAuth';

export const dynamic = 'force-dynamic';

export default async function SignupPage() {
  if (await getCurrentUser()) {
    redirect('/');
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-10 text-slate-950">
      <div className="w-full max-w-lg">
        <div className="mb-6">
          <p className="mb-1 text-sm font-bold text-blue-600">회원가입</p>
          <h1 className="text-3xl font-extrabold">덕질마켓 시작하기</h1>
          <p className="mt-2 text-sm text-slate-500">
            이메일과 닉네임으로 간단하게 계정을 만들 수 있습니다.
          </p>
        </div>

        <SignupForm />

        <Link href="/" className="mt-4 inline-block text-sm font-bold text-slate-500 hover:text-blue-600">
          메인으로 돌아가기
        </Link>
      </div>
    </main>
  );
}
