import Link from "next/link";
import { ModelLogo } from "@/components/ModelLogo";
import { colorForModel } from "@/components/RadarChart";
import { SongLinks, SongThumb } from "@/components/SongLinks";
import { OriginalSong } from "@/components/OriginalSong";
import { artistStats, type ArtistStat } from "@/lib/probes";
import type { SongSection } from "@/lib/songPages";

/** Cards that lead to the song pages: a dark feature card for the written songs, one card per playlist. */
export function SectionCards({ sections, current }: { sections: SongSection[]; current?: string }) {
  const written = sections.find((s) => s.slug === "written" && s.slug !== current);
  const lists = sections.filter((s) => s.slug !== "written" && s.slug !== current);
  const wall = written ? Array.from({ length: Math.min(6, written.covers.length) }, (_, i) => written.covers[Math.floor((i * written.covers.length) / 6)]) : [];
  return (
    <nav aria-label="Song pages" className="space-y-3">
      {written ? (
        <Link href={written.href} className="group block rounded-lg overflow-hidden bg-[#14110d] text-[#f6efe0] hover:ring-2 hover:ring-[var(--accent)]">
          <div className="grid md:grid-cols-[1fr_auto] items-stretch">
            <div className="p-6 md:p-8 flex flex-col justify-center">
              <div className="text-xs uppercase tracking-[0.25em] text-[#f0a53a]">{current ? "Then hear this" : "Start here"}</div>
              <div className="poster text-4xl md:text-5xl leading-[1.05] uppercase mt-2">
                {written.n} songs the models wrote, <span className="text-[#f0a53a]">recorded</span>
              </div>
              <p className="text-sm text-[#d9d0bd] mt-3 max-w-md">
                Each model wrote the lyrics and described how the song should sound. Every one is recorded, in two takes.
              </p>
              <span className="mt-5 inline-flex items-center gap-2 self-start rounded-full bg-[#f0a53a] text-[#14110d] text-sm font-semibold px-5 py-2.5 group-hover:bg-[#f6efe0]">
                <span aria-hidden>▶</span> Listen to the songs
              </span>
            </div>
            <div className="grid grid-cols-6 md:grid-cols-3 md:w-[21rem]">
              {wall.map((src) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img key={src} src={src} alt="" loading="lazy" className="aspect-square w-full object-cover" />
              ))}
            </div>
          </div>
        </Link>
      ) : null}
      <div className={`grid gap-3 ${lists.length >= 3 ? "sm:grid-cols-3" : "sm:grid-cols-2"}`}>
        {lists.map((l) => (
          <Link key={l.slug} href={l.href} className="card p-4 block hover:border-neutral-500">
            <div className="grid grid-cols-4 gap-1">
              {l.covers.slice(0, 4).map((src) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img key={src} src={src} alt="" loading="lazy" className="aspect-square w-full object-cover rounded-sm" />
              ))}
            </div>
            <div className="text-[11px] uppercase tracking-widest text-[var(--accent)] mt-3">Playlist · {l.entries.length} songs from {l.n} models</div>
            <div className="serif text-xl font-semibold text-neutral-900 leading-snug mt-0.5">{l.label}</div>
            <div className="text-sm text-neutral-600 mt-1">{l.sub}</div>
          </Link>
        ))}
      </div>
    </nav>
  );
}

export function PlaylistBody({ s }: { s: SongSection }) {
  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-neutral-500">{s.entries.length} songs from {s.n} models.</p>
        {s.probe.playlistUrl ? (
          <a href={s.probe.playlistUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center px-4 py-2 rounded-md bg-neutral-900 text-white text-sm hover:bg-neutral-700">
            Open the playlist on Spotify →
          </a>
        ) : null}
      </div>
      <ArtistLine stats={artistStats([{ entries: s.entries }])} />
      <ol className="card mt-4 divide-y divide-[var(--soft)]">
        {s.entries.map((e, i) => (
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
            <span className="serif text-lg text-neutral-500 tabular-nums" title={`${e.models.length} of ${s.n} models`}>{e.models.length}</span>
          </li>
        ))}
      </ol>
      {s.noPick.length > 0 ? (
        <p className="text-xs text-neutral-500 mt-2">Named no song: {s.noPick.join(", ")}. Their full answers are on their model pages.</p>
      ) : null}
    </div>
  );
}

export function WrittenBody({ s }: { s: SongSection }) {
  return (
    <div className="card divide-y divide-[var(--soft)]">
      {s.originals.map((r) => (
        <div key={r.modelId} className="grid md:grid-cols-[14rem_1fr] gap-x-4 gap-y-1 px-4 py-3">
          <Link href={`/models/${r.modelId}`} className="text-sm font-medium hover:underline inline-flex items-start gap-2" style={{ color: colorForModel(r.modelId) }}><ModelLogo modelId={r.modelId} size={16} className="mt-0.5" />{r.modelName}</Link>
          <OriginalSong text={r.response} runId={r.runId} className="serif text-lg text-neutral-900" />
        </div>
      ))}
    </div>
  );
}

export function ArtistCard({ a }: { a: ArtistStat }) {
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

/** One line above a playlist: the artists with more than one song on it. */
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
