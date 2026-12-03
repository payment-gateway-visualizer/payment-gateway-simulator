"use client";

import { useEffect, useState } from "react";
import Protected from "@/components/Protected";
import MerchantShell, { getDisplayName } from "@/components/MerchantShell";
import { PaymentHistoryList, allRequests } from "@/components/PaymentHistory";
import Toast, { type ToastMessage } from "@/components/Toast";
import { listPaymentRequests, type PaymentRequest } from "@/lib/payments";

function PaymentsView({ name }: { name: string }) {
  const [requests, setRequests] = useState<PaymentRequest[]>([]);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  useEffect(() => {
    listPaymentRequests()
      .then(setRequests)
      .catch((e: Error) => setToast({ type: "error", text: e.message }));
  }, []);

  return (
    <MerchantShell name={name} active="payments" title="Payments">
      <Toast toast={toast} onClose={() => setToast(null)} />
      <PaymentHistoryList
        items={allRequests(requests)}
        showCustomer
        showReason
        emptyTitle="No payments yet"
        emptyMessage="Requests you send, and whether they were paid, will appear here."
      />
    </MerchantShell>
  );
}

export default function PaymentsPage() {
  return (
    <Protected role="merchant">{(user) => <PaymentsView name={getDisplayName(user)} />}</Protected>
  );
}