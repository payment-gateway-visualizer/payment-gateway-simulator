"use client";

import { useEffect, useState } from "react";
import Protected from "@/components/Protected";
import CustomerShell, { getDisplayName } from "@/components/CustomerShell";
import ConfirmDialog from "@/components/ConfirmDialog";
import { RequestList } from "@/components/RequestRow";
import Toast, { type ToastMessage } from "@/components/Toast";
import {
  acceptPaymentRequest,
  declinePaymentRequest,
  formatKes,
  listPaymentRequests,
  type PaymentRequest,
} from "@/lib/payments";

type Action = "accept" | "decline";

function PendingView({ name }: { name: string }) {
  const [pending, setPending] = useState<PaymentRequest[]>([]);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [choice, setChoice] = useState<{ request: PaymentRequest; action: Action } | null>(null);
  const [busy, setBusy] = useState(false);

  const showError = (e: unknown) =>
    setToast({
      type: "error",
      text: e instanceof Error ? e.message : "Something went wrong. Try again.",
    });

  const reload = () =>
    listPaymentRequests("PENDING")
      .then(setPending)
      .catch(() => {});

  useEffect(() => {
    listPaymentRequests("PENDING").then(setPending).catch(showError);
  }, []);

  // Clicking Accept or Decline only opens the dialog. Nothing is sent yet.
  const ask = (id: string, action: Action) => {
    const request = pending.find((r) => r.id === id);
    if (request) setChoice({ request, action });
  };

  async function confirm() {
    if (!choice) return;
    const { request, action } = choice;

    setBusy(true);
    try {
      if (action === "accept") await acceptPaymentRequest(request.id);
      else await declinePaymentRequest(request.id);

      setPending((list) => list.filter((r) => r.id !== request.id));
      setToast({
        type: "success",
        text: action === "accept" ? "Payment sent." : "Request declined.",
      });
    } catch (e) {
      showError(e);
      void reload();
    } finally {
      setBusy(false);
      setChoice(null);
    }
  }

  const accepting = choice?.action === "accept";

  return (
    <CustomerShell name={name} active="pending" title="Pending payments" pendingCount={pending.length}>
      <Toast toast={toast} onClose={() => setToast(null)} />

      <RequestList
        requests={pending}
        viewer="customer"
        onAccept={(id) => ask(id, "accept")}
        onDecline={(id) => ask(id, "decline")}
        emptyTitle="No pending payments"
        emptyMessage="When a merchant sends you a payment request, it will show up here."
      />

      <ConfirmDialog
        open={choice !== null}
        title={accepting ? "Pay this request?" : "Decline this request?"}
        confirmLabel={accepting ? "Yes, pay now" : "Yes, decline"}
        cancelLabel="Go back"
        danger={!accepting}
        busy={busy}
        onConfirm={() => void confirm()}
        onCancel={() => setChoice(null)}
      >
        {choice && (
          <>
            <dl className="divide-y divide-[#F1E6E8] rounded-2xl border border-[#EBDDE0]">
              <div className="flex justify-between gap-3 px-3 py-2">
                <dt className="text-[15px] text-[#6B5A5F]">Merchant</dt>
                <dd className="text-[15px] font-semibold text-[#2A0B14]">{choice.request.merchantName}</dd>
              </div>
              <div className="flex justify-between gap-3 px-3 py-2">
                <dt className="text-[15px] text-[#6B5A5F]">Amount</dt>
                <dd className="text-[15px] font-semibold text-[#2A0B14]">{formatKes(choice.request.amountCents)}</dd>
              </div>
              <div className="flex justify-between gap-3 px-3 py-2">
                <dt className="text-[15px] text-[#6B5A5F]">Reason</dt>
                <dd className="break-words text-right text-[15px] font-semibold text-[#2A0B14]">
                  {choice.request.reason}
                </dd>
              </div>
            </dl>
            <p className="mt-3 text-[15px]">
              {accepting
                ? "This amount will be taken from your wallet straight away."
                : "No money will move, and the merchant will see the request as rejected."}{" "}
              You can't undo this.
            </p>
          </>
        )}
      </ConfirmDialog>
    </CustomerShell>
  );
}

export default function PendingPage() {
  return (
    <Protected role="customer">{(user) => <PendingView name={getDisplayName(user)} />}</Protected>
  );
}