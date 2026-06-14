"use client";

import Link from 'next/link';
import { FormEvent, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';

type LoginPayload = {
  ok?: boolean;
  role?: 'admin' | 'user';
  redirectTo?: string;
  error?: string;
};

export default function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [message, setMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSubmitting(true);
    setMessage(null);

    const formData = new FormData(event.currentTarget);

    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          loginId: formData.get('loginId'),
          password: formData.get('password'),
        }),
      });
      const payload = (await response.json()) as LoginPayload;

      if (!response.ok) {
        throw new Error(payload.error || '로그인하지 못했습니다.');
      }

      const requestedNext = searchParams.get('next');
      const fallback = payload.role === 'admin' ? '/admin/products' : '/';
      router.replace(requestedNext || payload.redirectTo || fallback);
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : '로그인하지 못했습니다.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="grid gap-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
      <label className="block">
        <span className="mb-1 block text-sm font-bold">아이디, 이메일 또는 닉네임</span>
        <input
          name="loginId"
          required
          autoComplete="username"
          className="w-full rounded-lg border border-slate-300 px-3 py-2"
          placeholder="admin 또는 you@example.com"
        />
      </label>

      <label className="block">
        <span className="mb-1 block text-sm font-bold">비밀번호</span>
        <input
          name="password"
          required
          type="password"
          autoComplete="current-password"
          className="w-full rounded-lg border border-slate-300 px-3 py-2"
          placeholder="비밀번호"
        />
      </label>

      <button
        disabled={isSubmitting}
        className="rounded-xl bg-blue-600 px-6 py-3 font-bold text-white hover:bg-blue-700 disabled:bg-slate-300"
      >
        {isSubmitting ? '로그인 중...' : '로그인'}
      </button>

      {message && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900">
          {message}
        </div>
      )}

      <p className="text-center text-sm text-slate-500">
        아직 계정이 없다면{' '}
        <Link href="/signup" className="font-bold text-blue-600 hover:text-blue-800">
          회원가입
        </Link>
      </p>
    </form>
  );
}
