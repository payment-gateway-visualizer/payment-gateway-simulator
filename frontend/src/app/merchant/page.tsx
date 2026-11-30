"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Protected from "@/components/Protected";
import { RequestList } from "@/components/RequestRow";
import Toast, { type ToastMessage } from "@/components/Toast";
import { session } from "@/lib/api";
import {
  createPaymentRequest,
  formatKes,
  listPaymentRequests,
  type PaymentRequest,
  type PaymentRequestStatus,
} from "@/lib/payments";

const LOGIN_PATH = "/login";
const MAX_REQUEST_KES = 150000;
const MAX_REASON_LENGTH = 140;

const EMPTY_FORM = { customer: "", amount: "", reason: "" };
const FIELDS = [
  { key: "customer", placeholder: "Customer email or phone", type: "text", width: "w-64" },
  { key: "amount", placeholder: "Amount (KES)", type: "number", width: "w-44" },
  { key: "reason", placeholder: "Reason", type: "text", width: "w-72" },
] as const;

const text = (v: unknown): string => (typeof v === "string" ? v.trim() : "");
const monthOf = (d: string | Date): string =>
  new Date(d).toLocaleDateString("en-GB", { month: "short", year: "numeric" });
const sum = (list: PaymentRequest[]): number => list.reduce((total, r) => total + r.amountCents, 0);

function pick(user: unknown, keys: string[]): string {
  if (user && typeof user === "object") {
    const u = user as Record<string, unknown>;
    for (const key of keys) {
      if (text(u[key])) return text(u[key]);
    }
  }
  return "";
}

function getDisplayName(user: unknown): string {
  const direct = pick(user, ["businessName", "name", "fullName", "full_name", "displayName", "username"]);
  if (direct) return direct;
  const joined = `${pick(user, ["firstName"])} ${pick(user, ["lastName"])}`.trim();
  if (joined) return joined;
  const email = pick(user, ["email"]);
  return email ? email.split("@")[0] : "Merchant";
}

function getDetails(user: unknown, name: string): [string, string][] {
  const rows: [string, string][] = [
    ["Business name", name],
    ["Role", "Merchant"],
  ];
  const email = pick(user, ["email"]);
  if (email) rows.push(["Email", email]);
  const phone = pick(user, ["phone", "phoneNumber", "phone_number", "mobile"]);
  if (phone) rows.push(["Phone", phone]);
  return rows;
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

function MerchantView({ name, details }: { name: string; details: [string, string][] }) {
  const router = useRouter();

  const [requests, setRequests] = useState<PaymentRequest[]>([]);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    listPaymentRequests()
      .then(setRequests)
      .catch((e: Error) => setToast({ type: "error", text: e.message }));
  }, []);

  const closeForm = () => {
    setFormOpen(false);
    setForm(EMPTY_FORM);
  };

  async function onCreate() {
    const customer = form.customer.trim();
    const kes = Number(form.amount);
    const reason = form.reason.trim();

    const problem = !customer
      ? "Enter the customer's email or phone number."
      : !(kes >= 1 && kes <= MAX_REQUEST_KES)
        ? `Enter an amount between KES 1 and KES ${MAX_REQUEST_KES.toLocaleString("en-KE")}.`
        : !reason || reason.length > MAX_REASON_LENGTH
          ? `Enter a reason of up to ${MAX_REASON_LENGTH} characters.`
          : "";
    if (problem) {
      setToast({ type: "error", text: problem });
      return;
    }

    setBusy(true);
    try {
      const created = await createPaymentRequest(customer, kes, reason);
      setRequests((current) => [created, ...current]);
      closeForm();
      setToast({ type: "success", text: `Payment request sent to ${created.customerName}.` });
    } catch (e) {
      setToast({
        type: "error",
        text: e instanceof Error ? e.message : "Something went wrong. Try again.",
      });
    } finally {
      setBusy(false);
    }
  }

  const onLogout = async () => {
    await session.clear();
    router.replace(LOGIN_PATH);
  };

  const monthLabel = monthOf(new Date());
  const byStatus = (s: PaymentRequestStatus) => requests.filter((r) => r.status === s);
  const pending = byStatus("PENDING");
  const paid = byStatus("PAID");
  const history = requests.filter((r) => r.status !== "PENDING");
  const paidThisMonth = paid.filter((r) => r.paidAt && monthOf(r.paidAt) === monthLabel);

  return (
    <div className="min-h-screen bg-white font-sans text-[#2A0B14]">
      <Toast toast={toast} onClose={() => setToast(null)} />
      <div className="w-full px-2.5 sm:px-4 lg:px-5">
        <header className="flex flex-wrap items-center justify-between gap-2.5 border-b border-[#EBDDE0] py-4">
          <a href="/merchant" className="text-2xl font-extrabold tracking-tight text-[#2A0B14]">
            Pesa<span className="text-[#D92A42]">Pay</span>
          </a>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-1.5">
              <span className="text-lg font-semibold">{name}</span>
              <span className="rounded-full bg-[#FBE9EC] px-2 py-1 text-[15px] font-medium text-[#D92A42]">Merchant</span>
            </div>
            <button
              type="button"
              onClick={onLogout}
              className="rounded-full border border-[#EBDDE0] px-4 py-2 text-base font-semibold text-[#2A0B14] hover:bg-[#FBF6F7] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D92A42]"
            >
              Log out
            </button>
          </div>
        </header>

        <main className="pb-10 pt-6">
          <h1 className="text-3xl font-extrabold tracking-tight">Dashboard</h1>

          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard label="Received this month" value={formatKes(sum(paidThisMonth))} hint={`${monthLabel} so far`} />
            <StatCard label="Payments received" value={String(paid.length)} hint="Paid requests" />
            <StatCard label="Awaiting payment" value={String(pending.length)} hint={`${formatKes(sum(pending))} outstanding`} />
            <StatCard label="Rejected or expired" value={String(byStatus("FAILED").length)} hint="Did not get paid" />
          </div>

          <div className="mt-8 rounded-[2.5rem] bg-gradient-to-br from-[#D3213C] via-[#B31C35] to-[#7F1228] p-5 text-white sm:p-8">
            <p className="text-lg font-medium text-white/85">Merchant balance</p>
            <p className="mt-2 break-words text-4xl font-extrabold tracking-tight sm:text-6xl">KES 0.00</p>

            {!formOpen ? (
              <button
                type="button"
                onClick={() => setFormOpen(true)}
                className="mt-5 rounded-full bg-white px-5 py-2.5 text-lg font-semibold text-[#D92A42] hover:bg-white/90 focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                New payment request
              </button>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void onCreate();
                }}
                className="mt-5 flex flex-wrap items-center gap-2.5"
              >
                {FIELDS.map((f) => (
                  <input
                    key={f.key}
                    aria-label={f.placeholder}
                    placeholder={f.placeholder}
                    type={f.type}
                    step={f.type === "number" ? "0.01" : undefined}
                    value={form[f.key]}
                    onChange={(e) => setForm({ ...form, [f.key]: e.target.value })}
                    className={`${f.width} rounded-full bg-white px-4 py-2.5 text-lg text-[#2A0B14] focus:outline-none focus-visible:ring-2 focus-visible:ring-white`}
                  />
                ))}
                <button
                  type="submit"
                  disabled={busy}
                  className="rounded-full bg-white px-5 py-2.5 text-lg font-semibold text-[#D92A42] disabled:opacity-60"
                >
                  {busy ? "Sending..." : "Send request"}
                </button>
                <button
                  type="button"
                  onClick={closeForm}
                  className="rounded-full border border-white/60 px-5 py-2.5 text-lg font-semibold text-white"
                >
                  Cancel
                </button>
              </form>
            )}
          </div>

          <h2 className="mt-8 text-2xl font-extrabold tracking-tight">Account details</h2>
          <dl className="mt-4 divide-y divide-[#F1E6E8] rounded-[2rem] border border-[#EBDDE0]">
            {details.map(([label, value]) => (
              <div key={label} className="flex flex-wrap justify-between gap-2.5 px-4 py-3">
                <dt className="text-[15px] text-[#6B5A5F]">{label}</dt>
                <dd className="break-all text-[15px] font-semibold">{value}</dd>
              </div>
            ))}
          </dl>

          <h2 className="mt-8 text-2xl font-extrabold tracking-tight">Awaiting payment</h2>
          <RequestList
            requests={pending}
            viewer="merchant"
            emptyTitle="No requests awaiting payment"
            emptyMessage="Requests you send will show up here until the customer responds."
          />

          <h2 className="mt-8 text-2xl font-extrabold tracking-tight">Transaction history</h2>
          <RequestList
            requests={history}
            viewer="merchant"
            emptyTitle="No transactions yet"
            emptyMessage="Payments from your customers will appear here once they pay your requests."
          />
        </main>
      </div>
    </div>
  );
}

export default function MerchantPage() {
  return (
    <Protected role="merchant">
      {(user) => {
        const name = getDisplayName(user);
        return <MerchantView name={name} details={getDetails(user, name)} />;
      }}
    </Protected>
  );
}