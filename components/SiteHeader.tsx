import Link from 'next/link';
import LogoutButton from '@/components/LogoutButton';
import UserLogoutButton from '@/components/UserLogoutButton';
import { getCurrentUser } from '@/lib/userAuth';

type SiteHeaderProps = {
  isAdmin: boolean;
  active?: 'home' | 'categories' | 'favorites' | 'updates' | 'trades' | 'admin';
  eyebrow?: string;
  title?: string;
  description?: string;
};

function navClass(isActive: boolean) {
  return [
    'inline-flex h-10 items-center rounded-lg border px-4 text-sm font-bold transition',
    isActive
      ? 'border-slate-950 bg-slate-950 text-white shadow-sm'
      : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50',
  ].join(' ');
}

function accountButtonClass(variant: 'primary' | 'secondary' = 'secondary') {
  const base = 'inline-flex h-10 items-center rounded-lg border px-4 text-sm font-bold transition';

  if (variant === 'primary') {
    return `${base} border-blue-600 bg-blue-50 text-blue-700 hover:border-blue-700 hover:bg-blue-100`;
  }

  return `${base} border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50 disabled:text-slate-300`;
}

export default async function SiteHeader({
  isAdmin,
  active = 'home',
  eyebrow = '공식 굿즈 모아보기',
  title = '덕질마켓',
  description = '여러 플랫폼의 굿즈를 한곳에서 검색하고 종류별로 모아보세요.',
}: SiteHeaderProps) {
  const currentUser = await getCurrentUser();

  return (
    <header className="border-b border-slate-200 bg-white/95 px-4 py-6 text-slate-950 shadow-sm sm:px-6 lg:px-8">
      <div className="mx-auto grid max-w-7xl gap-5">
        <div className="min-w-0">
          <p className="text-sm font-bold text-blue-600">{eyebrow}</p>
          <h1 className="mt-1 text-3xl font-extrabold tracking-tight sm:text-4xl">{title}</h1>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-500">{description}</p>
        </div>

        <nav
          className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4"
          aria-label="주요 메뉴"
        >
          <div className="flex flex-wrap gap-2">
            <Link href="/" className={navClass(active === 'home')}>
              메인
            </Link>
            <Link href="/categories" className={navClass(active === 'categories')}>
              종류별 보기
            </Link>
            <Link href="/updates" className={navClass(active === 'updates')}>
              업데이트
            </Link>
            <Link href="/favorites" className={navClass(active === 'favorites')}>
              찜한 굿즈
            </Link>
            <Link href="/trades" className={navClass(active === 'trades')}>
              중고 거래
            </Link>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {isAdmin ? (
              <>
                <span className="inline-flex h-10 items-center rounded-lg border border-emerald-200 bg-emerald-50 px-4 text-sm font-bold text-emerald-700">
                  관리자 모드
                </span>
                <Link href="/admin/products" className={navClass(active === 'admin')}>
                  운영 콘솔
                </Link>
                <Link href="/admin/users" className={navClass(false)}>
                  회원 관리
                </Link>
                <Link href="/admin/trades" className={navClass(false)}>
                  거래 관리
                </Link>
                <LogoutButton className="inline-flex h-10 items-center rounded-lg border border-red-200 bg-white px-4 text-sm font-bold text-red-600 transition hover:bg-red-50 disabled:text-slate-300" />
              </>
            ) : currentUser ? (
              <>
                <Link href="/account" className={accountButtonClass()}>
                  {currentUser.username}
                </Link>
                <UserLogoutButton className={accountButtonClass()} />
              </>
            ) : (
              <>
                <Link href="/login" className={accountButtonClass()}>
                  로그인
                </Link>
                <Link href="/signup" className={accountButtonClass('primary')}>
                  회원가입
                </Link>
              </>
            )}
          </div>
        </nav>
      </div>
    </header>
  );
}
