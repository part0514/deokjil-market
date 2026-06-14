import Link from 'next/link';
import { redirect } from 'next/navigation';
import SiteHeader from '@/components/SiteHeader';
import { isAdminAuthenticated } from '@/lib/adminAuth';
import { getTradeSetting } from '@/lib/trade';
import { getCurrentUser } from '@/lib/userAuth';
import TradePostForm from '@/app/trades/TradePostForm';

export const dynamic = 'force-dynamic';

export default async function NewTradePage() {
  const [user, isAdmin, setting] = await Promise.all([
    getCurrentUser(),
    isAdminAuthenticated(),
    getTradeSetting(),
  ]);

  if (!user) {
    redirect('/login?next=/trades/new');
  }

  return (
    <main className="min-h-screen bg-slate-50 text-slate-950">
      <SiteHeader
        isAdmin={isAdmin}
        active="trades"
        eyebrow="회원 중고 거래"
        title="판매 등록"
        description="정가 기준 허용 판매가 안에서 굿즈 거래글을 등록하세요."
      />
      <div className="mx-auto max-w-3xl px-4 py-8">
        <div className="mb-4 flex items-center justify-between gap-3">
          <p className="text-sm text-slate-500">사이트에 없는 굿즈는 정가 출처/메모를 적어 주세요.</p>
          <Link href="/trades" className="text-sm font-bold text-blue-600 hover:text-blue-800">목록으로</Link>
        </div>
        <TradePostForm maxSalePricePercent={setting.maxSalePricePercent} />
      </div>
    </main>
  );
}
