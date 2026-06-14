import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import SiteHeader from '@/components/SiteHeader';
import { isAdminAuthenticated } from '@/lib/adminAuth';
import { formatKoreaDateTime } from '@/lib/dateFormat';
import { prisma } from '@/lib/prisma';
import { getAllowedSalePrice, getSalePriceRatio, getTradeSetting } from '@/lib/trade';
import { getCurrentUser } from '@/lib/userAuth';
import AdminTradeDetailControls from '@/app/trades/[id]/AdminTradeDetailControls';
import TradeDetailActions from '@/app/trades/[id]/TradeDetailActions';

export const dynamic = 'force-dynamic';

export default async function TradeDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const postId = Number.parseInt(id, 10);
  if (!Number.isFinite(postId)) notFound();

  const [currentUser, isAdmin, setting] = await Promise.all([
    getCurrentUser(),
    isAdminAuthenticated(),
    getTradeSetting(),
  ]);

  const post = await prisma.tradePost.findUnique({
    where: { id: postId },
    include: {
      seller: { select: { id: true, username: true, email: true } },
      images: { orderBy: { sortOrder: 'asc' } },
      favorites: currentUser ? { where: { userId: currentUser.id }, select: { id: true } } : false,
      inquiries: {
        include: { buyer: { select: { username: true, email: true } } },
        orderBy: { createdAt: 'desc' },
      },
      _count: { select: { favorites: true, reports: true, chatThreads: true } },
    },
  });

  if (!post || (post.isHidden && !isAdmin)) notFound();

  const allowedPrice = getAllowedSalePrice(post.originalPrice, setting.maxSalePricePercent);
  const priceOk = post.salePrice <= allowedPrice;
  const isOwner = currentUser?.id === post.sellerId;

  return (
    <main className="min-h-screen bg-slate-50 text-slate-950">
      <SiteHeader
        isAdmin={isAdmin}
        active="trades"
        eyebrow="회원 중고 거래"
        title={post.title}
        description={`${post.creatorName} · ${post.category} · ${post.status}`}
      />

      <div className="mx-auto grid max-w-7xl gap-6 px-4 py-8 lg:grid-cols-[1fr_360px]">
        <section className="grid gap-6">
          <div className="grid gap-3 sm:grid-cols-2">
            {(post.images.length ? post.images : [{ id: 0, url: '/file.svg' }]).map((image) => (
              <div key={image.id} className="relative aspect-square overflow-hidden rounded-lg border border-slate-200 bg-white">
                <Image src={image.url} alt={post.title} fill className="object-contain p-8" sizes="(max-width: 1024px) 100vw, 50vw" />
              </div>
            ))}
          </div>

          <section className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
            <div className="mb-4 flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-slate-950 px-3 py-1 text-xs font-bold text-white">{post.status}</span>
              <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-blue-700">{post.condition}</span>
              <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-700">{post.tradeMethod}</span>
              {post.isHidden && <span className="rounded-full bg-red-50 px-3 py-1 text-xs font-bold text-red-700">숨김</span>}
            </div>
            <h1 className="text-3xl font-extrabold">{post.title}</h1>
            <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-slate-700">{post.description}</p>
          </section>

          {(isOwner || isAdmin) && post.inquiries.length > 0 && (
            <section className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="mb-4 text-xl font-extrabold">기존 구매 문의</h2>
              <div className="grid gap-3">
                {post.inquiries.map((inquiry) => (
                  <div key={inquiry.id} className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                    <p className="text-sm font-bold">{inquiry.buyer.username} · {inquiry.buyer.email}</p>
                    <p className="mt-2 whitespace-pre-wrap text-sm text-slate-700">{inquiry.message}</p>
                    <p className="mt-2 text-xs text-slate-500">{formatKoreaDateTime(inquiry.createdAt.toISOString())}</p>
                  </div>
                ))}
              </div>
            </section>
          )}
        </section>

        <aside className="grid h-fit gap-4">
          <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-sm font-bold text-blue-600">{post.creatorName} · {post.category}</p>
            <p className="mt-3 text-3xl font-extrabold">{post.salePrice.toLocaleString()}원</p>
            <dl className="mt-5 grid gap-3 text-sm">
              <div className="flex justify-between gap-4"><dt className="text-slate-500">판매자</dt><dd className="font-bold">{post.seller.username}</dd></div>
              <div className="flex justify-between gap-4"><dt className="text-slate-500">원가</dt><dd className="font-bold">{post.originalPrice.toLocaleString()}원</dd></div>
              <div className="flex justify-between gap-4"><dt className="text-slate-500">원가 대비</dt><dd className="font-bold">{getSalePriceRatio(post.originalPrice, post.salePrice)}%</dd></div>
              <div className="flex justify-between gap-4"><dt className="text-slate-500">허용 가격</dt><dd className="font-bold">{allowedPrice.toLocaleString()}원 이하</dd></div>
              <div className="flex justify-between gap-4"><dt className="text-slate-500">가격 제한</dt><dd className={priceOk ? 'font-bold text-emerald-700' : 'font-bold text-red-700'}>{priceOk ? '통과' : '초과'}</dd></div>
              <div className="flex justify-between gap-4"><dt className="text-slate-500">거래 지역</dt><dd className="font-bold">{post.region}</dd></div>
              <div className="flex justify-between gap-4"><dt className="text-slate-500">등록일</dt><dd className="font-bold">{formatKoreaDateTime(post.createdAt.toISOString())}</dd></div>
            </dl>
            {post.originalPriceSource && (
              <p className="mt-4 rounded-lg bg-slate-50 px-3 py-2 text-xs leading-5 text-slate-600">정가 출처: {post.originalPriceSource}</p>
            )}
          </section>

          <Link
            href={currentUser || isAdmin ? `/trades/${post.id}/chat` : `/login?next=/trades/${post.id}/chat`}
            className="rounded-lg bg-blue-600 px-4 py-3 text-center text-sm font-bold text-white hover:bg-blue-700"
          >
            {isOwner || isAdmin ? `채팅 관리 (${post._count.chatThreads})` : '판매자와 1:1 채팅'}
          </Link>

          {isAdmin && <AdminTradeDetailControls postId={post.id} currentStatus={post.status} isHidden={post.isHidden} />}

          <TradeDetailActions
            postId={post.id}
            initialFavorited={Boolean(post.favorites?.length)}
            favoriteCount={post._count.favorites}
            canContact={false}
            isAdminMode={isAdmin && !currentUser}
          />

          <Link href="/trades" className="text-center text-sm font-bold text-slate-500 hover:text-blue-600">목록으로 돌아가기</Link>
        </aside>
      </div>
    </main>
  );
}
