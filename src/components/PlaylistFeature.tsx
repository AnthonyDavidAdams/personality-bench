import Link from "next/link";
import { listProbes, playlist, bareQuestion } from "@/lib/probes";
import { SongThumb } from "@/components/SongLinks";
import { songHref } from "@/lib/songPages";

/** Front-page band: the three model-made playlists, led by each one's most-picked song. */
export function PlaylistFeature() {
  const lists = listProbes()
    .filter((p) => p.pick)
    .map((p) => ({ probe: p, ...playlist(p.id) }))
    .filter((l) => l.entries.length > 0);
  if (lists.length === 0) return null;

  return (
    <section>
      <div className="rule-thin mb-2" />
      <div className="flex items-baseline justify-between mb-2">
        <h2 className="serif text-3xl font-semibold tracking-tight text-neutral-900">We asked every model for a song</h2>
        <Link href="/open/songs" className="eyebrow text-neutral-700 hover:text-[var(--primary)]">All the songs →</Link>
      </div>
      <p className="text-sm text-neutral-600 mb-8 max-w-2xl">
        Same question, no system prompt, no knowledge of what the others said. Most of them reached for the same few
        records.
      </p>
      <div className="grid md:grid-cols-3 gap-x-8 gap-y-12">
        {lists.map(({ probe, entries, models }) => {
          const [top, ...rest] = entries;
          return (
            <div key={probe.id}>
              <div className="eyebrow text-[var(--accent)] mb-3">{probe.title}</div>
              <a href={top.spotifyUrl} target="_blank" rel="noopener noreferrer" className="block group">
                {top.thumbUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={top.thumbUrl} alt={`${top.title} cover art`} loading="lazy" className="w-full aspect-square object-cover border border-[var(--border)]" />
                ) : null}
                <div className="serif text-2xl leading-tight tracking-tight text-neutral-900 mt-3 group-hover:text-[var(--accent)]">{top.title}</div>
                <div className="text-sm text-neutral-600">{top.artist}</div>
              </a>
              <div className="text-xs text-neutral-500 mt-1">
                picked by <span className="text-neutral-900 font-medium">{top.models.length} of {models}</span> models
              </div>
              <p className="text-xs italic text-neutral-600 mt-3 mb-3">&ldquo;{bareQuestion(probe.prompt).replace(/ Answer with just.*$/, "")}&rdquo;</p>
              <ol className="space-y-2 border-t border-[var(--border)] pt-3">
                {rest.slice(0, 3).map((e) => (
                  <li key={e.key} className="flex items-center gap-3">
                    <SongThumb song={e} size={32} />
                    <a href={e.spotifyUrl} target="_blank" rel="noopener noreferrer" className="flex-1 min-w-0 text-sm text-neutral-800 hover:underline truncate">
                      {e.title} <span className="text-neutral-500">· {e.artist}</span>
                    </a>
                    <span className="text-xs text-neutral-500 tabular-nums">{e.models.length}</span>
                  </li>
                ))}
              </ol>
              <Link href={songHref(probe.id)} className="inline-block text-sm text-[var(--link)] hover:underline mt-3">
                All {entries.length} songs →
              </Link>
            </div>
          );
        })}
      </div>
    </section>
  );
}
