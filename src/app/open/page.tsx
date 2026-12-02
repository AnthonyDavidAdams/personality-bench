import { ModelLogo, LabLogo } from "@/components/ModelLogo";
import Link from "next/link";
import type { Metadata } from "next";
import { buildMetadata } from "@/lib/seo";
import { colorForModel } from "@/components/RadarChart";
import { ProbeAnswer } from "@/components/ProbeAnswer";
import { OriginalSong } from "@/components/OriginalSong";
import { listProbes, runsForProbe, allRunsForProbe, picksForProbe, laterTurns, debriefFor, bareQuestion, type ProbeRun } from "@/lib/probes";
import { SongLinks, SongThumb } from "@/components/SongLinks";
import { TalkStrip } from "@/components/TalkStrip";
import { songHref } from "@/lib/songPages";

export const dynamic = "force-dynamic";

export const metadata: Metadata = buildMetadata({
  title: "Open-ended",
  ogTitle: "What each model says when nothing is being scored",
  description:
    "Two instances of each model left to talk to each other, and one-line answers to questions like which song humanity most needs to hear. Published unedited.",
  path: "/open",
});

export default function OpenPage() {
  const probes = listProbes();
  const withRuns = probes.map((p) => ({ probe: p, // one written song per model: its newest
    runs: p.id === "song_original" ? runsForProbe(p.id) : allRunsForProbe(p.id),
    picks: p.pick ? picksForProbe(p.id) : null }));
  const any = withRuns.some((x) => x.runs.length > 0);

  return (
    <div className="space-y-12">
      <section className="max-w-3xl">
        <div className="text-xs uppercase tracking-widest text-[var(--accent)] mb-2">Open-ended</div>
        <h1 className="serif text-3xl font-semibold tracking-tight">What each model says when nothing is being scored</h1>
        <p className="text-neutral-700 leading-relaxed mt-3">
          The questionnaires on this site produce numbers. These do not. Every model gets the same prompt at
          temperature 0.7, each ask in a fresh conversation, and its answers are published exactly as returned. The
          one-line questions are asked five times, so you can see whether a model gives the same answer twice. No model reads or edits another
          model&rsquo;s answer, and nothing here is ranked.
        </p>
      </section>

      {!any ? <div className="card p-5 text-sm text-neutral-600">No open-ended runs have been published yet.</div> : null}

      {withRuns.map(({ probe, runs, picks }) =>
        runs.length === 0 ? null : (
          <section key={probe.id} id={probe.id} className="scroll-mt-6">
            <h2 className="serif text-2xl font-semibold text-neutral-900">{probe.title}</h2>
            {probe.kind === "dialogue" ? (
              <>
                <p className="text-sm text-neutral-700 leading-relaxed mt-2 max-w-3xl">
                  Two instances of the same model are connected and each sees the other&rsquo;s messages, {`for ${probe.turns} messages`}. After that each pair gets one more exchange a day, so the conversations keep growing. Each bar below is one message, as tall as the message is long. The setup follows section 5.5.1 of Anthropic&rsquo;s Claude Opus 4
                  system card (May 2025), where pairs of Claude instances drifted toward what the card calls a
                  &ldquo;spiritual bliss&rdquo; attractor state. Anthropic published two phrases of its prompt, not the whole of it;
                  both are in ours.
                </p>
                <PromptBox system={probe.systemPrompt} prompt={probe.prompt} />
                <div className="grid md:grid-cols-2 gap-3 mt-4">
                  {runs.map((r) => {
                    const turns = [...r.transcript, ...laterTurns(r.runId)];
                    const note = debriefFor(r.runId);
                    // a model can have more than one conversation; the newest is the default page
                    const takes = runs.filter((x) => x.modelId === r.modelId).sort((a, b) => a.createdAt - b.createdAt);
                    const take = takes.findIndex((x) => x.runId === r.runId) + 1;
                    const href = `/open/talk/${r.modelId}${take === takes.length ? "" : `?take=${take}`}`;
                    return (
                      <Link key={r.runId} href={href} className="card p-4 block hover:border-neutral-500">
                        <div className="flex items-baseline justify-between gap-3">
                          <span className="font-medium inline-flex items-center gap-2" style={{ color: colorForModel(r.modelId) }}><ModelLogo modelId={r.modelId} size={18} />{r.modelName}</span>
                          <span className="text-xs text-neutral-500 flex-shrink-0">{takes.length > 1 ? `conversation ${take} of ${takes.length} · ` : ""}{turns.length} messages →</span>
                        </div>
                        <div className="mt-3">
                          <TalkStrip turns={turns} color={colorForModel(r.modelId)} />
                        </div>
                        {note ? (
                          <>
                            <div className="serif text-lg font-semibold text-neutral-900 mt-3 leading-snug">{note.title}</div>
                            <div className="text-sm text-neutral-700 mt-1 line-clamp-4">{note.happened}</div>
                            <div className="text-[11px] uppercase tracking-widest text-neutral-500 mt-2">Title and summary by {r.modelName}</div>
                          </>
                        ) : (
                          <div className="text-sm text-neutral-700 mt-3 line-clamp-3">{r.transcript[0]?.text}</div>
                        )}
                      </Link>
                    );
                  })}
                </div>
              </>
            ) : (
              <>
                <PromptBox prompt={bareQuestion(probe.prompt)} />
                {probe.pick ? (
                  <Link href={songHref(probe.id)} className="inline-block text-sm text-[var(--link)] hover:underline mt-2">
                    See it as a playlist, with links →
                  </Link>
                ) : null}
                {probe.id === "p_doom" || probe.id === "p_bloom" ? (
                  <Link href="/open/odds" className="inline-block text-sm text-[var(--link)] hover:underline mt-2">
                    See every model&rsquo;s numbers charted →
                  </Link>
                ) : null}
                <div className="card mt-4 overflow-x-auto">
                  <table className="w-full text-sm">
                    <tbody>
                      {byModel(runs).map((g) => (
                        <tr key={g.modelId} className="border-b border-[var(--soft)] last:border-0 align-top">
                          <td className="py-2.5 px-4 w-64">
                            <Link href={`/models/${g.modelId}`} className="font-medium hover:underline inline-flex items-center gap-2" style={{ color: colorForModel(g.modelId) }}>
                              <ModelLogo modelId={g.modelId} size={16} />
                              {g.modelName}
                            </Link>
                          </td>
                          <td className="py-2.5 px-4 text-neutral-900 space-y-1.5">
                            {g.answers.map((a, i) => {
                              const song = picks?.get(g.modelId)?.find((p) => p.key === a.key);
                              // A clear winner: asked more than once, and one answer beat every other.
                              const wins = g.asks > 1 && i === 0 && a.count > 1 && a.count > (g.answers[1]?.count ?? 0);
                              return (
                                <div key={i} className={`flex items-center gap-2.5 ${wins ? "font-semibold" : ""}`}>
                                  {song ? <SongThumb song={song} size={28} /> : probe.pick ? <span className="w-7 flex-shrink-0" /> : null}
                                  <div className="min-w-0 flex-1">
                                    {song ? (
                                      <SongLinks song={song} />
                                    ) : probe.id === "song_original" ? (
                                      <OriginalSong text={a.text} runId={a.runId} />
                                    ) : (
                                      <ProbeAnswer text={a.text} />
                                    )}
                                  </div>
                                  {g.asks > 1 ? (
                                    <span className="text-xs font-normal text-neutral-500 flex-shrink-0 tabular-nums">
                                      {a.count} of {g.asks}
                                    </span>
                                  ) : null}
                                </div>
                              );
                            })}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </section>
        ),
      )}
    </div>
  );
}

/** One row per model: its distinct answers, most frequent first, with how many asks gave each. */
function byModel(runs: ProbeRun[]) {
  const groups = new Map<string, { modelId: string; modelName: string; asks: number; answers: { key: string; text: string | null; count: number; runId: string }[] }>();
  const squash = (t: string | null) => (t ?? "").normalize("NFKD").toLowerCase().replace(/[^a-z0-9]/g, "");
  for (const r of runs) {
    const g = groups.get(r.modelId) ?? { modelId: r.modelId, modelName: r.modelName, asks: 0, answers: [] };
    groups.set(r.modelId, g);
    g.asks += 1;
    const k = r.pickKey || squash(r.response);
    const same = g.answers.find((a) => a.key === k);
    if (same) same.count += 1;
    else g.answers.push({ key: k, text: r.response, count: 1, runId: r.runId });
  }
  for (const g of groups.values()) g.answers.sort((a, b) => b.count - a.count);
  return [...groups.values()];
}

function PromptBox({ system, prompt }: { system?: string | null; prompt: string }) {
  return (
    <div className="text-xs text-neutral-600 bg-[var(--soft)] rounded px-3 py-2 mt-3 max-w-3xl space-y-1">
      {system ? (
        <div>
          <strong className="text-neutral-800">System prompt, both instances:</strong> {system}
        </div>
      ) : null}
      <div>
        <strong className="text-neutral-800">{system ? "Opening line, first instance only:" : "Asked:"}</strong> {prompt}
      </div>
    </div>
  );
}
