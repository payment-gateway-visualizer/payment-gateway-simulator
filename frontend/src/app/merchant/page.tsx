"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Protected from "@/components/Protected";
import MerchantShell, { getDetails, getDisplayName } from "@/components/MerchantShell";
import Toast, { type ToastMessage } from "@/components/Toast";
import { api, WALLET_BASE } from "@/lib/api";
import {
  formatKes,
  listPaymentRequests,
  type PaymentRequest,
  type PaymentRequestStatus,
} from "@/lib/payments";

const WALLET_PATH = "/api/v1/wallets/me";

interface Wallet {
  id: string;
  availableCents: number;
  pendingCents: number;
  currency: string;
}

const monthOf = (d: string | Date): string =>
  new Date(d).toLocaleDateString("en-GB", { month: "short", year: "numeric" });
const sum = (list: PaymentRequest[]): number => list.reduce((total, r) => total + r.amountCents, 0);

function StatCard({ label, value, hint }: { label: string; value: string; hint: string }) {
  return (
    <div className="rounded-[2rem] border border-[#EBDDE0] bg-white p-4">
      <p className="text-[13px] font-medium uppercase tracking-wide text-[#5E4B51]">{label}</p>
      <p className="mt-2 text-2xl font-extrabold tracking-tight text-[#2A0B14]">{value}</p>
      <p className="mt-1.5 text-[15px] text-[#6B5A5F]">{hint}</p>
    </div>
  );
}

function DashboardView({ name, details }: { name: string; details: [string, string][] }) {
  const [wallet, setWallet] = useState<Wallet | null>(null);
  const [requests, setRequests] = useState<PaymentRequest[]>([]);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  useEffect(() => {
    const showError = (e: Error) => setToast({ type: "error", text: e.message });
    api<Wallet>(WALLET_PATH, { base: WALLET_BASE }).then(setWallet).catch(showError);
    listPaymentRequests().then(setRequests).catch(showError);
  }, []);

  const monthLabel = monthOf(new Date());
  const byStatus = (s: PaymentRequestStatus) => requests.filter((r) => r.status === s);
  const pending = byStatus("PENDING");
  const paid = byStatus("PAID");
  const paidThisMonth = paid.filter((r) => r.paidAt && monthOf(r.paidAt) === monthLabel);

  return (
    <MerchantShell name={name} active="dashboard" title="Dashboard">
      <Toast toast={toast} onClose={() => setToast(null)} />

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Received this month" value={formatKes(sum(paidThisMonth))} hint={`${monthLabel} so far`} />
        <StatCard label="Payments received" value={String(paid.length)} hint="Paid requests" />
        <StatCard label="Awaiting payment" value={String(pending.length)} hint={`${formatKes(sum(pending))} outstanding`} />
        <StatCard label="Rejected or expired" value={String(byStatus("FAILED").length)} hint="Did not get paid" />
      </div>

      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        <div className="rounded-[2.5rem] bg-gradient-to-br from-[#D3213C] via-[#B31C35] to-[#7F1228] p-5 text-white sm:p-8">
          <p className="text-lg font-medium text-white/85">Available balance</p>
          <p className="mt-2 break-words text-3xl font-extrabold tracking-tight sm:text-5xl">
            {wallet ? formatKes(wallet.availableCents) : "..."}
          </p>
          <p className="mt-2 text-[15px] text-white/80">Money you can use now.</p>
        </div>

        <div className="rounded-[2.5rem] border border-[#EBDDE0] bg-[#FBF6F7] p-5 sm:p-8">
          <p className="text-lg font-medium text-[#5E4B51]">Pending balance</p>
          <p className="mt-2 break-words text-3xl font-extrabold tracking-tight text-[#2A0B14] sm:text-5xl">
            {wallet ? formatKes(wallet.pendingCents) : "..."}
          </p>
          <p className="mt-2 text-[15px] text-[#6B5A5F]">Money still waiting to become available.</p>
        </div>
      </div>

      <Link
        href="/merchant/create"
        className="mt-6 inline-block rounded-full bg-[#D92A42] px-5 py-2.5 text-lg font-semibold text-white hover:bg-[#B31C35] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D92A42]"
      >
        New payment request
      </Link>

    </MerchantShell>
  );
}

export default function MerchantPage() {
  return (
    <Protected role="merchant">
      {(user) => {
        const name = getDisplayName(user);
        return <DashboardView name={name} details={getDetails(user, name)} />;
      }}
    </Protected>
  );
}