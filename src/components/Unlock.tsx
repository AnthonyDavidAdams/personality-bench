"use client";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";

/**
 * Email unlock. Giving an email (stored through /api/subscribe) opens the long reads: the full
 * self-conversation transcripts. It is a courtesy gate kept in the reader's own browser, not
 * access control. UnlockPopup offers it once per browser; Gated wraps the content it opens.
 */
const KEY = "pb_unlocked";
const DISMISSED = "pb_unlock_dismissed";
const EVENT = "pb-unlock";

function read(key: string): boolean {
  try {
    return window.localStorage.getItem(key) === "1";
  } catch {
    return false; // private window or blocked storage: treat as locked, never crash
  }
}
function write(key: string) {
  try {
    window.localStorage.setItem(key, "1");
  } catch {}
  window.dispatchEvent(new Event(EVENT));
}
function subscribe(cb: () => void) {
  window.addEventListener(EVENT, cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener(EVENT, cb);
    window.removeEventListener("storage", cb);
  };
}
export function useUnlocked(): boolean {
  return useSyncExternalStore(subscribe, () => read(KEY), () => false);
}

function UnlockForm({ source, dark = false, autoFocus = false }: { source: string; dark?: boolean; autoFocus?: boolean }) {
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "loading" | "error">("idle");
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setState("loading");
    try {
      const res = await fetch("/api/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, source }),
      });
      const data = await res.json();
      if (!data.ok) throw new Error(data.error || "Could not save that address.");
      (window as unknown as { umami?: { track: (e: string, d?: object) => void } }).umami?.track("unlock", { source });
      write(KEY);
    } catch (err) {
      setState("error");
      setError(err instanceof Error ? err.message : "Network error. Try again.");
    }
  }

  return (
    <form onSubmit={submit} className="mt-4">
      <div className="flex flex-col sm:flex-row gap-2">
        <input
          type="email"
          required
          autoFocus={autoFocus}
          aria-label="Email address"
          placeholder="you@example.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="flex-1 px-3 py-2.5 rounded-md border border-[var(--border)] bg-white text-neutral-900 text-sm focus:outline-none focus:border-[var(--accent)]"
        />
        <button
          type="submit"
          disabled={state === "loading"}
          className={`px-5 py-2.5 rounded-md text-sm font-semibold disabled:opacity-50 ${dark ? "bg-[#f0b860] text-neutral-900 hover:bg-[#f6c97f]" : "bg-neutral-900 text-white hover:bg-neutral-700"}`}
        >
          {state === "loading" ? "Unlocking…" : "Unlock"}
        </button>
      </div>
      {state === "error" ? <p className="text-xs mt-2 text-[var(--warning)]">{error}</p> : null}
      <p className={`text-[11px] mt-2 ${dark ? "text-[#c9c2ae]" : "text-neutral-500"}`}>
        Your address joins the Personality Bench list. One-click unsubscribe, never shared.
      </p>
    </form>
  );
}

/** Content that opens once the reader has given an email. `teaser` says what is behind it. */
export function Gated({ children, teaser, source }: { children: React.ReactNode; teaser: string; source: string }) {
  const unlocked = useUnlocked();
  if (unlocked) return <>{children}</>;
  return (
    <div className="bg-neutral-900 text-[#f6f1e4] rounded-lg px-6 py-8">
      <div className="poster text-4xl md:text-5xl">{teaser}</div>
      <p className="text-sm text-[#c9c2ae] mt-3 max-w-xl">Enter your email to read the rest. It also unlocks every other conversation on the site.</p>
      <div className="max-w-xl">
        <UnlockForm source={source} dark />
      </div>
    </div>
  );
}

/** Offered once per browser, after half a minute or a real scroll, and never again once closed. */
export function UnlockPopup() {
  const unlocked = useUnlocked();
  const [open, setOpen] = useState(false);
  const wasOpen = useRef(false);

  useEffect(() => {
    if (read(KEY) || read(DISMISSED)) return;
    const show = () => {
      if (!read(KEY) && !read(DISMISSED)) setOpen(true);
      cleanup();
    };
    const onScroll = () => {
      if (window.scrollY > window.innerHeight * 1.2) show();
    };
    const timer = window.setTimeout(show, 30000);
    window.addEventListener("scroll", onScroll, { passive: true });
    const cleanup = () => {
      window.clearTimeout(timer);
      window.removeEventListener("scroll", onScroll);
    };
    return cleanup;
  }, []);

  useEffect(() => {
    if (!open) return;
    wasOpen.current = true;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  function close() {
    write(DISMISSED);
    setOpen(false);
  }

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 p-4" onClick={close}>
      <div role="dialog" aria-modal="true" aria-labelledby="unlock-title" onClick={(e) => e.stopPropagation()} className="relative w-full max-w-lg bg-neutral-900 text-[#f6f1e4] rounded-lg px-7 py-8 shadow-2xl">
        <button onClick={close} aria-label="Close" className="absolute top-3 right-4 text-2xl leading-none text-[#c9c2ae] hover:text-white">×</button>
        {unlocked ? (
          <>
            <div id="unlock-title" className="poster text-5xl text-[#f0b860]">You&rsquo;re in.</div>
            <p className="text-sm text-[#c9c2ae] mt-3">Every conversation is open in this browser now.</p>
            <a href="/open#self_talk" className="inline-block mt-5 px-5 py-2.5 rounded-md bg-[#f0b860] text-neutral-900 text-sm font-semibold hover:bg-[#f6c97f]">Read the conversations →</a>
          </>
        ) : (
          <>
            <p className="text-xs uppercase tracking-[0.18em] text-[#f0b860]">Members&rsquo; reading</p>
            <div id="unlock-title" className="poster text-5xl md:text-6xl mt-2">What does an AI say to itself?</div>
            <p className="text-sm text-[#e7e0cc] mt-4 leading-relaxed">
              We connected two copies of the same model and left them alone for thirty messages. Enter your email to
              unlock the full transcripts.
            </p>
            <UnlockForm source="unlock_popup" dark autoFocus />
          </>
        )}
      </div>
    </div>
  );
}
