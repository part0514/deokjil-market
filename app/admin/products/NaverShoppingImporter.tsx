"use client";

import { FormEvent, useState } from 'react';
import { useRouter } from 'next/navigation';

type ImportResult = {
  foundCount: number;
  savedCount: number;
  newCount: number;
  existingCount: number;
  priceChangedCount: number;
};

export default function NaverShoppingImporter() {
  const router = useRouter();
  const [message, setMessage] = useState<string | null>(null);
  const [result, setResult] = useState<ImportResult | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSubmitting(true);
    setMessage(null);
    setResult(null);

    const formData = new FormData(event.currentTarget);

    try {
      const response = await fetch('/api/products/import-naver-shopping', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: formData.get('query'),
          creatorName: formData.get('creatorName'),
          platform: formData.get('platform'),
          display: formData.get('display'),
          smartstoreOnly: formData.get('smartstoreOnly') === 'on',
        }),
      });
      const payload = await response.json();

      if (!response.ok) {
        throw new Error(payload.error || '네이버 쇼핑 검색 결과를 가져오지 못했습니다.');
      }

      setResult(payload);
      setMessage(`${payload.savedCount}개 상품을 저장했습니다.`);
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : '네이버 쇼핑 검색 결과를 가져오지 못했습니다.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="grid min-w-0 gap-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
    >
      <div>
        <p className="text-sm font-bold text-blue-600">우회 수집</p>
        <h2 className="text-2xl font-extrabold">네이버 쇼핑 검색으로 가져오기</h2>
        <p className="mt-2 text-sm text-slate-500">
          스마트스토어 목록 수집이 막힐 때 상품명이나 브랜드명으로 검색해 결과를 바로 저장합니다.
        </p>
      </div>

      <div className="grid min-w-0 gap-3 lg:grid-cols-[1fr_180px_150px]">
        <label className="block min-w-0">
          <span className="mb-1 block text-sm font-bold">검색어</span>
          <input
            name="query"
            required
            className="w-full rounded-lg border border-slate-300 px-3 py-2"
            placeholder="예: 프로젝트아이 리제 굿즈"
            disabled={isSubmitting}
          />
        </label>

        <label className="block min-w-0">
          <span className="mb-1 block text-sm font-bold">표시할 크리에이터</span>
          <input
            name="creatorName"
            className="w-full rounded-lg border border-slate-300 px-3 py-2"
            placeholder="비우면 쇼핑몰명"
            disabled={isSubmitting}
          />
        </label>

        <label className="block min-w-0">
          <span className="mb-1 block text-sm font-bold">가져올 개수</span>
          <select
            name="display"
            defaultValue="30"
            className="w-full rounded-lg border border-slate-300 px-3 py-2"
            disabled={isSubmitting}
          >
            <option value="10">10개</option>
            <option value="30">30개</option>
            <option value="50">50개</option>
            <option value="100">100개</option>
          </select>
        </label>
      </div>

      <div className="grid min-w-0 gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
        <label className="block min-w-0">
          <span className="mb-1 block text-sm font-bold">플랫폼명</span>
          <input
            name="platform"
            defaultValue="smartstore"
            className="w-full rounded-lg border border-slate-300 px-3 py-2"
            disabled={isSubmitting}
          />
        </label>

        <label className="flex items-center gap-2 rounded-lg bg-slate-50 px-3 py-3 text-sm font-bold text-slate-700">
          <input
            name="smartstoreOnly"
            type="checkbox"
            defaultChecked
            className="h-4 w-4 rounded border-slate-300"
            disabled={isSubmitting}
          />
          스마트스토어 링크만 저장
        </label>
      </div>

      <button
        disabled={isSubmitting}
        className="w-fit rounded-xl bg-blue-600 px-6 py-3 font-bold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-slate-300"
      >
        {isSubmitting ? '가져오는 중...' : '검색 결과 저장'}
      </button>

      {message && (
        <div className="break-words rounded-lg border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-900">
          {message}
        </div>
      )}

      {result && (
        <div className="grid gap-2 text-sm sm:grid-cols-4">
          <div className="rounded-lg bg-slate-100 px-3 py-2 font-bold text-slate-700">
            발견 {result.foundCount}개
          </div>
          <div className="rounded-lg bg-emerald-50 px-3 py-2 font-bold text-emerald-700">
            신규 {result.newCount}개
          </div>
          <div className="rounded-lg bg-slate-100 px-3 py-2 font-bold text-slate-700">
            기존 {result.existingCount}개
          </div>
          <div className="rounded-lg bg-amber-50 px-3 py-2 font-bold text-amber-700">
            가격 변경 {result.priceChangedCount}개
          </div>
        </div>
      )}
    </form>
  );
}
