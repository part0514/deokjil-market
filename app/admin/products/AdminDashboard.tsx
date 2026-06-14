type DashboardStats = {
  totalProducts: number;
  newProducts: number;
  priceChangedProducts: number;
  unavailableProducts: number;
  totalCreators: number;
  totalTargets: number;
  categoryCounts: Array<{ category: string; count: number }>;
};

type AdminDashboardProps = {
  stats: DashboardStats;
};

export default function AdminDashboard({ stats }: AdminDashboardProps) {
  const cards = [
    { label: '전체 상품', value: stats.totalProducts },
    { label: '최근 신규', value: stats.newProducts },
    { label: '가격 변경', value: stats.priceChangedProducts },
    { label: '품절 가능', value: stats.unavailableProducts },
    { label: '크리에이터', value: stats.totalCreators },
    { label: '수집 대상', value: stats.totalTargets },
  ];

  return (
    <section className="grid w-full min-w-0 gap-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
      <div>
        <p className="text-sm font-bold text-blue-600">대시보드</p>
        <h2 className="text-2xl font-extrabold">운영 현황</h2>
      </div>

      <div className="grid min-w-0 gap-3 [grid-template-columns:repeat(auto-fit,minmax(140px,1fr))]">
        {cards.map((card) => (
          <div key={card.label} className="min-w-0 rounded-lg bg-slate-50 px-4 py-3">
            <p className="truncate text-xs font-bold text-slate-500">{card.label}</p>
            <p className="mt-1 text-2xl font-extrabold text-slate-950">
              {card.value.toLocaleString()}
            </p>
          </div>
        ))}
      </div>

      <div>
        <h3 className="mb-3 text-sm font-extrabold text-slate-700">종류별 상품</h3>
        <div className="flex min-w-0 flex-wrap gap-2">
          {stats.categoryCounts.map((item) => (
            <span
              key={item.category}
              className="rounded-full border border-slate-200 bg-white px-3 py-1 text-sm font-bold text-slate-700"
            >
              {item.category} {item.count.toLocaleString()}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
