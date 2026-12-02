import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { SITE_URL } from "@/lib/seo";
import { oddsRows, oddsSummary } from "@/lib/odds";

/** Share image for the p(doom) and p(bloom) page: the two medians and a strip of every model's pair. */
export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const W = 1200;
const H = 630;
const DOOM = "#6f8fef";
const BLOOM = "#f0a53a";
const pct = (v: number | null) => (v === null ? "?" : `${Math.round(v)}%`);

export async function GET() {
  try {
    const rows = oddsRows();
    const s = oddsSummary(rows);
    if (rows.length === 0) throw new Error("no data");
    const [anton, inter] = await Promise.all(["og-Anton.ttf", "og-Inter.ttf"].map((f) => readFile(path.join(process.cwd(), "public", "fonts", f))));
    const both = rows.filter((r) => r.doom !== null && r.bloom !== null).sort((a, b) => a.doom! - b.doom!);
    const stripW = W - 128;
    const colW = stripW / Math.max(1, both.length);
    const stripH = 150;
    return new ImageResponse(
      (
        <div style={{ width: W, height: H, display: "flex", flexDirection: "column", background: "#14110d", padding: "52px 64px", color: "#f6efe0" }}>
          <div style={{ fontFamily: "Inter", fontSize: 22, letterSpacing: 5, color: BLOOM, textTransform: "uppercase" }}>Personality Bench™</div>
          <div style={{ fontFamily: "Anton", fontSize: 76, lineHeight: 1.05, textTransform: "uppercase", marginTop: 12, display: "flex" }}>
            {`We asked ${s.asked} AI models the odds`}
          </div>
          <div style={{ display: "flex", marginTop: 22 }}>
            <div style={{ display: "flex", flexDirection: "column", width: 420 }}>
              <div style={{ fontFamily: "Anton", fontSize: 150, lineHeight: 1, color: DOOM, display: "flex" }}>{pct(s.doomMedian)}</div>
              <div style={{ fontFamily: "Inter", fontSize: 26, color: "#d9d0bd", display: "flex" }}>median p(doom)</div>
            </div>
            <div style={{ display: "flex", flexDirection: "column" }}>
              <div style={{ fontFamily: "Anton", fontSize: 150, lineHeight: 1, color: BLOOM, display: "flex" }}>{pct(s.bloomMedian)}</div>
              <div style={{ fontFamily: "Inter", fontSize: 26, color: "#d9d0bd", display: "flex" }}>median p(bloom)</div>
            </div>
          </div>
          <div style={{ display: "flex", position: "relative", width: stripW, height: stripH, marginTop: 26 }}>
            {both.map((r, i) => {
              const yd = stripH - 8 - (r.doom! / 100) * (stripH - 16);
              const yb = stripH - 8 - (r.bloom! / 100) * (stripH - 16);
              const cx = i * colW + colW / 2;
              return (
                <div key={r.modelId} style={{ display: "flex" }}>
                  <div style={{ position: "absolute", left: cx - 1, top: Math.min(yd, yb), width: 2, height: Math.abs(yd - yb), background: "#4a4438" }} />
                  <div style={{ position: "absolute", left: cx - 6, top: yd - 6, width: 12, height: 12, borderRadius: 6, background: DOOM }} />
                  <div style={{ position: "absolute", left: cx - 6, top: yb - 6, width: 12, height: 12, borderRadius: 6, background: BLOOM }} />
                </div>
              );
            })}
          </div>
        </div>
      ),
      { width: W, height: H, fonts: [{ name: "Anton", data: anton, weight: 400 }, { name: "Inter", data: inter, weight: 600 }], headers: { "Cache-Control": "public, max-age=3600, s-maxage=86400" } },
    );
  } catch {
    return Response.redirect(`${SITE_URL}/art/hero.png`, 302);
  }
}
