import Image from 'next/image';
import Link from 'next/link';
import SiteHeader from '@/components/SiteHeader';
import TradeFavoriteButton from '@/components/TradeFavoriteButton';
import { isAdminAuthenticated } from '@/lib/adminAuth';
import { prisma } from '@/lib/prisma';
import { productCategories } from '@/lib/productCategories';
import { getSalePriceRatio } from '@/lib/trade';
import { getCurrentUser } from '@/lib/userAuth';

export const dynamic = 'force-dynamic';

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function pick(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] || '' : value || '';
}

export default async function TradesPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const currentUser = await getCurrentUser();
  const isAdmin = await isAdminAuthenticated();
  const keyword = pick(params.keyword).trim();
  const category = pick(params.category);
  const creator = pick(params.creator).trim();
  const condition = pick(params.condition);
  const tradeMethod = pick(params.tradeMethod);
  const status = pick(params.status);
  const minPrice = Number.parseInt(pick(params.minPrice), 10);
  const maxPrice = Number.parseInt(pick(params.maxPrice), 10);
  const sort = pick(params.sort) || 'latest';

  const posts = await prisma.tradePost.findMany({
    where: {
      isHidden: false,
      ...(keyword
        ? {
            OR: [
              { title: { contains: keyword } },
              { description: { contains: keyword } },
              { creatorName: { contains: keyword } },
            ],
          }
        : {}),
      ...(category ? { category } : {}),
      ...(creator ? { creatorName: { contains: creator } } : {}),
      ...(condition ? { condition } : {}),
      ...(tradeMethod ? { tradeMethod } : {}),
      ...(status ? { status } : {}),
      ...(Number.isFinite(minPrice) || Number.isFinite(maxPrice)
        ? {
            salePrice: {
              ...(Number.isFinite(minPrice) ? { gte: minPrice } : {}),
              ...(Number.isFinite(maxPrice) ? { lte: maxPrice } : {}),
            },
          }
        : {}),
    },
    include: {
      images: { orderBy: { sortOrder: 'asc' }, take: 1 },
      favorites: currentUser ? { where: { userId: currentUser.id }, select: { id: true } } : false,
      _count: { select: { favorites: true } },
    },
    orderBy:
      sort === 'priceAsc'
        ? { salePrice: 'asc' }
        : sort === 'favorites'
          ? { favorites: { _count: 'desc' } }
          : { createdAt: 'desc' },
  });

  return (
    <main className="min-h-screen bg-slate-50 text-slate-950">
      <SiteHeader
        isAdmin={isAdmin}
        active="trades"
        eyebrow="회원 중고 거래"
        title="중고 거래"
        description="회원이 직접 등록한 굿즈를 정가 기준 가격 제한 안에서 안전하게 둘러보세요."
      />

      <div className="mx-auto max-w-7xl px-4 py-8">
        <div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-2xl font-extrabold">거래 목록</h2>
            <p className="mt-1 text-sm text-slate-500">총 {posts.length.toLocaleString()}개 거래글</p>
          </div>
          <Link href="/trades/new" className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-bold text-white hover:bg-blue-700">
            판매 등록
          </Link>
        </div>

        <form className="mb-8 grid gap-3 rounded-lg border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5">
          <input name="keyword" defaultValue={keyword} placeholder="상품명, 설명, 크리에이터 검색" className="rounded-lg border border-slate-300 px-3 py-2 text-sm lg:col-span-2" />
          <select name="category" defaultValue={category} className="rounded-lg border border-slate-300 px-3 py-2 text-sm">
            <option value="">카테고리</option>
            {productCategories.map((item) => <option key={item} value={item}>{item}</option>)}
          </select>
          <input name="creator" defaultValue={creator} placeholder="그룹/크리에이터" className="rounded-lg border border-slate-300 px-3 py-2 text-sm" />
          <input name="minPrice" defaultValue={pick(params.minPrice)} type="number" placeholder="최소가" className="rounded-lg border border-slate-300 px-3 py-2 text-sm" />
          <input name="maxPrice" defaultValue={pick(params.maxPrice)} type="number" placeholder="최대가" className="rounded-lg border border-slate-300 px-3 py-2 text-sm" />
          <select name="condition" defaultValue={condition} className="rounded-lg border border-slate-300 px-3 py-2 text-sm">
            <option value="">상품 상태</option>
            {['미개봉', '거의 새것', '사용감 있음', '하자 있음'].map((item) => <option key={item} value={item}>{item}</option>)}
          </select>
          <select name="status" defaultValue={status} className="rounded-lg border border-slate-300 px-3 py-2 text-sm">
            <option value="">판매 상태</option>
            {['판매중', '예약중', '판매완료'].map((item) => <option key={item} value={item}>{item}</option>)}
          </select>
          <input type="hidden" name="tradeMethod" value={tradeMethod || ''} />
          <select name="sort" defaultValue={sort} className="rounded-lg border border-slate-300 px-3 py-2 text-sm">
            <option value="latest">최신순</option>
            <option value="priceAsc">가격 낮은순</option>
            <option value="favorites">찜 많은순</option>
          </select>
          <button className="rounded-lg bg-slate-950 px-4 py-2 text-sm font-bold text-white sm:col-span-2 lg:col-span-1">검색</button>
        </form>

        {posts.length === 0 ? (
          <div className="rounded-lg border border-slate-200 bg-white px-6 py-16 text-center text-sm text-slate-500">
            조건에 맞는 거래글이 없습니다.
          </div>
        ) : (
          <section className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {posts.map((post) => {
              const imageUrl = post.images[0]?.url || '/file.svg';
              return (
                <article key={post.id} className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm">
                  <Link href={`/trades/${post.id}`} className="block">
                    <div className="relative aspect-square bg-slate-100">
                      <Image src={imageUrl} alt={post.title} fill className="object-cover" sizes="(max-width: 1024px) 50vw, 25vw" />
                    </div>
                    <div className="grid gap-2 p-4">
                      <div className="flex items-center justify-between gap-2">
                        <span className="rounded-full bg-slate-950 px-2 py-1 text-xs font-bold text-white">{post.status}</span>
                        <span className="text-xs font-bold text-slate-500">{post.region}</span>
                      </div>
                      <p className="text-xs font-bold text-blue-600">{post.creatorName} · {post.category}</p>
                      <h3 className="line-clamp-2 min-h-[2.75rem] text-sm font-extrabold leading-5">{post.title}</h3>
                      <p className="text-xl font-extrabold">{post.salePrice.toLocaleString()}원</p>
                      <p className="text-xs text-slate-500">원가 대비 {getSalePriceRatio(post.originalPrice, post.salePrice)}% · {post.condition}</p>
                    </div>
                  </Link>
                  <div className="border-t border-slate-100 p-4">
                    <TradeFavoriteButton
                      postId={post.id}
                      initialFavorited={Boolean(post.favorites?.length)}
                      initialCount={post._count.favorites}
                      isAdminMode={isAdmin && !currentUser}
                    />
                  </div>
                </article>
              );
            })}
          </section>
        )}
      </div>
    </main>
  );
}
