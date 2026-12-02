import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { buildMetadata } from "@/lib/seo";
import { songSections } from "@/lib/songPages";
import { SectionCards, PlaylistBody, WrittenBody } from "../parts";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ section: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { section } = await params;
  const s = songSections().find((x) => x.slug === section);
  if (!s) return buildMetadata({ title: "Songs", description: "The songs the models picked and wrote.", path: "/open/songs" });
  return buildMetadata({
    title: s.label,
    ogTitle: s.title,
    description: s.description,
    path: s.href,
    // the count is in the address so a preview cached for 52 models is not reused for 53
    image: `/open/songs/og/${s.slug}?n=${s.n}`,
    imageAlt: `A wall of cover art under the words: ${s.poster.join(" ")}.`,
    imageWidth: 1200,
    imageHeight: 630,
    type: "article",
  });
}

export default async function SongSectionPage({ params }: Params) {
  const { section } = await params;
  const sections = songSections();
  const s = sections.find((x) => x.slug === section);
  if (!s) notFound();
  const written = s.slug === "written";

  return (
    <div className="space-y-12">
      <article>
        <header className="max-w-3xl">
          <Link href="/open/songs" className="text-xs text-neutral-500 hover:text-[var(--primary)]">← all the songs</Link>
          <div className="text-xs uppercase tracking-widest text-[var(--accent)] mt-4">{written ? "Written and recorded" : "Playlist"}</div>
          <h1 className="serif text-3xl md:text-4xl font-semibold tracking-tight mt-1 leading-tight">{s.title}</h1>
          {written ? (
            <p className="text-neutral-700 leading-relaxed mt-3">
              Each model was asked to write the song humanity most needs to hear right now: a title, the lyrics, and a
              description of how it should sound. The words and the sound brief are published exactly as returned. Each
              one was then recorded on Suno from that brief, in two takes, with nothing rewritten.
            </p>
          ) : (
            <p className="text-neutral-700 leading-relaxed mt-3">
              Every model got the same question, <span className="italic">&ldquo;{s.question}&rdquo;</span>, with no system
              prompt and no knowledge of what the others said. Each model contributes one song: the one it names most
              often across five asks. {s.sub}
            </p>
          )}
        </header>
        <div className="mt-6">{written ? <WrittenBody s={s} /> : <PlaylistBody s={s} />}</div>
      </article>

      <section>
        <h2 className="serif text-2xl font-semibold text-neutral-900 mb-4">Keep listening</h2>
        <SectionCards sections={sections} current={s.slug} />
      </section>
    </div>
  );
}
