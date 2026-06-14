"use client";

import { useRouter } from 'next/navigation';
import { useState } from 'react';

type TradeFavoriteButtonProps = {
  postId: number;
  initialFavorited: boolean;
  initialCount: number;
  isAdminMode?: boolean;
};

export default function TradeFavoriteButton({
  postId,
  initialFavorited,
  initialCount,
  isAdminMode = false,
}: TradeFavoriteButtonProps) {
  const router = useRouter();
  const [favorited, setFavorited] = useState(initialFavorited);
  const [count, setCount] = useState(initialCount);
  const [busy, setBusy] = useState(false);

  const toggle = async () => {
    if (isAdminMode) {
      alert('관리자 모드에서는 상세 화면의 관리 패널을 사용해 주세요.');
      return;
    }

    setBusy(true);
    try {
      const response = await fetch(`/api/trades/${postId}/favorite`, { method: 'POST' });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || '찜을 처리하지 못했습니다.');
      setFavorited(payload.favorited);
      setCount((value) => value + (payload.favorited ? 1 : -1));
      router.refresh();
    } catch (error) {
      alert(error instanceof Error ? error.message : '찜을 처리하지 못했습니다.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={busy}
      className={[
        'inline-flex h-10 items-center justify-center rounded-lg border px-3 text-sm font-bold transition disabled:opacity-60',
        favorited
          ? 'border-pink-200 bg-pink-50 text-pink-700 hover:bg-pink-100'
          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50',
      ].join(' ')}
    >
      ♥ {count.toLocaleString()}
    </button>
  );
}
