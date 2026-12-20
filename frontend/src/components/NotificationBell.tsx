"use client";

import { useEffect, useRef, useState } from "react";
import Avatar from "@/components/Avatar";
import {
    listNotifications,
    markAllNotificationsRead,
    markNotificationRead,
    type NotificationList,
} from "@/lib/notifications";
import { listPaymentRequests } from "@/lib/payments";

const REFRESH_MS = 30_000;

const formatWhen = (iso: string): string =>
    new Date(iso).toLocaleString("en-KE", { dateStyle: "medium", timeStyle: "short" });

// viewer says whose bell this is, so we know which name to show:
// a merchant wants to see the customer, a customer wants to see the merchant.
export default function NotificationBell({ viewer }: { viewer: "MERCHANT" | "CUSTOMER" }) {
    const boxRef = useRef<HTMLDivElement>(null);
    const [data, setData] = useState<NotificationList | null>(null);
    const [open, setOpen] = useState(false);
    // payment request id -> the other person's name
    const [people, setPeople] = useState<Map<string, string>>(new Map());

    const refresh = () =>
        listNotifications()
            .then(setData)
            .catch(() => {
                // A failed refresh just keeps the old list; the next one will try again.
            });

    // Load once, then every 30 seconds.
    useEffect(() => {
        let current = true;
        const load = () =>
            listNotifications()
                .then((result) => {
                    if (current) setData(result);
                })
                .catch(() => { });
        load();
        const timer = setInterval(load, REFRESH_MS);
        return () => {
            current = false;
            clearInterval(timer);
        };
    }, []);

    // Close when clicking outside the bell, or pressing Escape.
    useEffect(() => {
        if (!open) return;
        const onClick = (e: MouseEvent) => {
            if (boxRef.current && !boxRef.current.contains(e.target as Node)) setOpen(false);
        };
        const onKey = (e: KeyboardEvent) => {
            if (e.key === "Escape") setOpen(false);
        };
        document.addEventListener("mousedown", onClick);
        document.addEventListener("keydown", onKey);
        return () => {
            document.removeEventListener("mousedown", onClick);
            document.removeEventListener("keydown", onKey);
        };
    }, [open]);

    const toggle = () => {
        const opening = !open;
        setOpen(opening);
        if (!opening) return;
        refresh();
        // Look up the names once per opening, from the payment list the app already has.
        listPaymentRequests()
            .then((list) =>
                setPeople(
                    new Map(list.map((r) => [r.id, viewer === "MERCHANT" ? r.customerName : r.merchantName]))
                )
            )
            .catch(() => { });
    };

    const onItemClick = (id: string, read: boolean) => {
        if (read) return;
        markNotificationRead(id)
            .then(refresh)
            .catch(() => { });
    };

    const onMarkAll = () => {
        markAllNotificationsRead()
            .then(refresh)
            .catch(() => { });
    };

    const unread = data?.unreadCount ?? 0;
    const items = data?.items ?? [];

    return (
        <div ref={boxRef} className="relative">
                  <button
        type="button"
        onClick={toggle}
        aria-label={`Notifications, ${unread} unread`}
        aria-expanded={open}
        className={`relative rounded-full border p-2 hover:bg-[#FBF6F7] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D92A42] ${
          unread > 0 ? "border-[#D92A42] text-[#D92A42]" : "border-[#EBDDE0] text-[#2A0B14]"
        }`}
      >
        <svg
          viewBox="0 0 24 24"
          className="h-6 w-6"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
          <path d="M13.7 21a2 2 0 0 1-3.4 0" />
        </svg>
        {unread > 0 && (
          <>
            <span
              aria-hidden="true"
              className="absolute -right-1 -top-1 h-5 w-5 rounded-full bg-[#D92A42] opacity-60 motion-safe:animate-ping"
            />
            <span className="absolute -right-1 -top-1 min-w-5 rounded-full bg-[#D92A42] px-1.5 text-center text-[12px] font-bold leading-5 text-white">
              {unread > 99 ? "99+" : unread}
            </span>
          </>
        )}
      </button>

            {open && (
                <div className="absolute right-0 z-20 mt-2 w-80 max-w-[calc(100vw-1.5rem)] overflow-hidden rounded-2xl border border-[#EBDDE0] bg-white shadow-xl">
                    <div className="flex items-center justify-between bg-gradient-to-br from-[#D3213C] via-[#B31C35] to-[#7F1228] px-4 py-2.5 text-white">
                        <h2 className="text-base font-extrabold">Messages</h2>
                        <button
                            type="button"
                            onClick={onMarkAll}
                            disabled={unread === 0}
                            className="text-[14px] font-semibold text-white hover:underline disabled:cursor-not-allowed disabled:text-white/50 disabled:no-underline"
                        >
                            Mark all read
                        </button>
                    </div>

                    {items.length === 0 ? (
                        <p className="px-4 py-8 text-center text-base text-[#6B5A5F]">No messages yet.</p>
                    ) : (
                        <ul className="max-h-96 divide-y divide-[#F1E6E8] overflow-y-auto">
                            {items.map((n) => (
                                <li key={n.id}>
                                    <button
                                        type="button"
                                        onClick={() => onItemClick(n.id, n.read)}
                                        className={`flex w-full items-start gap-3 px-4 py-3 text-left hover:bg-[#FBF6F7] focus:outline-none focus-visible:bg-[#FBF6F7] ${n.read ? "" : "bg-[#FDF3F5]"
                                            }`}
                                    >
                                        <Avatar
                                            name={n.type === "PAYMENT_SETTLED" ? "Pesa Pay" : (people.get(n.requestId) ?? "?")}
                                        />
                                        <span className="min-w-0 flex-1">
                                            <span className={`block text-[15px] leading-snug ${n.read ? "" : "font-semibold"}`}>
                                                {n.message}
                                            </span>
                                            <span className="mt-0.5 block text-[13px] text-[#6B5A5F]">{formatWhen(n.createdAt)}</span>
                                        </span>
                                        {!n.read && (
                                            <span aria-hidden="true" className="mt-2 h-2.5 w-2.5 shrink-0 rounded-full bg-[#D92A42]" />
                                        )}
                                    </button>
                                </li>
                            ))}
                        </ul>
                    )}
                </div>
            )}
        </div>
    );
}