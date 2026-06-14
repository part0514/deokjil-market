import Link from 'next/link';
import { redirect } from 'next/navigation';
import LogoutButton from '@/components/LogoutButton';
import { isAdminAuthenticated } from '@/lib/adminAuth';
import { formatKoreaDateTime } from '@/lib/dateFormat';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export default async function AdminReportsPage() {
  if (!(await isAdminAuthenticated())) {
    redirect('/admin/login?next=/admin/reports');
  }

  const reports = await prisma.tradeReport.findMany({
    include: {
      reporter: { select: { username: true, email: true } },
      post: {
        select: {
          id: true,
          title: true,
          seller: { select: { username: true, email: true } },
        },
      },
    },
    orderBy: { createdAt: 'desc' },
  });

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-8 text-slate-950">
      <div className="mx-auto max-w-7xl">
        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="mb-1 text-sm font-bold text-red-600">관리자</p>
            <h1 className="text-3xl font-extrabold">거래 신고 목록</h1>
            <p className="mt-2 text-sm text-slate-500">중고 거래 신고 사유와 내용을 확인합니다.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link href="/admin/trades" className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-bold hover:bg-slate-100">거래 관리</Link>
            <Link href="/" className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-bold hover:bg-slate-100">메인으로</Link>
            <LogoutButton />
          </div>
        </div>

        <section className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-100 px-6 py-4">
            <h2 className="text-xl font-extrabold">신고 {reports.length.toLocaleString()}건</h2>
          </div>
          {reports.length === 0 ? (
            <div className="px-6 py-16 text-center text-sm text-slate-500">접수된 신고가 없습니다.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1040px] text-left text-sm">
                <thead className="bg-slate-50 text-xs font-bold uppercase text-slate-500">
                  <tr>
                    <th className="px-6 py-3">일시</th>
                    <th className="px-6 py-3">거래글</th>
                    <th className="px-6 py-3">판매자</th>
                    <th className="px-6 py-3">신고자</th>
                    <th className="px-6 py-3">사유</th>
                    <th className="px-6 py-3">내용</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {reports.map((report) => (
                    <tr key={report.id}>
                      <td className="px-6 py-4 text-slate-600">{formatKoreaDateTime(report.createdAt.toISOString())}</td>
                      <td className="px-6 py-4"><Link href={`/trades/${report.post.id}`} className="font-bold text-blue-600 hover:text-blue-800">{report.post.title}</Link></td>
                      <td className="px-6 py-4">{report.post.seller.username}<br /><span className="text-xs text-slate-500">{report.post.seller.email}</span></td>
                      <td className="px-6 py-4">{report.reporter.username}<br /><span className="text-xs text-slate-500">{report.reporter.email}</span></td>
                      <td className="px-6 py-4 font-bold text-red-700">{report.reason}</td>
                      <td className="px-6 py-4 text-slate-700">{report.description || '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
