"use client";

import { useRouter } from 'next/navigation';
import { useState } from 'react';

type LogoutButtonProps = {
  className?: string;
};

export default function LogoutButton({ className }: LogoutButtonProps) {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleLogout = async () => {
    setIsSubmitting(true);

    try {
      await fetch('/api/admin/logout', {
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
        'inline-flex h-10 items-center rounded-lg border border-red-200 bg-white px-4 text-sm font-bold text-red-600 hover:bg-red-50 disabled:text-slate-300'
      }
    >
      {isSubmitting ? '로그아웃 중...' : '로그아웃'}
    </button>
  );
}
