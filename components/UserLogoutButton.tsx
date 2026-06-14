"use client";

import { useRouter } from 'next/navigation';
import { useState } from 'react';

type UserLogoutButtonProps = {
  className?: string;
};

export default function UserLogoutButton({ className }: UserLogoutButtonProps) {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleLogout = async () => {
    setIsSubmitting(true);

    try {
      await fetch('/api/auth/logout', {
        method: 'POST',
        credentials: 'same-origin',
      });
      router.replace('/');
      router.refresh();
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <button
      type="button"
      onClick={handleLogout}
      disabled={isSubmitting}
      className={
        className ||
        'inline-flex h-10 items-center rounded-lg border border-slate-200 bg-white px-4 text-sm font-bold text-slate-700 hover:bg-slate-50 disabled:text-slate-300'
      }
    >
      {isSubmitting ? '로그아웃 중...' : '로그아웃'}
    </button>
  );
}
