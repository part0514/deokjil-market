import Link from 'next/link';
import { inferProductCategory } from '@/lib/productCategories';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export default async function ProductDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ pos?: string }>;
}) {
  const [{ id }, { pos }] = await Promise.all([params, searchParams]);
  const productId = Number.parseInt(id, 10);
  const isSideButton = pos === 'side';

  const product = Number.isNaN(productId)
    ? null
    : await prisma.product
        .findUnique({
          where: { id: productId },
          include: { creator: true },
        })
        .catch((error) => {
          console.error('Failed to load product detail:', error);
          return null;
        });

  if (!product) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 text-center">
        <h1 className="mb-4 text-2xl font-extrabold">굿즈를 찾을 수 없습니다</h1>
        <p className="mb-6 text-sm text-slate-500">
          상품이 삭제되었거나 데이터베이스 연결에 문제가 있을 수 있습니다.
        </p>
        <Link href="/" className="rounded-lg bg-blue-600 px-6 py-2 font-bold text-white hover:bg-blue-700">
          목록으로 돌아가기
        </Link>
      </div>
    );
  }

  const buyButton = (
    <a
      href={product.productUrl}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-block w-full rounded-2xl bg-blue-600 px-10 py-5 text-center text-xl font-bold text-white shadow-lg transition hover:-translate-y-1 hover:bg-blue-700 hover:shadow-blue-500/30 md:w-auto"
    >
      공식 판매처에서 구매하기
    </a>
  );
  const category = inferProductCategory(product.name, product.category);

  return (
    <main className="min-h-screen bg-slate-50 pb-20 font-sans text-slate-950">
      <div className="border-b border-slate-200 bg-white px-4 py-4">
        <div className="mx-auto max-w-5xl">
          <Link href="/" className="text-sm font-bold text-slate-500 hover:text-blue-600">
            목록으로 돌아가기
          </Link>
        </div>
      </div>

      <div className="relative flex h-[40vh] w-full items-center justify-center overflow-hidden bg-slate-200 md:h-[60vh]">
        {product.image && (
          <div
            className="absolute inset-0 scale-110 bg-cover bg-center opacity-40 blur-2xl"
            style={{ backgroundImage: `url(${product.image})` }}
          />
        )}

        {product.image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={product.image}
            alt={product.name}
            className="relative z-10 h-full max-w-full object-contain drop-shadow-2xl"
          />
        ) : (
          <div className="relative z-10 flex h-full w-full items-center justify-center text-lg font-bold text-slate-400">
            이미지 준비 중
          </div>
        )}
      </div>

      <div className="relative z-20 mx-auto -mt-10 max-w-5xl px-4 sm:px-6 md:px-8">
        <div
          className={`mb-12 rounded-3xl border border-slate-100 bg-white p-8 shadow-xl md:p-12 ${
            isSideButton ? 'grid gap-8 text-left md:grid-cols-[1fr_auto] md:items-center' : 'text-center'
          }`}
        >
          <div>
            <div className={`mb-4 flex flex-wrap items-center gap-3 ${isSideButton ? 'justify-start' : 'justify-center'}`}>
              <span className="rounded-full bg-slate-100 px-3 py-1 text-sm font-bold text-slate-700">
                {category}
              </span>
              <span className="rounded-full bg-slate-100 px-3 py-1 text-sm font-bold text-slate-700">
                {product.platform}
              </span>
              <Link
                href={`/creators/${product.creator.id}`}
                className="font-bold text-blue-600 hover:text-blue-800"
              >
                {product.creator.name}
              </Link>
            </div>

            <h1 className="mb-6 break-keep text-3xl font-extrabold leading-tight text-slate-950 md:text-5xl">
              {product.name}
            </h1>

            <p className="text-4xl font-extrabold text-slate-950">
              {product.price.toLocaleString()}원
            </p>
            {product.previousPrice && product.previousPrice !== product.price && (
              <p className="mt-3 text-sm font-bold text-amber-600">
                이전 가격 {product.previousPrice.toLocaleString()}원
              </p>
            )}
            {product.unavailableSince && (
              <p className="mt-3 text-sm font-bold text-red-600">
                최근 수집에서 확인되지 않았습니다. 판매처에서 실제 품절 여부를 확인해 주세요.
              </p>
            )}
          </div>

          <div className={isSideButton ? '' : 'mt-8'}>{buyButton}</div>
        </div>

        <div className="mb-8 flex flex-wrap justify-center gap-2">
          <Link
            href="/categories"
            className="inline-block rounded-lg border border-blue-200 bg-blue-50 px-4 py-2 text-sm font-bold text-blue-700 hover:bg-blue-100"
          >
            {category} 굿즈 더 보기
          </Link>
          <Link
            href={`/creators/${product.creator.id}`}
            className="inline-block rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-bold text-slate-700 hover:bg-slate-100"
          >
            {product.creator.name} 굿즈 보기
          </Link>
        </div>

        <div className="rounded-3xl border border-slate-100 bg-white p-8 shadow-sm md:p-12">
          <h2 className="mb-8 border-b border-slate-100 pb-4 text-center text-2xl font-extrabold text-slate-950">
            상세 정보
          </h2>

          {product.description ? (
            <div
              className="prose max-w-none text-slate-700 leading-loose [&_img]:mx-auto [&_img]:my-8 [&_img]:h-auto [&_img]:max-w-full [&_img]:rounded-xl [&_p]:mb-4"
              dangerouslySetInnerHTML={{ __html: product.description }}
            />
          ) : (
            <div className="py-20 text-center text-slate-400">
              <p className="mb-2 text-lg font-bold">아직 상세 설명을 수집하지 못했습니다</p>
              <p className="text-sm">
                관리자 페이지에서 이 링크를 다시 수집하면 최신 상세 정보가 반영됩니다.
              </p>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
