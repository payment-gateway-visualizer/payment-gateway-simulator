"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import Protected from "@/components/Protected";
import { session } from "@/lib/api";
import {
  kes,
  listSettlements,
  runSettlement,
  type Settlement,
  type SettlementStatus,
} from "@/lib/settlements";

const BADGE: Record<SettlementStatus, string> = {
  COMPLETED: "bg-[#E8F7EE] text-[#14532D]",
  PENDING: "bg-[#FFF4E5] text-[#8A5300]",
  FAILED: "bg-[#FDECEE] text-[#B3001B]",
};

function StatCard({ label, value, hint }: { label: string; value: string; hint: string }) {
  return (
    <div className="rounded-[2rem] border border-[#EBDDE0] bg-white p-4">
      <p className="text-[13px] font-medium uppercase tracking-wide text-[#5E4B51]">{label}</p>
      <p className="mt-2 text-2xl font-extrabold tracking-tight text-[#2A0B14]">{value}</p>
      <p className="mt-1.5 text-[15px] text-[#6B5A5F]">{hint}</p>
    </div>
  );
}

function AdminView({ name }: { name: string }) {
  const router = useRouter();
  const [batches, setBatches] = useState<Settlement[]>([]);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    listSettlements().then(setBatches);
  }, []);

  const pending = batches.filter((b) => b.status === "PENDING");
  const last = batches.find((b) => b.status === "COMPLETED");

  async function onRun() {
    setBusy(true);
    try {
      const batch = await runSettlement(batches.length);
      setBatches((previous) => [batch, ...previous]);
    } finally {
      setBusy(false);
    }
  }

  function onLogout() {
    session.clear();
    router.replace("/login");
  }

  return (
    <div className="min-h-screen bg-white font-sans text-[#2A0B14]">
      <div className="w-full px-2.5 sm:px-4 lg:px-5">
        <header className="flex flex-wrap items-center justify-between gap-2.5 border-b border-[#EBDDE0] py-4">
          <Link href="/admin" className="text-2xl font-extrabold tracking-tight">
            Pesa<span className="text-[#D92A42]">Pay</span>
          </Link>

          <div className="flex items-center gap-2.5">
            <span className="text-lg font-semibold">{name}</span>
            <span className="rounded-full bg-[#FBE9EC] px-2 py-1 text-[15px] font-medium text-[#D92A42]">Admin</span>
            <button
              type="button"
              onClick={onLogout}
              className="rounded-full border border-[#EBDDE0] px-4 py-2 text-base font-semibold hover:bg-[#FBF6F7]"
            >
              Log out
            </button>
          </div>
        </header>

        <main className="pb-10 pt-6">
          <h1 className="text-3xl font-extrabold tracking-tight">Admin overview</h1>

          <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-2xl font-extrabold tracking-tight">Settlements</h2>
            <button
              type="button"
              onClick={onRun}
              disabled={busy}
              className="rounded-full bg-[#D7263D] px-5 py-2.5 text-lg font-semibold text-white transition hover:bg-[#B01E31] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {busy ? "Running..." : "Run settlement"}
            </button>
          </div>

          <div className="mt-4 grid gap-4 sm:grid-cols-3">
            <StatCard
              label="Awaiting settlement"
              value={kes(pending.reduce((sum, b) => sum + b.amount, 0))}
              hint={`${pending.length} pending batch(es)`}
            />
            <StatCard label="Last settled" value={last?.period ?? "None yet"} hint={last ? kes(last.amount) : "Run a settlement"} />
            <StatCard label="Total batches" value={String(batches.length)} hint="All time" />
          </div>

          <div className="mt-6 overflow-x-auto rounded-[2rem] border border-[#EBDDE0]">
            <table className="w-full text-left text-[15px]">
              <thead className="bg-[#FBF6F7] text-[#6B5A5F]">
                <tr>
                  {["Batch", "Period", "Merchants", "Amount", "Status"].map((h) => (
                    <th key={h} className="px-4 py-3 font-medium">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1E6E8]">
                {batches.map((b) => (
                  <tr key={b.id}>
                    <td className="px-4 py-3 font-semibold">{b.id}</td>
                    <td className="px-4 py-3">{b.period}</td>
                    <td className="px-4 py-3">{b.merchants}</td>
                    <td className="px-4 py-3">{kes(b.amount)}</td>
                    <td className="px-4 py-3">
                      <span className={`rounded-full px-2.5 py-1 text-sm font-medium ${BADGE[b.status]}`}>
                        {b.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </main>
      </div>
    </div>
  );
}

export default function Page() {
  return (
    <Protected role="admin">
      {(user) => <AdminView name={user.name ?? "Admin"} />}
    </Protected>
  );
}