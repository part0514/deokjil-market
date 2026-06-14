"use client";

import { FormEvent, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';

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
      const response = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: formData.get('username'),
          password: formData.get('password'),
        }),
      });
      const payload = await response.json();

      if (!response.ok) {
        throw new Error(payload.error || '로그인하지 못했습니다.');
      }

      router.replace(searchParams.get('next') || '/admin/products');
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : '로그인하지 못했습니다.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="grid gap-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
    >
      <label className="block">
        <span className="mb-1 block text-sm font-bold">아이디</span>
        <input
          name="username"
          required
          autoComplete="username"
          className="w-full rounded-lg border border-slate-300 px-3 py-2"
          placeholder="admin"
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
        {isSubmitting ? '로그인 중...' : '관리자로 로그인'}
      </button>

      {message && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900">
          {message}
        </div>
      )}
    </form>
  );
}
