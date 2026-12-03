"use client";

import { useEffect, useState } from "react";
import Protected from "@/components/Protected";
import CustomerShell, { getDisplayName } from "@/components/CustomerShell";
import { PaymentHistoryList, settledRequests } from "@/components/PaymentHistory";
import Toast, { type ToastMessage } from "@/components/Toast";
import { listPaymentRequests, type PaymentRequest } from "@/lib/payments";

function TransactionsView({ name }: { name: string }) {
  const [requests, setRequests] = useState<PaymentRequest[]>([]);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  useEffect(() => {
    listPaymentRequests()
      .then(setRequests)
      .catch((e: Error) => setToast({ type: "error", text: e.message }));
  }, []);

  return (
    <CustomerShell name={name} active="transactions" title="Transaction history">
      <Toast toast={toast} onClose={() => setToast(null)} />
      <PaymentHistoryList
        items={settledRequests(requests)}
        showReason
        emptyTitle="No transactions yet"
        emptyMessage="Your paid and rejected payments will appear here."
      />
    </CustomerShell>
  );
}

export default function TransactionsPage() {
  return (
    <Protected role="customer">{(user) => <TransactionsView name={getDisplayName(user)} />}</Protected>
  );
}