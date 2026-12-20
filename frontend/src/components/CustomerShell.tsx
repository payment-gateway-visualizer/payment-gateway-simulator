"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { session } from "@/lib/api";
import { listPaymentRequests } from "@/lib/payments";
import NotificationBell from "@/components/NotificationBell";

const TABS = [
  { key: "dashboard", label: "Dashboard", href: "/customer" },
  { key: "pending", label: "Pending payments", href: "/customer/pending" },
  { key: "transactions", label: "Transaction history", href: "/customer/transactions" },
] as const;

export type CustomerTab = (typeof TABS)[number]["key"];

const text = (v: unknown): string => (typeof v === "string" ? v.trim() : "");

function pick(user: unknown, keys: string[]): string {
  if (user && typeof user === "object") {
    const u = user as Record<string, unknown>;
    for (const key of keys) {
      if (text(u[key])) return text(u[key]);
    }
  }
  return "";
}

export function getDisplayName(user: unknown): string {
  const direct = pick(user, ["name", "fullName", "full_name", "displayName", "username"]);
  if (direct) return direct;
  const joined = `${pick(user, ["firstName"])} ${pick(user, ["lastName"])}`.trim();
  if (joined) return joined;
  const email = pick(user, ["email"]);
  return email ? email.split("@")[0] : "Customer";
}

export default function CustomerShell({
  name,
  active,
  title,
  pendingCount,
  children,
}: {
  name: string;
  active: CustomerTab;
  title: string;
  // Pages that already know the count pass it in. Otherwise the shell asks for it.
  pendingCount?: number;
  children: React.ReactNode;
}) {
  const [fetched, setFetched] = useState(0);

  useEffect(() => {
    if (pendingCount !== undefined) return;
    let current = true;

    listPaymentRequests("PENDING")
      .then((list) => {
        if (current) setFetched(list.length);
      })
      .catch(() => {
        // The badge is optional. The page itself shows any real error.
      });

    return () => {
      current = false;
    };
  }, [pendingCount]);

  const count = pendingCount ?? fetched;

  const onLogout = () => {
    session.signOut();
  };

  return (
    <div className="min-h-screen bg-white font-sans text-[#2A0B14]">
      <div className="w-full px-2.5 sm:px-4 lg:px-5">
        <header className="flex flex-wrap items-center justify-between gap-2.5 border-b border-[#EBDDE0] py-4">
          <Link href="/customer" className="text-2xl font-extrabold tracking-tight text-[#2A0B14]">
            Pesa<span className="text-[#D92A42]">Pay</span>
          </Link>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-1.5">
              <span className="text-lg font-semibold">{name}</span>
              <span className="rounded-full bg-[#FBE9EC] px-2 py-1 text-[15px] font-medium text-[#D92A42]">
                Customer
              </span>
            </div>
            <NotificationBell viewer="CUSTOMER" />
            <button
              type="button"
              onClick={onLogout}
              className="rounded-full border border-[#EBDDE0] px-4 py-2 text-base font-semibold text-[#2A0B14] hover:bg-[#FBF6F7] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D92A42]"
            >
              Log out
            </button>
          </div>
        </header>

        <nav className="flex flex-wrap gap-2 border-b border-[#EBDDE0] py-3" aria-label="Customer pages">
          {TABS.map((tab) => (
            <Link
              key={tab.key}
              href={tab.href}
              aria-current={tab.key === active ? "page" : undefined}
              className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-base font-semibold focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D92A42] ${tab.key === active
                  ? "bg-[#FBE9EC] text-[#D92A42]"
                  : "text-[#5E4B51] hover:bg-[#FBF6F7]"
                }`}
            >
              {tab.label}
              {tab.key === "pending" && count > 0 && (
                <>
                  <span
                    aria-hidden="true"
                    className="inline-flex min-w-[1.5rem] items-center justify-center rounded-full bg-[#D92A42] px-1.5 py-0.5 text-[13px] font-bold leading-none text-white"
                  >
                    {count > 99 ? "99+" : count}
                  </span>
                  <span className="sr-only">, {count} waiting</span>
                </>
              )}
            </Link>
          ))}
        </nav>

        <main className="pb-10 pt-6">
          <h1 className="text-3xl font-extrabold tracking-tight">{title}</h1>
          {children}
        </main>
      </div>
    </div>
  );
}