import Link from "next/link";
import BarRow from "@/components/BarRow";
import DataTable, { type Column } from "@/components/DataTable";
import GradeBadge from "@/components/GradeBadge";
import KpiCard from "@/components/KpiCard";
import PageHeader from "@/components/PageHeader";
import { getBuyers, type Buyer } from "@/lib/buyers";
import { int, pct, usd } from "@/lib/format";
import { byRegion, filterByGrade, gradeCounts, isGrade, kpis, topRisk } from "@/lib/metrics";

export const metadata = { title: "바이어" };

function buyerCell(b: Buyer, rank?: number) {
  return (
    <>
      <Link href={`/buyers/${b.id}`} className="inline-flex min-h-11 items-center text-accent underline">
        {rank ? `${rank}. ` : ""}
        {b.name}
      </Link>
      <span className="block text-xs text-muted">{b.id}</span>
    </>
  );
}

const BASE_COLUMNS: Column[] = [
  { key: "buyer", label: "바이어" },
  { key: "country", label: "나라" },
  { key: "grade", label: "등급" },
  { key: "pd", label: "위험 점수", align: "right" },
  { key: "ar", label: "채권", align: "right" },
  { key: "overdue", label: "연체", align: "right" },
];
const TOP_COLUMNS: Column[] = [...BASE_COLUMNS, { key: "signal", label: "첫 신호" }];

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ grade?: string | string[] }>;
}) {
  const sp = await searchParams;
  const raw = Array.isArray(sp.grade) ? sp.grade[0] : sp.grade;
  const current = isGrade(raw) ? raw : null;

  const buyers = await getBuyers();
  const k = kpis(buyers);
  const counts = gradeCounts(buyers);
  const regions = byRegion(buyers);
  const maxAr = regions.length > 0 ? regions[0].arUsd : 0;
  const maxShare = Math.max(...regions.map((r) => r.cShare ?? -1));
  const list = filterByGrade(buyers, current ?? undefined);

  const baseRow = (b: Buyer) => ({
    country: b.countryKo,
    grade: <GradeBadge grade={b.grade} />,
    pd: pct(b.pd30d),
    ar: usd(b.openArUsd),
    overdue: usd(b.overdueUsd),
  });

  const topRows = topRisk(buyers, 10).map((b, i) => ({
    ...baseRow(b),
    buyer: buyerCell(b, i + 1),
    signal: b.signals[0] ?? "—",
  }));
  const listRows = list.map((b) => ({ ...baseRow(b), buyer: buyerCell(b) }));

  const chips: { label: string; href: string; value: string | null; n: number }[] = [
    { label: "전체", href: "/buyers", value: null, n: k.total },
    ...(["S", "A", "B", "C"] as const).map((g) => ({
      label: g,
      href: `/buyers?grade=${g}`,
      value: g,
      n: counts[g],
    })),
  ];

  return (
    <div className="space-y-8">
      <PageHeader
        title={`바이어 ${int(k.total)}곳`}
        asof="2026-09-30 · (가상) 합성 데이터"
        line="위험 점수는 판단을 돕는 값이고, 결정은 사람이 합니다."
      />

      <section aria-label="요약 숫자" className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard label="위험 바이어(C등급)" value={`${int(k.cCount)}곳`} />
        <KpiCard label="C등급 채권" value={usd(k.cArUsd)} sub={`전체의 ${pct(k.cArShare)}`} />
        <KpiCard label="전체 채권" value={usd(k.arAllUsd)} sub={`${int(k.total)}곳`} />
        <KpiCard label="연체 금액" value={usd(k.overdueUsd)} sub={`${int(k.overdueCount)}곳`} />
      </section>

      <section aria-label="위험 상위 10" className="space-y-3">
        <h2 className="text-lg font-semibold text-ink">위험 상위 10</h2>
        <DataTable columns={TOP_COLUMNS} rows={topRows} caption="위험 점수가 큰 순서" />
      </section>

      <section aria-label="지역별 채권" className="space-y-3">
        <h2 className="text-lg font-semibold text-ink">지역별 채권</h2>
        <div>
          {regions.map((r) => (
            <div key={r.region} className="py-1">
              <BarRow
                label={r.region}
                value={r.arUsd}
                max={maxAr}
                display={usd(r.arUsd)}
                strong={r.cShare !== null && r.cShare === maxShare}
              />
              <p className="num pl-0 text-xs text-muted">
                C등급 {usd(r.cArUsd)} · {pct(r.cShare)}
              </p>
            </div>
          ))}
        </div>
      </section>

      <section aria-label="전체 목록" className="space-y-3">
        <h2 className="text-lg font-semibold text-ink">전체 목록</h2>
        <ul className="flex flex-wrap gap-2">
          {chips.map((c) => {
            const active = c.value === current;
            return (
              <li key={c.label}>
                <Link
                  href={c.href}
                  aria-current={active ? "page" : undefined}
                  className={`num inline-flex min-h-11 items-center rounded-md border px-4 text-sm ${
                    active ? "border-accent bg-accent text-white" : "border-line bg-bg text-ink hover:bg-surface"
                  }`}
                >
                  {c.label} {int(c.n)}
                </Link>
              </li>
            );
          })}
        </ul>
        <p className="text-sm text-muted">
          {current ? `${current}등급 ${int(list.length)}곳` : `전체 ${int(list.length)}곳`}
        </p>
        <DataTable columns={BASE_COLUMNS} rows={listRows} caption="바이어 전체 목록" />
      </section>
    </div>
  );
}
