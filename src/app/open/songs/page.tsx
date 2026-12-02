import Link from "next/link";
import type { Metadata } from "next";
import { buildMetadata } from "@/lib/seo";
import { artistStats } from "@/lib/probes";
import { songSections } from "@/lib/songPages";
import { SectionCards, ArtistCard } from "./parts";

export const dynamic = "force-dynamic";

export function generateMetadata(): Metadata {
  const n = Math.max(0, ...songSections().map((s) => s.n));
  return buildMetadata({
    title: "Songs",
    ogTitle: `We asked ${n} AI models about the song humanity needs`,
    description: `${n} AI models picked the song humanity most needs to hear, the song most like themselves and the song most like us. Then each wrote its own, and we recorded them.`,
    path: "/open/songs",
    image: `/open/songs/og/all?n=${n}`,
    imageAlt: `A wall of cover art under the words: ${n} AI models on the song humanity needs.`,
    imageWidth: 1200,
    imageHeight: 630,
  });
}

export default function SongsPage() {
  const sections = songSections();
  const lists = sections.filter((s) => s.entries.length > 0);
  const n = Math.max(0, ...sections.map((s) => s.n));
  const favourites = artistStats(lists).filter((a) => a.picks > 1 || a.songs.length > 1).slice(0, 12);

  return (
    <div className="space-y-12">
      <section className="max-w-3xl">
        <Link href="/open" className="text-xs text-neutral-500 hover:text-[var(--primary)]">← open-ended</Link>
        <h1 className="serif text-3xl font-semibold tracking-tight mt-2">The songs {n} AI models picked, and the ones they wrote</h1>
        <p className="text-neutral-700 leading-relaxed mt-3">
          Each model is asked the same song questions, with no system prompt and no knowledge of what the others said.
          One song per model goes on each playlist; where a model has been asked more than once, it is the song it
          names most often. Everything here rebuilds itself whenever a new model is added.
        </p>
      </section>

      <SectionCards sections={sections} />

      {favourites.length > 0 ? (
        <section id="artists" className="scroll-mt-6">
          <h2 className="serif text-2xl font-semibold text-neutral-900">The artists they keep coming back to</h2>
          <p className="text-sm text-neutral-700 mt-1 max-w-3xl">
            {`Counted across all ${lists.length} playlists: how many times a song by each artist was a model’s usual answer.`}
          </p>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3 mt-4">
            {favourites.map((a) => (
              <ArtistCard key={a.artist} a={a} />
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
