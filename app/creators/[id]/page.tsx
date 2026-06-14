import Link from 'next/link';
import SiteHeader from '@/components/SiteHeader';
import { isAdminAuthenticated } from '@/lib/adminAuth';
import { inferProductCategory } from '@/lib/productCategories';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export default async function CreatorDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const isAdmin = await isAdminAuthenticated();
  const { id } = await params;
  const creatorId = Number.parseInt(id, 10);
  const creator = Number.isNaN(creatorId)
    ? null
    : await prisma.creator.findUnique({
        where: { id: creatorId },
        include: {
          products: {
            orderBy: { createdAt: 'desc' },
          },
        },
      });

  if (!creator) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 text-center">
        <h1 className="text-2xl font-extrabold">크리에이터를 찾을 수 없습니다</h1>
        <Link
          href="/"
          className="mt-6 rounded-lg bg-blue-600 px-6 py-3 font-bold text-white hover:bg-blue-700"
        >
          메인으로 돌아가기
        </Link>
      </main>
    );
  }

  const products = creator.products.map((product) => ({
    ...product,
    category: inferProductCategory(product.name, product.category),
  }));
  const unavailableCount = products.filter((product) => product.unavailableSince).length;
  const priceChangedCount = products.filter(
    (product) => product.previousPrice && product.previousPrice !== product.price,
  ).length;
  const categories = [...new Set(products.map((product) => product.category))];

  return (
    <main className="min-h-screen bg-slate-50 text-slate-950">
      <SiteHeader
        isAdmin={isAdmin}
        eyebrow={`${creator.platform} 크리에이터`}
        title={creator.name}
        description="이 크리에이터의 굿즈와 최근 상태를 한곳에서 확인합니다."
      />

      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-8 sm:px-6">
        <section className="grid gap-3 sm:grid-cols-4">
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-sm font-bold text-slate-500">전체 상품</p>
            <p className="mt-2 text-3xl font-extrabold">{products.length.toLocaleString()}</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-sm font-bold text-slate-500">종류</p>
            <p className="mt-2 text-3xl font-extrabold">{categories.length.toLocaleString()}</p>
          </div>
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-5 shadow-sm">
            <p className="text-sm font-bold text-amber-700">가격 변경</p>
            <p className="mt-2 text-3xl font-extrabold">{priceChangedCount.toLocaleString()}</p>
          </div>
          <div className="rounded-xl border border-red-200 bg-red-50 p-5 shadow-sm">
            <p className="text-sm font-bold text-red-700">품절 가능</p>
            <p className="mt-2 text-3xl font-extrabold">{unavailableCount.toLocaleString()}</p>
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-extrabold">굿즈 목록</h2>
              <p className="mt-1 text-sm text-slate-500">{categories.join(', ') || '종류 없음'}</p>
            </div>
            <a
              href={creator.url}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-bold text-white hover:bg-slate-700"
            >
              판매처 열기
            </a>
          </div>

          {products.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 px-6 py-16 text-center text-sm text-slate-500">
              아직 수집된 굿즈가 없습니다.
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-5">
              {products.map((product) => (
                <Link
                  key={product.id}
                  href={`/products/${product.id}`}
                  className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-md"
                >
                  <div className="relative aspect-square bg-slate-100">
                    {product.image ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={product.image} alt={product.name} className="h-full w-full object-cover" />
                    ) : (
                      <div className="flex h-full items-center justify-center text-xs font-bold text-slate-400">
                        이미지 준비 중
                      </div>
                    )}
                    <span className="absolute left-2 top-2 rounded-full bg-slate-950/85 px-2.5 py-1 text-xs font-bold text-white">
                      {product.category}
                    </span>
                  </div>
                  <div className="p-4">
                    <h3 className="line-clamp-2 min-h-10 text-sm font-bold">{product.name}</h3>
                    <p className="mt-3 text-lg font-extrabold">{product.price.toLocaleString()}원</p>
                    {product.unavailableSince && (
                      <p className="mt-1 text-xs font-bold text-red-600">품절 가능</p>
                    )}
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
