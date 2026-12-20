"use client";

import { useEffect, useState } from "react";
import Protected from "@/components/Protected";
import MerchantShell, { getDisplayName } from "@/components/MerchantShell";
import Toast, { type ToastMessage } from "@/components/Toast";
import { getCallbackEndpoint, saveCallbackEndpoint } from "@/lib/callbacks";


const MAX_URL_LENGTH = 500;

const whenOf = (iso: string): string =>
  new Date(iso).toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });

function CallbacksView({ name }: { name: string }) {
  const [url, setUrl] = useState("");
  const [updatedAt, setUpdatedAt] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [secret, setSecret] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const showError = (e: unknown) =>
    setToast({
      type: "error",
      text: e instanceof Error ? e.message : "Something went wrong. Try again.",
    });

  // When the page opens, ask for the address saved earlier. If there is none,
  // the form simply stays empty.
  useEffect(() => {
    getCallbackEndpoint()
      .then((endpoint) => {
        if (endpoint) {
          setUrl(endpoint.url);
          setUpdatedAt(endpoint.updatedAt);
        }
      })
      .catch(showError)
      .finally(() => setLoaded(true));
  }, []);

  async function onSave() {
    const value = url.trim();

    // Quick checks here give instant feedback. The server checks again and is
    // the one that decides whether the address is allowed.
    if (!value) {
      setToast({ type: "error", text: "Enter your callback URL." });
      return;
    }
    if (value.length > MAX_URL_LENGTH) {
      setToast({ type: "error", text: `The address can be at most ${MAX_URL_LENGTH} characters.` });
      return;
    }

    setBusy(true);
    try {
      const saved = await saveCallbackEndpoint(value);
      setUrl(saved.url);
      setUpdatedAt(saved.updatedAt);

      // Only the first save returns a secret. Later saves leave the box as it is.
      if (saved.secret) {
        setSecret(saved.secret);
        setCopied(false);
      }
      setToast({ type: "success", text: "Callback URL saved." });
    } catch (e) {
      showError(e);
    } finally {
      setBusy(false);
    }
  }

  async function onCopy() {
    if (!secret) return;
    try {
      await navigator.clipboard.writeText(secret);
      setCopied(true);
    } catch {
      setToast({ type: "error", text: "Could not copy. Select the secret and copy it by hand." });
    }
  }

  return (
    <MerchantShell name={name} active="callbacks" title="Callback settings">
      <Toast toast={toast} onClose={() => setToast(null)} />

      <p className="mt-2 max-w-xl text-base text-[#6B5A5F]">
        When a payment is received or settled, PesaPay sends a message to this address on your own website.
      </p>

      {secret && (
        <div className="mt-6 max-w-xl rounded-[2rem] border border-[#F3D9A4] bg-[#FFF4DB] p-5">
          <p className="text-lg font-semibold text-[#8A5A00]">Your signing secret</p>
          <p className="mt-1 text-[15px] text-[#8A5A00]">
            Copy this secret now. For your safety we will not show it again. Use it to check that
            messages really come from PesaPay.
          </p>
          <code className="mt-3 block select-all break-all rounded-xl bg-white px-3 py-2 text-[14px] text-[#2A0B14]">
            {secret}
          </code>
          <button
            type="button"
            onClick={() => void onCopy()}
            className="mt-3 rounded-full bg-[#D92A42] px-5 py-2 text-base font-semibold text-white hover:bg-[#B31C35] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D92A42]"
          >
            {copied ? "Copied" : "Copy secret"}
          </button>
        </div>
      )}

      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          void onSave();
        }}
        className="mt-6 max-w-xl space-y-4 rounded-[2rem] border border-[#EBDDE0] p-5 sm:p-8"
      >
        <div>
          <label htmlFor="callback-url" className="block text-[15px] font-semibold">
            Callback URL
          </label>
          <input
            id="callback-url"
            type="url"
            inputMode="url"
            autoComplete="off"
            spellCheck={false}
            placeholder="https://shop.example.com/pesapay-hook"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            disabled={!loaded}
            className="mt-1.5 w-full rounded-full border border-[#EBDDE0] bg-white px-4 py-2.5 text-lg text-[#2A0B14] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D92A42] disabled:opacity-60"
          />
          <p className="mt-1.5 text-[14px] text-[#6B5A5F]" aria-live="polite">
            {!loaded
              ? "Loading..."
              : updatedAt
                ? `Last saved ${whenOf(updatedAt)}. Use a public https:// address.`
                : "No callback URL yet. Use a public https:// address."}
          </p>
        </div>

        <button
          type="submit"
          disabled={busy || !loaded}
          className="rounded-full bg-[#D92A42] px-5 py-2.5 text-lg font-semibold text-white hover:bg-[#B31C35] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D92A42] disabled:opacity-60"
        >
          {busy ? "Saving..." : "Save"}
        </button>
      </form>
    </MerchantShell>
  );
}

export default function CallbacksPage() {
  return (
    <Protected role="merchant">{(user) => <CallbacksView name={getDisplayName(user)} />}</Protected>
  );
}