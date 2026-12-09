export type SettlementStatus = "PENDING" | "COMPLETED" | "FAILED";

export interface Settlement {
  id: string;
  runAt: string; // ISO date and time the batch was created
  merchants: number;
  amountCents: number;
  status: SettlementStatus;
}

// True while this file returns made-up data.
// Set to false when the real endpoints below are connected.
export const USING_SAMPLE_DATA = true;

// Sample data until the settlement API exists.
// Later: api<Settlement[]>("/api/v1/admin/settlements", { base: WALLET_BASE })
const SAMPLE: Settlement[] = [
  { id: "S-003", runAt: "2026-11-30T22:00:00", merchants: 12, amountCents: 18425000, status: "PENDING" },
  { id: "S-002", runAt: "2026-10-31T22:00:00", merchants: 10, amountCents: 14290000, status: "COMPLETED" },
  { id: "S-001", runAt: "2026-09-30T22:00:00", merchants: 7, amountCents: 9640000, status: "FAILED" },
];

let nextNumber = SAMPLE.length + 1;

const byNewest = (a: Settlement, b: Settlement): number =>
  new Date(b.runAt).getTime() - new Date(a.runAt).getTime();

export async function listSettlements(): Promise<Settlement[]> {
  return [...SAMPLE].sort(byNewest);
}

// Later: POST /api/v1/admin/settlements. The server creates the batch and its id.
export async function runSettlement(): Promise<Settlement> {
  return {
    id: `S-${String(nextNumber++).padStart(3, "0")}`,
    runAt: new Date().toISOString(),
    merchants: 5,
    amountCents: 5200000,
    status: "COMPLETED",
  };
}