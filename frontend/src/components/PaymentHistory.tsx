import { formatKes, type PaymentRequest, type PaymentRequestStatus } from "@/lib/payments";

const STATUS: Record<PaymentRequestStatus, { label: string; className: string }> = {
  PENDING: { label: "Pending", className: "bg-[#FFF4DB] text-[#8A5A00]" },
  PAID: { label: "Paid", className: "bg-[#E3F5EA] text-[#1B6B3A]" },
  FAILED: { label: "Failed", className: "bg-[#FBE9EC] text-[#D92A42]" },
};

// A rejected or pending request has no payment time, so it uses the time it was created.
const happenedAt = (r: PaymentRequest) => new Date(r.paidAt ?? r.createdAt);

const newestFirst = (list: PaymentRequest[]): PaymentRequest[] =>
  [...list].sort((a, b) => happenedAt(b).getTime() - happenedAt(a).getTime());

// Everything that is no longer pending, newest first.
export const settledRequests = (requests: PaymentRequest[]): PaymentRequest[] =>
  newestFirst(requests.filter((r) => r.status !== "PENDING"));

// Every request, pending ones included, newest first.
export const allRequests = newestFirst;

const TH = "px-4 py-3 text-left text-[13px] font-medium uppercase tracking-wide text-[#5E4B51]";
const TD = "px-4 py-3 align-top text-[15px]";

export function PaymentHistoryList({
  items,
  showReason = false,
  showCustomer = false,
  emptyTitle,
  emptyMessage,
}: {
  items: PaymentRequest[];
  showReason?: boolean;
  showCustomer?: boolean;
  emptyTitle: string;
  emptyMessage: string;
}) {
  if (items.length === 0) {
    return (
      <div className="mt-4 rounded-[2rem] border border-dashed border-[#EBDDE0] px-4 py-10 text-center">
        <p className="text-lg font-semibold">{emptyTitle}</p>
        <p className="mt-1.5 text-base text-[#6B5A5F]">{emptyMessage}</p>
      </div>
    );
  }

  return (
    <div className="mt-4 overflow-x-auto rounded-[2rem] border border-[#EBDDE0]">
      <table className="w-full min-w-[34rem] border-collapse">
        <thead className="bg-[#FBF6F7]">
          <tr>
            <th scope="col" className={TH}>Date</th>
            <th scope="col" className={TH}>{showCustomer ? "Customer" : "Merchant"}</th>
            <th scope="col" className={TH}>Status</th>
            <th scope="col" className={`${TH} text-right`}>Amount</th>
            {showReason && (
              <th scope="col" className={TH}>Reason</th>
            )}
          </tr>
        </thead>
        <tbody className="divide-y divide-[#F1E6E8]">
          {items.map((r) => {
            const when = happenedAt(r);
            const status = STATUS[r.status];
            return (
              <tr key={r.id}>
                <td className={`${TD} whitespace-nowrap`}>
                  <span className="font-semibold">
                    {when.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}
                  </span>
                  <span className="block text-[13px] text-[#6B5A5F]">
                    {when.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}
                  </span>
                </td>
                <td className={`${TD} font-semibold`}>
                  {showCustomer ? r.customerName : r.merchantName}
                </td>
                <td className={TD}>
                  <span className={`rounded-full px-2 py-1 text-[15px] font-medium ${status.className}`}>
                    {status.label}
                  </span>
                </td>
                <td className={`${TD} whitespace-nowrap text-right font-extrabold`}>
                  {formatKes(r.amountCents)}
                </td>
                {showReason && (
                  <td className={`${TD} break-words text-[#6B5A5F]`}>{r.reason}</td>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}