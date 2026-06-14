import CategoryBrowser from '@/components/CategoryBrowser';
import SiteHeader from '@/components/SiteHeader';
import { isAdminAuthenticated } from '@/lib/adminAuth';
import { inferProductCategory } from '@/lib/productCategories';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export default async function CategoriesPage() {
  const isAdmin = await isAdminAuthenticated();
  const products = await prisma.product.findMany({
    include: { creator: true },
    orderBy: { createdAt: 'desc' },
  });

  const cleanProducts = products.map((product) => ({
    id: product.id,
    name: product.name,
    category: inferProductCategory(product.name, product.category),
    price: product.price,
    previousPrice: product.previousPrice,
    priceChangedAt: product.priceChangedAt?.toISOString() || null,
    createdAt: product.createdAt.toISOString(),
    unavailableSince: product.unavailableSince?.toISOString() || null,
    image: product.image || '',
    platform: product.platform,
    creatorName: product.creator.name,
    productUrl: product.productUrl,
  }));

  return (
    <main className="min-h-screen bg-slate-50 text-slate-950">
      <SiteHeader
        isAdmin={isAdmin}
        active="categories"
        eyebrow="종류별 보기"
        title="굿즈 종류 모아보기"
        description="아크릴, 포토카드, 키링처럼 원하는 굿즈 종류만 빠르게 모아보세요."
      />

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <CategoryBrowser products={cleanProducts} isAdmin={isAdmin} />
      </div>
    </main>
  );
}
