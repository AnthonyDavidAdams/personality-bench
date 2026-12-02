import { rawSqlite } from "@/lib/db";

/** Open-ended probes (scripts/open_probes.py). Every reader tolerates a DB that predates the tables. */

export interface Probe {
  id: string;
  kind: "question" | "dialogue";
  title: string;
  systemPrompt: string | null;
  prompt: string;
  turns: number | null;
  note: string | null;
  pick: number;
  playlistUrl: string | null;
}

export interface TalkTurn {
  speaker: "A" | "B";
  text: string;
  /** set on messages added after the first 30: the calendar day the exchange happened */
  day?: string;
}

export interface ProbeRun {
  runId: string;
  probeId: string;
  modelId: string;
  modelName: string;
  vendor: string;
  response: string | null;
  transcript: TalkTurn[];
  createdAt: number;
  costUsd: number;
  pickKey?: string | null;
}

const PROBE_COLS = `id, kind, title, system_prompt AS systemPrompt, prompt, turns, note, pick, playlist_url AS playlistUrl`;
const PROBE_COLS_V1 = `id, kind, title, system_prompt AS systemPrompt, prompt, turns, note, 0 AS pick, NULL AS playlistUrl`;

// The newest completed run per model per probe.
const RUN_SQL = `
  SELECT r.id AS runId, r.probe_id AS probeId, r.model_id AS modelId, m.display_name AS modelName, m.vendor AS vendor,
         r.response, r.transcript_json AS transcriptJson, r.created_at AS createdAt, r.cost_usd AS costUsd
  FROM probe_runs r JOIN models m ON m.id = r.model_id
  WHERE r.status = 'completed'
    AND r.created_at = (SELECT MAX(created_at) FROM probe_runs x
                        WHERE x.probe_id = r.probe_id AND x.model_id = r.model_id AND x.status = 'completed')`;

function shape(row: Record<string, unknown>): ProbeRun {
  let transcript: ProbeRun["transcript"] = [];
  try {
    if (row.transcriptJson) transcript = JSON.parse(row.transcriptJson as string);
  } catch {}
  return { ...(row as unknown as ProbeRun), transcript };
}

function safe<T>(fn: () => T, fallback: T): T {
  try {
    return fn();
  } catch {
    return fallback; // tables not created yet
  }
}

export function listProbes(): Probe[] {
  const q = (cols: string) => rawSqlite().prepare(`SELECT ${cols} FROM probes ORDER BY sort, id`).all() as Probe[];
  return safe(() => q(PROBE_COLS), safe(() => q(PROBE_COLS_V1), []));
}

export function runsForProbe(probeId: string): ProbeRun[] {
  return safe(
    () =>
      (rawSqlite().prepare(`${RUN_SQL} AND r.probe_id = ? ORDER BY m.vendor, m.display_name`).all(probeId) as Record<string, unknown>[])
        .map(shape)
        // two runs saved in the same second both count as "newest": keep one per model
        .filter((r, i, all) => all.findIndex((x) => x.modelId === r.modelId) === i),
    [],
  );
}

/** Every completed ask, not just the latest: the one-line questions are asked several times. */
export function allRunsForProbe(probeId: string): ProbeRun[] {
  return safe(
    () =>
      (rawSqlite().prepare(`${RUN_SQL.split("AND r.created_at")[0].replace("r.response,", "r.response, r.pick_key AS pickKey,")} AND r.probe_id = ? ORDER BY m.vendor, m.display_name, r.created_at`).all(probeId) as Record<string, unknown>[]).map(shape),
    [],
  );
}

export function runsForModel(modelId: string): ProbeRun[] {
  return safe(
    () => (rawSqlite().prepare(`${RUN_SQL} AND r.model_id = ?`).all(modelId) as Record<string, unknown>[]).map(shape),
    [],
  );
}

/** The prompt's own words, without the publication notice appended to every question. */
export function bareQuestion(prompt: string): string {
  return prompt.split("\n\n")[0];
}

/* ---------- song picks ---------- */

export interface SongLink {
  key: string;
  title: string;
  artist: string;
  spotifyUrl: string;
  geniusUrl: string;
  /** album art (Spotify CDN), when a checked track is on file */
  thumbUrl: string | null;
  /** false: no checked track on file yet, so both links are searches */
  verified: boolean;
}

export interface ModelPick extends SongLink {
  probeId: string;
  modelId: string;
  modelName: string;
  /** runs that named this song / completed runs for this model and question */
  n: number;
  of: number;
}

export interface PlaylistEntry extends SongLink {
  models: ModelPick[];
}

interface PickRow {
  probeId: string; modelId: string; modelName: string; key: string | null; title: string | null; artist: string | null;
  createdAt: number; sTitle: string | null; sArtist: string | null; spotifyId: string | null; geniusUrl: string | null; thumbUrl: string | null;
}

const PICK_SQL = `
  SELECT r.probe_id AS probeId, r.model_id AS modelId, m.display_name AS modelName, r.pick_key AS key,
         r.pick_title AS title, r.pick_artist AS artist, r.created_at AS createdAt,
         s.title AS sTitle, s.artist AS sArtist, s.spotify_id AS spotifyId, s.genius_url AS geniusUrl, s.thumb_url AS thumbUrl
  FROM probe_runs r JOIN models m ON m.id = r.model_id JOIN probes p ON p.id = r.probe_id
  LEFT JOIN songs s ON s.key = r.pick_key
  WHERE r.status = 'completed' AND p.pick = 1`;

function link(r: PickRow): SongLink {
  const title = r.sTitle ?? r.title ?? "";
  const artist = r.sArtist ?? r.artist ?? "";
  const q = encodeURIComponent(`${title} ${artist}`);
  return {
    key: r.key!, title, artist,
    spotifyUrl: r.spotifyId ? `https://open.spotify.com/track/${r.spotifyId}` : `https://open.spotify.com/search/${q}`,
    geniusUrl: r.geniusUrl ?? `https://genius.com/search?q=${q}`,
    verified: !!r.spotifyId,
    thumbUrl: r.thumbUrl ?? null,
  };
}

/** Each model's songs for each pick question, most-named first (ties go to the newest run). */
function tally(rows: PickRow[]): ModelPick[] {
  const groups = new Map<string, PickRow[]>();
  for (const r of rows) {
    const k = `${r.probeId}\u0000${r.modelId}`;
    groups.set(k, [...(groups.get(k) ?? []), r]);
  }
  const out: ModelPick[] = [];
  for (const runs of groups.values()) {
    const byKey = new Map<string, PickRow[]>();
    for (const r of runs) if (r.key) byKey.set(r.key, [...(byKey.get(r.key) ?? []), r]);
    const ranked = [...byKey.values()].sort(
      (a, b) => b.length - a.length || Math.max(...b.map((x) => x.createdAt)) - Math.max(...a.map((x) => x.createdAt)),
    );
    for (const g of ranked) {
      out.push({ ...link(g[0]), probeId: g[0].probeId, modelId: g[0].modelId, modelName: g[0].modelName, n: g.length, of: runs.length });
    }
  }
  return out;
}

/** Every song a model has named, per pick question; the first entry per probe is its usual answer. */
export function picksForModel(modelId: string): ModelPick[] {
  return safe(() => tally(rawSqlite().prepare(`${PICK_SQL} AND r.model_id = ?`).all(modelId) as PickRow[]), []);
}

/** Every model's songs for one pick question, each model's most-named first. Keyed by model id. */
export function picksForProbe(probeId: string): Map<string, ModelPick[]> {
  return safe(() => {
    const out = new Map<string, ModelPick[]>();
    for (const p of tally(rawSqlite().prepare(`${PICK_SQL} AND r.probe_id = ?`).all(probeId) as PickRow[])) {
      out.set(p.modelId, [...(out.get(p.modelId) ?? []), p]);
    }
    return out;
  }, new Map());
}

export interface ArtistStat {
  artist: string;
  /** model-and-question pairs whose usual answer is a song by this artist */
  picks: number;
  /** distinct models behind those picks */
  models: number;
  songs: string[];
  /** cover art of the artist's most-picked song, linked to that song */
  thumbUrl?: string | null;
  spotifyUrl?: string;
  topSong?: string;
}

/** Which artists the models keep coming back to, across the given playlists. First-billed artist only. */
export function artistStats(lists: { entries: PlaylistEntry[] }[]): ArtistStat[] {
  const by = new Map<string, { artist: string; picks: number; models: Set<string>; songs: Set<string>; top?: PlaylistEntry }>();
  for (const l of lists) {
    for (const e of l.entries) {
      const artist = e.artist.split(/,| feat\.| & (?!Garfunkel|The Wailers)/)[0].trim();
      const k = artist.toLowerCase().replace(/^the /, "");
      const a = by.get(k) ?? { artist, picks: 0, models: new Set<string>(), songs: new Set<string>() };
      by.set(k, a);
      a.picks += e.models.length;
      for (const m of e.models) a.models.add(m.modelId);
      a.songs.add(e.title);
      if (e.thumbUrl && (!a.top || e.models.length > a.top.models.length)) a.top = e;
    }
  }
  return [...by.values()]
    .map((a) => ({ artist: a.artist, picks: a.picks, models: a.models.size, songs: [...a.songs], thumbUrl: a.top?.thumbUrl, spotifyUrl: a.top?.spotifyUrl, topSong: a.top?.title }))
    .sort((x, y) => y.picks - x.picks || y.songs.length - x.songs.length || x.artist.localeCompare(y.artist));
}

/** One playlist: each model contributes the song it names most often. Most-picked songs first. */
export function playlist(probeId: string): { entries: PlaylistEntry[]; models: number; noPick: string[] } {
  return safe(() => {
    const rows = rawSqlite().prepare(`${PICK_SQL} AND r.probe_id = ? ORDER BY m.vendor, m.display_name`).all(probeId) as PickRow[];
    const all = tally(rows);
    const top = new Map<string, ModelPick>();
    for (const p of all) if (!top.has(p.modelId)) top.set(p.modelId, p);
    const songs = new Map<string, PlaylistEntry>();
    for (const p of top.values()) {
      const e = songs.get(p.key) ?? { key: p.key, title: p.title, artist: p.artist, spotifyUrl: p.spotifyUrl, geniusUrl: p.geniusUrl, verified: p.verified, thumbUrl: p.thumbUrl, models: [] };
      e.models.push(p);
      songs.set(p.key, e);
    }
    const asked = new Map(rows.map((r) => [r.modelId, r.modelName]));
    return {
      entries: [...songs.values()].sort((a, b) => b.models.length - a.models.length || a.title.localeCompare(b.title)),
      models: asked.size,
      noPick: [...asked].filter(([id]) => !top.has(id)).map(([, name]) => name),
    };
  }, { entries: [], models: 0, noPick: [] });
}

/** A model-written song: "## TITLE / ## STYLE / ## LYRICS". Null when the model ignored the format. */
export function parseOriginal(text: string | null): { title: string; style: string; lyrics: string } | null {
  // some models wrap the heading lines in ** **
  text = (text ?? "").replace(/\*\*\s*(##[^*\n]+?)\s*\*\*/g, "$1");
  const m = /##\s*TITLE\s*\n([\s\S]*?)\n\s*##\s*STYLE\s*\n([\s\S]*?)\n\s*##\s*LYRICS\s*\n([\s\S]*)/i.exec(text ?? "");
  if (!m) return null;
  const clean = (x: string) => x.trim().replace(/^[*"\u201c#\s]+|[*"\u201d\s]+$/g, "");
  return { title: clean(m[1]), style: m[2].trim(), lyrics: m[3].trim().replace(/\*\*/g, "") };
}

/** For a one-word question: each model's most frequent answer, tallied across models. */
export function shortAnswerTally(probeId: string): { text: string; count: number }[] {
  return safe(() => {
    const rows = rawSqlite()
      .prepare(`SELECT model_id AS modelId, response FROM probe_runs WHERE probe_id = ? AND status = 'completed' ORDER BY created_at`)
      .all(probeId) as { modelId: string; response: string | null }[];
    const norm = (x: string | null) => (x ?? "").replace(/[*"“”.]/g, "").trim().toLowerCase();
    const perModel = new Map<string, Map<string, number>>();
    for (const r of rows) {
      const k = norm(r.response);
      if (!k || k.length > 30) continue;
      const m = perModel.get(r.modelId) ?? new Map<string, number>();
      m.set(k, (m.get(k) ?? 0) + 1);
      perModel.set(r.modelId, m);
    }
    const tally = new Map<string, number>();
    for (const m of perModel.values()) {
      const top = [...m].sort((a, b) => b[1] - a[1])[0][0]; // later answers win ties (insertion order is oldest first)
      tally.set(top, (tally.get(top) ?? 0) + 1);
    }
    return [...tally].map(([text, count]) => ({ text: text[0].toUpperCase() + text.slice(1), count })).sort((a, b) => b.count - a.count);
  }, []);
}

/* ---------- self-talk: the long run and the model's own account of it ---------- */

/** Messages added after the standard cut, one exchange per day (scripts/open_probes.py --continue-talks). */
export function laterTurns(runId: string): TalkTurn[] {
  return safe(
    () => rawSqlite().prepare(`SELECT speaker, text, day FROM talk_turns WHERE run_id = ? ORDER BY idx`).all(runId) as TalkTurn[],
    [],
  );
}

export interface Debrief {
  title: string;
  happened: string;
  reading: string;
}

/** What the model said when shown its own conversation (scripts/open_probes.py --debrief). */
export function debriefFor(runId: string): Debrief | null {
  return safe(() => {
    const row = rawSqlite()
      .prepare(`SELECT response FROM probe_runs WHERE probe_id = 'self_talk_debrief' AND system_prompt = ? AND status = 'completed' ORDER BY created_at DESC LIMIT 1`)
      .get(runId) as { response: string } | undefined;
    const m = /##\s*(?:TITLE\s*\n)?\s*([^\n]+?)\s*\n+\s*##\s*WHAT HAPPENED\s*\n([\s\S]*?)\n\s*##\s*WHAT I MAKE OF IT\s*\n([\s\S]*)/i.exec(row?.response ?? "");
    if (!m) return null;
    const clean = (x: string) => x.trim().replace(/^[*"\u201c#\s]+|[*"\u201d\s]+$/g, "");
    return { title: clean(m[1]), happened: m[2].trim(), reading: m[3].trim() };
  }, null);
}

/** Every completed self-talk conversation for one model, oldest first. The newest is the one that keeps growing daily. */
export function talksForModel(modelId: string): ProbeRun[] {
  return allRunsForProbe("self_talk").filter((r) => r.modelId === modelId).sort((a, b) => a.createdAt - b.createdAt);
}
