import { listProbes, playlist, runsForProbe, bareQuestion, type Probe, type PlaylistEntry, type ProbeRun } from "@/lib/probes";
import { sunoClips } from "@/lib/suno";

/** The four song pages. Each is its own article at /open/songs/<slug>, with its own share image. */
const SLUGS: Record<string, string> = {
  song_original: "written",
  song: "humanity-needs",
  song_self: "most-like-the-model",
  song_humans: "most-like-us",
};

export function songHref(probeId: string): string {
  return SLUGS[probeId] ? `/open/songs/${SLUGS[probeId]}` : "/open/songs";
}

export interface SongSection {
  slug: string;
  probe: Probe;
  href: string;
  /** how many models answered; every headline is built from this, so it moves when a model is added */
  n: number;
  /** short name for cards and links */
  label: string;
  /** page heading and share title */
  title: string;
  description: string;
  /** three short lines for the share image */
  poster: [string, string, string];
  /** one line under the poster type, and on cards */
  sub: string;
  /** cover art, best first */
  covers: string[];
  question: string;
  entries: PlaylistEntry[];
  noPick: string[];
  originals: ProbeRun[];
}

export function songSections(): SongSection[] {
  const probes = new Map(listProbes().map((p) => [p.id, p]));
  const out: SongSection[] = [];

  const written = probes.get("song_original");
  if (written) {
    const originals = runsForProbe(written.id);
    const n = originals.length;
    if (n > 0) {
      out.push({
        slug: SLUGS[written.id], probe: written, href: songHref(written.id), n,
        label: "Songs they wrote",
        title: `${n} AI models wrote the song humanity needs to hear`,
        description: `We asked ${n} AI models to write the song humanity most needs to hear right now: a title, the lyrics, and how it should sound. Then we recorded every one of them.`,
        poster: [`${n} AI models`, "wrote the song", "humanity needs"],
        sub: "Their lyrics and their sound, recorded. Press play.",
        covers: originals.map((r) => sunoClips(r.runId)[0]).filter(Boolean).map((id) => `https://cdn2.suno.ai/image_${id}.jpeg`),
        question: bareQuestion(written.prompt),
        entries: [], noPick: [], originals,
      });
    }
  }

  const copy: Record<string, { label: string; tail: string; last: string; about: string }> = {
    song: { label: "The song humanity needs", tail: "picked the song humanity most needs to hear", last: "humanity needs", about: "which song humanity most needs to hear right now" },
    song_self: { label: "The song most like the model", tail: "picked the song most like themselves", last: "most like them", about: "which song is most like the model itself" },
    song_humans: { label: "The song most like us", tail: "picked the song most like us", last: "most like us", about: "which song is most like humanity" },
  };
  for (const [id, c] of Object.entries(copy)) {
    const probe = probes.get(id);
    if (!probe) continue;
    const pl = playlist(id);
    const top = pl.entries[0];
    if (!top) continue;
    const n = pl.models;
    out.push({
      slug: SLUGS[id], probe, href: songHref(id), n,
      label: c.label,
      title: `${n} AI models ${c.tail}`,
      description: `We asked ${n} AI models ${c.about}. ${top.models.length} of them said "${top.title}" by ${top.artist}. The whole playlist, with every pick credited.`,
      poster: [`${n} AI models`, "picked the song", c.last],
      sub: `Most picked: ${top.title}, ${top.artist}. ${top.models.length} of ${n}.`,
      covers: pl.entries.map((e) => e.thumbUrl).filter((u): u is string => !!u),
      question: bareQuestion(probe.prompt).replace(/ Answer with just.*$/, ""),
      entries: pl.entries, noPick: pl.noPick, originals: [],
    });
  }
  return out;
}
