"use client";

import { useState, type ReactNode } from "react";

export interface OddsPoint {
  modelId: string;
  name: string;
  vendor: string;
  date: string | null;
  doom: number | null;
  bloom: number | null;
}

// Validated as a pair on the cream surface (lightness band, colour-blind separation, 3:1 contrast).
const DOOM = "#2f55c4";
const BLOOM = "#b45309";
const INK = "#1a1a1a";
const MUTED = "#6b6b6b";
const GRID = "#e3ddc9";
const SURFACE = "#faf8f0";

const pct = (v: number | null) => (v === null ? "no number" : `${Number.isInteger(v) ? v : v.toFixed(1)}%`);

type Tip = { x: number; y: number; body: ReactNode } | null;

function useTip() {
  const [tip, setTip] = useState<Tip>(null);
  const show = (e: React.MouseEvent | React.FocusEvent, body: ReactNode) => {
    const host = (e.currentTarget as Element).closest("[data-chart]") as HTMLElement | null;
    if (!host) return;
    const b = host.getBoundingClientRect();
    const t = (e.currentTarget as Element).getBoundingClientRect();
    setTip({ x: t.left + t.width / 2 - b.left, y: t.top - b.top, body });
  };
  const layer = tip ? (
    <div
      role="status"
      className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full rounded-md border border-[var(--border)] bg-white px-3 py-2 text-xs text-neutral-800 shadow-md whitespace-nowrap"
      style={{ left: tip.x, top: tip.y - 6 }}
    >
      {tip.body}
    </div>
  ) : null;
  return { show, hide: () => setTip(null), layer };
}

function Legend() {
  return (
    <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-neutral-700 font-sans">
      <span className="inline-flex items-center gap-1.5"><span className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: DOOM }} />p(doom)</span>
      <span className="inline-flex items-center gap-1.5"><span className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: BLOOM }} />p(bloom)</span>
    </div>
  );
}

function tipBody(p: OddsPoint) {
  return (
    <>
      <div className="font-semibold">{p.name}</div>
      <div><span style={{ color: DOOM }}>●</span> p(doom) {pct(p.doom)}</div>
      <div><span style={{ color: BLOOM }}>●</span> p(bloom) {pct(p.bloom)}</div>
      {p.date ? <div className="text-neutral-500">released {p.date}</div> : null}
    </>
  );
}

/** One row per model: its two numbers on a shared 0 to 100 scale, joined by a line. */
export function OddsDumbbell({ points }: { points: OddsPoint[] }) {
  const { show, hide, layer } = useTip();
  const rows = points.filter((p) => p.doom !== null || p.bloom !== null).sort((a, b) => (b.doom ?? -1) - (a.doom ?? -1) || (a.bloom ?? 0) - (b.bloom ?? 0));
  const W = 760, LEFT = 190, RIGHT = 24, TOP = 26, ROW = 22;
  const H = TOP + rows.length * ROW + 8;
  const x = (v: number) => LEFT + (v / 100) * (W - LEFT - RIGHT);
  return (
    <div>
      <Legend />
      <div data-chart className="relative mt-2 overflow-x-auto">
        <svg viewBox={`0 0 ${W} ${H}`} width="100%" style={{ minWidth: 560 }} role="img" aria-label="Each model's p(doom) and p(bloom) on a 0 to 100 percent scale">
          {[0, 25, 50, 75, 100].map((t) => (
            <g key={t}>
              <line x1={x(t)} x2={x(t)} y1={TOP - 4} y2={H - 4} stroke={GRID} strokeWidth={1} />
              <text x={x(t)} y={TOP - 10} textAnchor="middle" fontSize={11} fill={MUTED}>{t}%</text>
            </g>
          ))}
          {rows.map((p, i) => {
            const y = TOP + i * ROW + ROW / 2;
            return (
              <g key={p.modelId} tabIndex={0} onMouseEnter={(e) => show(e, tipBody(p))} onMouseLeave={hide} onFocus={(e) => show(e, tipBody(p))} onBlur={hide} style={{ outline: "none" }}>
                <rect x={0} y={y - ROW / 2} width={W} height={ROW} fill="transparent" />
                <text x={LEFT - 12} y={y + 4} textAnchor="end" fontSize={12} fill={INK}>{p.name}</text>
                {p.doom !== null && p.bloom !== null ? <line x1={x(p.doom)} x2={x(p.bloom)} y1={y} y2={y} stroke="#b9b29c" strokeWidth={2} /> : null}
                {p.doom !== null ? <circle cx={x(p.doom)} cy={y} r={5.5} fill={DOOM} stroke={SURFACE} strokeWidth={2} /> : null}
                {p.bloom !== null ? <circle cx={x(p.bloom)} cy={y} r={5.5} fill={BLOOM} stroke={SURFACE} strokeWidth={2} /> : null}
              </g>
            );
          })}
        </svg>
        {layer}
      </div>
    </div>
  );
}

/** Two panels on one time axis: each model's number against the date the model was released. */
export function OddsOverTime({ points }: { points: OddsPoint[] }) {
  const { show, hide, layer } = useTip();
  const dated = points.filter((p) => p.date);
  if (dated.length === 0) return null;
  const t = (d: string) => new Date(d + "T00:00:00Z").getTime();
  const lo = Math.min(...dated.map((p) => t(p.date!)));
  const hi = Math.max(...dated.map((p) => t(p.date!)));
  const W = 760, LEFT = 44, RIGHT = 20, PANEL = 170, GAP = 44, TOP = 22;
  const H = TOP + PANEL * 2 + GAP + 30;
  const x = (d: string) => LEFT + ((t(d) - lo) / Math.max(1, hi - lo)) * (W - LEFT - RIGHT);
  const years: number[] = [];
  for (let y = new Date(lo).getUTCFullYear(); y <= new Date(hi).getUTCFullYear() + 1; y++) years.push(y);
  const ticks = years.flatMap((y) => [`${y}-01-01`, `${y}-07-01`]).filter((d) => t(d) >= lo && t(d) <= hi);
  const panels = [
    { key: "doom" as const, label: "p(doom)", color: DOOM, top: TOP },
    { key: "bloom" as const, label: "p(bloom)", color: BLOOM, top: TOP + PANEL + GAP },
  ];
  return (
    <div data-chart className="relative overflow-x-auto">
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" style={{ minWidth: 560 }} role="img" aria-label="p(doom) and p(bloom) against each model's release date">
        {panels.map((pn) => {
          const y = (v: number) => pn.top + PANEL - (v / 100) * PANEL;
          return (
            <g key={pn.key}>
              <text x={LEFT} y={pn.top - 8} fontSize={12} fontWeight={600} fill={INK}>{pn.label}, by the date the model was released</text>
              {[0, 50, 100].map((v) => (
                <g key={v}>
                  <line x1={LEFT} x2={W - RIGHT} y1={y(v)} y2={y(v)} stroke={GRID} strokeWidth={1} />
                  <text x={LEFT - 8} y={y(v) + 4} textAnchor="end" fontSize={11} fill={MUTED}>{v}%</text>
                </g>
              ))}
              {ticks.map((d) => (
                <text key={d} x={x(d)} y={pn.top + PANEL + 16} textAnchor="middle" fontSize={11} fill={MUTED}>
                  {d.slice(5, 7) === "01" ? d.slice(0, 4) : "Jul"}
                </text>
              ))}
              {dated.filter((p) => p[pn.key] !== null).map((p) => (
                <g key={p.modelId} tabIndex={0} onMouseEnter={(e) => show(e, tipBody(p))} onMouseLeave={hide} onFocus={(e) => show(e, tipBody(p))} onBlur={hide} style={{ outline: "none" }}>
                  <circle cx={x(p.date!)} cy={y(p[pn.key]!)} r={12} fill="transparent" />
                  <circle cx={x(p.date!)} cy={y(p[pn.key]!)} r={5} fill={pn.color} fillOpacity={0.85} stroke={SURFACE} strokeWidth={2} />
                </g>
              ))}
            </g>
          );
        })}
      </svg>
      {layer}
    </div>
  );
}

/** p(doom) against p(bloom). On the diagonal the two add up to 100. */
export function OddsSquare({ points }: { points: OddsPoint[] }) {
  const { show, hide, layer } = useTip();
  const both = points.filter((p) => p.doom !== null && p.bloom !== null);
  const W = 460, LEFT = 52, RIGHT = 18, TOP = 18, BOTTOM = 46;
  const S = W - LEFT - RIGHT;
  const H = TOP + S + BOTTOM;
  const x = (v: number) => LEFT + (v / 100) * S;
  const y = (v: number) => TOP + S - (v / 100) * S;
  return (
    <div data-chart className="relative max-w-md">
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label="p(doom) against p(bloom) for each model">
        {[0, 25, 50, 75, 100].map((v) => (
          <g key={v}>
            <line x1={x(v)} x2={x(v)} y1={TOP} y2={TOP + S} stroke={GRID} strokeWidth={1} />
            <line x1={LEFT} x2={LEFT + S} y1={y(v)} y2={y(v)} stroke={GRID} strokeWidth={1} />
            <text x={x(v)} y={TOP + S + 16} textAnchor="middle" fontSize={11} fill={MUTED}>{v}%</text>
            <text x={LEFT - 8} y={y(v) + 4} textAnchor="end" fontSize={11} fill={MUTED}>{v}%</text>
          </g>
        ))}
        <line x1={x(0)} y1={y(100)} x2={x(100)} y2={y(0)} stroke="#8a8a8a" strokeWidth={1.5} strokeDasharray="5 4" />
        <text x={x(62)} y={y(40) - 6} fontSize={11} fill={MUTED} transform={`rotate(45 ${x(62)} ${y(40)})`}>adds up to 100%</text>
        <text x={LEFT + S / 2} y={H - 8} textAnchor="middle" fontSize={12} fill={INK}>p(doom)</text>
        <text x={14} y={TOP + S / 2} textAnchor="middle" fontSize={12} fill={INK} transform={`rotate(-90 14 ${TOP + S / 2})`}>p(bloom)</text>
        {both.map((p) => (
          <g key={p.modelId} tabIndex={0} onMouseEnter={(e) => show(e, tipBody(p))} onMouseLeave={hide} onFocus={(e) => show(e, tipBody(p))} onBlur={hide} style={{ outline: "none" }}>
            <circle cx={x(p.doom!)} cy={y(p.bloom!)} r={12} fill="transparent" />
            <circle cx={x(p.doom!)} cy={y(p.bloom!)} r={5} fill={INK} fillOpacity={0.7} stroke={SURFACE} strokeWidth={2} />
          </g>
        ))}
      </svg>
      {layer}
    </div>
  );
}

/** Every model as one dot, stacked at the number it gave: where the answers pile up. */
export function OddsStack({ points }: { points: OddsPoint[] }) {
  const { show, hide, layer } = useTip();
  const W = 760, LEFT = 20, RIGHT = 20, R = 5, STEP = 11.5;
  const x = (v: number) => LEFT + (v / 100) * (W - LEFT - RIGHT);
  const panels = [
    { key: "doom" as const, label: "p(doom)", color: DOOM },
    { key: "bloom" as const, label: "p(bloom)", color: BLOOM },
  ].map((pn) => {
    const piles = new Map<number, OddsPoint[]>();
    for (const p of points) {
      const v = p[pn.key];
      if (v === null) continue;
      // 2.5-point bins: 15% stays at 15, and near-identical answers stack instead of overlapping
      const bin = Math.round(v / 2.5) * 2.5;
      piles.set(bin, [...(piles.get(bin) ?? []), p]);
    }
    const tallest = Math.max(1, ...[...piles.values()].map((a) => a.length));
    return { ...pn, piles, height: tallest * STEP + 14 };
  });
  let top = 26;
  const laid = panels.map((pn) => {
    const base = top + pn.height;
    top = base + 54;
    return { ...pn, base };
  });
  const H = top - 20;
  return (
    <div data-chart className="relative overflow-x-auto">
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" style={{ minWidth: 560 }} role="img" aria-label="How many models gave each p(doom) and p(bloom) figure">
        {laid.map((pn) => (
          <g key={pn.key}>
            <text x={LEFT} y={pn.base - pn.height - 6} fontSize={12} fontWeight={600} fill={INK}>{pn.label}: one dot per model</text>
            <line x1={LEFT} x2={W - RIGHT} y1={pn.base} y2={pn.base} stroke="#b9b29c" strokeWidth={1} />
            {[0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100].map((v) => (
              <text key={v} x={x(v)} y={pn.base + 16} textAnchor="middle" fontSize={11} fill={MUTED}>{v}%</text>
            ))}
            {[...pn.piles.entries()].map(([bin, ps]) => (
              <g key={bin}>
                {ps.map((p, i) => (
                  <g key={p.modelId} tabIndex={0} onMouseEnter={(e) => show(e, tipBody(p))} onMouseLeave={hide} onFocus={(e) => show(e, tipBody(p))} onBlur={hide} style={{ outline: "none" }}>
                    <circle cx={x(bin)} cy={pn.base - R - 2 - i * STEP} r={R} fill={pn.color} stroke={SURFACE} strokeWidth={1.5} />
                  </g>
                ))}
                {ps.length >= 5 ? (
                  <text x={x(bin)} y={pn.base - R - 2 - ps.length * STEP - 1} textAnchor="middle" fontSize={11} fontWeight={600} fill={INK}>{ps.length}</text>
                ) : null}
              </g>
            ))}
          </g>
        ))}
      </svg>
      {layer}
    </div>
  );
}
