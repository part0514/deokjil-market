"use client";

import { FormEvent, useState } from 'react';
import { useRouter } from 'next/navigation';
import TradeFavoriteButton from '@/components/TradeFavoriteButton';

type TradeDetailActionsProps = {
  postId: number;
  initialFavorited: boolean;
  favoriteCount: number;
  canContact: boolean;
  isAdminMode?: boolean;
};

export default function TradeDetailActions({
  postId,
  initialFavorited,
  favoriteCount,
  canContact,
  isAdminMode = false,
}: TradeDetailActionsProps) {
  const router = useRouter();
  const [inquiryMessage, setInquiryMessage] = useState('');
  const [reportReason, setReportReason] = useState('웃돈 거래');
  const [reportDescription, setReportDescription] = useState('');
  const [message, setMessage] = useState<string | null>(null);

  const submitInquiry = async (event: FormEvent) => {
    event.preventDefault();
    setMessage(null);
    const response = await fetch(`/api/trades/${postId}/inquiries`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: inquiryMessage }),
    });
    const payload = await response.json();
    if (!response.ok) {
      setMessage(payload.error || '문의를 보내지 못했습니다.');
      return;
    }
    setInquiryMessage('');
    setMessage('판매자에게 문의를 보냈습니다.');
    router.refresh();
  };

  const submitReport = async (event: FormEvent) => {
    event.preventDefault();
    setMessage(null);
    const response = await fetch(`/api/trades/${postId}/reports`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reason: reportReason, description: reportDescription }),
    });
    const payload = await response.json();
    if (!response.ok) {
      setMessage(payload.error || '신고를 접수하지 못했습니다.');
      return;
    }
    setReportDescription('');
    setMessage('신고를 접수했습니다.');
    router.refresh();
  };

  return (
    <section className="grid gap-4">
      <TradeFavoriteButton
        postId={postId}
        initialFavorited={initialFavorited}
        initialCount={favoriteCount}
        isAdminMode={isAdminMode}
      />

      {canContact && (
        <form onSubmit={submitInquiry} className="grid gap-3 rounded-lg border border-slate-200 bg-white p-4">
          <h2 className="font-extrabold">판매자에게 문의하기</h2>
          <textarea
            value={inquiryMessage}
            onChange={(event) => setInquiryMessage(event.target.value)}
            required
            rows={4}
            maxLength={1000}
            placeholder="구매 문의 내용을 입력하세요."
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
          <button className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-bold text-white hover:bg-blue-700">문의 보내기</button>
        </form>
      )}

      {!isAdminMode && (
        <form onSubmit={submitReport} className="grid gap-3 rounded-lg border border-red-100 bg-red-50 p-4">
          <h2 className="font-extrabold text-red-900">신고하기</h2>
          <select value={reportReason} onChange={(event) => setReportReason(event.target.value)} className="rounded-lg border border-red-200 bg-white px-3 py-2 text-sm">
            {['웃돈 거래', '사기 의심', '부적절한 상품', '잘못된 카테고리', '기타'].map((reason) => (
              <option key={reason} value={reason}>{reason}</option>
            ))}
          </select>
          <textarea
            value={reportDescription}
            onChange={(event) => setReportDescription(event.target.value)}
            rows={3}
            maxLength={1000}
            placeholder="신고 내용을 입력하세요."
            className="rounded-lg border border-red-200 bg-white px-3 py-2 text-sm"
          />
          <button className="rounded-lg border border-red-200 bg-white px-4 py-2 text-sm font-bold text-red-700 hover:bg-red-100">신고 접수</button>
        </form>
      )}

      {message && <div className="rounded-lg border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-900">{message}</div>}
    </section>
  );
}
