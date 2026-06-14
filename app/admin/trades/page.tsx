import Link from 'next/link';
import { redirect } from 'next/navigation';
import LogoutButton from '@/components/LogoutButton';
import { isAdminAuthenticated } from '@/lib/adminAuth';
import { prisma } from '@/lib/prisma';
import { getTradeSetting } from '@/lib/trade';
import AdminTradeManager from '@/app/admin/trades/AdminTradeManager';

export const dynamic = 'force-dynamic';

export default async function AdminTradesPage() {
  if (!(await isAdminAuthenticated())) {
    redirect('/admin/login?next=/admin/trades');
  }

  const [setting, posts] = await Promise.all([
    getTradeSetting(),
    prisma.tradePost.findMany({
      include: {
        seller: { select: { username: true } },
        _count: { select: { reports: true } },
      },
      orderBy: { createdAt: 'desc' },
    }),
  ]);

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-8 text-slate-950">
      <div className="mx-auto max-w-7xl">
        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="mb-1 text-sm font-bold text-blue-600">관리자</p>
            <h1 className="text-3xl font-extrabold">중고 거래 관리</h1>
            <p className="mt-2 text-sm text-slate-500">거래글 숨김/삭제, 판매 상태 변경, 가격 제한 비율을 관리합니다.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link href="/admin/products" className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-bold hover:bg-slate-100">운영 콘솔</Link>
            <Link href="/admin/users" className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-bold hover:bg-slate-100">회원 관리</Link>
            <Link href="/" className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-bold hover:bg-slate-100">메인으로</Link>
            <LogoutButton />
          </div>
        </div>
        <AdminTradeManager
          maxSalePricePercent={setting.maxSalePricePercent}
          posts={posts.map((post) => ({
            id: post.id,
            title: post.title,
            sellerName: post.seller.username,
            salePrice: post.salePrice,
            originalPrice: post.originalPrice,
            status: post.status,
            isHidden: post.isHidden,
            reportCount: post._count.reports,
          }))}
        />
      </div>
    </main>
  );
}
