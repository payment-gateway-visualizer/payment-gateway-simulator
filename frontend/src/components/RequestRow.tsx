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

interface RowActions {
  busyId?: string | null;
  onAccept?: (id: string) => void;
  onDecline?: (id: string) => void;
}

function RequestRow({
  request,
  viewer,
  busyId,
  onAccept,
  onDecline,
}: { request: PaymentRequest; viewer: Viewer } & RowActions) {
  const otherPerson = viewer === "merchant" ? request.customerName : request.merchantName;
  const pill = STATUS_PILL[request.status];
  const date = new Date(request.createdAt).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

  const canAct =
    viewer === "customer" && request.status === "PENDING" && !!onAccept && !!onDecline;
  const working = busyId === request.id;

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

      {canAct && (
        <div className="flex w-full justify-end gap-2.5">
          <button
            type="button"
            onClick={() => onDecline?.(request.id)}
            disabled={!!busyId}
            className="rounded-full border border-[#EBDDE0] px-4 py-2 text-base font-semibold text-[#2A0B14] hover:bg-[#FBF6F7] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D92A42] disabled:opacity-60"
          >
            Decline
          </button>
          <button
            type="button"
            onClick={() => onAccept?.(request.id)}
            disabled={!!busyId}
            className="rounded-full bg-[#D92A42] px-4 py-2 text-base font-semibold text-white hover:bg-[#B31C35] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D92A42] disabled:opacity-60"
          >
            {working ? "Processing..." : "Accept"}
          </button>
        </div>
      )}
    </li>
  );
}

// A list of rows, or an empty message when there are none.
export function RequestList(
  props: {
    requests: PaymentRequest[];
    viewer: Viewer;
    emptyTitle: string;
    emptyMessage: string;
  } & RowActions
) {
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
        <RequestRow
          key={r.id}
          request={r}
          viewer={props.viewer}
          busyId={props.busyId}
          onAccept={props.onAccept}
          onDecline={props.onDecline}
        />
      ))}
    </ul>
  );
}