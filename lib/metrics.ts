import type { Buyer, Grade } from "@/lib/buyers";

// 순수 계산만 — 화면 글자는 만들지 않는다. 등급은 grade 칸 그대로(pd30d로 다시 매기지 않는다).

const sum = (list: Buyer[], pick: (b: Buyer) => number) => list.reduce((s, b) => s + pick(b), 0);

export function kpis(buyers: Buyer[]) {
  const c = buyers.filter((b) => b.grade === "C");
  const arAll = sum(buyers, (b) => b.openArUsd);
  const arC = sum(c, (b) => b.openArUsd);
  return {
    cCount: c.length,
    cArUsd: arC,
    cArShare: arAll > 0 ? arC / arAll : null,
    arAllUsd: arAll,
    total: buyers.length,
    overdueUsd: sum(buyers, (b) => b.overdueUsd),
    overdueCount: buyers.filter((b) => b.overdueUsd > 0).length,
  };
}

export function gradeCounts(buyers: Buyer[]): Record<Grade, number> {
  const out: Record<Grade, number> = { S: 0, A: 0, B: 0, C: 0 };
  for (const b of buyers) out[b.grade] += 1;
  return out;
}

function byRisk(a: Buyer, b: Buyer) {
  return b.pd30d - a.pd30d || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
}

export function topRisk(buyers: Buyer[], n = 10): Buyer[] {
  return [...buyers].sort(byRisk).slice(0, n);
}

export function byRegion(buyers: Buyer[]) {
  const map = new Map<string, { region: string; count: number; arUsd: number; cArUsd: number }>();
  for (const b of buyers) {
    const r = map.get(b.region) ?? { region: b.region, count: 0, arUsd: 0, cArUsd: 0 };
    r.count += 1;
    r.arUsd += b.openArUsd;
    if (b.grade === "C") r.cArUsd += b.openArUsd;
    map.set(b.region, r);
  }
  return [...map.values()]
    .map((r) => ({ ...r, cShare: r.arUsd > 0 ? r.cArUsd / r.arUsd : null }))
    .sort((a, b) => b.arUsd - a.arUsd || a.region.localeCompare(b.region, "ko"));
}

export function isGrade(v: unknown): v is Grade {
  return v === "S" || v === "A" || v === "B" || v === "C";
}

export function filterByGrade(buyers: Buyer[], grade: string | undefined): Buyer[] {
  const list = isGrade(grade) ? buyers.filter((b) => b.grade === grade) : buyers;
  return [...list].sort(byRisk);
}
