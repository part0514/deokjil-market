"use client";

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';
import { productCategories } from '@/lib/productCategories';
import type { MarketProduct } from '@/components/MarketBoard';

type CategoryBrowserProps = {
  products: MarketProduct[];
  isAdmin?: boolean;
};

const ALL_CATEGORIES = '전체';

export default function CategoryBrowser({ products, isAdmin = false }: CategoryBrowserProps) {
  const router = useRouter();
  const [selectedCategory, setSelectedCategory] = useState<string>(ALL_CATEGORIES);

  const categoryCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const category of productCategories) counts.set(category, 0);

    for (const product of products) {
      counts.set(product.category, (counts.get(product.category) || 0) + 1);
    }

    return counts;
  }, [products]);

  const filteredProducts = useMemo(() => {
    if (selectedCategory === ALL_CATEGORIES) return products;
    return products.filter((product) => product.category === selectedCategory);
  }, [products, selectedCategory]);

  const featuredCategories = productCategories
    .map((category) => ({
      name: category,
      count: categoryCounts.get(category) || 0,
    }))
    .filter((category) => category.count > 0);

  return (
    <div className="grid gap-6">
      {isAdmin && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-bold text-emerald-800">
          관리자 모드입니다. 종류별 카드에서도 상품 수정 화면으로 바로 이동할 수 있습니다.
        </div>
      )}

      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {featuredCategories.map((category) => (
          <button
            key={category.name}
            onClick={() => setSelectedCategory(category.name)}
            className={`rounded-lg border p-5 text-left transition ${
              selectedCategory === category.name
                ? 'border-blue-500 bg-blue-50 shadow-sm'
                : 'border-slate-200 bg-white hover:border-blue-200 hover:bg-slate-50'
            }`}
          >
            <p className="text-lg font-extrabold text-slate-950">{category.name}</p>
            <p className="mt-1 text-sm font-bold text-blue-600">
              {category.count.toLocaleString()}개
            </p>
          </button>
        ))}
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex gap-2 overflow-x-auto pb-1">
          <button
            onClick={() => setSelectedCategory(ALL_CATEGORIES)}
            className={`h-9 whitespace-nowrap rounded-full border px-4 text-sm font-bold ${
              selectedCategory === ALL_CATEGORIES
                ? 'border-slate-950 bg-slate-950 text-white'
                : 'border-slate-300 text-slate-600 hover:bg-slate-100'
            }`}
          >
            전체 {products.length.toLocaleString()}
          </button>
          {productCategories.map((category) => (
            <button
              key={category}
              onClick={() => setSelectedCategory(category)}
              className={`h-9 whitespace-nowrap rounded-full border px-4 text-sm font-bold ${
                selectedCategory === category
                  ? 'border-blue-600 bg-blue-600 text-white'
                  : 'border-slate-300 text-slate-600 hover:bg-slate-100'
              }`}
            >
              {category} {(categoryCounts.get(category) || 0).toLocaleString()}
            </button>
          ))}
        </div>
      </section>

      <section>
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-xl font-extrabold">
              {selectedCategory === ALL_CATEGORIES ? '전체 굿즈' : `${selectedCategory} 굿즈`}
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              총 {filteredProducts.length.toLocaleString()}개 상품
            </p>
          </div>
          <Link
            href="/"
            className="h-10 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-bold text-slate-600 hover:bg-slate-100"
          >
            메인으로
          </Link>
        </div>

        {filteredProducts.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
            <p className="text-lg font-bold text-slate-800">이 종류의 굿즈가 아직 없습니다</p>
            <p className="mt-2 text-sm text-slate-500">
              다른 종류를 선택하거나 상품 수집 상태를 확인해 주세요.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3 md:gap-5 xl:grid-cols-5">
            {filteredProducts.map((product) => (
              <article
                key={product.id}
                className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-md"
              >
                <Link href={`/products/${product.id}`} className="block">
                  <div className="relative aspect-square bg-slate-100">
                    {product.image ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={product.image}
                        alt={product.name}
                        className="h-full w-full object-cover transition hover:scale-[1.03]"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center bg-slate-100 px-4 text-center text-sm font-bold text-slate-400">
                        이미지 준비 중
                      </div>
                    )}
                    <span className="absolute left-2 top-2 rounded-full bg-slate-950/85 px-2.5 py-1 text-xs font-bold text-white">
                      {product.category}
                    </span>
                  </div>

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
                  </div>
                </Link>

                {isAdmin && (
                  <div className="px-4 pb-4">
                    <button
                      onClick={() => router.push(`/admin/products?editId=${product.id}`)}
                      className="h-10 w-full rounded-lg border border-blue-200 bg-blue-50 px-3 text-sm font-bold text-blue-700 hover:bg-blue-100"
                    >
                      관리자 수정
                    </button>
                  </div>
                )}
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
