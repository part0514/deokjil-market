"use client";

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

type TradeRow = {
  id: number;
  title: string;
  sellerName: string;
  salePrice: number;
  originalPrice: number;
  status: string;
  isHidden: boolean;
  reportCount: number;
};

type AdminTradeManagerProps = {
  posts: TradeRow[];
  maxSalePricePercent: number;
};

export default function AdminTradeManager({ posts, maxSalePricePercent }: AdminTradeManagerProps) {
  const router = useRouter();
  const [setting, setSetting] = useState(String(maxSalePricePercent));
  const [message, setMessage] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);

  const saveSetting = async () => {
    const response = await fetch('/api/admin/trade-settings', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ maxSalePricePercent: Number(setting) }),
    });
    const payload = await response.json();
    if (!response.ok) {
      setMessage(payload.error || '설정을 저장하지 못했습니다.');
      return;
    }
    setMessage('가격 제한 비율을 저장했습니다.');
    router.refresh();
  };

  const updatePost = async (post: TradeRow, body: Record<string, unknown>) => {
    setBusyId(post.id);
    setMessage(null);
    const response = await fetch(`/api/trades/${post.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    const payload = await response.json();
    if (!response.ok) {
      setMessage(payload.error || '거래글을 수정하지 못했습니다.');
    } else {
      setMessage('거래글을 수정했습니다.');
      router.refresh();
    }
    setBusyId(null);
  };

  const deletePost = async (post: TradeRow) => {
    if (!window.confirm(`${post.title} 거래글을 삭제할까요?`)) return;
    setBusyId(post.id);
    const response = await fetch(`/api/trades/${post.id}`, { method: 'DELETE' });
    const payload = await response.json();
    setMessage(response.ok ? '거래글을 삭제했습니다.' : payload.error || '거래글을 삭제하지 못했습니다.');
    setBusyId(null);
    router.refresh();
  };

  return (
    <div className="grid gap-6">
      <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="text-xl font-extrabold">가격 제한 설정</h2>
        <div className="mt-4 flex flex-wrap gap-2">
          <select value={setting} onChange={(event) => setSetting(event.target.value)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-bold">
            <option value="100">원가의 100%</option>
            <option value="110">원가의 110%</option>
            <option value="120">원가의 120%</option>
          </select>
          <button onClick={saveSetting} className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-bold text-white hover:bg-blue-700">저장</button>
          <Link href="/admin/reports" className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-bold hover:bg-slate-50">신고 목록</Link>
        </div>
      </section>

      {message && <div className="rounded-lg border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-900">{message}</div>}

      <section className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-100 px-6 py-4">
          <h2 className="text-xl font-extrabold">거래글 목록</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[980px] text-left text-sm">
            <thead className="bg-slate-50 text-xs font-bold uppercase text-slate-500">
              <tr>
                <th className="px-6 py-3">ID</th>
                <th className="px-6 py-3">상품</th>
                <th className="px-6 py-3">판매자</th>
                <th className="px-6 py-3">가격</th>
                <th className="px-6 py-3">상태</th>
                <th className="px-6 py-3">신고</th>
                <th className="px-6 py-3">작업</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {posts.map((post) => (
                <tr key={post.id} className={post.isHidden ? 'bg-slate-50 text-slate-400' : ''}>
                  <td className="px-6 py-4 font-bold">{post.id}</td>
                  <td className="px-6 py-4"><Link href={`/trades/${post.id}`} className="font-bold text-blue-600 hover:text-blue-800">{post.title}</Link></td>
                  <td className="px-6 py-4">{post.sellerName}</td>
                  <td className="px-6 py-4">{post.salePrice.toLocaleString()}원 / 원가 {post.originalPrice.toLocaleString()}원</td>
                  <td className="px-6 py-4">
                    <select
                      defaultValue={post.status}
                      onChange={(event) => updatePost(post, { status: event.target.value })}
                      className="rounded-lg border border-slate-300 px-3 py-2"
                    >
                      {['판매중', '예약중', '판매완료'].map((status) => <option key={status} value={status}>{status}</option>)}
                    </select>
                  </td>
                  <td className="px-6 py-4 font-bold text-red-600">{post.reportCount}</td>
                  <td className="px-6 py-4">
                    <div className="flex flex-wrap gap-2">
                      <button disabled={busyId === post.id} onClick={() => updatePost(post, { isHidden: !post.isHidden })} className="rounded-lg border border-slate-300 px-3 py-2 font-bold hover:bg-slate-50">
                        {post.isHidden ? '숨김 해제' : '숨김'}
                      </button>
                      <button disabled={busyId === post.id} onClick={() => deletePost(post)} className="rounded-lg border border-red-200 px-3 py-2 font-bold text-red-600 hover:bg-red-50">
                        삭제
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
