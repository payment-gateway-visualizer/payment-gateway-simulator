"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import ConfirmDialog from "@/components/ConfirmDialog";
import { SESSION_EXPIRED_EVENT, session } from "@/lib/api";

const WARN_BEFORE_MS = 5 * 60 * 1000;
const ENDED_MESSAGE = "Your session ended. Please sign in again.";

const clock = (ms: number): string => {
  const total = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
};

export default function SessionGuard({ endsAt }: { endsAt?: number }) {
  const [now, setNow] = useState(() => Date.now());
  const [dismissed, setDismissed] = useState(false);
  const [leaving, setLeaving] = useState(false);

  // A ref, not state, so the sign-out runs only once even if several triggers fire.
  const signingOut = useRef(false);

  const leave = useCallback((message?: string) => {
    if (signingOut.current) return;
    signingOut.current = true;
    if (message) sessionStorage.setItem("pp_flash", message);
    session.signOut();
  }, []);

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    const onExpired = () => leave(ENDED_MESSAGE);
    window.addEventListener(SESSION_EXPIRED_EVENT, onExpired);

    return () => {
      clearInterval(timer);
      window.removeEventListener(SESSION_EXPIRED_EVENT, onExpired);
    };
  }, [leave]);

  const left = endsAt === undefined ? Infinity : endsAt - now;

  useEffect(() => {
    if (left <= 0) leave(ENDED_MESSAGE);
  }, [left, leave]);

  const open = left > 0 && left <= WARN_BEFORE_MS && !dismissed && !leaving;

  return (
    <ConfirmDialog
      open={open}
      title="Your session is about to end"
      confirmLabel="Log out now"
      cancelLabel="Keep working"
      busy={leaving}
      onConfirm={() => {
        setLeaving(true);
        leave();
      }}
      onCancel={() => setDismissed(true)}
    >
      <p>
        For your security you can only stay signed in for a limited time. Your session ends in{" "}
        <span className="font-semibold text-[#2A0B14]">{Number.isFinite(left) ? clock(left) : ""}</span>.
      </p>
      <p className="mt-2">
        When it ends you will be signed out and need to log in again. Finish what you’re doing, or log
        out now to leave safely.
      </p>
    </ConfirmDialog>
  );
}