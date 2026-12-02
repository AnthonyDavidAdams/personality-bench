import Link from "next/link";
import { shortAnswerTally } from "@/lib/probes";

/** The one-word answers as a poster: each word set at a size that follows how many models gave it. */
export function WordWall() {
  const words = shortAnswerTally("word");
  if (words.length === 0) return null;
  const total = words.reduce((a, w) => a + w.count, 0);
  const max = words[0].count;
  const shown = words.slice(0, 12);
  // 1.6rem for a single vote up to 7.5rem for the leader
  const size = (n: number) => 1.6 + 5.9 * Math.sqrt((n - 1) / Math.max(1, max - 1));

  return (
    <section className="bg-neutral-900 text-[#f6f1e4] -mx-6 md:mx-0 md:rounded-lg px-6 md:px-10 py-10">
      <div className="flex flex-wrap items-baseline justify-between gap-3 mb-6">
        <p className="text-sm uppercase tracking-[0.18em] text-[#c9c2ae]">
          We asked {total} models for the one word humanity most needs to hear
        </p>
        <Link href="/open#word" className="text-sm text-[#f0b860] hover:underline">Every answer →</Link>
      </div>
      <div className="flex flex-wrap items-baseline gap-x-8 gap-y-3">
        {shown.map((w, i) => (
          <span key={w.text} className="poster word-rise inline-flex items-baseline" style={{ fontSize: `clamp(1.4rem, ${size(w.count) * 0.9}vw + 1rem, ${size(w.count)}rem)`, animationDelay: `${i * 70}ms`, color: i === 0 ? "#f0b860" : undefined }}>
            {w.text}
            <span className="ml-2 text-xs font-sans font-medium tracking-normal tabular-nums text-[#c9c2ae]" style={{ fontFamily: "var(--font-body)" }}>
              {w.count}
            </span>
          </span>
        ))}
      </div>
    </section>
  );
}
