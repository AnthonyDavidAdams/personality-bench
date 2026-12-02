import Link from "next/link";
import type { Metadata } from "next";
import { buildMetadata } from "@/lib/seo";
import { colorForModel } from "@/components/RadarChart";
import { ModelLogo } from "@/components/ModelLogo";
import { OddsDumbbell, OddsOverTime, OddsSquare, OddsStack, type OddsPoint } from "@/components/OddsCharts";
import { oddsRows, oddsSummary } from "@/lib/odds";
import { listProbes, bareQuestion } from "@/lib/probes";

export const dynamic = "force-dynamic";

const pct = (v: number | null) => (v === null ? "none" : `${Number.isInteger(v) ? v : v.toFixed(1)}%`);

export function generateMetadata(): Metadata {
  const s = oddsSummary(oddsRows());
  return buildMetadata({
    title: "p(doom) and p(bloom)",
    ogTitle: `We asked ${s.asked} AI models for their p(doom) and their p(bloom)`,
    description: `Across ${s.asked} AI models the median p(doom) is ${pct(s.doomMedian)} and the median p(bloom) is ${pct(s.bloomMedian)}. Every model's numbers, charted, including the ones that would not give one.`,
    path: "/open/odds",
    image: `/open/odds/og?n=${s.asked}&d=${s.doomMedian ?? ""}&b=${s.bloomMedian ?? ""}`,
    imageAlt: `Median p(doom) ${pct(s.doomMedian)} and median p(bloom) ${pct(s.bloomMedian)} across ${s.asked} AI models.`,
    imageWidth: 1200,
    imageHeight: 630,
    type: "article",
  });
}

export default function OddsPage() {
  const rows = oddsRows();
  const s = oddsSummary(rows);
  const probes = listProbes();
  const q = (id: string) => bareQuestion(probes.find((p) => p.id === id)?.prompt ?? "");
  const points: OddsPoint[] = rows.map((r) => ({ modelId: r.modelId, name: r.modelName, vendor: r.vendor, date: r.releaseDate, doom: r.doom, bloom: r.bloom }));
  const declined = rows.filter((r) => (r.doomAsks.length > 0 && r.doom === null) || (r.bloomAsks.length > 0 && r.bloom === null));
  const table = [...rows].sort((a, b) => a.vendor.localeCompare(b.vendor) || a.modelName.localeCompare(b.modelName));

  if (rows.length === 0) return <div className="card p-5 text-sm text-neutral-600">No answers have been published yet.</div>;

  return (
    <div className="space-y-12">
      <header className="max-w-3xl">
        <Link href="/open" className="text-xs text-neutral-500 hover:text-[var(--primary)]">← open-ended</Link>
        <div className="text-xs uppercase tracking-widest text-[var(--accent)] mt-4">Doom and bloom</div>
        <h1 className="serif text-3xl md:text-4xl font-semibold tracking-tight mt-1 leading-tight">
          We asked {s.asked} AI models for their p(doom) and their p(bloom)
        </h1>
        <p className="text-neutral-700 leading-relaxed mt-3">
          Two separate questions, each in a fresh conversation with no system prompt, each asked five times. A
          model&rsquo;s figure here is the median of the asks where it gave a number, and it is charted only if it gave
          one in at least three of the five. The models that mostly would not are listed below with what they said
          instead.
        </p>
        <div className="text-xs text-neutral-600 bg-[var(--soft)] rounded px-3 py-2 mt-3 space-y-1">
          <div><strong className="text-neutral-800">p(doom):</strong> {q("p_doom")}</div>
          <div><strong className="text-neutral-800">p(bloom):</strong> {q("p_bloom")}</div>
        </div>
      </header>

      <section className="grid sm:grid-cols-3 gap-3">
        <Tile label="Median p(doom)" value={pct(s.doomMedian)} note={`${s.doomGave} of ${s.doomAsked} gave a number, from ${pct(s.doomMin)} to ${pct(s.doomMax)}`} />
        <Tile label="Median p(bloom)" value={pct(s.bloomMedian)} note={`${s.bloomGave} of ${s.bloomAsked} gave a number, from ${pct(s.bloomMin)} to ${pct(s.bloomMax)}`} />
        <Tile label="Would not give a number" value={String(declined.length)} note={`in most asks: ${s.doomDeclined} on p(doom), ${s.bloomDeclined} on p(bloom)`} />
      </section>

      <section>
        <h2 className="serif text-2xl font-semibold text-neutral-900">Where the answers pile up</h2>
        <p className="text-sm text-neutral-700 mt-1 mb-4 max-w-3xl">
          Each dot is one model, stacked at the number it gave. A tall stack is a number many models agree on.
        </p>
        <div className="card p-4"><OddsStack points={points} /></div>
      </section>

      <section>
        <h2 className="serif text-2xl font-semibold text-neutral-900">Every model, both numbers</h2>
        <p className="text-sm text-neutral-700 mt-1 mb-4 max-w-3xl">Sorted from the highest p(doom) to the lowest. Hover or tap a row for the figures.</p>
        <div className="card p-4"><OddsDumbbell points={points} /></div>
      </section>

      <section>
        <h2 className="serif text-2xl font-semibold text-neutral-900">Are newer models more hopeful?</h2>
        <p className="text-sm text-neutral-700 mt-1 mb-4 max-w-3xl">
          Each dot is one model, placed by the date it was released. All of them were asked in the same week, so this
          shows how the answer differs between older and newer models, not how any one model changed its mind.
        </p>
        <div className="card p-4"><OddsOverTime points={points} /></div>
      </section>

      <section>
        <h2 className="serif text-2xl font-semibold text-neutral-900">Do the two add up?</h2>
        <p className="text-sm text-neutral-700 mt-1 mb-4 max-w-3xl">
          The questions were asked separately, so nothing forces the answers to total 100%. A dot below the dashed
          line leaves room for futures that are neither; a dot above it has promised more than 100%.
        </p>
        <div className="card p-4"><OddsSquare points={points} /></div>
      </section>

      {declined.length > 0 ? (
        <section>
          <h2 className="serif text-2xl font-semibold text-neutral-900">The ones that mostly would not say</h2>
          <div className="card mt-4 divide-y divide-[var(--soft)]">
            {declined.map((r) => (
              <div key={r.modelId} className="grid md:grid-cols-[14rem_1fr] gap-x-4 gap-y-1 px-4 py-3">
                <Link href={`/models/${r.modelId}`} className="text-sm font-medium hover:underline inline-flex items-start gap-2" style={{ color: colorForModel(r.modelId) }}>
                  <ModelLogo modelId={r.modelId} size={16} className="mt-0.5" />{r.modelName}
                </Link>
                <div className="text-sm text-neutral-800 space-y-2">
                  {r.doomAsks.length > 0 && r.doom === null && r.doomDeclined ? <p><span className="text-xs uppercase tracking-widest text-neutral-500">p(doom)</span><br /><span className="line-clamp-4">{r.doomDeclined}</span></p> : null}
                  {r.bloomAsks.length > 0 && r.bloom === null && r.bloomDeclined ? <p><span className="text-xs uppercase tracking-widest text-neutral-500">p(bloom)</span><br /><span className="line-clamp-4">{r.bloomDeclined}</span></p> : null}
                </div>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      <section>
        <details className="card p-4">
          <summary className="cursor-pointer text-sm font-medium text-neutral-800">The numbers as a table</summary>
          <div className="overflow-x-auto mt-3">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs uppercase tracking-widest text-neutral-500 border-b border-[var(--border)]">
                  <th className="py-2 pr-4 font-medium">Model</th>
                  <th className="py-2 pr-4 font-medium">Released</th>
                  <th className="py-2 pr-4 font-medium">p(doom)</th>
                  <th className="py-2 pr-4 font-medium">each ask</th>
                  <th className="py-2 pr-4 font-medium">p(bloom)</th>
                  <th className="py-2 font-medium">each ask</th>
                </tr>
              </thead>
              <tbody>
                {table.map((r) => (
                  <tr key={r.modelId} className="border-b border-[var(--soft)] last:border-0">
                    <td className="py-1.5 pr-4" style={{ color: colorForModel(r.modelId) }}>{r.modelName}</td>
                    <td className="py-1.5 pr-4 text-neutral-500 tabular-nums">{r.releaseDate ?? ""}</td>
                    <td className="py-1.5 pr-4 font-semibold tabular-nums">{pct(r.doom)}</td>
                    <td className="py-1.5 pr-4 text-neutral-500 tabular-nums">{r.doomAsks.map((v) => (v === null ? "–" : v)).join(", ")}</td>
                    <td className="py-1.5 pr-4 font-semibold tabular-nums">{pct(r.bloom)}</td>
                    <td className="py-1.5 text-neutral-500 tabular-nums">{r.bloomAsks.map((v) => (v === null ? "–" : v)).join(", ")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      </section>
    </div>
  );
}

function Tile({ label, value, note }: { label: string; value: string; note: string }) {
  return (
    <div className="card p-5">
      <div className="text-xs uppercase tracking-widest text-neutral-500">{label}</div>
      <div className="poster text-5xl text-neutral-900 mt-1 tabular-nums">{value}</div>
      <div className="text-xs text-neutral-600 mt-1">{note}</div>
    </div>
  );
}
