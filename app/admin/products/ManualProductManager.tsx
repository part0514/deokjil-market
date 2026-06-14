"use client";

import { FormEvent, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { productCategories } from '@/lib/productCategories';

type AdminProduct = {
  id: number;
  name: string;
  category: string;
  price: number;
  previousPrice: number | null;
  priceChangedAt: string | null;
  unavailableSince: string | null;
  image: string;
  description: string;
  productUrl: string;
  platform: string;
  creatorName: string;
};

type ManualProductManagerProps = {
  products: AdminProduct[];
  initialEditId?: number | null;
};

const emptyProduct: AdminProduct = {
  id: 0,
  name: '',
  category: '기타',
  price: 0,
  previousPrice: null,
  priceChangedAt: null,
  unavailableSince: null,
  image: '',
  description: '',
  productUrl: '',
  platform: '기타',
  creatorName: '',
};

const pageSize = 30;

export default function ManualProductManager({ products, initialEditId }: ManualProductManagerProps) {
  const router = useRouter();
  const [message, setMessage] = useState<string | null>(null);
  const [formProduct, setFormProduct] = useState<AdminProduct>(() => {
    return products.find((product) => product.id === initialEditId) || emptyProduct;
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('전체');
  const [platformFilter, setPlatformFilter] = useState('전체');
  const [statusFilter, setStatusFilter] = useState('전체');
  const [page, setPage] = useState(1);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [bulkCategory, setBulkCategory] = useState('기타');
  const [bulkPlatform, setBulkPlatform] = useState('');

  const platforms = useMemo(
    () => [...new Set(products.map((product) => product.platform))].sort(),
    [products],
  );
  const filteredProducts = useMemo(() => {
    const normalizedSearch = searchTerm.trim().toLowerCase();

    return products.filter((product) => {
      const matchSearch =
        !normalizedSearch ||
        product.name.toLowerCase().includes(normalizedSearch) ||
        product.creatorName.toLowerCase().includes(normalizedSearch) ||
        product.category.toLowerCase().includes(normalizedSearch) ||
        product.platform.toLowerCase().includes(normalizedSearch);
      const matchCategory = categoryFilter === '전체' || product.category === categoryFilter;
      const matchPlatform = platformFilter === '전체' || product.platform === platformFilter;
      const matchStatus =
        statusFilter === '전체' ||
        (statusFilter === '가격 변경' && product.previousPrice && product.previousPrice !== product.price) ||
        (statusFilter === '품절 가능' && product.unavailableSince);

      return matchSearch && matchCategory && matchPlatform && matchStatus;
    });
  }, [categoryFilter, platformFilter, products, searchTerm, statusFilter]);
  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const visibleProducts = filteredProducts.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  const isEditing = formProduct.id > 0;

  const resetFilters = () => {
    setSearchTerm('');
    setCategoryFilter('전체');
    setPlatformFilter('전체');
    setStatusFilter('전체');
    setPage(1);
    setSelectedIds([]);
  };

  const toggleSelected = (productId: number) => {
    setSelectedIds((currentIds) =>
      currentIds.includes(productId)
        ? currentIds.filter((id) => id !== productId)
        : [...currentIds, productId],
    );
  };

  const toggleVisiblePage = () => {
    const visibleIds = visibleProducts.map((product) => product.id);
    const allSelected = visibleIds.every((id) => selectedIds.includes(id));

    setSelectedIds((currentIds) =>
      allSelected
        ? currentIds.filter((id) => !visibleIds.includes(id))
        : [...new Set([...currentIds, ...visibleIds])],
    );
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSubmitting(true);
    setMessage(null);

    try {
      const response = await fetch(isEditing ? `/api/products/${formProduct.id}` : '/api/products', {
        method: isEditing ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formProduct),
      });
      const payload = await response.json();

      if (!response.ok) throw new Error(payload.error || '상품을 저장하지 못했습니다.');

      setFormProduct(emptyProduct);
      setMessage(isEditing ? '상품을 수정했습니다.' : '상품을 저장했습니다.');
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : '상품을 저장하지 못했습니다.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const deleteProduct = async (productId: number) => {
    setBusyAction(`delete-${productId}`);
    setMessage(null);

    try {
      const response = await fetch(`/api/products/${productId}`, { method: 'DELETE' });
      const payload = await response.json();

      if (!response.ok) throw new Error(payload.error || '상품을 삭제하지 못했습니다.');

      if (formProduct.id === productId) setFormProduct(emptyProduct);
      setSelectedIds((ids) => ids.filter((id) => id !== productId));
      setMessage('상품을 삭제했습니다.');
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : '상품을 삭제하지 못했습니다.');
    } finally {
      setBusyAction(null);
    }
  };

  const runBulkAction = async (action: 'category' | 'platform' | 'clearUnavailable' | 'delete') => {
    if (selectedIds.length === 0) {
      setMessage('먼저 상품을 선택해 주세요.');
      return;
    }

    setBusyAction(action);
    setMessage(null);

    try {
      const response = await fetch('/api/products/bulk', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ids: selectedIds,
          action,
          category: bulkCategory,
          platform: bulkPlatform,
        }),
      });
      const payload = await response.json();

      if (!response.ok) throw new Error(payload.error || '일괄 작업을 처리하지 못했습니다.');

      setMessage(`${payload.count ?? selectedIds.length}개 상품에 일괄 작업을 적용했습니다.`);
      setSelectedIds([]);
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : '일괄 작업을 처리하지 못했습니다.');
    } finally {
      setBusyAction(null);
    }
  };

  return (
    <section className="grid min-w-0 gap-6">
      <form onSubmit={handleSubmit} className="grid min-w-0 gap-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-sm font-bold text-blue-600">{isEditing ? '상품 수정' : '수동 등록'}</p>
            <h2 className="text-2xl font-extrabold">{isEditing ? '상품 정보 편집' : '상품 직접 추가'}</h2>
          </div>
          {isEditing && (
            <button
              type="button"
              onClick={() => setFormProduct(emptyProduct)}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-bold text-slate-600 hover:bg-slate-100"
            >
              새 상품 입력
            </button>
          )}
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <label className="block">
            <span className="mb-1 block text-sm font-bold">상품명</span>
            <input
              value={formProduct.name}
              onChange={(event) => setFormProduct((product) => ({ ...product, name: event.target.value }))}
              required
              className="w-full rounded-lg border border-slate-300 px-3 py-2"
              placeholder="예: 아크릴 키링"
            />
          </label>

          <label className="block">
            <span className="mb-1 block text-sm font-bold">굿즈 종류</span>
            <select
              value={formProduct.category}
              onChange={(event) => setFormProduct((product) => ({ ...product, category: event.target.value }))}
              className="w-full rounded-lg border border-slate-300 px-3 py-2"
            >
              {productCategories.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="mb-1 block text-sm font-bold">크리에이터</span>
            <input
              value={formProduct.creatorName}
              onChange={(event) => setFormProduct((product) => ({ ...product, creatorName: event.target.value }))}
              required
              className="w-full rounded-lg border border-slate-300 px-3 py-2"
              placeholder="예: 덕질마켓"
            />
          </label>

          <label className="block">
            <span className="mb-1 block text-sm font-bold">플랫폼</span>
            <input
              value={formProduct.platform}
              onChange={(event) => setFormProduct((product) => ({ ...product, platform: event.target.value }))}
              className="w-full rounded-lg border border-slate-300 px-3 py-2"
            />
          </label>

          <label className="block">
            <span className="mb-1 block text-sm font-bold">가격</span>
            <input
              value={formProduct.price}
              onChange={(event) =>
                setFormProduct((product) => ({
                  ...product,
                  price: Number.parseInt(event.target.value || '0', 10),
                }))
              }
              required
              type="number"
              min="0"
              className="w-full rounded-lg border border-slate-300 px-3 py-2"
            />
          </label>
        </div>

        <label className="block">
          <span className="mb-1 block text-sm font-bold">구매 링크</span>
          <input
            value={formProduct.productUrl}
            onChange={(event) => setFormProduct((product) => ({ ...product, productUrl: event.target.value }))}
            required
            type="url"
            className="w-full rounded-lg border border-slate-300 px-3 py-2"
            placeholder="https://..."
          />
        </label>

        <label className="block">
          <span className="mb-1 block text-sm font-bold">이미지 링크</span>
          <input
            value={formProduct.image}
            onChange={(event) => setFormProduct((product) => ({ ...product, image: event.target.value }))}
            type="url"
            className="w-full rounded-lg border border-slate-300 px-3 py-2"
            placeholder="비워두면 이미지 준비 중으로 표시합니다"
          />
        </label>

        <label className="block">
          <span className="mb-1 block text-sm font-bold">상세 설명 HTML</span>
          <textarea
            value={formProduct.description}
            onChange={(event) => setFormProduct((product) => ({ ...product, description: event.target.value }))}
            rows={4}
            className="w-full rounded-lg border border-slate-300 px-3 py-2"
            placeholder="선택 입력"
          />
        </label>

        <button
          disabled={isSubmitting}
          className="w-fit rounded-xl bg-blue-600 px-6 py-3 font-bold text-white hover:bg-blue-700 disabled:bg-slate-300"
        >
          {isSubmitting ? '저장 중...' : isEditing ? '상품 수정' : '상품 저장'}
        </button>
      </form>

      <section className="min-w-0 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="grid gap-4 border-b border-slate-100 px-6 py-4">
          <div>
            <p className="text-sm font-bold text-blue-600">상품 관리</p>
            <h2 className="text-xl font-extrabold">검색, 필터, 일괄 편집</h2>
          </div>

          <div className="grid min-w-0 gap-2 lg:grid-cols-[minmax(0,1fr)_160px_160px_160px_auto]">
            <input
              value={searchTerm}
              onChange={(event) => {
                setSearchTerm(event.target.value);
                setPage(1);
              }}
              className="rounded-lg border border-slate-300 px-3 py-2"
              placeholder="상품명, 크리에이터, 종류, 플랫폼 검색"
            />
            <select
              value={categoryFilter}
              onChange={(event) => {
                setCategoryFilter(event.target.value);
                setPage(1);
              }}
              className="rounded-lg border border-slate-300 px-3 py-2"
            >
              <option value="전체">전체 종류</option>
              {productCategories.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>
            <select
              value={platformFilter}
              onChange={(event) => {
                setPlatformFilter(event.target.value);
                setPage(1);
              }}
              className="rounded-lg border border-slate-300 px-3 py-2"
            >
              <option value="전체">전체 플랫폼</option>
              {platforms.map((platform) => (
                <option key={platform} value={platform}>
                  {platform}
                </option>
              ))}
            </select>
            <select
              value={statusFilter}
              onChange={(event) => {
                setStatusFilter(event.target.value);
                setPage(1);
              }}
              className="rounded-lg border border-slate-300 px-3 py-2"
            >
              <option value="전체">전체 상태</option>
              <option value="가격 변경">가격 변경</option>
              <option value="품절 가능">품절 가능</option>
            </select>
            <button
              onClick={resetFilters}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-bold text-slate-600 hover:bg-slate-100"
            >
              초기화
            </button>
          </div>

          <div className="grid min-w-0 gap-2 rounded-lg bg-slate-50 p-3 lg:grid-cols-[minmax(0,1fr)_160px_160px_auto_auto_auto_auto] lg:items-center">
            <p className="text-sm font-bold text-slate-700">
              선택 {selectedIds.length.toLocaleString()}개 / 검색 결과 {filteredProducts.length.toLocaleString()}개
            </p>
            <select
              value={bulkCategory}
              onChange={(event) => setBulkCategory(event.target.value)}
              className="rounded-lg border border-slate-300 px-3 py-2"
            >
              {productCategories.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>
            <input
              value={bulkPlatform}
              onChange={(event) => setBulkPlatform(event.target.value)}
              className="rounded-lg border border-slate-300 px-3 py-2"
              placeholder="플랫폼명"
            />
            <button
              onClick={() => runBulkAction('category')}
              disabled={busyAction === 'category'}
              className="rounded-lg bg-blue-600 px-3 py-2 text-sm font-bold text-white hover:bg-blue-700 disabled:bg-slate-300"
            >
              종류 변경
            </button>
            <button
              onClick={() => runBulkAction('platform')}
              disabled={busyAction === 'platform'}
              className="rounded-lg bg-slate-900 px-3 py-2 text-sm font-bold text-white hover:bg-slate-700 disabled:bg-slate-300"
            >
              플랫폼 변경
            </button>
            <button
              onClick={() => runBulkAction('clearUnavailable')}
              disabled={busyAction === 'clearUnavailable'}
              className="rounded-lg border border-amber-200 bg-white px-3 py-2 text-sm font-bold text-amber-700 hover:bg-amber-50 disabled:text-slate-300"
            >
              품절 해제
            </button>
            <button
              onClick={() => runBulkAction('delete')}
              disabled={busyAction === 'delete'}
              className="rounded-lg border border-red-200 bg-white px-3 py-2 text-sm font-bold text-red-600 hover:bg-red-50 disabled:text-slate-300"
            >
              선택 삭제
            </button>
          </div>
        </div>

        {visibleProducts.length === 0 ? (
          <div className="px-4 py-10 text-center text-sm text-slate-500">조건에 맞는 상품이 없습니다.</div>
        ) : (
          <div className="divide-y divide-slate-100">
            <div className="grid min-w-0 gap-3 px-4 py-3 text-sm font-bold text-slate-600 md:grid-cols-[auto_minmax(0,1fr)_auto_auto] md:items-center">
              <input
                type="checkbox"
                checked={visibleProducts.length > 0 && visibleProducts.every((product) => selectedIds.includes(product.id))}
                onChange={toggleVisiblePage}
                className="h-4 w-4"
              />
              <span>상품</span>
              <span>가격</span>
              <span>작업</span>
            </div>
            {visibleProducts.map((product) => (
              <div key={product.id} className="grid min-w-0 gap-3 px-4 py-3 text-sm md:grid-cols-[auto_minmax(0,1fr)_auto_auto] md:items-center">
                <input
                  type="checkbox"
                  checked={selectedIds.includes(product.id)}
                  onChange={() => toggleSelected(product.id)}
                  className="h-4 w-4"
                />
                <div>
                  <p className="font-bold">{product.name}</p>
                  <p className="text-slate-500">
                    {product.creatorName} · {product.platform} · {product.category}
                  </p>
                  {product.previousPrice && product.previousPrice !== product.price && (
                    <p className="mt-1 text-xs font-bold text-amber-600">
                      이전 {product.previousPrice.toLocaleString()}원
                    </p>
                  )}
                  {product.unavailableSince && (
                    <p className="mt-1 text-xs font-bold text-red-600">
                      최근 수집에서 미확인 · 품절 가능
                    </p>
                  )}
                </div>
                <p className="font-bold">{product.price.toLocaleString()}원</p>
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => setFormProduct(product)}
                    className="w-fit rounded-lg border border-slate-300 px-3 py-2 font-bold text-slate-700 hover:bg-slate-100"
                  >
                    수정
                  </button>
                  <button
                    onClick={() => deleteProduct(product.id)}
                    disabled={busyAction === `delete-${product.id}`}
                    className="w-fit rounded-lg border border-red-200 px-3 py-2 font-bold text-red-600 hover:bg-red-50 disabled:text-slate-300"
                  >
                    삭제
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-6 py-4">
          <p className="text-sm font-bold text-slate-500">
            {currentPage} / {totalPages} 페이지
          </p>
          <div className="flex gap-2">
            <button
              onClick={() => setPage((value) => Math.max(1, value - 1))}
              disabled={currentPage <= 1}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-bold text-slate-600 hover:bg-slate-100 disabled:text-slate-300"
            >
              이전
            </button>
            <button
              onClick={() => setPage((value) => Math.min(totalPages, value + 1))}
              disabled={currentPage >= totalPages}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-bold text-slate-600 hover:bg-slate-100 disabled:text-slate-300"
            >
              다음
            </button>
          </div>
        </div>
      </section>

      {message && (
        <div className="rounded-lg border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-900">
          {message}
        </div>
      )}
    </section>
  );
}
