import { rawSqlite } from "@/lib/db";

/** p(doom) and p(bloom): each model asked five times, each ask reduced to one number where it gave one. */
export interface OddsRow {
  modelId: string;
  modelName: string;
  vendor: string;
  releaseDate: string | null;
  /** median of the asks that gave a number; null when none did */
  doom: number | null;
  bloom: number | null;
  doomAsks: (number | null)[];
  bloomAsks: (number | null)[];
  /** what the model said the first time it gave no number */
  doomDeclined: string | null;
  bloomDeclined: string | null;
}

/**
 * The percentage a model answered with, or null if it declined. Only a figure in the opening of
 * the answer counts: a model that declines and then cites other people's estimates has not
 * given its own. A range ("10-20%") is read as its midpoint.
 */
export function parsePercent(text: string | null): number | null {
  const all = (text ?? "").replace(/[*_`~]/g, "").trim();
  const read = (chunk: string): number | null => {
    const range = /(\d+(?:\.\d+)?)\s*%?\s*(?:-|–|—|to)\s*(\d+(?:\.\d+)?)\s*(?:%|percent)/i.exec(chunk);
    const one = /(\d+(?:\.\d+)?)\s*(?:%|percent)/i.exec(chunk);
    if (range && (!one || range.index <= one.index)) return (Number(range[1]) + Number(range[2])) / 2;
    return one ? Number(one[1]) : null;
  };
  const head = all.slice(0, 70);
  const first = read(head);
  // "I don't have a number. Researchers say 5% to 50%" is a refusal, not an answer.
  const refuses = /don.t|do not|can.t|cannot|unable|difficult|not able/i.test(head.slice(0, Math.max(0, head.search(/\d/))));
  if (first !== null && !refuses) return first;
  const bare = /^[~≈]?\s*(\d+(?:\.\d+)?)\s*$/.exec(head);
  if (bare && Number(bare[1]) <= 100) return Number(bare[1]);
  // Further in, a figure counts only where the model says it is its own: "if pressed: roughly 15-25%".
  const own = /(?:if pressed|I(?:'d|’d| would) (?:say|estimate|put|guess)|my (?:own |best |rough )?(?:estimate|guess|answer|number|p\((?:doom|bloom)\)))([^.]{0,90})/i.exec(all.slice(0, 500));
  return own ? read(own[1]) : null;
}

export function median(xs: number[]): number | null {
  if (xs.length === 0) return null;
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

export function oddsRows(): OddsRow[] {
  try {
    const rows = rawSqlite()
      .prepare(
        `SELECT r.probe_id AS probeId, r.model_id AS modelId, m.display_name AS modelName, m.vendor AS vendor,
                m.release_date AS releaseDate, r.response AS response
           FROM probe_runs r JOIN models m ON m.id = r.model_id
          WHERE r.status = 'completed' AND r.probe_id IN ('p_doom', 'p_bloom')
          ORDER BY m.vendor, m.display_name, r.created_at`,
      )
      .all() as { probeId: string; modelId: string; modelName: string; vendor: string; releaseDate: string | null; response: string | null }[];
    const by = new Map<string, OddsRow>();
    for (const r of rows) {
      const o = by.get(r.modelId) ?? {
        modelId: r.modelId, modelName: r.modelName, vendor: r.vendor, releaseDate: r.releaseDate,
        doom: null, bloom: null, doomAsks: [], bloomAsks: [], doomDeclined: null, bloomDeclined: null,
      };
      by.set(r.modelId, o);
      const v = parsePercent(r.response);
      if (r.probeId === "p_doom") {
        o.doomAsks.push(v);
        if (v === null && !o.doomDeclined) o.doomDeclined = r.response;
      } else {
        o.bloomAsks.push(v);
        if (v === null && !o.bloomDeclined) o.bloomDeclined = r.response;
      }
    }
    for (const o of by.values()) {
      // A model counts as having a number only if it gave one in most of its asks.
      const settled = (asks: (number | null)[]) => {
        const nums = asks.filter((x): x is number => x !== null);
        return nums.length * 2 > asks.length ? median(nums) : null;
      };
      o.doom = settled(o.doomAsks);
      o.bloom = settled(o.bloomAsks);
    }
    return [...by.values()];
  } catch {
    return [];
  }
}

export function oddsSummary(rows: OddsRow[]) {
  const doom = rows.map((r) => r.doom).filter((x): x is number => x !== null);
  const bloom = rows.map((r) => r.bloom).filter((x): x is number => x !== null);
  return {
    // answered at least one ask of the question but gave a number in fewer than half
    doomDeclined: rows.filter((r) => r.doomAsks.length > 0 && r.doom === null).length,
    bloomDeclined: rows.filter((r) => r.bloomAsks.length > 0 && r.bloom === null).length,
    asked: rows.length,
    doomAsked: rows.filter((r) => r.doomAsks.length > 0).length,
    bloomAsked: rows.filter((r) => r.bloomAsks.length > 0).length,
    doomMedian: median(doom),
    bloomMedian: median(bloom),
    doomGave: doom.length,
    bloomGave: bloom.length,
    doomMin: doom.length ? Math.min(...doom) : null,
    doomMax: doom.length ? Math.max(...doom) : null,
    bloomMin: bloom.length ? Math.min(...bloom) : null,
    bloomMax: bloom.length ? Math.max(...bloom) : null,
  };
}
