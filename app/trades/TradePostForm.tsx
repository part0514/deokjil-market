"use client";

import { FormEvent, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { productCategories } from '@/lib/productCategories';
import { getAllowedSalePrice } from '@/lib/trade';

type TradePostFormProps = {
  maxSalePricePercent: number;
};

export default function TradePostForm({ maxSalePricePercent }: TradePostFormProps) {
  const router = useRouter();
  const [originalPrice, setOriginalPrice] = useState('');
  const [salePrice, setSalePrice] = useState('');
  const [message, setMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const originalPriceNumber = Number.parseInt(originalPrice || '0', 10);
  const salePriceNumber = Number.parseInt(salePrice || '0', 10);
  const allowedPrice = useMemo(
    () => getAllowedSalePrice(originalPriceNumber || 0, maxSalePricePercent),
    [maxSalePricePercent, originalPriceNumber],
  );
  const priceExceeded = Boolean(originalPriceNumber && salePriceNumber && salePriceNumber > allowedPrice);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (priceExceeded) return;

    setIsSubmitting(true);
    setMessage(null);

    try {
      const formData = new FormData(event.currentTarget);
      const response = await fetch('/api/trades', { method: 'POST', body: formData });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || '거래글을 등록하지 못했습니다.');
      router.replace(`/trades/${payload.id}`);
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : '거래글을 등록하지 못했습니다.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="grid gap-5 rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block">
          <span className="mb-1 block text-sm font-bold">상품명</span>
          <input name="title" required maxLength={80} className="w-full rounded-lg border border-slate-300 px-3 py-2" />
        </label>
        <label className="block">
          <span className="mb-1 block text-sm font-bold">카테고리</span>
          <select name="category" required className="w-full rounded-lg border border-slate-300 px-3 py-2">
            {productCategories.map((category) => (
              <option key={category} value={category}>{category}</option>
            ))}
          </select>
        </label>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block">
          <span className="mb-1 block text-sm font-bold">그룹/크리에이터명</span>
          <input name="creatorName" required maxLength={40} className="w-full rounded-lg border border-slate-300 px-3 py-2" />
        </label>
        <label className="block">
          <span className="mb-1 block text-sm font-bold">거래 지역</span>
          <input name="region" required maxLength={40} placeholder="예: 서울, 경기, 전국 택배" className="w-full rounded-lg border border-slate-300 px-3 py-2" />
        </label>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block">
          <span className="mb-1 block text-sm font-bold">원가</span>
          <input name="originalPrice" required min={1} type="number" value={originalPrice} onChange={(event) => setOriginalPrice(event.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2" />
        </label>
        <label className="block">
          <span className="mb-1 block text-sm font-bold">판매가</span>
          <input name="salePrice" required min={1} type="number" value={salePrice} onChange={(event) => setSalePrice(event.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2" />
        </label>
      </div>

      <label className="block">
        <span className="mb-1 block text-sm font-bold">정가 출처/메모</span>
        <input
          name="originalPriceSource"
          maxLength={300}
          placeholder="사이트에 없는 굿즈라면 공식 판매가, 구매 영수증, 판매처 링크 등을 적어 주세요."
          className="w-full rounded-lg border border-slate-300 px-3 py-2"
        />
      </label>

      <div className="grid gap-4 sm:grid-cols-3">
        <label className="block">
          <span className="mb-1 block text-sm font-bold">상품 상태</span>
          <select name="condition" required className="w-full rounded-lg border border-slate-300 px-3 py-2">
            {['미개봉', '거의 새것', '사용감 있음', '하자 있음'].map((condition) => (
              <option key={condition} value={condition}>{condition}</option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="mb-1 block text-sm font-bold">거래 방식</span>
          <select name="tradeMethod" required className="w-full rounded-lg border border-slate-300 px-3 py-2">
            <option value="택배">택배</option>
          </select>
        </label>
        <label className="block">
          <span className="mb-1 block text-sm font-bold">판매 상태</span>
          <select name="status" required className="w-full rounded-lg border border-slate-300 px-3 py-2">
            {['판매중', '예약중', '판매완료'].map((status) => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </label>
      </div>

      <label className="block">
        <span className="mb-1 block text-sm font-bold">설명</span>
        <textarea name="description" required rows={6} maxLength={2000} className="w-full rounded-lg border border-slate-300 px-3 py-2" />
      </label>

      <label className="block">
        <span className="mb-1 block text-sm font-bold">이미지 업로드</span>
        <input name="images" type="file" accept="image/png,image/jpeg,image/webp,image/gif" multiple className="w-full rounded-lg border border-slate-300 px-3 py-2" />
        <span className="mt-1 block text-xs text-slate-500">최대 5장, 파일당 5MB 이하</span>
      </label>

      {originalPriceNumber > 0 && (
        <div className="rounded-lg border border-blue-100 bg-blue-50 px-4 py-3 text-sm text-blue-900">
          현재 허용 판매가: {allowedPrice.toLocaleString()}원 이하 ({maxSalePricePercent}%)
        </div>
      )}
      {priceExceeded && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-bold text-red-900">
          덕질마켓은 웃돈 거래를 제한합니다. 허용 판매가를 초과했습니다.
        </div>
      )}
      {message && <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900">{message}</div>}

      <button disabled={isSubmitting || priceExceeded} className="rounded-lg bg-blue-600 px-6 py-3 font-bold text-white hover:bg-blue-700 disabled:bg-slate-300">
        {isSubmitting ? '등록 중...' : '거래글 등록'}
      </button>
    </form>
  );
}
