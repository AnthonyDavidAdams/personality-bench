"use client";

import { useState } from "react";

/**
 * A recording on Suno. Shows the cover and a play button; the Suno player (an iframe) loads only
 * when asked for, so a page with fifty songs does not load fifty players.
 */
export function SunoPlayer({ clips, title }: { clips: string[]; title: string }) {
  const [take, setTake] = useState(0);
  const [open, setOpen] = useState(false);
  if (clips.length === 0) return null;
  const id = clips[take];
  return (
    <div className="mt-2 font-sans">
      {open ? (
        <iframe
          key={id}
          src={`https://suno.com/embed/${id}`}
          title={`${title}, take ${take + 1}, on Suno`}
          className="w-full max-w-xl rounded-md border border-[var(--border)]"
          style={{ height: 240 }}
          allow="autoplay; encrypted-media"
          loading="lazy"
        />
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="group/play flex items-center gap-3 rounded-md border border-[var(--border)] bg-[var(--paper)] pr-4 hover:border-neutral-500 text-left"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`https://cdn2.suno.ai/image_${id}.jpeg`} alt="" width={48} height={48} loading="lazy" className="rounded-l-md object-cover" style={{ width: 48, height: 48 }} />
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-neutral-900 text-white text-xs" aria-hidden>
            ▶
          </span>
          <span className="text-sm text-neutral-800">Play the recording</span>
        </button>
      )}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-neutral-500 mt-1.5">
        {clips.length > 1
          ? clips.map((c, i) => (
              <button
                key={c}
                type="button"
                onClick={() => {
                  setTake(i);
                  setOpen(true);
                }}
                className={i === take ? "font-semibold text-neutral-800" : "text-[var(--link)] hover:underline"}
              >
                Take {i + 1}
              </button>
            ))
          : null}
        <a href={`https://suno.com/song/${id}`} target="_blank" rel="noopener noreferrer" className="text-[var(--link)] hover:underline">
          Open on Suno
        </a>
        <span>Made on Suno from the model&rsquo;s own words and sound brief.</span>
      </div>
    </div>
  );
}
