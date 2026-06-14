"use client";

import Link from 'next/link';
import { useMemo } from 'react';
import type { MarketProduct } from '@/components/MarketBoard';
import { saveFavoriteIds, useFavoriteIds } from '@/lib/favoriteStore';

type FavoriteProductsProps = {
  products: MarketProduct[];
};

export default function FavoriteProducts({ products }: FavoriteProductsProps) {
  const favoriteIds = useFavoriteIds();

  const favoriteProducts = useMemo(
    () => products.filter((product) => favoriteIds.includes(product.id)),
    [favoriteIds, products],
  );

  const removeFavorite = (productId: number) => {
    saveFavoriteIds(favoriteIds.filter((id) => id !== productId));
  };

  if (favoriteProducts.length === 0) {
    return (
      <section className="rounded-xl border border-dashed border-slate-300 bg-white px-6 py-20 text-center">
        <p className="text-xl font-extrabold text-slate-900">아직 찜한 굿즈가 없습니다</p>
        <p className="mt-2 text-sm text-slate-500">
          마음에 드는 상품 카드에서 찜 버튼을 눌러 모아보세요.
        </p>
        <Link
          href="/"
          className="mt-6 inline-block rounded-lg bg-blue-600 px-6 py-3 font-bold text-white hover:bg-blue-700"
        >
          굿즈 둘러보기
        </Link>
      </section>
    );
  }

  return (
    <section>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold">찜한 굿즈</h2>
          <p className="mt-1 text-sm text-slate-500">
            총 {favoriteProducts.length.toLocaleString()}개 상품
          </p>
        </div>
        <button
          onClick={() => saveFavoriteIds([])}
          className="h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm font-bold text-slate-600 hover:bg-slate-100"
        >
          찜 모두 비우기
        </button>
      </div>

      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 md:gap-5 xl:grid-cols-4">
        {favoriteProducts.map((product) => (
          <article
            key={product.id}
            className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm"
          >
            <Link href={`/products/${product.id}`} className="block">
              <div className="relative aspect-square bg-slate-100">
                {product.image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={product.image} alt={product.name} className="h-full w-full object-cover" />
                ) : (
                  <div className="flex h-full w-full items-center justify-center bg-slate-100 px-4 text-center text-sm font-bold text-slate-400">
                    이미지 준비 중
                  </div>
                )}
                <span className="absolute left-2 top-2 rounded-full bg-slate-950/85 px-2.5 py-1 text-xs font-bold text-white">
                  {product.category}
                </span>
                {product.unavailableSince && (
                  <span className="absolute bottom-2 left-2 rounded-full bg-red-500 px-2 py-1 text-[11px] font-bold text-white">
                    품절 가능
                  </span>
                )}
              </div>
            </Link>

            <div className="p-4">
              <p className="mb-1 truncate text-xs font-bold text-blue-600">
                {product.creatorName} · {product.platform}
              </p>
              <h3 className="mb-3 min-h-10 text-sm font-semibold leading-5 text-slate-800 line-clamp-2">
                {product.name}
              </h3>
              <p className="text-lg font-extrabold text-slate-950">
                {product.price.toLocaleString()}원
              </p>
              <button
                onClick={() => removeFavorite(product.id)}
                className="mt-4 h-10 w-full rounded-lg border border-pink-200 bg-pink-50 px-3 text-sm font-bold text-pink-700 hover:bg-pink-100"
              >
                찜 해제
              </button>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
