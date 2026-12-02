export type SettlementStatus = "PENDING" | "COMPLETED" | "FAILED";

export interface Settlement {
  id: string;
  period: string;
  merchants: number;
  amount: number;
  status: SettlementStatus;
}

// Sample data until the settlement API exists.
// Later: api<Settlement[]>("/api/v1/admin/settlements", { base: WALLET_BASE })
const SAMPLE: Settlement[] = [
  { id: "S-003", period: "Nov 2026", merchants: 12, amount: 184250, status: "PENDING" },
  { id: "S-002", period: "Oct 2026", merchants: 10, amount: 142900, status: "COMPLETED" },
  { id: "S-001", period: "Sep 2026", merchants: 7, amount: 96400, status: "FAILED" },
];

export async function listSettlements(): Promise<Settlement[]> {
  return SAMPLE;
}

// Later: POST /api/v1/admin/settlements
export async function runSettlement(count: number): Promise<Settlement> {
  return {
    id: `S-${String(count + 1).padStart(3, "0")}`,
    period: new Date().toLocaleDateString("en-GB", { month: "short", year: "numeric" }),
    merchants: 5,
    amount: 52000,
    status: "COMPLETED",
  };
}

export const kes = (n: number): string =>
  `KES ${n.toLocaleString("en-KE", { minimumFractionDigits: 2 })}`;