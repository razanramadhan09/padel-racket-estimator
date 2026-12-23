import { ImageResponse } from "next/og";
import { THEME_PALETTE } from "@/lib/themePalette";

const P = THEME_PALETTE.light;
const INK_DEEP = THEME_PALETTE.dark.paper; // #141312

export const runtime = "edge";
export const alt = "PADEL.AI: 227 Raket · Sweet-Spot Lab · Estimator Harga Wajar";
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
          backgroundColor: P.paper,
          color: INK_DEEP,
          padding: "28px",
          fontFamily: "system-ui, -apple-system, BlinkMacSystemFont, sans-serif",
        }}
      >
        {/* Outer Warm Terrazzo Hairline Frame */}
        <div
          style={{
            width: "100%",
            height: "100%",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            backgroundColor: P.paper,
            border: `1.5px solid ${P.rule}`,
            borderRadius: "20px",
            padding: "48px 56px",
          }}
        >
          {/* Top Row: Wordmark + Terracotta Index Marker */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              paddingBottom: "22px",
              borderBottom: `1px solid ${P.rule}`,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
              <div
                style={{
                  width: "12px",
                  height: "12px",
                  borderRadius: "9999px",
                  backgroundColor: P.accent,
                }}
              />
              <div style={{ display: "flex", alignItems: "baseline" }}>
                <span
                  style={{
                    fontSize: "34px",
                    fontWeight: 700,
                    letterSpacing: "0.04em",
                    color: INK_DEEP,
                  }}
                >
                  PADEL
                </span>
                <span
                  style={{
                    fontSize: "34px",
                    fontWeight: 700,
                    color: P.accent,
                  }}
                >
                  .
                </span>
                <span
                  style={{
                    fontSize: "34px",
                    fontWeight: 700,
                    letterSpacing: "0.04em",
                    color: P.muted,
                  }}
                >
                  AI
                </span>
              </div>
            </div>

            <div
              style={{
                display: "flex",
                padding: "8px 18px",
                borderRadius: "9999px",
                border: `1px solid ${P.rule}`,
                backgroundColor: P.plate,
                color: P.accent,
                fontSize: "16px",
                fontWeight: 700,
                letterSpacing: "0.08em",
              }}
            >
              21 BRAND · DATA RITEL
            </div>
          </div>

          {/* Center Editorial Block: Wordmark Display + Tagline */}
          <div style={{ display: "flex", flexDirection: "column", gap: "20px", maxWidth: "980px" }}>
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                fontSize: "62px",
                fontWeight: 700,
                lineHeight: 1.08,
                letterSpacing: "-0.03em",
              }}
            >
              <span style={{ color: INK_DEEP }}>Raket Padel Sesuai Gaya Mainmu.</span>
              <span style={{ color: P.accent, marginTop: "6px" }}>Tanpa Tebak Spek.</span>
            </div>

            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "14px",
                fontSize: "26px",
                fontWeight: 600,
                color: P.ink2,
                letterSpacing: "-0.01em",
              }}
            >
              <span>227 Raket</span>
              <span style={{ color: P.accent }}>·</span>
              <span>Sweet-Spot Lab</span>
              <span style={{ color: P.accent }}>·</span>
              <span>Estimator Harga Wajar</span>
            </div>
          </div>

          {/* Bottom Hairline Footer Strip */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              paddingTop: "22px",
              borderTop: `1px solid ${P.rule}`,
              fontSize: "20px",
              fontWeight: 600,
            }}
          >
            <span style={{ color: P.muted }}>Kuis 5 Soal · Katalog &amp; Bandingkan Spek</span>
            <span style={{ color: INK_DEEP, letterSpacing: "0.01em" }}>
              padel-racket-estimator.vercel.app
            </span>
          </div>
        </div>
      </div>
    ),
    {
      ...size,
    }
  );
}
