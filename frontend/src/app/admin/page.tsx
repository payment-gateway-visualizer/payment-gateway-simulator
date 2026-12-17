"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

import Protected from "@/components/Protected";
import ConfirmDialog from "@/components/ConfirmDialog";
import Toast, { type ToastMessage } from "@/components/Toast";
import { session } from "@/lib/api";
import { formatKes } from "@/lib/payments";
import {
  USING_SAMPLE_DATA,
  getPendingSummary,
  listSettlements,
  runSettlement,
  type PendingSummary,
  type Settlement,
  type SettlementStatus,
} from "@/lib/settlements";

const BADGE: Record<SettlementStatus, string> = {
  COMPLETED: "bg-[#E8F7EE] text-[#14532D]",
  PENDING: "bg-[#FFF4E5] text-[#8A5300]",
  FAILED: "bg-[#FDECEE] text-[#B3001B]",
};

const COLUMNS = [
  { label: "Batch", right: false },
  { label: "Period", right: false },
  { label: "Merchants", right: false },
  { label: "Amount", right: true },
  { label: "Status", right: false },
] as const;

const dateOf = (iso: string): string =>
  new Date(iso).toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });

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
  // null means "still loading", an empty list means "loaded, nothing there".
  const [batches, setBatches] = useState<Settlement[] | null>(null);
  const [summary, setSummary] = useState<PendingSummary | null>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  const showError = (e: unknown) =>
    setToast({
      type: "error",
      text: e instanceof Error ? e.message : "Something went wrong. Try again.",
    });

  useEffect(() => {
    listSettlements().then(setBatches).catch(showError);
    getPendingSummary().then(setSummary).catch(showError);
  }, []);

  const list = batches ?? [];
  const last = list
    .filter((b) => b.status === "COMPLETED")
    .sort((a, b) => new Date(b.runAt).getTime() - new Date(a.runAt).getTime())[0];

  async function onRun() {
    setBusy(true);
    try {
      const batch = await runSettlement();
      setBatches((previous) => [batch, ...(previous ?? [])]);
      // The run released the pending money, so ask for the new total (it should be 0).
      void getPendingSummary().then(setSummary).catch(() => {});
      setToast(
        batch.status === "FAILED"
          ? { type: "error", text: `Settlement ${batch.id} failed.` }
          : { type: "success", text: `Settlement ${batch.id} created.` }
      );
    } catch (e) {
      showError(e);
    } finally {
      setBusy(false);
      setConfirmOpen(false);
    }
  }

  const onLogout = () => {
    session.signOut();
  };

  return (
    <div className="min-h-screen bg-white font-sans text-[#2A0B14]">
      <Toast toast={toast} onClose={() => setToast(null)} />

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
              className="rounded-full border border-[#EBDDE0] px-4 py-2 text-base font-semibold hover:bg-[#FBF6F7] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D92A42]"
            >
              Log out
            </button>
          </div>
        </header>

        <main className="pb-10 pt-6">
          <h1 className="text-3xl font-extrabold tracking-tight">Admin overview</h1>
          {USING_SAMPLE_DATA && (
            <p className="mt-1.5 text-[15px] text-[#6B5A5F]">
              Showing sample data until the settlement service is connected.
            </p>
          )}

          <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-2xl font-extrabold tracking-tight">Settlements</h2>
            <button
              type="button"
              onClick={() => setConfirmOpen(true)}
              disabled={busy || batches === null}
              className="rounded-full bg-[#D7263D] px-5 py-2.5 text-lg font-semibold text-white transition hover:bg-[#B01E31] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D92A42] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {busy ? "Running..." : "Run settlement"}
            </button>
          </div>

          <div className="mt-4 grid gap-4 sm:grid-cols-3">
            <StatCard
              label="Awaiting settlement"
              value={summary ? formatKes(summary.amountCents) : "..."}
              hint={
                summary
                  ? summary.merchants === 0
                    ? "Nothing waiting"
                    : `${summary.merchants} ${summary.merchants === 1 ? "merchant" : "merchants"} waiting`
                  : "Loading"
              }
            />
            <StatCard
              label="Last settled"
              value={batches ? (last ? dateOf(last.runAt) : "None yet") : "..."}
              hint={last ? formatKes(last.amountCents) : "Run a settlement"}
            />
            <StatCard
              label="Total batches"
              value={batches ? String(list.length) : "..."}
              hint="All time"
            />
          </div>

          {batches === null ? (
            <p className="mt-6 text-base text-[#6B5A5F]">Loading settlements...</p>
          ) : batches.length === 0 ? (
            <div className="mt-6 rounded-[2rem] border border-dashed border-[#EBDDE0] px-4 py-10 text-center">
              <p className="text-lg font-semibold">No settlements yet</p>
              <p className="mt-1.5 text-base text-[#6B5A5F]">Run a settlement and it will appear here.</p>
            </div>
          ) : (
            <div className="mt-6 overflow-x-auto rounded-[2rem] border border-[#EBDDE0]">
              <table className="w-full min-w-[34rem] text-left text-[15px]">
                <thead className="bg-[#FBF6F7] text-[#6B5A5F]">
                  <tr>
                    {COLUMNS.map((c) => (
                      <th
                        key={c.label}
                        scope="col"
                        className={`px-4 py-3 font-medium ${c.right ? "text-right" : ""}`}
                      >
                        {c.label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1E6E8]">
                  {batches.map((b) => (
                    <tr key={b.id}>
                      <td className="px-4 py-3 font-semibold">{b.id}</td>
                      <td className="whitespace-nowrap px-4 py-3">{dateOf(b.runAt)}</td>
                      <td className="px-4 py-3 tabular-nums">{b.merchants}</td>
                      <td className="whitespace-nowrap px-4 py-3 text-right font-semibold tabular-nums">
                        {formatKes(b.amountCents)}
                      </td>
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
          )}
        </main>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        title="Run a settlement now?"
        confirmLabel="Yes, run it"
        cancelLabel="Go back"
        busy={busy}
        onConfirm={() => void onRun()}
        onCancel={() => setConfirmOpen(false)}
      >
        <p>All pending merchant balances will be settled right now.</p>
      </ConfirmDialog>
    </div>
  );
}

export default function Page() {
  return (
    <Protected role="admin">
      {(user) => <AdminView name={user.name?.trim() || "Admin"} />}
    </Protected>
  );
}