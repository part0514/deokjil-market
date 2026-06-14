import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import SiteHeader from '@/components/SiteHeader';
import { isAdminAuthenticated } from '@/lib/adminAuth';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/userAuth';
import TradeChatPanel from '@/app/trades/[id]/TradeChatPanel';

export const dynamic = 'force-dynamic';

export default async function TradeChatPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const postId = Number.parseInt(id, 10);
  if (!Number.isFinite(postId)) notFound();

  const [currentUser, isAdmin] = await Promise.all([getCurrentUser(), isAdminAuthenticated()]);
  if (!currentUser && !isAdmin) {
    redirect(`/login?next=/trades/${postId}/chat`);
  }

  const post = await prisma.tradePost.findUnique({
    where: { id: postId },
    include: {
      seller: { select: { id: true, username: true } },
      chatThreads: {
        where:
          currentUser && !isAdmin
            ? { OR: [{ buyerId: currentUser.id }, { sellerId: currentUser.id }] }
            : undefined,
        include: {
          buyer: { select: { id: true, username: true } },
          seller: { select: { id: true, username: true } },
          messages: {
            include: { sender: { select: { id: true, username: true } } },
            orderBy: { createdAt: 'asc' },
            take: 120,
          },
        },
        orderBy: { updatedAt: 'desc' },
      },
    },
  });

  if (!post || (post.isHidden && !isAdmin)) notFound();

  const isSeller = Boolean(isAdmin || currentUser?.id === post.sellerId);
  const currentUserId = currentUser?.id || null;
  const threads = post.chatThreads.map((thread) => ({
    id: thread.id,
    buyer: thread.buyer,
    seller: thread.seller,
    messages: thread.messages.map((message) => ({
      id: message.id,
      message: message.message,
      createdAt: message.createdAt.toISOString(),
      sender: message.sender,
    })),
  }));

  return (
    <main className="min-h-screen bg-slate-50 text-slate-950">
      <SiteHeader
        isAdmin={isAdmin}
        active="trades"
        eyebrow="중고 거래 채팅"
        title={post.title}
        description={`${post.creatorName} · ${post.category} · ${post.status}`}
      />

      <div className="mx-auto max-w-6xl px-0 py-0 sm:px-4 sm:py-8">
        <div className="flex flex-col justify-between gap-3 px-4 py-4 sm:mb-4 sm:flex-row sm:items-center sm:px-0 sm:py-0">
          <div>
            <h1 className="text-xl font-extrabold sm:text-2xl">판매자와 1:1 채팅</h1>
            <p className="mt-1 text-sm text-slate-500">
              {isSeller ? '구매자별 대화를 선택해서 답장하세요.' : `${post.seller.username} 님에게 문의할 수 있습니다.`}
            </p>
          </div>
          <Link
            href={`/trades/${post.id}`}
            className="w-fit rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-bold hover:bg-slate-50"
          >
            상품으로 돌아가기
          </Link>
        </div>

        <TradeChatPanel postId={post.id} currentUserId={currentUserId} isSeller={isSeller} threads={threads} />
      </div>
    </main>
  );
}
