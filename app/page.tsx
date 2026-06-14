import MarketBoard from '@/components/MarketBoard';
import SiteHeader from '@/components/SiteHeader';
import { isAdminAuthenticated } from '@/lib/adminAuth';
import { inferProductCategory } from '@/lib/productCategories';
import { prisma } from '@/lib/prisma';
import { getCurrentTimestamp } from '@/lib/time';

export const dynamic = 'force-dynamic';

async function loadMarketData() {
  try {
    const [products, creators] = await Promise.all([
      prisma.product.findMany({
        include: { creator: true },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.creator.findMany({
        select: { name: true },
        orderBy: { name: 'asc' },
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

    return {
      products: cleanProducts,
      creators: ['전체', ...creators.map((creator) => creator.name)],
      error: null,
    };
  } catch (error) {
    console.error('Failed to load market data:', error);

    return {
      products: [],
      creators: ['전체'],
      error: '데이터베이스에 연결하지 못했습니다. .env의 DATABASE_URL을 확인한 뒤 다시 실행해 주세요.',
    };
  }
}

export default async function Home() {
  const { products, creators, error } = await loadMarketData();
  const isAdmin = await isAdminAuthenticated();
  const currentTimestamp = getCurrentTimestamp();

  return (
    <main className="min-h-screen bg-slate-50 text-slate-950 font-sans">
      <SiteHeader isAdmin={isAdmin} active="home" />

      <MarketBoard
        initialProducts={products}
        creators={creators}
        loadError={error}
        isAdmin={isAdmin}
        currentTimestamp={currentTimestamp}
      />
    </main>
  );
}
