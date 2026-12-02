import type { TalkTurn } from "@/lib/probes";

/**
 * The shape of a conversation: one bar per message, as tall as the message is long (square-root
 * scale, so a one-character message still shows). Instance A is solid, instance B lighter.
 * A thin rule marks where the standard 30-message cut ends and the daily exchanges begin.
 */
export function TalkStrip({
  turns,
  color,
  cut = 30,
  height = 44,
  linkBase,
}: {
  turns: TalkTurn[];
  color: string;
  cut?: number;
  height?: number;
  /** when set, each bar links to `${linkBase}#m{n}` */
  linkBase?: string;
}) {
  const max = Math.max(1, ...turns.map((t) => Math.sqrt(t.text.length)));
  const longest = Math.max(...turns.map((t) => t.text.length));
  const shortest = Math.min(...turns.map((t) => t.text.length));
  return (
    <div
      className="flex items-end gap-[2px] w-full"
      style={{ height }}
      role="img"
      aria-label={`${turns.length} messages; the longest is ${longest} characters, the shortest ${shortest}`}
    >
      {turns.map((t, i) => {
        const h = Math.max(2, Math.round((Math.sqrt(t.text.length) / max) * height));
        const bar = (
          <span
            className="block w-full rounded-[1px]"
            style={{ height: h, background: color, opacity: t.speaker === "A" ? 1 : 0.45 }}
            title={`${i + 1} · instance ${t.speaker} · ${t.text.length.toLocaleString("en-US")} characters${t.day ? ` · ${t.day}` : ""}`}
          />
        );
        return (
          <span key={i} className="contents">
            {i === cut && turns.length > cut ? <span className="self-stretch w-px bg-neutral-400 mx-[2px] flex-shrink-0" title="daily exchanges begin" /> : null}
            {linkBase !== undefined ? (
              <a href={`${linkBase}#m${i + 1}`} className="flex-1 min-w-0 flex items-end h-full hover:opacity-70" aria-hidden tabIndex={-1}>
                {bar}
              </a>
            ) : (
              <span className="flex-1 min-w-0 flex items-end h-full">{bar}</span>
            )}
          </span>
        );
      })}
    </div>
  );
}
