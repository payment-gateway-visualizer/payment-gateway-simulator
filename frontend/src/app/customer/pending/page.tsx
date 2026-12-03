"use client";

import { useEffect, useState } from "react";
import Protected from "@/components/Protected";
import CustomerShell, { getDisplayName } from "@/components/CustomerShell";
import { RequestList } from "@/components/RequestRow";
import Toast, { type ToastMessage } from "@/components/Toast";
import {
  acceptPaymentRequest,
  declinePaymentRequest,
  listPaymentRequests,
  type PaymentRequest,
} from "@/lib/payments";

function PendingView({ name }: { name: string }) {
  const [pending, setPending] = useState<PaymentRequest[]>([]);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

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

  async function decide(id: string, action: "accept" | "decline") {
    setBusyId(id);
    try {
      if (action === "accept") await acceptPaymentRequest(id);
      else await declinePaymentRequest(id);
      setPending((list) => list.filter((r) => r.id !== id));
      setToast({
        type: "success",
        text: action === "accept" ? "Payment sent." : "Request declined.",
      });
    } catch (e) {
      showError(e);
      void reload();
    } finally {
      setBusyId(null);
    }
  }

  return (
    <CustomerShell name={name} active="pending" title="Pending payments">
      <Toast toast={toast} onClose={() => setToast(null)} />
      <RequestList
        requests={pending}
        viewer="customer"
        busyId={busyId}
        onAccept={(id) => void decide(id, "accept")}
        onDecline={(id) => void decide(id, "decline")}
        emptyTitle="No pending payments"
        emptyMessage="When a merchant sends you a payment request, it will show up here."
      />
    </CustomerShell>
  );
}

export default function PendingPage() {
  return (
    <Protected role="customer">{(user) => <PendingView name={getDisplayName(user)} />}</Protected>
  );
}