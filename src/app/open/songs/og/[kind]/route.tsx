import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { SITE_URL } from "@/lib/seo";
import { songSections } from "@/lib/songPages";

/**
 * Share images for the song pages: a wall of cover art under poster type. Drawn from live data, so
 * the model count and the most-picked song follow the database. Each drawing is kept in memory
 * for a day, and redrawn at once when its numbers change.
 */
export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const W = 1200;
const H = 630;
const COLS = 6;
const ROWS = 3;
const DAY = 24 * 60 * 60 * 1000;
const drawn = new Map<string, { key: string; at: number; png: ArrayBuffer }>();

/** Fetch a cover as a data URI; a cover that fails is left out, not allowed to break the image. */
async function cover(url: string): Promise<string | null> {
  try {
    const r = await fetch(url, { headers: { "User-Agent": "Mozilla/5.0 (personality-bench share image)" }, signal: AbortSignal.timeout(8000) });
    const type = r.headers.get("content-type") ?? "";
    if (!r.ok || !/image\/(jpeg|png)/.test(type)) return null;
    return `data:${type.split(";")[0]};base64,${Buffer.from(await r.arrayBuffer()).toString("base64")}`;
  } catch {
    return null;
  }
}

export async function GET(_req: Request, { params }: { params: Promise<{ kind: string }> }) {
  const { kind } = await params;
  try {
    const sections = songSections();
    const one = sections.find((s) => s.slug === kind);
    if (!one && kind !== "all") return new Response("Not found", { status: 404 });
    const n = Math.max(0, ...sections.map((s) => s.n));
    const poster = one ? one.poster : [`${n} AI models`, "on the song", "humanity needs"];
    const sub = one ? one.sub : "The songs they picked, and the ones they wrote and we recorded.";
    // the index page mixes the playlists' top covers with the written songs' covers
    const urls = one ? one.covers : sections.flatMap((s) => (s.slug === "written" ? s.covers.filter((_, i) => i % 5 === 0) : s.covers.slice(0, 3)));

    const key = [poster.join("|"), sub, urls.length].join("~");
    const had = drawn.get(kind);
    let png = had && had.key === key && Date.now() - had.at < DAY ? had.png : null;

    if (!png) {
      const want = urls.slice(0, COLS * ROWS);
      const got = (await Promise.all(want.map(cover))).filter((x): x is string => !!x);
      if (got.length === 0) throw new Error("no covers");
      const [anton, inter] = await Promise.all(
        ["og-Anton.ttf", "og-Inter.ttf"].map((f) => readFile(path.join(process.cwd(), "public", "fonts", f))),
      );
      const cw = W / COLS;
      const ch = H / ROWS;
      // The right-hand columns are the ones left uncovered by the type, so the best covers go there.
      const cells = Array.from({ length: COLS * ROWS }, (_, i) => {
        const r = Math.floor(i / COLS);
        const c = i % COLS;
        return got[((COLS - 1 - c) * ROWS + r) % got.length];
      });
      const image = new ImageResponse(
        (
          <div style={{ width: W, height: H, display: "flex", position: "relative", background: "#14110d" }}>
            <div style={{ position: "absolute", left: 0, top: 0, width: W, height: H, display: "flex", flexWrap: "wrap" }}>
              {cells.map((src, i) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img key={i} src={src} width={cw} height={ch} style={{ objectFit: "cover" }} alt="" />
              ))}
            </div>
            <div
              style={{
                position: "absolute",
                left: 0,
                top: 0,
                width: W,
                height: H,
                display: "flex",
                background: "linear-gradient(90deg, rgba(20,17,13,0.97) 0%, rgba(20,17,13,0.94) 42%, rgba(20,17,13,0.55) 68%, rgba(20,17,13,0.12) 100%)",
              }}
            />
            <div style={{ position: "absolute", left: 64, top: 0, height: H, width: 720, display: "flex", flexDirection: "column", justifyContent: "center" }}>
              <div style={{ fontFamily: "Inter", fontSize: 22, letterSpacing: 5, color: "#f0a53a", textTransform: "uppercase" }}>Personality Bench™</div>
              <div style={{ fontFamily: "Anton", fontSize: 104, lineHeight: 1.04, color: "#f6efe0", marginTop: 18, textTransform: "uppercase", display: "flex", flexDirection: "column" }}>
                <span>{poster[0]}</span>
                <span>{poster[1]}</span>
                <span style={{ color: "#f0a53a" }}>{poster[2]}</span>
              </div>
              <div style={{ fontFamily: "Inter", fontSize: 28, lineHeight: 1.35, color: "#d9d0bd", marginTop: 26, display: "flex", maxWidth: 640 }}>{sub}</div>
            </div>
          </div>
        ),
        { width: W, height: H, fonts: [{ name: "Anton", data: anton, weight: 400 }, { name: "Inter", data: inter, weight: 600 }] },
      );
      png = await image.arrayBuffer();
      drawn.set(kind, { key, at: Date.now(), png });
    }
    return new Response(png, { headers: { "Content-Type": "image/png", "Cache-Control": "public, max-age=3600, s-maxage=86400" } });
  } catch {
    // never leave a shared link without a picture
    return Response.redirect(`${SITE_URL}/art/og-songs.jpg`, 302);
  }
}
