"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Protected from "@/components/Protected";
import CustomerShell, { getDisplayName } from "@/components/CustomerShell";
import { PaymentHistoryList, settledRequests } from "@/components/PaymentHistory";
import Toast, { type ToastMessage } from "@/components/Toast";
import { api, WALLET_BASE } from "@/lib/api";
import { formatKes, listPaymentRequests, type PaymentRequest } from "@/lib/payments";

const WALLET_PATH = "/api/v1/wallets/me";
const MAX_TOP_UP_KES = 150000;

interface Wallet {
  id: string;
  availableCents: number;
  pendingCents: number;
  currency: string;
}

function StatCard({ label, value, hint }: { label: string; value: string; hint: string }) {
  return (
    <div className="rounded-[2rem] border border-[#EBDDE0] bg-white p-4">
      <p className="text-[13px] font-medium uppercase tracking-wide text-[#5E4B51]">{label}</p>
      <p className="mt-2 text-2xl font-extrabold tracking-tight text-[#2A0B14]">{value}</p>
      <p className="mt-1.5 text-[15px] text-[#6B5A5F]">{hint}</p>
    </div>
  );
}

function DashboardView({ name }: { name: string }) {
  const [wallet, setWallet] = useState<Wallet | null>(null);
  const [requests, setRequests] = useState<PaymentRequest[]>([]);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [topUpOpen, setTopUpOpen] = useState(false);
  const [amount, setAmount] = useState("");
  const [busy, setBusy] = useState(false);

  const showError = (e: Error) => setToast({ type: "error", text: e.message });

  useEffect(() => {
    api<Wallet>(WALLET_PATH, { base: WALLET_BASE }).then(setWallet).catch(showError);
    listPaymentRequests().then(setRequests).catch(showError);
  }, []);

  async function onTopUp() {
    const kes = Number(amount);

    if (!Number.isFinite(kes) || kes < 1 || kes > MAX_TOP_UP_KES) {
      setToast({
        type: "error",
        text: `Enter an amount between KES 1 and KES ${MAX_TOP_UP_KES.toLocaleString("en-KE")}.`,
      });
      return;
    }

    setBusy(true);
    try {
      const updated = await api<Wallet>(`${WALLET_PATH}/top-up`, {
        method: "POST",
        base: WALLET_BASE,
        body: { amountCents: Math.round(kes * 100) },
      });
      setWallet(updated);
      setTopUpOpen(false);
      setAmount("");
      setToast({ type: "success", text: "Top-up successful." });
    } catch (e) {
      setToast({
        type: "error",
        text: e instanceof Error ? e.message : "Something went wrong. Try again.",
      });
    } finally {
      setBusy(false);
    }
  }

  const now = new Date();
  const monthLabel = now.toLocaleDateString("en-GB", { month: "short", year: "numeric" });

  const paid = requests.filter((r) => r.status === "PAID");
  const failedCount = requests.filter((r) => r.status === "FAILED").length;
  const pendingCount = requests.filter((r) => r.status === "PENDING").length;

  const spentCents = paid
    .filter((r) => {
      if (!r.paidAt) return false;
      const d = new Date(r.paidAt);
      return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
    })
    .reduce((sum, r) => sum + r.amountCents, 0);

  const totalsByMerchant = new Map<string, number>();
  paid.forEach((r) =>
    totalsByMerchant.set(r.merchantName, (totalsByMerchant.get(r.merchantName) ?? 0) + r.amountCents)
  );
  const topMerchant = [...totalsByMerchant.entries()].sort((a, b) => b[1] - a[1])[0];

  const recent = settledRequests(requests).slice(0, 5);

  return (
    <CustomerShell name={name} active="dashboard" title="Dashboard" pendingCount={pendingCount}>
      <Toast toast={toast} onClose={() => setToast(null)} />

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Spent this month" value={formatKes(spentCents)} hint={`${monthLabel} so far`} />
        <StatCard label="Payments made" value={String(paid.length)} hint="Successful payments" />
        <StatCard
          label="Most-paid merchant"
          value={topMerchant ? topMerchant[0] : "None yet"}
          hint={topMerchant ? `${formatKes(topMerchant[1])} paid in total` : "Pay a merchant to see this"}
        />
        <StatCard label="Failed or rejected" value={String(failedCount)} hint="Did not go through" />
      </div>

      <div className="mt-8 rounded-[2.5rem] bg-gradient-to-br from-[#D3213C] via-[#B31C35] to-[#7F1228] p-5 text-white sm:p-8">
        <p className="text-lg font-medium text-white/85">Wallet balance</p>
        <p className="mt-2 break-words text-4xl font-extrabold tracking-tight sm:text-6xl">
          {wallet ? formatKes(wallet.availableCents) : "..."}
        </p>

        {!topUpOpen ? (
          <button
            type="button"
            onClick={() => setTopUpOpen(true)}
            disabled={!wallet}
            className="mt-5 rounded-full bg-white px-5 py-2.5 text-lg font-semibold text-[#D92A42] hover:bg-white/90 focus:outline-none focus-visible:ring-2 focus-visible:ring-white disabled:opacity-60"
          >
            Top up
          </button>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void onTopUp();
            }}
            className="mt-5 flex flex-wrap items-center gap-2.5"
          >
            <label htmlFor="topup-amount" className="sr-only">
              Amount in KES
            </label>
            <input
              id="topup-amount"
              type="number"
              inputMode="decimal"
              min="1"
              max={MAX_TOP_UP_KES}
              step="0.01"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="Amount (KES)"
              className="w-44 rounded-full bg-white px-4 py-2.5 text-lg text-[#2A0B14] focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
            />
            <button
              type="submit"
              disabled={busy}
              className="rounded-full bg-white px-5 py-2.5 text-lg font-semibold text-[#D92A42] disabled:opacity-60"
            >
              {busy ? "Adding..." : "Add money"}
            </button>
            <button
              type="button"
              onClick={() => {
                setTopUpOpen(false);
                setAmount("");
              }}
              className="rounded-full border border-white/60 px-5 py-2.5 text-lg font-semibold text-white"
            >
              Cancel
            </button>
          </form>
        )}
        <p className="mt-2 text-[15px] text-white/80">Simulated money for testing.</p>
      </div>

      <div className="mt-8 flex flex-wrap items-center justify-between gap-2.5">
        <h2 className="text-2xl font-extrabold tracking-tight">Recent transactions</h2>
        <Link href="/customer/transactions" className="text-base font-semibold text-[#D92A42] hover:underline">
          View all
        </Link>
      </div>
      <PaymentHistoryList
        items={recent}
        emptyTitle="No transactions yet"
        emptyMessage="Your paid and rejected payments will appear here."
      />
    </CustomerShell>
  );
}

export default function CustomerPage() {
  return (
    <Protected role="customer">{(user) => <DashboardView name={getDisplayName(user)} />}</Protected>
  );
}