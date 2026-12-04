"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { session } from "@/lib/api";

const LOGIN_PATH = "/login";

const TABS = [
  { key: "dashboard", label: "Dashboard", href: "/merchant" },
  { key: "create", label: "Create payment request", href: "/merchant/create" },
  { key: "payments", label: "Payments", href: "/merchant/payments" },
] as const;

export type MerchantTab = (typeof TABS)[number]["key"];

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
  const direct = pick(user, ["businessName", "name", "fullName", "full_name", "displayName", "username"]);
  if (direct) return direct;
  const joined = `${pick(user, ["firstName"])} ${pick(user, ["lastName"])}`.trim();
  if (joined) return joined;
  const email = pick(user, ["email"]);
  return email ? email.split("@")[0] : "Merchant";
}

export function getDetails(user: unknown, name: string): [string, string][] {
  const rows: [string, string][] = [
    ["Business name", name],
    ["Role", "Merchant"],
  ];
  const email = pick(user, ["email"]);
  if (email) rows.push(["Email", email]);
  const phone = pick(user, ["phone", "phoneNumber", "phone_number", "mobile"]);
  if (phone) rows.push(["Phone", phone]);
  return rows;
}

export default function MerchantShell({
  name,
  active,
  title,
  children,
}: {
  name: string;
  active: MerchantTab;
  title: string;
  children: React.ReactNode;
}) {
  const router = useRouter();

  const onLogout = async () => {
    await session.clear();
    router.replace(LOGIN_PATH);
  };

  return (
    <div className="min-h-screen bg-white font-sans text-[#2A0B14]">
      <div className="w-full px-2.5 sm:px-4 lg:px-5">
        <header className="flex flex-wrap items-center justify-between gap-2.5 border-b border-[#EBDDE0] py-4">
          <Link href="/merchant" className="text-2xl font-extrabold tracking-tight text-[#2A0B14]">
            Pesa<span className="text-[#D92A42]">Pay</span>
          </Link>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-1.5">
              <span className="text-lg font-semibold">{name}</span>
              <span className="rounded-full bg-[#FBE9EC] px-2 py-1 text-[15px] font-medium text-[#D92A42]">
                Merchant
              </span>
            </div>
            <button
              type="button"
              onClick={onLogout}
              className="rounded-full border border-[#EBDDE0] px-4 py-2 text-base font-semibold text-[#2A0B14] hover:bg-[#FBF6F7] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D92A42]"
            >
              Log out
            </button>
          </div>
        </header>

        <nav className="flex flex-wrap gap-2 border-b border-[#EBDDE0] py-3" aria-label="Merchant pages">
          {TABS.map((tab) => (
            <Link
              key={tab.key}
              href={tab.href}
              aria-current={tab.key === active ? "page" : undefined}
              className={`rounded-full px-4 py-2 text-base font-semibold focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D92A42] ${
                tab.key === active
                  ? "bg-[#FBE9EC] text-[#D92A42]"
                  : "text-[#5E4B51] hover:bg-[#FBF6F7]"
              }`}
            >
              {tab.label}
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