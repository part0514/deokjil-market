"use client";

import { useRouter } from 'next/navigation';
import { useState } from 'react';

type AdminTradeDetailControlsProps = {
  postId: number;
  currentStatus: string;
  isHidden: boolean;
};

export default function AdminTradeDetailControls({ postId, currentStatus, isHidden }: AdminTradeDetailControlsProps) {
  const router = useRouter();
  const [status, setStatus] = useState(currentStatus);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const patchPost = async (body: Record<string, unknown>) => {
    setBusy(true);
    setMessage(null);
    try {
      const response = await fetch(`/api/trades/${postId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || '거래글을 수정하지 못했습니다.');
      setMessage('관리 작업을 저장했습니다.');
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : '거래글을 수정하지 못했습니다.');
    } finally {
      setBusy(false);
    }
  };

  const deletePost = async () => {
    if (!window.confirm('이 거래글을 삭제할까요? 이 작업은 되돌릴 수 없습니다.')) return;
    setBusy(true);
    setMessage(null);
    try {
      const response = await fetch(`/api/trades/${postId}`, { method: 'DELETE' });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || '거래글을 삭제하지 못했습니다.');
      router.replace('/trades');
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : '거래글을 삭제하지 못했습니다.');
      setBusy(false);
    }
  };

  return (
    <section className="grid gap-3 rounded-lg border border-amber-200 bg-amber-50 p-4">
      <h2 className="font-extrabold text-amber-950">관리자 거래 관리</h2>
      <label className="grid gap-1 text-sm font-bold text-amber-950">
        판매 상태
        <select
          value={status}
          onChange={(event) => setStatus(event.target.value)}
          className="rounded-lg border border-amber-200 bg-white px-3 py-2 text-sm text-slate-950"
        >
          {['판매중', '예약중', '판매완료'].map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>
      </label>
      <div className="grid gap-2 sm:grid-cols-2">
        <button
          type="button"
          disabled={busy}
          onClick={() => patchPost({ status })}
          className="rounded-lg bg-slate-950 px-4 py-2 text-sm font-bold text-white disabled:bg-slate-300"
        >
          상태 저장
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() => patchPost({ isHidden: !isHidden })}
          className="rounded-lg border border-amber-300 bg-white px-4 py-2 text-sm font-bold text-amber-800 hover:bg-amber-100 disabled:text-slate-300"
        >
          {isHidden ? '숨김 해제' : '숨김 처리'}
        </button>
      </div>
      <button
        type="button"
        disabled={busy}
        onClick={deletePost}
        className="rounded-lg border border-red-200 bg-white px-4 py-2 text-sm font-bold text-red-700 hover:bg-red-50 disabled:text-slate-300"
      >
        거래글 삭제
      </button>
      {message && <div className="rounded-lg border border-blue-200 bg-white px-3 py-2 text-sm text-blue-900">{message}</div>}
    </section>
  );
}
