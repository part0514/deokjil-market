"use client";

import { FormEvent, useState } from 'react';

export default function PasswordChangePanel() {
  const [message, setMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSubmitting(true);
    setMessage(null);

    const form = event.currentTarget;
    const formData = new FormData(form);

    try {
      const response = await fetch('/api/admin/password', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          currentPassword: formData.get('currentPassword'),
          nextPassword: formData.get('nextPassword'),
          confirmPassword: formData.get('confirmPassword'),
        }),
      });
      const payload = await response.json();

      if (!response.ok) {
        throw new Error(payload.error || '비밀번호를 변경하지 못했습니다.');
      }

      form.reset();
      setMessage('비밀번호를 변경했습니다. 다음 로그인부터 새 비밀번호를 사용하세요.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : '비밀번호를 변경하지 못했습니다.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="mb-4">
        <p className="text-sm font-bold text-blue-600">계정</p>
        <h2 className="text-xl font-extrabold">관리자 비밀번호 변경</h2>
      </div>

      <form onSubmit={handleSubmit} className="grid gap-3">
        <input
          name="currentPassword"
          required
          type="password"
          className="rounded-lg border border-slate-300 px-3 py-2"
          placeholder="현재 비밀번호"
        />
        <input
          name="nextPassword"
          required
          type="password"
          minLength={6}
          className="rounded-lg border border-slate-300 px-3 py-2"
          placeholder="새 비밀번호"
        />
        <input
          name="confirmPassword"
          required
          type="password"
          minLength={6}
          className="rounded-lg border border-slate-300 px-3 py-2"
          placeholder="새 비밀번호 확인"
        />
        <button
          disabled={isSubmitting}
          className="w-fit rounded-xl bg-slate-900 px-5 py-3 font-bold text-white hover:bg-slate-700 disabled:bg-slate-300"
        >
          {isSubmitting ? '변경 중...' : '비밀번호 변경'}
        </button>
      </form>

      {message && (
        <div className="mt-4 rounded-lg border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-900">
          {message}
        </div>
      )}
    </section>
  );
}
