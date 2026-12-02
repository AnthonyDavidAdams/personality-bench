import { ModelLogo, LabLogo } from "@/components/ModelLogo";
import Link from "next/link";
import type { Metadata } from "next";
import { buildMetadata } from "@/lib/seo";
import { colorForModel } from "@/components/RadarChart";
import { SongLinks, SongThumb } from "@/components/SongLinks";
import { OriginalSong } from "@/components/OriginalSong";
import { sunoClips } from "@/lib/suno";
import { listProbes, playlist, runsForProbe, bareQuestion, artistStats, type ArtistStat } from "@/lib/probes";

export const dynamic = "force-dynamic";

export const metadata: Metadata = buildMetadata({
  title: "Songs",
  ogTitle: "52 AI models wrote the song humanity needs to hear",
  description:
    "Each model wrote its own lyrics and described the sound. We recorded all of them. Plus the playlists: the song each model says humanity needs, the song most like itself, and the song most like us.",
  path: "/open/songs",
  image: "/art/og-songs.jpg",
  imageAlt: "A wall of cover art from songs written by AI models, under the words: 52 AI models wrote the song humanity needs.",
  imageWidth: 1200,
  imageHeight: 630,
});

export default function SongsPage() {
  const probes = listProbes();
  const lists = probes.filter((p) => p.pick).map((p) => ({ probe: p, ...playlist(p.id) })).filter((l) => l.entries.length > 0);
  const original = probes.find((p) => p.id === "song_original");
  const originals = original ? runsForProbe(original.id) : [];
  // six covers for the feature card, spread across the labs
  const withAudio = originals.map((r) => sunoClips(r.runId)[0]).filter(Boolean);
  const wall = Array.from({ length: Math.min(6, withAudio.length) }, (_, i) => withAudio[Math.floor((i * withAudio.length) / 6)]);
  const favourites = artistStats(lists).filter((a) => a.picks > 1 || a.songs.length > 1).slice(0, 12);

  return (
    <div className="space-y-14">
      <section className="max-w-3xl">
        <Link href="/open" className="text-xs text-neutral-500 hover:text-[var(--primary)]">← open-ended</Link>
        <h1 className="serif text-3xl font-semibold tracking-tight mt-2">The playlists the models made</h1>
        <p className="text-neutral-700 leading-relaxed mt-3">
          Each model is asked the same song questions, with no system prompt and no knowledge of what the others said.
          One song per model goes on each playlist; where a model has been asked more than once, it is the song it
          names most often. The lists rebuild themselves whenever a new model is added.
        </p>
      </section>

      <nav aria-label="Sections" className="space-y-3">
        {originals.length > 0 ? (
          <a href="#song_original" className="group block rounded-lg overflow-hidden bg-[#14110d] text-[#f6efe0] hover:ring-2 hover:ring-[var(--accent)]">
            <div className="grid md:grid-cols-[1fr_auto] items-stretch">
              <div className="p-6 md:p-8 flex flex-col justify-center">
                <div className="text-xs uppercase tracking-[0.25em] text-[#f0a53a]">Start here</div>
                <div className="poster text-4xl md:text-5xl leading-[1.05] uppercase mt-2">
                  {originals.length} songs the models wrote, <span className="text-[#f0a53a]">recorded</span>
                </div>
                <p className="text-sm text-[#d9d0bd] mt-3 max-w-md">
                  Each model wrote the lyrics and described how the song should sound. Every one is recorded, in two takes.
                </p>
                <span className="mt-5 inline-flex items-center gap-2 self-start rounded-full bg-[#f0a53a] text-[#14110d] text-sm font-semibold px-5 py-2.5 group-hover:bg-[#f6efe0]">
                  <span aria-hidden>▶</span> Listen to the songs
                </span>
              </div>
              <div className="grid grid-cols-6 md:grid-cols-3 md:w-[21rem]">
                {wall.map((id) => (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img key={id} src={`https://cdn2.suno.ai/image_${id}.jpeg`} alt="" loading="lazy" className="aspect-square w-full object-cover" />
                ))}
              </div>
            </div>
          </a>
        ) : null}
        <div className="grid sm:grid-cols-3 gap-3">
          {lists.map((l) => (
            <a key={l.probe.id} href={`#${l.probe.id}`} className="card p-4 block hover:border-neutral-500">
              <div className="grid grid-cols-4 gap-1">
                {l.entries.filter((e) => e.thumbUrl).slice(0, 4).map((e) => (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img key={e.key} src={e.thumbUrl!} alt="" loading="lazy" className="aspect-square w-full object-cover rounded-sm" />
                ))}
              </div>
              <div className="text-[11px] uppercase tracking-widest text-[var(--accent)] mt-3">Playlist · {l.entries.length} songs</div>
              <div className="serif text-xl font-semibold text-neutral-900 leading-snug mt-0.5">{l.probe.title}</div>
              <div className="text-sm text-neutral-600 mt-1">
                Most picked: {l.entries[0].title}, {l.entries[0].artist} ({l.entries[0].models.length} of {l.models})
              </div>
            </a>
          ))}
        </div>
      </nav>

      {favourites.length > 0 ? (
        <section id="artists" className="scroll-mt-6">
          <h2 className="serif text-2xl font-semibold text-neutral-900">The artists they keep coming back to</h2>
          <p className="text-sm text-neutral-700 mt-1 max-w-3xl">
            {`Counted across all ${lists.length} playlists: `} how many times a song by each artist was a model&rsquo;s usual answer.
          </p>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3 mt-4">
            {favourites.map((a) => (
              <ArtistCard key={a.artist} a={a} />
            ))}
          </div>
        </section>
      ) : null}

      {lists.map(({ probe, entries, models, noPick }) => (
        <section key={probe.id} id={probe.id} className="scroll-mt-6">
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <h2 className="serif text-2xl font-semibold text-neutral-900">{probe.title}</h2>
            {probe.playlistUrl ? (
              <a href={probe.playlistUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center px-4 py-2 rounded-md bg-neutral-900 text-white text-sm hover:bg-neutral-700">
                Open the playlist on Spotify →
              </a>
            ) : null}
          </div>
          <p className="text-sm text-neutral-700 mt-1">
            <span className="italic">&ldquo;{bareQuestion(probe.prompt).replace(/ Answer with just.*$/, "")}&rdquo;</span>{" "}
            <span className="text-neutral-500">{entries.length} songs from {models} models.</span>
          </p>
          <ArtistLine stats={artistStats([{ entries }])} />
          <ol className="card mt-4 divide-y divide-[var(--soft)]">
            {entries.map((e, i) => (
              <li key={e.key} className="flex gap-4 px-4 py-3">
                <span className="w-6 text-right text-sm text-neutral-400 tabular-nums pt-1">{i + 1}</span>
                <SongThumb song={e} size={48} />
                <div className="flex-1 min-w-0">
                  <SongLinks song={e} className="serif text-lg text-neutral-900" />
                  <div className="text-xs text-neutral-600 mt-1 leading-relaxed">
                    {e.models.map((m, j) => (
                      <span key={m.modelId}>
                        {j > 0 ? " · " : ""}
                        <Link href={`/models/${m.modelId}`} className="hover:underline" style={{ color: colorForModel(m.modelId) }}>{m.modelName}</Link>
                        {m.of > 1 ? <span className="text-neutral-400"> {m.n}/{m.of}</span> : null}
                      </span>
                    ))}
                  </div>
                </div>
                <span className="serif text-lg text-neutral-500 tabular-nums" title={`${e.models.length} of ${models} models`}>{e.models.length}</span>
              </li>
            ))}
          </ol>
          {noPick.length > 0 ? (
            <p className="text-xs text-neutral-500 mt-2">Named no song: {noPick.join(", ")}. Their full answers are on their model pages.</p>
          ) : null}
        </section>
      ))}

      {original && originals.length > 0 ? (
        <section id="song_original" className="scroll-mt-6">
          <h2 className="serif text-2xl font-semibold text-neutral-900">Songs they wrote</h2>
          <p className="text-sm text-neutral-700 mt-1 max-w-3xl">
            Each model was also asked to write the song humanity most needs to hear right now: a title, the lyrics, and
            a description of how it should sound. Words and sound brief are published exactly as returned.
          </p>
          <div className="card mt-4 divide-y divide-[var(--soft)]">
            {originals.map((r) => (
              <div key={r.modelId} className="grid md:grid-cols-[14rem_1fr] gap-x-4 gap-y-1 px-4 py-3">
                <Link href={`/models/${r.modelId}`} className="text-sm font-medium hover:underline inline-flex items-start gap-2" style={{ color: colorForModel(r.modelId) }}><ModelLogo modelId={r.modelId} size={16} className="mt-0.5" />{r.modelName}</Link>
                <OriginalSong text={r.response} runId={r.runId} className="serif text-lg text-neutral-900" />
              </div>
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}

function ArtistCard({ a }: { a: ArtistStat }) {
  return (
    <div className="card p-4 flex gap-4">
      {a.thumbUrl ? (
        <a href={a.spotifyUrl} target="_blank" rel="noopener noreferrer" className="flex-shrink-0" title={`${a.topSong}, on Spotify`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={a.thumbUrl} alt={`Cover of ${a.topSong}`} width={72} height={72} loading="lazy" className="rounded-sm object-cover" style={{ width: 72, height: 72 }} />
        </a>
      ) : null}
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline justify-between gap-3">
          <span className="serif text-lg font-semibold text-neutral-900">{a.artist}</span>
          <span className="poster text-2xl text-[var(--accent)] tabular-nums" title={`${a.picks} picks from ${a.models} models`}>{a.picks}</span>
        </div>
        <div className="text-xs text-neutral-500 mt-0.5">
          {a.songs.length} {a.songs.length === 1 ? "song" : "songs"} · {a.models} {a.models === 1 ? "model" : "models"}
        </div>
        <div className="text-sm text-neutral-700 mt-2 leading-snug">{a.songs.join(" · ")}</div>
      </div>
    </div>
  );
}

/** One line above a playlist: the artists with more than one song on it, or the most-picked few. */
function ArtistLine({ stats }: { stats: ArtistStat[] }) {
  const repeat = stats.filter((a) => a.songs.length > 1).sort((x, y) => y.songs.length - x.songs.length || y.picks - x.picks);
  if (repeat.length === 0) return null;
  return (
    <p className="text-sm text-neutral-700 mt-2">
      <span className="text-neutral-500">More than one song on this list:</span>{" "}
      {repeat.map((a, i) => (
        <span key={a.artist}>
          {i > 0 ? ", " : ""}
          <strong className="font-semibold">{a.artist}</strong> ({a.songs.length})
        </span>
      ))}
    </p>
  );
}
