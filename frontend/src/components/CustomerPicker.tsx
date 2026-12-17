"use client";

import { useEffect, useRef, useState } from "react";
import { listCustomers, type CustomerPage } from "@/lib/customers";

const AVATARS = [
  "bg-[#FBE9EC] text-[#D92A42]",
  "bg-[#E3F5EA] text-[#1B6B3A]",
  "bg-[#FFF4DB] text-[#8A5A00]",
  "bg-[#E8EEFB] text-[#2A4BA0]",
  "bg-[#F1E6FB] text-[#6B2AA0]",
  "bg-[#E0F4F7] text-[#14676F]",
] as const;

// The same name always gets the same colour.
const avatarFor = (name: string): string => {
  let sum = 0;
  for (const ch of name) sum += ch.charCodeAt(0);
  return AVATARS[sum % AVATARS.length];
};

const initialsOf = (name: string): string =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0] ?? "")
    .join("")
    .toUpperCase() || "?";

const NAV_ON = "bg-[#D92A42] text-white hover:bg-[#B31C35]";
const NAV_OFF = "cursor-not-allowed bg-[#F1E6E8] text-[#A58A8F]";
const NAV_BASE =
  "rounded-full px-4 py-1.5 text-[15px] font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D92A42]";

export default function CustomerPicker({
  onPick,
  onClose,
  onError,
}: {
  onPick: (email: string) => void;
  onClose: () => void;
  onError: (message: string) => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const errorRef = useRef(onError);
  const [page, setPage] = useState(0);
  // The page the data belongs to is stored with it, so "loading" can be worked out
  // from it instead of being set inside the effect.
  const [loaded, setLoaded] = useState<{ page: number; data: CustomerPage } | null>(null);
  // Always call the latest onError without restarting the fetch below.
  useEffect(() => {
    errorRef.current = onError;
  });

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);

    useEffect(() => {
    let current = true;

    listCustomers(page)
      .then((result) => {
        if (current) setLoaded({ page, data: result });
      })
      .catch((e: unknown) => {
        if (current) {
          errorRef.current(e instanceof Error ? e.message : "Something went wrong. Try again.");
        }
      });

    return () => {
      current = false;
    };
  }, [page]);

  const data = loaded?.data ?? null;
  const loading = loaded?.page !== page;

  const totalPages = Math.max(data?.totalPages ?? 1, 1);
  const prevOff = page <= 0 || loading;
  const nextOff = page >= totalPages - 1 || loading;

  const from = data ? data.page * data.size + 1 : 0;
  const to = data ? from + data.items.length - 1 : 0;

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="picker-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      className="m-auto max-h-[85vh] w-[calc(100%-2rem)] max-w-md overflow-hidden rounded-[2rem] border border-[#EBDDE0] bg-white p-0 text-[#2A0B14] shadow-xl backdrop:bg-black/40 open:flex open:flex-col"
    >
      <div className="flex items-start justify-between gap-3 bg-gradient-to-br from-[#D3213C] via-[#B31C35] to-[#7F1228] px-5 py-4 text-white">
        <div>
          <h2 id="picker-title" className="text-xl font-extrabold tracking-tight">
            Choose a customer
          </h2>
          <p className="text-[14px] text-white/85">
            {data ? `${data.totalItems} registered` : "Loading..."}
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="rounded-full px-2.5 py-1 text-xl leading-none text-white/90 hover:bg-white/15 focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
        >
          ×
        </button>
      </div>

      <div className="max-h-72 min-h-0 flex-1 overflow-y-auto" aria-busy={loading}>
        {data === null ? (
          <ul className="divide-y divide-[#F1E6E8]">
            <li className="sr-only">Loading customers...</li>
            {[0, 1, 2, 3].map((i) => (
              <li key={i} className="flex animate-pulse items-center gap-3 px-4 py-3">
                <span className="h-9 w-9 rounded-full bg-[#F1E6E8]" />
                <span className="flex-1 space-y-2">
                  <span className="block h-3 w-1/2 rounded bg-[#F1E6E8]" />
                  <span className="block h-3 w-3/4 rounded bg-[#F1E6E8]" />
                </span>
              </li>
            ))}
          </ul>
        ) : data.items.length === 0 ? (
          <div className="px-4 py-10 text-center">
            <p className="text-lg font-semibold">No customers yet</p>
            <p className="mt-1.5 text-base text-[#6B5A5F]">Customers who register will appear here.</p>
          </div>
        ) : (
          <ul className={`divide-y divide-[#F1E6E8] ${loading ? "opacity-60" : ""}`}>
            {data.items.map((c) => (
              <li key={c.id}>
                <button
                  type="button"
                  onClick={() => onPick(c.email)}
                  disabled={loading}
                  className="flex w-full items-center gap-3 border-l-4 border-transparent px-4 py-2 text-left transition hover:border-[#D92A42] hover:bg-[#FBF6F7] focus:outline-none focus-visible:border-[#D92A42] focus-visible:bg-[#FBF6F7] disabled:cursor-wait"
                >
                  <span
                    aria-hidden="true"
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-bold ${avatarFor(c.name)}`}
                  >
                    {initialsOf(c.name)}
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-base font-semibold leading-tight">{c.name}</span>
                    <span className="block truncate text-[13px] text-[#6B5A5F]">{c.email}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="border-t border-[#EBDDE0] bg-[#FBF6F7] px-4 py-3">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setPage((p) => p - 1)}
            disabled={prevOff}
            className={`${NAV_BASE} ${prevOff ? NAV_OFF : NAV_ON}`}
          >
            Previous
          </button>
          <span
            className="rounded-full bg-[#FBE9EC] px-3 py-1 text-[14px] font-semibold text-[#D92A42]"
            aria-live="polite"
          >
            Page {page + 1} of {totalPages}
          </span>
          <button
            type="button"
            onClick={() => setPage((p) => p + 1)}
            disabled={nextOff}
            className={`${NAV_BASE} ${nextOff ? NAV_OFF : NAV_ON}`}
          >
            Next
          </button>
        </div>
        {data && data.items.length > 0 && (
          <p className="mt-2 text-center text-[13px] text-[#6B5A5F]">
            Showing {from} to {to} of {data.totalItems}
          </p>
        )}
      </div>
    </dialog>
  );
}