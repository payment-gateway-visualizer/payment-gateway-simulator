"use client";

import { useState } from "react";
import Link from "next/link";
import Protected from "@/components/Protected";
import MerchantShell, { getDisplayName } from "@/components/MerchantShell";
import CustomerPicker from "@/components/CustomerPicker";
import Toast, { type ToastMessage } from "@/components/Toast";
import { createPaymentRequest } from "@/lib/payments";

const MAX_REQUEST_KES = 150000;
const MAX_REASON_LENGTH = 140;
const EMPTY_FORM = { customer: "", amount: "", reason: "" };

const FIELDS = [
  { key: "customer", label: "Customer email or phone", type: "text" },
  { key: "amount", label: "Amount (KES)", type: "number" },
  { key: "reason", label: "Reason", type: "text" },
] as const;

function CreateView({ name }: { name: string }) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [busy, setBusy] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);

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
      setForm(EMPTY_FORM);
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

  return (
    <MerchantShell name={name} active="create" title="Create payment request">
      <Toast toast={toast} onClose={() => setToast(null)} />

      <form
        onSubmit={(e) => {
          e.preventDefault();
          void onCreate();
        }}
        className="mt-6 max-w-xl space-y-4 rounded-[2rem] border border-[#EBDDE0] p-5 sm:p-8"
      >
        {FIELDS.map((f) => (
          <div key={f.key}>
            <label htmlFor={`req-${f.key}`} className="block text-[15px] font-semibold">
              {f.label}
            </label>
            <div className="mt-1.5 flex flex-wrap gap-2.5">
              <input
                id={`req-${f.key}`}
                type={f.type}
                step={f.type === "number" ? "0.01" : undefined}
                value={form[f.key]}
                onChange={(e) => setForm({ ...form, [f.key]: e.target.value })}
                className="min-w-[12rem] flex-1 rounded-full border border-[#EBDDE0] bg-white px-4 py-2.5 text-lg text-[#2A0B14] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D92A42]"
              />
              {f.key === "customer" && (
                <button
                  type="button"
                  onClick={() => setPickerOpen(true)}
                  className="rounded-full border border-[#EBDDE0] px-4 py-2.5 text-base font-semibold text-[#D92A42] hover:bg-[#FBF6F7] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D92A42]"
                >
                  Choose from customers
                </button>
              )}
            </div>
          </div>
        ))}

        <div className="flex flex-wrap items-center gap-2.5 pt-2">
          <button
            type="submit"
            disabled={busy}
            className="rounded-full bg-[#D92A42] px-5 py-2.5 text-lg font-semibold text-white hover:bg-[#B31C35] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D92A42] disabled:opacity-60"
          >
            {busy ? "Sending..." : "Send request"}
          </button>
          <Link href="/merchant/payments" className="text-base font-semibold text-[#D92A42] hover:underline">
            View payments
          </Link>
        </div>
      </form>

      {pickerOpen && (
        <CustomerPicker
          onPick={(email) => {
            setForm((current) => ({ ...current, customer: email }));
            setPickerOpen(false);
          }}
          onClose={() => setPickerOpen(false)}
          onError={(message) => {
            setPickerOpen(false);
            setToast({ type: "error", text: message });
          }}
        />
      )}
    </MerchantShell>
  );
}

export default function CreatePage() {
  return (
    <Protected role="merchant">{(user) => <CreateView name={getDisplayName(user)} />}</Protected>
  );
}