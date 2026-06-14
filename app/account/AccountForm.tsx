"use client";

import { FormEvent, useState } from 'react';
import { useRouter } from 'next/navigation';

type AccountFormProps = {
  user: {
    email: string;
    username: string;
  };
};

export default function AccountForm({ user }: AccountFormProps) {
  const router = useRouter();
  const [username, setUsername] = useState(user.username);
  const [message, setMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSubmitting(true);
    setMessage(null);

    try {
      const response = await fetch('/api/auth/me', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username }),
      });
      const payload = await response.json();

      if (!response.ok) {
        throw new Error(payload.error || '닉네임을 변경하지 못했습니다.');
      }

      setMessage('닉네임을 변경했습니다.');
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : '닉네임을 변경하지 못했습니다.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="grid gap-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
      <label className="block">
        <span className="mb-1 block text-sm font-bold">이메일</span>
        <input
          value={user.email}
          readOnly
          className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-slate-500"
        />
      </label>

      <label className="block">
        <span className="mb-1 block text-sm font-bold">닉네임</span>
        <input
          value={username}
          onChange={(event) => setUsername(event.target.value)}
          minLength={2}
          maxLength={20}
          required
          className="w-full rounded-lg border border-slate-300 px-3 py-2"
        />
      </label>

      <button
        disabled={isSubmitting}
        className="w-fit rounded-xl bg-blue-600 px-6 py-3 font-bold text-white hover:bg-blue-700 disabled:bg-slate-300"
      >
        {isSubmitting ? '저장 중...' : '닉네임 변경'}
      </button>

      {message && (
        <div
          className={`rounded-lg border px-4 py-3 text-sm ${
            message.includes('변경했습니다')
              ? 'border-blue-200 bg-blue-50 text-blue-900'
              : 'border-red-200 bg-red-50 text-red-900'
          }`}
        >
          {message}
        </div>
      )}
    </form>
  );
}
