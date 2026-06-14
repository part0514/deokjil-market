"use client";

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { saveFavoriteIds, useFavoriteIds } from '@/lib/favoriteStore';

export type MarketProduct = {
  id: number;
  name: string;
  category: string;
  price: number;
  previousPrice: number | null;
  priceChangedAt: string | null;
  createdAt: string;
  unavailableSince: string | null;
  image: string;
  platform: string;
  creatorName: string;
  productUrl: string;
};

type MarketBoardProps = {
  initialProducts: MarketProduct[];
  creators: string[];
  loadError?: string | null;
  isAdmin?: boolean;
  currentTimestamp: number;
};

type SortMode = 'latest' | 'price-low' | 'price-high' | 'name';

const ALL_CREATORS = '전체';

const sortLabels: Record<SortMode, string> = {
  latest: '최신순',
  'price-low': '낮은 가격순',
  'price-high': '높은 가격순',
  name: '이름순',
};

function isRecent(dateValue: string, currentTimestamp: number) {
  const createdAt = new Date(dateValue).getTime();
  return currentTimestamp - createdAt < 1000 * 60 * 60 * 24 * 3;
}

function isRecentlyPriceChanged(dateValue: string | null, currentTimestamp: number) {
  if (!dateValue) return false;
  return currentTimestamp - new Date(dateValue).getTime() < 1000 * 60 * 60 * 24 * 7;
}

function uniqueCreators(creators: string[]) {
  const names = creators.map((creator) => (creator.includes('?') ? ALL_CREATORS : creator));
  return Array.from(new Set([ALL_CREATORS, ...names.filter((creator) => creator !== ALL_CREATORS)]));
}

export default function MarketBoard({
  initialProducts,
  creators,
  loadError,
  isAdmin = false,
  currentTimestamp,
}: MarketBoardProps) {
  const router = useRouter();
  const favoriteIds = useFavoriteIds();
  const creatorOptions = useMemo(() => uniqueCreators(creators), [creators]);

  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCreator, setSelectedCreator] = useState(ALL_CREATORS);
  const [sortMode, setSortMode] = useState<SortMode>('latest');
  const [showFavoritesOnly, setShowFavoritesOnly] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [clickAction, setClickAction] = useState<'detail' | 'direct'>('detail');
  const [buttonPos, setButtonPos] = useState<'bottom' | 'side'>('bottom');
  const [compareIds, setCompareIds] = useState<number[]>([]);
  const [isCompareOpen, setIsCompareOpen] = useState(false);

  const filteredProducts = useMemo(() => {
    const normalizedSearch = searchTerm.trim().toLowerCase();

    const nextProducts = initialProducts.filter((item) => {
      const matchSearch =
        normalizedSearch.length === 0 ||
        item.name.toLowerCase().includes(normalizedSearch) ||
        item.creatorName.toLowerCase().includes(normalizedSearch) ||
        item.platform.toLowerCase().includes(normalizedSearch) ||
        item.category.toLowerCase().includes(normalizedSearch);
      const matchCreator = selectedCreator === ALL_CREATORS || item.creatorName === selectedCreator;
      const matchFavorite = !showFavoritesOnly || favoriteIds.includes(item.id);

      return matchSearch && matchCreator && matchFavorite;
    });

    return nextProducts.toSorted((a, b) => {
      if (sortMode === 'price-low') return a.price - b.price;
      if (sortMode === 'price-high') return b.price - a.price;
      if (sortMode === 'name') return a.name.localeCompare(b.name, 'ko');
      return b.id - a.id;
    });
  }, [favoriteIds, initialProducts, searchTerm, selectedCreator, showFavoritesOnly, sortMode]);

  const compareProducts = useMemo(
    () =>
      compareIds
        .map((id) => initialProducts.find((product) => product.id === id))
        .filter(Boolean) as MarketProduct[],
    [compareIds, initialProducts],
  );

  const resetFilters = () => {
    setSearchTerm('');
    setSelectedCreator(ALL_CREATORS);
    setShowFavoritesOnly(false);
  };

  const toggleFavorite = (event: React.MouseEvent, productId: number) => {
    event.preventDefault();
    event.stopPropagation();

    const nextIds = favoriteIds.includes(productId)
      ? favoriteIds.filter((id) => id !== productId)
      : [...favoriteIds, productId];

    saveFavoriteIds(nextIds);
  };

  const toggleCompare = (event: React.MouseEvent, productId: number) => {
    event.preventDefault();
    event.stopPropagation();

    setCompareIds((ids) => {
      if (ids.includes(productId)) return ids.filter((id) => id !== productId);
      return [...ids, productId].slice(-4);
    });
  };

  const handleCardClick = (event: React.MouseEvent, item: MarketProduct) => {
    event.preventDefault();

    if (clickAction === 'direct') {
      window.open(item.productUrl, '_blank', 'noopener,noreferrer');
      return;
    }

    router.push(`/products/${item.id}?pos=${buttonPos}`);
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:py-8">
      {loadError && (
        <div className="mb-6 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          {loadError}
        </div>
      )}

      <section className="mb-6 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="grid gap-3 lg:grid-cols-[1fr_180px_auto]">
          <label className="block">
            <span className="sr-only">굿즈 검색</span>
            <input
              type="text"
              placeholder="굿즈명, 크리에이터, 플랫폼, 종류 검색"
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              className="h-11 w-full rounded-lg border border-slate-300 px-4 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />
          </label>

          <label>
            <span className="sr-only">정렬</span>
            <select
              value={sortMode}
              onChange={(event) => setSortMode(event.target.value as SortMode)}
              className="h-11 w-full rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            >
              {Object.entries(sortLabels).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>

          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => setShowFavoritesOnly((value) => !value)}
              className={`h-11 rounded-lg border px-4 text-sm font-bold transition ${
                showFavoritesOnly
                  ? 'border-pink-500 bg-pink-50 text-pink-700'
                  : 'border-slate-300 bg-white text-slate-600 hover:bg-slate-100'
              }`}
            >
              찜한 굿즈 {favoriteIds.length > 0 ? favoriteIds.length : ''}
            </button>
            <button
              onClick={() => setIsSettingsOpen(true)}
              className="h-11 rounded-lg bg-slate-950 px-4 text-sm font-bold text-white shadow-sm transition hover:bg-slate-700"
            >
              화면 설정
            </button>
          </div>
        </div>

        <div className="mt-4 flex gap-2 overflow-x-auto pb-1">
          {creatorOptions.map((tag) => (
            <button
              key={tag}
              onClick={() => setSelectedCreator(tag)}
              className={`h-9 whitespace-nowrap rounded-full border px-4 text-sm font-semibold transition ${
                selectedCreator === tag
                  ? 'border-blue-600 bg-blue-600 text-white shadow-sm'
                  : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
              }`}
            >
              {tag}
            </button>
          ))}
        </div>
      </section>

      <section>
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-xl font-extrabold">
              {selectedCreator === ALL_CREATORS ? '업데이트된 굿즈' : `${selectedCreator} 굿즈`}
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              총 {filteredProducts.length.toLocaleString()}개 상품
            </p>
          </div>
          {(searchTerm || selectedCreator !== ALL_CREATORS || showFavoritesOnly) && (
            <button
              onClick={resetFilters}
              className="h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm font-semibold text-slate-600 hover:bg-slate-100"
            >
              필터 초기화
            </button>
          )}
        </div>

        {filteredProducts.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
            <p className="text-lg font-bold text-slate-800">조건에 맞는 굿즈가 없습니다</p>
            <p className="mt-2 text-sm text-slate-500">
              검색어를 줄이거나 다른 크리에이터를 선택해 보세요.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3 md:gap-5 xl:grid-cols-4">
            {filteredProducts.map((item) => (
              <a
                href={item.productUrl}
                key={item.id}
                onClick={(event) => handleCardClick(event, item)}
                className="group block cursor-pointer overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-md"
              >
                <div className="relative aspect-square bg-slate-100">
                  {item.image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={item.image}
                      alt={item.name}
                      className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center bg-slate-100 px-4 text-center text-sm font-bold text-slate-400">
                      이미지 준비 중
                    </div>
                  )}
                  <button
                    onClick={(event) => toggleFavorite(event, item.id)}
                    className={`absolute right-2 top-2 h-9 rounded-full px-3 text-sm font-extrabold shadow-sm transition ${
                      favoriteIds.includes(item.id)
                        ? 'bg-pink-500 text-white'
                        : 'bg-white/95 text-slate-600 hover:text-pink-500'
                    }`}
                    aria-label={favoriteIds.includes(item.id) ? '찜 해제하기' : '찜하기'}
                  >
                    찜
                  </button>
                  <button
                    onClick={(event) => toggleCompare(event, item.id)}
                    className={`absolute right-2 top-12 h-8 rounded-full px-3 text-xs font-extrabold shadow-sm transition ${
                      compareIds.includes(item.id)
                        ? 'bg-blue-600 text-white'
                        : 'bg-white/95 text-slate-600 hover:text-blue-600'
                    }`}
                  >
                    비교
                  </button>
                  <span className="absolute left-2 top-2 rounded-full bg-slate-950/85 px-2.5 py-1 text-xs font-bold text-white">
                    {item.category}
                  </span>
                  <div className="absolute bottom-2 left-2 flex flex-wrap gap-1">
                    {isRecent(item.createdAt, currentTimestamp) && (
                      <span className="rounded-full bg-emerald-500 px-2 py-1 text-[11px] font-bold text-white">
                        신규
                      </span>
                    )}
                    {isRecentlyPriceChanged(item.priceChangedAt, currentTimestamp) && (
                      <span className="rounded-full bg-amber-500 px-2 py-1 text-[11px] font-bold text-white">
                        가격 변경
                      </span>
                    )}
                    {item.unavailableSince && (
                      <span className="rounded-full bg-red-500 px-2 py-1 text-[11px] font-bold text-white">
                        품절 가능
                      </span>
                    )}
                  </div>
                </div>
                <div className="p-4">
                  <p className="mb-1 truncate text-xs font-bold text-blue-600">
                    {item.creatorName} · {item.platform}
                  </p>
                  <h3 className="mb-3 min-h-10 text-sm font-semibold leading-5 text-slate-800 line-clamp-2">
                    {item.name}
                  </h3>
                  <p className="text-lg font-extrabold text-slate-950">
                    {item.price.toLocaleString()}원
                  </p>
                  {item.previousPrice && item.previousPrice !== item.price && (
                    <p className="mt-1 text-xs font-semibold text-amber-600">
                      이전 {item.previousPrice.toLocaleString()}원
                    </p>
                  )}
                  {isAdmin && (
                    <button
                      onClick={(event) => {
                        event.preventDefault();
                        event.stopPropagation();
                        router.push(`/admin/products?editId=${item.id}`);
                      }}
                      className="mt-3 h-10 w-full rounded-lg border border-blue-200 bg-blue-50 px-3 text-center text-sm font-bold text-blue-700 hover:bg-blue-100"
                    >
                      관리자 수정
                    </button>
                  )}
                </div>
              </a>
            ))}
          </div>
        )}
      </section>

      {compareIds.length > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 px-4 py-3 shadow-2xl backdrop-blur">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3">
            <p className="text-sm font-bold text-slate-800">
              비교할 굿즈 {compareIds.length}개 선택됨
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => setIsCompareOpen(true)}
                className="h-10 rounded-lg bg-blue-600 px-4 text-sm font-bold text-white hover:bg-blue-700"
              >
                비교 보기
              </button>
              <button
                onClick={() => setCompareIds([])}
                className="h-10 rounded-lg border border-slate-300 px-4 text-sm font-bold text-slate-600 hover:bg-slate-100"
              >
                비우기
              </button>
            </div>
          </div>
        </div>
      )}

      {isCompareOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/50 p-4">
          <div className="mx-auto mt-8 max-w-5xl rounded-xl bg-white p-6 shadow-2xl">
            <div className="mb-5 flex items-center justify-between gap-3">
              <h3 className="text-xl font-extrabold">굿즈 비교</h3>
              <button
                onClick={() => setIsCompareOpen(false)}
                className="rounded-lg px-3 py-2 text-sm font-bold text-slate-500 hover:bg-slate-100"
              >
                닫기
              </button>
            </div>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
              {compareProducts.map((product) => (
                <article key={product.id} className="rounded-lg border border-slate-200 p-4">
                  <p className="mb-2 text-xs font-bold text-blue-600">
                    {product.creatorName} · {product.platform}
                  </p>
                  <h4 className="mb-3 line-clamp-3 min-h-16 text-sm font-extrabold">
                    {product.name}
                  </h4>
                  <dl className="grid gap-2 text-sm">
                    <div className="flex justify-between gap-3">
                      <dt className="text-slate-500">가격</dt>
                      <dd className="font-bold">{product.price.toLocaleString()}원</dd>
                    </div>
                    <div className="flex justify-between gap-3">
                      <dt className="text-slate-500">종류</dt>
                      <dd className="font-bold">{product.category}</dd>
                    </div>
                    <div className="flex justify-between gap-3">
                      <dt className="text-slate-500">상태</dt>
                      <dd className="font-bold">
                        {product.unavailableSince ? '품절 가능' : '판매 확인'}
                      </dd>
                    </div>
                  </dl>
                  <Link
                    href={`/products/${product.id}`}
                    className="mt-4 block rounded-lg bg-slate-950 px-3 py-2 text-center text-sm font-bold text-white hover:bg-slate-700"
                  >
                    상세 보기
                  </Link>
                </article>
              ))}
            </div>
          </div>
        </div>
      )}

      {isSettingsOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-2xl">
            <div className="mb-6 flex items-center justify-between">
              <h3 className="text-xl font-extrabold">화면 설정</h3>
              <button
                onClick={() => setIsSettingsOpen(false)}
                className="rounded-lg px-2 py-1 text-sm font-bold text-slate-400 hover:bg-slate-100 hover:text-slate-900"
                aria-label="설정 닫기"
              >
                닫기
              </button>
            </div>

            <div className="mb-6">
              <p className="mb-3 font-bold text-slate-800">굿즈 클릭 동작</p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => setClickAction('detail')}
                  className={`rounded-lg border px-3 py-2 text-sm font-semibold ${
                    clickAction === 'detail'
                      ? 'border-blue-500 bg-blue-50 text-blue-700'
                      : 'border-slate-300 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  상세 페이지 열기
                </button>
                <button
                  onClick={() => setClickAction('direct')}
                  className={`rounded-lg border px-3 py-2 text-sm font-semibold ${
                    clickAction === 'direct'
                      ? 'border-blue-500 bg-blue-50 text-blue-700'
                      : 'border-slate-300 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  구매처로 바로 이동
                </button>
              </div>
            </div>

            <div className={`mb-6 ${clickAction === 'direct' ? 'pointer-events-none opacity-50' : ''}`}>
              <p className="mb-3 font-bold text-slate-800">상세 페이지 구매 버튼 위치</p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => setButtonPos('bottom')}
                  className={`rounded-lg border px-3 py-2 text-sm font-semibold ${
                    buttonPos === 'bottom'
                      ? 'border-blue-500 bg-blue-50 text-blue-700'
                      : 'border-slate-300 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  설명 아래
                </button>
                <button
                  onClick={() => setButtonPos('side')}
                  className={`rounded-lg border px-3 py-2 text-sm font-semibold ${
                    buttonPos === 'side'
                      ? 'border-blue-500 bg-blue-50 text-blue-700'
                      : 'border-slate-300 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  설명 옆
                </button>
              </div>
            </div>

            <button
              onClick={() => setIsSettingsOpen(false)}
              className="h-12 w-full rounded-lg bg-blue-600 font-bold text-white hover:bg-blue-700"
            >
              저장하고 닫기
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
