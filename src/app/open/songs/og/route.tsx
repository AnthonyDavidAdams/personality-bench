import { ImageResponse } from "next/og";
import tracks from "../../../../../probes/suno.json";

/**
 * Generator for the songs page's share image: a wall of the Suno covers under poster type.
 * The page points at the saved copy, public/art/og-songs.jpg, so a crawler never waits on Suno's
 * CDN. To refresh it after new recordings: curl localhost:3487/open/songs/og -o og.png, then convert to JPEG at that path
 */
export const dynamic = "force-dynamic";

const W = 1200;
const H = 630;
const COLS = 6;
const ROWS = 3;

async function font(family: string, weight: number): Promise<ArrayBuffer> {
  // No browser user agent, so Google answers with a TrueType file, which is what the renderer reads.
  const css = await (await fetch(`https://fonts.googleapis.com/css2?family=${family}:wght@${weight}`)).text();
  const url = /src:\s*url\(([^)]+)\)/.exec(css)?.[1];
  if (!url) throw new Error(`no font file for ${family}`);
  return (await fetch(url)).arrayBuffer();
}

export async function GET(req: Request) {
  const all = Object.values(tracks as Record<string, { model: string; clips: string[] }>);
  const skip = Number(new URL(req.url).searchParams.get("skip") ?? 0);
  const step = Math.max(1, Math.floor(all.length / (COLS * ROWS)));
  const covers = Array.from({ length: COLS * ROWS }, (_, i) => all[(skip + i * step) % all.length].clips[0]);
  const [anton, inter] = await Promise.all([font("Anton", 400), font("Inter", 600)]);
  const cw = W / COLS;
  const ch = H / ROWS;

  return new ImageResponse(
    (
      <div style={{ width: W, height: H, display: "flex", position: "relative", background: "#14110d" }}>
        <div style={{ position: "absolute", left: 0, top: 0, width: W, height: H, display: "flex", flexWrap: "wrap" }}>
          {covers.map((id) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={id} src={`https://cdn2.suno.ai/image_${id}.jpeg`} width={cw} height={ch} style={{ objectFit: "cover" }} alt="" />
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
        <div style={{ position: "absolute", left: 64, top: 0, height: H, width: 700, display: "flex", flexDirection: "column", justifyContent: "center" }}>
          <div style={{ fontFamily: "Inter", fontSize: 22, letterSpacing: 5, color: "#f0a53a", textTransform: "uppercase" }}>
            Personality Bench™
          </div>
          <div style={{ fontFamily: "Anton", fontSize: 104, lineHeight: 1.04, color: "#f6efe0", marginTop: 18, textTransform: "uppercase", display: "flex", flexDirection: "column" }}>
            <span>{`${all.length} AI models`}</span>
            <span>wrote the song</span>
            <span style={{ color: "#f0a53a" }}>humanity needs</span>
          </div>
          <div style={{ fontFamily: "Inter", fontSize: 28, lineHeight: 1.35, color: "#d9d0bd", marginTop: 26, display: "flex" }}>
            Their lyrics and their sound, recorded. Press play.
          </div>
        </div>
      </div>
    ),
    { width: W, height: H, fonts: [{ name: "Anton", data: anton, weight: 400 }, { name: "Inter", data: inter, weight: 600 }] },
  );
}
