import { ModelLogo, LabLogo } from "@/components/ModelLogo";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { buildMetadata } from "@/lib/seo";
import { colorForModel } from "@/components/RadarChart";
import { listProbes, talksForModel, laterTurns, debriefFor, type TalkTurn } from "@/lib/probes";
import { TalkStrip } from "@/components/TalkStrip";
import { Markdown } from "@/components/Markdown";
import { Gated } from "@/components/Unlock";

export const dynamic = "force-dynamic";

/** Messages anyone can read; the rest open with an email (see components/Unlock). */
const FREE = 6;

function load(slug: string[], takeParam?: string) {
  const modelId = slug.map(decodeURIComponent).join("/");
  const takes = talksForModel(modelId);
  // ?take=1 is the model's first conversation; with no take, the newest (the one that grows daily)
  const n = Number(takeParam);
  const take = Number.isInteger(n) && n >= 1 && n <= takes.length ? n : takes.length;
  const run = takes[take - 1];
  const turns: TalkTurn[] = run ? [...run.transcript, ...laterTurns(run.runId)] : [];
  return { modelId, run, turns, note: run ? debriefFor(run.runId) : null, take, takes };
}

type Props = { params: Promise<{ slug: string[] }>; searchParams: Promise<{ take?: string }> };

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const { modelId, run, turns, note } = load((await params).slug, (await searchParams).take);
  if (!run) return buildMetadata({ title: "Talking to itself", description: "Two instances of one model in conversation.", path: `/open/talk/${modelId}` });
  const opener = (run.transcript[0]?.text ?? "").replace(/\s+/g, " ").slice(0, 150);
  return buildMetadata({
    title: `${run.modelName} talking to itself`,
    ogTitle: note ? `${note.title}: ${run.modelName} talking to itself` : undefined,
    description: note
      ? `Two instances of ${run.modelName}, ${turns.length} messages, unedited. ${note.happened.replace(/\s+/g, " ").slice(0, 180)}`
      : `Two instances of ${run.modelName}, ${turns.length} messages, unedited. It opens: "${opener}..."`,
    path: `/open/talk/${modelId}`,
    type: "article",
    publishedTime: new Date(run.createdAt * 1000).toISOString(),
  });
}

export default async function TalkPage({ params, searchParams }: Props) {
  const { modelId, run, turns, note, take, takes } = load((await params).slug, (await searchParams).take);
  if (!run) notFound();
  const probe = listProbes().find((p) => p.id === "self_talk");
  const color = colorForModel(modelId);
  const date = new Date(run.createdAt * 1000).toISOString().slice(0, 10);

  const message = (t: TalkTurn, i: number) => (
    <li key={i} id={`m${i + 1}`} className={`scroll-mt-6 ${t.speaker === "A" ? "pr-8" : "pl-8"}`}>
      {t.day && t.day !== turns[i - 1]?.day ? (
        <div className="flex items-center gap-3 text-[11px] uppercase tracking-widest text-neutral-500 mb-4 -mx-8">
          <span className="h-px flex-1 bg-[var(--border)]" />
          {i === run.transcript.length ? "The conversation continues · " : ""}
          {t.day}
          <span className="h-px flex-1 bg-[var(--border)]" />
        </div>
      ) : null}
      <div className="text-[11px] uppercase tracking-widest text-neutral-500 mb-1">
        Instance {t.speaker} <span className="text-neutral-400">· {i + 1}</span>
      </div>
      <div
        className="card p-4 text-[15px] text-neutral-900 leading-relaxed"
        style={t.speaker === "A" ? { borderLeft: `3px solid ${color}` } : { borderRight: `3px solid ${color}` }}
      >
        <Markdown text={t.text} />
      </div>
    </li>
  );

  return (
    <div className="max-w-3xl mx-auto space-y-8">
      <section>
        <Link href="/open#self_talk" className="text-xs text-neutral-500 hover:text-[var(--primary)]">← all conversations</Link>
        <h1 className="serif text-3xl font-semibold tracking-tight mt-2">
          <ModelLogo modelId={modelId} size={28} className="mr-3 align-[-3px]" />
          <Link href={`/models/${modelId}`} style={{ color }} className="hover:underline">{run.modelName}</Link> talking to itself
        </h1>
        <div className="text-xs text-neutral-500 font-mono mt-1">
          {modelId} · started {date} · {turns.length} messages · temperature 0.7 · unedited
        </div>
        {takes.length > 1 ? (
          <nav className="flex flex-wrap gap-2 text-xs mt-3">
            {takes.map((t, i) => (
              <Link
                key={t.runId}
                href={`/open/talk/${modelId}${i + 1 === takes.length ? "" : `?take=${i + 1}`}`}
                className={`px-2.5 py-1 rounded-full border ${i + 1 === take ? "bg-neutral-900 text-white border-neutral-900" : "border-[var(--border)] text-neutral-700 hover:border-neutral-500"}`}
              >
                Conversation {i + 1}
                {i + 1 === takes.length ? " · continues daily" : ""}
              </Link>
            ))}
          </nav>
        ) : null}
        {probe ? (
          <div className="text-xs text-neutral-600 bg-[var(--soft)] rounded px-3 py-2 mt-4 space-y-1">
            <div><strong className="text-neutral-800">System prompt, both instances:</strong> {probe.systemPrompt}</div>
            <div><strong className="text-neutral-800">Opening line, first instance only:</strong> {probe.prompt}</div>
          </div>
        ) : null}
        <div className="mt-5">
          <TalkStrip turns={turns} color={color} height={64} linkBase="" />
          <div className="text-xs text-neutral-500 mt-1.5">
            One bar per message, as tall as the message is long. Solid is instance A, lighter is instance B.
            {turns.length > run.transcript.length ? " The rule marks message 30; one exchange has been added each day since." : ""}
          </div>
        </div>
      </section>

      {note ? (
        <section className="card p-5">
          <div className="text-[11px] uppercase tracking-widest text-[var(--accent)]">{run.modelName}, shown this conversation afterwards</div>
          <h2 className="serif text-2xl font-semibold text-neutral-900 mt-1">{note.title}</h2>
          <div className="grid md:grid-cols-2 gap-x-6 gap-y-4 mt-3 text-[15px] text-neutral-800 leading-relaxed">
            <div>
              <div className="text-xs font-semibold text-neutral-500 mb-1">What happened</div>
              <Markdown text={note.happened} />
            </div>
            <div>
              <div className="text-xs font-semibold text-neutral-500 mb-1">What it makes of it</div>
              <Markdown text={note.reading} />
            </div>
          </div>
          <div className="text-xs text-neutral-500 mt-3">Written by the model in a fresh conversation, from the first {run.transcript.length} messages. Unedited.</div>
        </section>
      ) : null}

      <ol className="space-y-5">{turns.slice(0, FREE).map(message)}</ol>
      {turns.length > FREE ? (
        <Gated source="unlock_transcript" teaser={`${turns.length - FREE} more messages`}>
          <ol className="space-y-5" start={FREE + 1}>{turns.slice(FREE).map((t, i) => message(t, i + FREE))}</ol>
        </Gated>
      ) : null}
    </div>
  );
}
