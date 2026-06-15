import Link from 'next/link';
import { redirect } from 'next/navigation';
import AdminDashboard from '@/app/admin/products/AdminDashboard';
import CrawlHistoryPanel from '@/app/admin/products/CrawlHistoryPanel';
import CrawlImporter from '@/app/admin/products/CrawlImporter';
import CrawlTargetManager from '@/app/admin/products/CrawlTargetManager';
import ManualProductManager from '@/app/admin/products/ManualProductManager';
import NaverShoppingImporter from '@/app/admin/products/NaverShoppingImporter';
import PasswordChangePanel from '@/app/admin/products/PasswordChangePanel';
import LogoutButton from '@/components/LogoutButton';
import { isAdminAuthenticated } from '@/lib/adminAuth';
import { inferProductCategory, productCategories } from '@/lib/productCategories';
import { prisma } from '@/lib/prisma';
import { getCurrentTimestamp } from '@/lib/time';

export const dynamic = 'force-dynamic';

export default async function AdminProductsPage({
  searchParams,
}: {
  searchParams: Promise<{ editId?: string }>;
}) {
  if (!(await isAdminAuthenticated())) {
    redirect('/admin/login?next=/admin/products');
  }

  const { editId } = await searchParams;
  const initialEditId = Number.parseInt(editId || '', 10);
  const [products, savedTargets, histories, creatorCount] = await Promise.all([
    prisma.product.findMany({
      include: { creator: true },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.savedCrawlTarget.findMany({
      orderBy: { updatedAt: 'desc' },
    }),
    prisma.crawlHistory.findMany({
      orderBy: { createdAt: 'desc' },
      take: 12,
    }),
    prisma.creator.count(),
  ]);
  const now = getCurrentTimestamp();

  const adminProducts = products.map((product) => ({
    id: product.id,
    name: product.name,
    category: inferProductCategory(product.name, product.category),
    price: product.price,
    previousPrice: product.previousPrice,
    priceChangedAt: product.priceChangedAt?.toISOString() || null,
    unavailableSince: product.unavailableSince?.toISOString() || null,
    image: product.image || '',
    description: product.description || '',
    productUrl: product.productUrl,
    platform: product.platform,
    creatorName: product.creator.name,
  }));
  const categoryCounts = productCategories.map((category) => ({
    category,
    count: adminProducts.filter((product) => product.category === category).length,
  }));
  const dashboardStats = {
    totalProducts: products.length,
    newProducts: products.filter(
      (product) => now - product.createdAt.getTime() < 1000 * 60 * 60 * 24 * 3,
    ).length,
    priceChangedProducts: products.filter(
      (product) => product.previousPrice && product.previousPrice !== product.price,
    ).length,
    unavailableProducts: products.filter((product) => product.unavailableSince).length,
    totalCreators: creatorCount,
    totalTargets: savedTargets.length,
    categoryCounts,
  };
  const targets = savedTargets.map((target) => ({
    id: target.id,
    name: target.name,
    platform: target.platform,
    url: target.url,
    visible: target.visible,
  }));
  const crawlHistories = histories.map((history) => ({
    id: history.id,
    targetName: history.targetName,
    platform: history.platform,
    url: history.url,
    foundCount: history.foundCount,
    savedCount: history.savedCount,
    newCount: history.newCount,
    priceChangedCount: history.priceChangedCount,
    unavailableCount: history.unavailableCount,
    status: history.status,
    error: history.error,
    createdAt: history.createdAt.toISOString(),
  }));

  return (
    <main className="min-h-screen w-full overflow-x-hidden bg-slate-50 px-4 py-6 text-slate-950 sm:px-6 lg:px-8">
      <div className="mx-auto w-full max-w-[1180px] min-w-0">
        <div className="mb-6 flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center">
          <div>
            <p className="mb-1 text-sm font-bold text-blue-600">관리자</p>
            <h1 className="text-3xl font-extrabold">굿즈 운영 콘솔</h1>
            <p className="mt-2 text-sm text-slate-500">
              상품 검색, 일괄 편집, 수집 기록, 계정 관리를 한곳에서 처리합니다.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              href="/admin/users"
              className="w-fit rounded-lg border border-blue-200 bg-blue-50 px-4 py-2 text-sm font-bold text-blue-700 hover:bg-blue-100"
            >
              회원 관리
            </Link>
            <Link
              href="/"
              className="w-fit rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-bold hover:bg-slate-100"
            >
              목록으로 돌아가기
            </Link>
            <LogoutButton />
          </div>
        </div>

        <div className="grid w-full min-w-0 gap-6">
          <AdminDashboard stats={dashboardStats} />
          <div className="grid w-full min-w-0 gap-6">
            <div className="grid min-w-0 gap-6">
              <CrawlImporter />
              <NaverShoppingImporter />
            </div>
            <div className="grid min-w-0 gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
              <div className="min-w-0">
                <CrawlTargetManager targets={targets} />
              </div>
              <aside className="min-w-0">
                <PasswordChangePanel />
              </aside>
            </div>
          </div>
          <ManualProductManager
            products={adminProducts}
            initialEditId={Number.isNaN(initialEditId) ? null : initialEditId}
          />
          <CrawlHistoryPanel histories={crawlHistories} />
        </div>
      </div>
    </main>
  );
}
