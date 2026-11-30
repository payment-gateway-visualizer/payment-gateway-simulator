import {
  formatKes,
  type PaymentRequest,
  type PaymentRequestStatus,
} from "@/lib/payments";

const STATUS_PILL: Record<PaymentRequestStatus, { label: string; className: string }> = {
  PENDING: { label: "Awaiting payment", className: "bg-[#FFF4DB] text-[#8A5A00]" },
  PAID: { label: "Paid", className: "bg-[#E3F5EA] text-[#1B6B3A]" },
  FAILED: { label: "Rejected", className: "bg-[#FBE9EC] text-[#D92A42]" },
};

type Viewer = "merchant" | "customer";

function RequestRow({ request, viewer }: { request: PaymentRequest; viewer: Viewer }) {
  const otherPerson = viewer === "merchant" ? request.customerName : request.merchantName;
  const pill = STATUS_PILL[request.status];
  const date = new Date(request.createdAt).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

  return (
    <li className="flex flex-wrap items-center justify-between gap-2.5 px-4 py-3">
      <div className="min-w-0">
        <p className="text-lg font-semibold">{otherPerson}</p>
        <p className="break-words text-[15px] text-[#6B5A5F]">{request.reason}</p>
        <p className="text-[13px] text-[#6B5A5F]">{date}</p>
      </div>
      <div className="flex items-center gap-2.5">
        <span className="text-lg font-extrabold">{formatKes(request.amountCents)}</span>
        <span className={`rounded-full px-2 py-1 text-[15px] font-medium ${pill.className}`}>
          {pill.label}
        </span>
      </div>
    </li>
  );
}

// A list of rows, or an empty message when there are none.
export function RequestList(props: {
  requests: PaymentRequest[];
  viewer: Viewer;
  emptyTitle: string;
  emptyMessage: string;
}) {
  if (props.requests.length === 0) {
    return (
      <div className="mt-4 rounded-[2rem] border border-dashed border-[#EBDDE0] px-4 py-10 text-center">
        <p className="text-lg font-semibold">{props.emptyTitle}</p>
        <p className="mt-1.5 text-base text-[#6B5A5F]">{props.emptyMessage}</p>
      </div>
    );
  }
  return (
    <ul className="mt-4 divide-y divide-[#F1E6E8] rounded-[2rem] border border-[#EBDDE0]">
      {props.requests.map((r) => (
        <RequestRow key={r.id} request={r} viewer={props.viewer} />
      ))}
    </ul>
  );
}