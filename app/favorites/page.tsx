import FavoriteProducts from '@/components/FavoriteProducts';
import SiteHeader from '@/components/SiteHeader';
import { isAdminAuthenticated } from '@/lib/adminAuth';
import { inferProductCategory } from '@/lib/productCategories';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export default async function FavoritesPage() {
  const [isAdmin, products] = await Promise.all([
    isAdminAuthenticated(),
    prisma.product.findMany({
      include: { creator: true },
      orderBy: { createdAt: 'desc' },
    }),
  ]);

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
        active="favorites"
        eyebrow="즐겨찾기"
        title="찜한 굿즈"
        description="마음에 드는 굿즈만 따로 모아서 다시 확인하세요."
      />

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <FavoriteProducts products={cleanProducts} />
      </div>
    </main>
  );
}
