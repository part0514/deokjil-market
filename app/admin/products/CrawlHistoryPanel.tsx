"use client";

import { useState } from 'react';
import { formatKoreaDateTime } from '@/lib/dateFormat';

type CrawlHistoryItem = {
  id: number;
  targetName: string;
  platform: string;
  url: string | null;
  foundCount: number;
  savedCount: number;
  newCount: number;
  priceChangedCount: number;
  unavailableCount: number;
  status: string;
  error: string | null;
  createdAt: string;
};

type CrawlHistoryPanelProps = {
  histories: CrawlHistoryItem[];
};

export default function CrawlHistoryPanel({ histories }: CrawlHistoryPanelProps) {
  const [busyId, setBusyId] = useState<number | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const rerunHistory = async (history: CrawlHistoryItem) => {
    if (!history.url) return;

    setBusyId(history.id);
    setMessage(null);

    try {
      const response = await fetch('/api/crawl/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          url: history.url,
          name: history.targetName,
          platform: history.platform,
        }),
      });
      const payload = await response.json();

      if (!response.ok) {
        throw new Error(payload.error || '다시 수집을 시작하지 못했습니다.');
      }

      setMessage(`${history.targetName} 링크를 다시 수집하기 시작했습니다.`);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : '다시 수집을 시작하지 못했습니다.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <section className="rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="border-b border-slate-100 px-6 py-4">
        <p className="text-sm font-bold text-blue-600">수집 기록</p>
        <h2 className="text-xl font-extrabold">최근 크롤링 히스토리</h2>
      </div>

      {message && (
        <div className="mx-6 mt-4 rounded-lg border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-900">
          {message}
        </div>
      )}

      {histories.length === 0 ? (
        <div className="px-6 py-10 text-center text-sm text-slate-500">
          아직 수집 기록이 없습니다.
        </div>
      ) : (
        <div className="divide-y divide-slate-100">
          {histories.map((history) => (
            <div key={history.id} className="grid gap-3 px-6 py-4 text-sm lg:grid-cols-[1fr_auto]">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-extrabold">{history.targetName}</p>
                  <span className="rounded-full bg-slate-100 px-2 py-1 text-xs font-bold text-slate-600">
                    {history.platform}
                  </span>
                  <span
                    className={`rounded-full px-2 py-1 text-xs font-bold ${
                      history.status === 'completed'
                        ? 'bg-emerald-50 text-emerald-700'
                        : history.status === 'failed'
                          ? 'bg-red-50 text-red-700'
                          : 'bg-amber-50 text-amber-700'
                    }`}
                  >
                    {history.status}
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  {formatKoreaDateTime(history.createdAt)}
                </p>
                {history.url && <p className="mt-1 truncate text-xs text-slate-400">{history.url}</p>}
                {history.error && <p className="mt-2 text-xs font-bold text-red-600">{history.error}</p>}
              </div>
              <div className="flex flex-wrap gap-2 lg:justify-end">
                <span className="rounded-lg bg-slate-50 px-3 py-2 font-bold">
                  발견 {history.foundCount}
                </span>
                <span className="rounded-lg bg-blue-50 px-3 py-2 font-bold text-blue-700">
                  저장 {history.savedCount}
                </span>
                <span className="rounded-lg bg-emerald-50 px-3 py-2 font-bold text-emerald-700">
                  신규 {history.newCount}
                </span>
                <span className="rounded-lg bg-amber-50 px-3 py-2 font-bold text-amber-700">
                  가격 {history.priceChangedCount}
                </span>
                <span className="rounded-lg bg-red-50 px-3 py-2 font-bold text-red-700">
                  품절 가능 {history.unavailableCount}
                </span>
                <button
                  onClick={() => rerunHistory(history)}
                  disabled={!history.url || busyId === history.id}
                  className="rounded-lg bg-slate-900 px-3 py-2 font-bold text-white hover:bg-slate-700 disabled:cursor-not-allowed disabled:bg-slate-300"
                >
                  {busyId === history.id ? '시작 중' : '이 링크 다시 수집'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
