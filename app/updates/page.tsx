import Link from 'next/link';
import SiteHeader from '@/components/SiteHeader';
import { isAdminAuthenticated } from '@/lib/adminAuth';
import { formatKoreaDate } from '@/lib/dateFormat';
import { inferProductCategory } from '@/lib/productCategories';
import { prisma } from '@/lib/prisma';
import { getCurrentTimestamp } from '@/lib/time';

export const dynamic = 'force-dynamic';

const threeDays = 1000 * 60 * 60 * 24 * 3;
const sevenDays = 1000 * 60 * 60 * 24 * 7;

type UpdateProduct = {
  id: number;
  name: string;
  category: string;
  price: number;
  previousPrice: number | null;
  image: string;
  platform: string;
  creatorName: string;
  createdAt: Date;
  priceChangedAt: Date | null;
  unavailableSince: Date | null;
};

function ProductStrip({ title, products, tone }: { title: string; products: UpdateProduct[]; tone: string }) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
        <h2 className="text-xl font-extrabold">{title}</h2>
        <span className={`rounded-full px-3 py-1 text-sm font-bold ${tone}`}>
          {products.length.toLocaleString()}개
        </span>
      </div>

      {products.length === 0 ? (
        <div className="px-5 py-12 text-center text-sm text-slate-500">
          아직 표시할 굿즈가 없습니다.
        </div>
      ) : (
        <div className="divide-y divide-slate-100">
          {products.map((product) => (
            <Link
              key={product.id}
              href={`/products/${product.id}`}
              className="grid gap-4 px-5 py-4 transition hover:bg-slate-50 sm:grid-cols-[88px_1fr_auto] sm:items-center"
            >
              <div className="relative h-24 w-24 overflow-hidden rounded-lg bg-slate-100 sm:h-20 sm:w-20">
                {product.image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={product.image} alt={product.name} className="h-full w-full object-cover" />
                ) : (
                  <div className="flex h-full items-center justify-center text-xs font-bold text-slate-400">
                    이미지 없음
                  </div>
                )}
              </div>
              <div className="min-w-0">
                <p className="mb-1 truncate text-xs font-bold text-blue-600">
                  {product.creatorName} · {product.platform} · {product.category}
                </p>
                <h3 className="line-clamp-2 font-extrabold text-slate-900">{product.name}</h3>
                <p className="mt-1 text-sm text-slate-500">
                  등록 {formatKoreaDate(product.createdAt)}
                </p>
              </div>
              <div className="text-left sm:text-right">
                <p className="text-lg font-extrabold">{product.price.toLocaleString()}원</p>
                {product.previousPrice && product.previousPrice !== product.price && (
                  <p className="text-xs font-bold text-amber-600">
                    이전 {product.previousPrice.toLocaleString()}원
                  </p>
                )}
                {product.unavailableSince && (
                  <p className="mt-1 text-xs font-bold text-red-600">품절 가능</p>
                )}
              </div>
            </Link>
          ))}
        </div>
      )}
    </section>
  );
}

export default async function UpdatesPage() {
  const isAdmin = await isAdminAuthenticated();
  const products = await prisma.product.findMany({
    include: { creator: true },
    orderBy: { updatedAt: 'desc' },
  });
  const now = getCurrentTimestamp();
  const cleanProducts = products.map((product) => ({
    id: product.id,
    name: product.name,
    category: inferProductCategory(product.name, product.category),
    price: product.price,
    previousPrice: product.previousPrice,
    image: product.image || '',
    platform: product.platform,
    creatorName: product.creator.name,
    createdAt: product.createdAt,
    priceChangedAt: product.priceChangedAt,
    unavailableSince: product.unavailableSince,
  }));

  const newProducts = cleanProducts
    .filter((product) => now - product.createdAt.getTime() < threeDays)
    .slice(0, 20);
  const changedProducts = cleanProducts
    .filter((product) => product.priceChangedAt && now - product.priceChangedAt.getTime() < sevenDays)
    .slice(0, 20);
  const unavailableProducts = cleanProducts
    .filter((product) => product.unavailableSince)
    .toSorted((a, b) => (b.unavailableSince?.getTime() || 0) - (a.unavailableSince?.getTime() || 0))
    .slice(0, 20);

  return (
    <main className="min-h-screen bg-slate-50 text-slate-950">
      <SiteHeader
        isAdmin={isAdmin}
        active="updates"
        eyebrow="최근 변경"
        title="굿즈 업데이트"
        description="새로 들어온 굿즈, 가격이 바뀐 굿즈, 최근 품절 가능성이 있는 굿즈를 모아봅니다."
      />

      <div className="mx-auto grid max-w-7xl gap-6 px-4 py-8 sm:px-6">
        <ProductStrip title="새로 추가된 굿즈" products={newProducts} tone="bg-emerald-50 text-emerald-700" />
        <ProductStrip title="가격이 바뀐 굿즈" products={changedProducts} tone="bg-amber-50 text-amber-700" />
        <ProductStrip title="품절 가능 굿즈" products={unavailableProducts} tone="bg-red-50 text-red-700" />
      </div>
    </main>
  );
}
