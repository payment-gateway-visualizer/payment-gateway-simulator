"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import ConfirmDialog from "@/components/ConfirmDialog";
import { SESSION_EXPIRED_EVENT, session } from "@/lib/api";

const LOGIN_PATH = "/login";
const WARN_BEFORE_MS = 5 * 60 * 1000;

const clock = (ms: number): string => {
  const total = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
};

export default function SessionGuard({ endsAt }: { endsAt?: number }) {
  const router = useRouter();
  const [now, setNow] = useState(() => Date.now());
  const [dismissed, setDismissed] = useState(false);
  const [leaving, setLeaving] = useState(false);

  const leave = useCallback(
    async (message?: string) => {
      setLeaving(true);
      if (message) sessionStorage.setItem("pp_flash", message);
      await session.clear();
      router.replace(LOGIN_PATH);
    },
    [router]
  );

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    const onExpired = () => void leave("Your session ended. Please sign in again.");
    window.addEventListener(SESSION_EXPIRED_EVENT, onExpired);

    return () => {
      clearInterval(timer);
      window.removeEventListener(SESSION_EXPIRED_EVENT, onExpired);
    };
  }, [leave]);

  const left = endsAt === undefined ? Infinity : endsAt - now;

  useEffect(() => {
    if (left <= 0 && !leaving) void leave("Your session ended. Please sign in again.");
  }, [left, leaving, leave]);

  const open = left > 0 && left <= WARN_BEFORE_MS && !dismissed && !leaving;

  return (
    <ConfirmDialog
      open={open}
      title="Your session is about to end"
      confirmLabel="Log out now"
      cancelLabel="Keep working"
      busy={leaving}
      onConfirm={() => void leave()}
      onCancel={() => setDismissed(true)}
    >
      <p>
        For your security you can only stay signed in for a limited time. Your session ends in{" "}
        <span className="font-semibold text-[#2A0B14]">{Number.isFinite(left) ? clock(left) : ""}</span>.
      </p>
      <p className="mt-2">
        When it ends you will be signed out and need to log in again. Finish what you're doing, or log
        out now to leave safely.
      </p>
    </ConfirmDialog>
  );
}