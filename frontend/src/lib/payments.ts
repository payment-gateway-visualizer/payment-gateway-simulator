import { api, WALLET_BASE } from "@/lib/api";

const PAYMENT_REQUESTS_PATH = "/api/v1/payment-requests";

export type PaymentRequestStatus = "PENDING" | "PAID" | "FAILED";

export interface PaymentRequest {
  id: string;
  merchantName: string;
  customerName: string;
  amountCents: number;
  reason: string;
  status: PaymentRequestStatus;
  createdAt: string;
  paidAt: string | null;
}

interface PaymentRequestList {
  items: PaymentRequest[];
}

export interface Transaction {
  id: string;
  type: "TOP_UP" | "PAYMENT" | "SETTLEMENT" | "REVERSAL";
  direction: "CREDIT" | "DEBIT";
  amountCents: number;
  balanceAfterCents: number;
  description: string;
  createdAt: string;
}

interface TransactionList {
  items: Transaction[];
}

export const formatKes = (cents: number): string =>
  "KES " +
  (cents / 100).toLocaleString("en-KE", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

// Merchants get the requests they sent, customers get the ones sent to them.
export async function listPaymentRequests(
  status?: PaymentRequestStatus
): Promise<PaymentRequest[]> {
  const query = status ? `?status=${status}` : "";
  const data = await api<PaymentRequestList>(PAYMENT_REQUESTS_PATH + query, {
    base: WALLET_BASE,
  });
  return data.items;
}

// Merchant only. The amount is given in KES and sent as cents.
export function createPaymentRequest(
  customer: string,
  amountKes: number,
  reason: string
): Promise<PaymentRequest> {
  return api<PaymentRequest>(PAYMENT_REQUESTS_PATH, {
    method: "POST",
    base: WALLET_BASE,
    body: { customer, amountCents: Math.round(amountKes * 100), reason },
  });
}

// Customer only. Pays the request from the wallet.
export function acceptPaymentRequest(id: string): Promise<PaymentRequest> {
  return api<PaymentRequest>(`${PAYMENT_REQUESTS_PATH}/${id}/approve`, {
    method: "POST",
    base: WALLET_BASE,
  });
}

// Customer only. Rejects the request and moves no money.
export function declinePaymentRequest(id: string): Promise<PaymentRequest> {
  return api<PaymentRequest>(`${PAYMENT_REQUESTS_PATH}/${id}/reject`, {
    method: "POST",
    base: WALLET_BASE,
  });
}

export async function listTransactions(): Promise<Transaction[]> {
  const data = await api<TransactionList>("/api/v1/wallets/me/transactions", {
    base: WALLET_BASE,
  });
  return data.items;
}