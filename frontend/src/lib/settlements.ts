import { api, SETTLEMENT_BASE } from "@/lib/api";

export type SettlementStatus = "PENDING" | "COMPLETED" | "FAILED";

export interface Settlement {
  id: string;
  runAt: string; // ISO date and time the batch was created
  merchants: number;
  amountCents: number;
  status: SettlementStatus;
}

export interface PendingSummary {
  merchants: number;
  amountCents: number;
}

// The admin page still reads this flag. It stays false now that the real service is connected.
export const USING_SAMPLE_DATA = false;

const byNewest = (a: Settlement, b: Settlement): number =>
  new Date(b.runAt).getTime() - new Date(a.runAt).getTime();

export async function listSettlements(): Promise<Settlement[]> {
  const batches = await api<Settlement[]>("/api/v1/settlements", { base: SETTLEMENT_BASE });
  return [...batches].sort(byNewest);
}

// The settlement service creates the batch and its id.
export async function runSettlement(): Promise<Settlement> {
  return api<Settlement>("/api/v1/settlements/run", { method: "POST", base: SETTLEMENT_BASE });
}

// Money sitting in merchants' pending balances. The next settlement run releases it,
// so this is 0 right after a run.
export function getPendingSummary(): Promise<PendingSummary> {
  return api<PendingSummary>("/api/v1/settlements/pending", { base: SETTLEMENT_BASE });
}