import data from "@/data/buyers.json";

export type Grade = "S" | "A" | "B" | "C";

export type Buyer = {
  id: string;
  name: string;
  countryCode: string;
  countryKo: string;
  region: string;
  industry: string;
  paymentMethod: string;
  termsDays: number;
  openArUsd: number;
  overdueUsd: number;
  pctAr31p: number | null;
  oldestOpenDays: number;
  avgDaysLate12m: number | null;
  pd30d: number;
  grade: Grade;
  signals: string[];
};

const buyers = data as Buyer[];

// 지금은 JSON을 돌려줄 뿐이지만 async로 둔다 — 5일차에 DB로 바꿀 때 이 두 함수의 속만 바뀐다.
export async function getBuyers(): Promise<Buyer[]> {
  return buyers;
}

export async function getBuyer(id: string): Promise<Buyer | null> {
  const key = id.toUpperCase();
  return buyers.find((b) => b.id === key) ?? null;
}
