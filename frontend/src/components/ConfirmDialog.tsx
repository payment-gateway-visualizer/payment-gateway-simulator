"use client";

import { useEffect, useRef } from "react";

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  children: React.ReactNode;
  confirmLabel: string;
  cancelLabel?: string;
  danger?: boolean;
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export default function ConfirmDialog({
  open,
  title,
  children,
  confirmLabel,
  cancelLabel = "Go back",
  danger = false,
  busy = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby="confirm-title"
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) onCancel();
      }}
      className="m-auto w-[calc(100%-2rem)] max-w-md rounded-[2rem] border border-[#EBDDE0] bg-white p-6 text-[#2A0B14] shadow-xl backdrop:bg-black/40"
    >
      <h2 id="confirm-title" className="text-2xl font-extrabold tracking-tight">
        {title}
      </h2>
      <div className="mt-3 text-base text-[#5E4B51]">{children}</div>

      <div className="mt-6 flex flex-wrap justify-end gap-2.5">
        <button
          type="button"
          onClick={onCancel}
          disabled={busy}
          className="rounded-full border border-[#EBDDE0] px-5 py-2.5 text-base font-semibold text-[#2A0B14] hover:bg-[#FBF6F7] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D92A42] disabled:opacity-60"
        >
          {cancelLabel}
        </button>
        <button
          type="button"
          onClick={onConfirm}
          disabled={busy}
          className={`rounded-full px-5 py-2.5 text-base font-semibold text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D92A42] disabled:opacity-60 ${
            danger ? "bg-[#B31C35] hover:bg-[#7F1228]" : "bg-[#D92A42] hover:bg-[#B31C35]"
          }`}
        >
          {busy ? "Please wait..." : confirmLabel}
        </button>
      </div>
    </dialog>
  );
}