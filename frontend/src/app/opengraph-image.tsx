import { ImageResponse } from "next/og";
import { THEME_PALETTE } from "@/lib/themePalette";

const P = THEME_PALETTE.light;

export const runtime = "edge";
export const alt = "PADEL.AI: Panduan & Estimasi Harga Raket Padel";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: P.paper,
          color: P.ink,
          padding: "56px 64px",
          fontFamily: "system-ui, -apple-system, sans-serif",
          borderTop: `10px solid ${P.accent}`,
        }}
      >
        {/* Top bar: Brand wordmark + category tag */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div style={{ display: "flex", alignItems: "baseline", gap: "2px" }}>
            <span style={{ fontSize: "34px", fontWeight: 700, letterSpacing: "-0.03em", color: P.ink }}>
              padel
            </span>
            <span style={{ fontSize: "32px", fontWeight: 700, color: P.accent }}>.</span>
            <span style={{ fontSize: "30px", fontWeight: 600, color: P.muted }}>ai</span>
          </div>

          <div
            style={{
              display: "flex",
              padding: "10px 20px",
              borderRadius: "9999px",
              backgroundColor: P.accentSoft,
              color: P.accent,
              fontSize: "18px",
              fontWeight: 700,
              letterSpacing: "0.06em",
            }}
          >
            PANDUAN &amp; ESTIMASI HARGA RAKET PADEL
          </div>
        </div>

        {/* Center editorial headline */}
        <div style={{ display: "flex", flexDirection: "column", gap: "18px", maxWidth: "960px" }}>
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              fontSize: "64px",
              fontWeight: 700,
              lineHeight: 1.1,
              letterSpacing: "-0.03em",
            }}
          >
            <span style={{ color: P.ink }}>Raket Padel Sesuai Gaya Mainmu.</span>
            <span style={{ color: P.accent, marginTop: "6px" }}>Tanpa Tebak Spek.</span>
          </div>
          <div style={{ fontSize: "26px", color: P.ink2, lineHeight: 1.4, maxWidth: "820px" }}>
            Cek skor power smash, kontrol di net, bentuk kepala, dan estimasi harga sesuai budgetmu.
          </div>
        </div>

        {/* Bottom metadata strip */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            paddingTop: "24px",
            borderTop: `2px solid ${P.rule}`,
            fontSize: "20px",
            color: P.muted,
            fontWeight: 600,
          }}
        >
          <span>227 Model Terdata · 21 Brand · Kuis 5 Soal &amp; Bandingkan Spek</span>
          <span style={{ color: P.ink }}>padel-racket-estimator.vercel.app</span>
        </div>
      </div>
    ),
    {
      ...size,
    }
  );
}
