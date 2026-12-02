import type { SongLink } from "@/lib/probes";

/** Album art (when we have a checked track), linked to Spotify. */
export function SongThumb({ song, size = 40 }: { song: SongLink; size?: number }) {
  return (
    <a href={song.spotifyUrl} target="_blank" rel="noopener noreferrer" className="flex-shrink-0 block" title={song.verified ? "Play on Spotify" : "Search Spotify"}>
      {song.thumbUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={song.thumbUrl} alt={`${song.title} cover art`} width={size} height={size} loading="lazy" className="rounded-sm object-cover" style={{ width: size, height: size }} />
      ) : (
        <span className="flex items-center justify-center rounded-sm bg-[var(--soft-2)] text-neutral-500" style={{ width: size, height: size, fontSize: size / 2.2 }} aria-hidden>♪</span>
      )}
    </a>
  );
}

/** "Title, Artist" linked to Spotify, with a small lyrics link to Genius. */
export function SongLinks({ song, className = "" }: { song: SongLink; className?: string }) {
  return (
    <span className={className}>
      <a href={song.spotifyUrl} target="_blank" rel="noopener noreferrer" className="hover:underline" title={song.verified ? "Play on Spotify" : "Search Spotify"}>
        {song.title}
        <span className="text-neutral-500">, {song.artist}</span>
      </a>
      <a href={song.geniusUrl} target="_blank" rel="noopener noreferrer" className="ml-2 text-xs font-sans text-[var(--link)] hover:underline whitespace-nowrap">
        lyrics
      </a>
    </span>
  );
}
