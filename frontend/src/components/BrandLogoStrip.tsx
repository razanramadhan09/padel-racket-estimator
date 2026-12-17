"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { useReducedMotion } from "motion/react";
import { Language } from "@/app/i18n";
import WordReveal from "@/components/WordReveal";

interface BrandAssetConfig {
  src: string;
  mode?: "dark-ink" | "white-on-black";
  /** Tailwind height/max-width classes tuned per aspect ratio so all logos feel optically balanced */
  sizeClass: string;
}

const BRAND_ASSETS: Record<string, BrandAssetConfig> = {
  Adidas: { src: "/brands/adidas.svg", sizeClass: "h-7 sm:h-8 max-w-[74%]" },
  Babolat: { src: "/brands/babolat.svg", sizeClass: "h-4 sm:h-[18px] max-w-[82%]" },
  "Black Crown": { src: "/brands/black-crown.svg", sizeClass: "h-10 sm:h-11 max-w-[88%]" },
  Bullpadel: { src: "/brands/bullpadel.svg", sizeClass: "h-10 sm:h-11 max-w-[88%]" },
  "Cork Padel": { src: "/brands/cork-padel.svg", sizeClass: "h-10 sm:h-11 max-w-[88%]" },
  "Drop Shot": { src: "/brands/drop-shot.svg", sizeClass: "h-10 sm:h-11 max-w-[88%]" },
  Dunlop: { src: "/brands/dunlop.svg", sizeClass: "h-4 sm:h-[18px] max-w-[82%]" },
  Head: { src: "/brands/head.svg", sizeClass: "h-9 sm:h-10 max-w-[78%]" },
  Joma: { src: "/brands/joma.svg", sizeClass: "h-9 sm:h-10 max-w-[80%]" },
  Kuikma: { src: "/brands/kuikma.svg", sizeClass: "h-4 sm:h-[18px] max-w-[82%]" },
  Nox: { src: "/brands/nox.svg", sizeClass: "h-7 sm:h-8 max-w-[74%]" },
  Oxdog: { src: "/brands/oxdog.svg", sizeClass: "h-4 sm:h-[18px] max-w-[82%]" },
  Padelsmith: { src: "/brands/padelsmith.png", sizeClass: "h-4 sm:h-[18px] max-w-[84%]" },
  "Royal Padel": {
    src: "/brands/royal-padel.svg",
    mode: "white-on-black",
    sizeClass: "h-8 sm:h-9 max-w-[74%]",
  },
  Shooter: {
    src: "/brands/shooter.png",
    mode: "white-on-black",
    sizeClass: "h-7 sm:h-8 max-w-[86%]",
  },
  Siux: { src: "/brands/siux.svg", sizeClass: "h-10 sm:h-11 max-w-[88%]" },
  StarVie: { src: "/brands/starvie.svg", sizeClass: "h-10 sm:h-11 max-w-[88%]" },
  Tecnifibre: { src: "/brands/tecnifibre.svg", sizeClass: "h-10 sm:h-11 max-w-[88%]" },
  Vairo: { src: "/brands/vairo.png", sizeClass: "h-8 sm:h-9 max-w-[74%]" },
  Varlion: { src: "/brands/varlion.svg", sizeClass: "h-10 sm:h-11 max-w-[88%]" },
  Wilson: { src: "/brands/wilson.svg", sizeClass: "h-7 sm:h-8 max-w-[74%]" },
};

interface BrandLogoStripProps {
  lang: Language;
  brands: string[];
  brandCounts: Record<string, number>;
  onSelectBrand: (brand: string) => void;
}

export default function BrandLogoStrip({
  lang,
  brands,
  brandCounts,
  onSelectBrand,
}: BrandLogoStripProps) {
  const [touchedBrand, setTouchedBrand] = useState<string | null>(null);
  const [activeBrandIdx, setActiveBrandIdx] = useState<number | null>(null);
  const [failedLogos, setFailedLogos] = useState<Record<string, boolean>>({});
  const lastPointerTypeRef = useRef<string>("mouse");
  const containerRef = useRef<HTMLDivElement | null>(null);
  const gridWrapRef = useRef<HTMLDivElement | null>(null);
  const pillRef = useRef<HTMLDivElement | null>(null);
  const tileRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const prefersReducedMotion = useReducedMotion();

  const positionGlidingPill = useCallback((idx: number | null) => {
    const pill = pillRef.current;
    const wrap = gridWrapRef.current;
    if (!pill || !wrap) return;

    if (idx === null) {
      pill.style.opacity = "0";
      return;
    }

    const tile = tileRefs.current[idx];
    if (!tile) return;

    const wrapRect = wrap.getBoundingClientRect();
    const tileRect = tile.getBoundingClientRect();
    const pillW = pill.offsetWidth || 104;
    const centerX = tileRect.left - wrapRect.left + tileRect.width / 2;
    const rawLeft = centerX - pillW / 2;
    const clampedLeft = Math.max(0, Math.min(Math.max(0, wrapRect.width - pillW), rawLeft));
    const rawTop = tileRect.top - wrapRect.top - 36;
    const topY = rawTop < 0 ? tileRect.bottom - wrapRect.top + 8 : rawTop;

    pill.style.transform = `translate3d(${clampedLeft.toFixed(1)}px, ${topY.toFixed(1)}px, 0)`;
    pill.style.opacity = "1";
  }, []);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      positionGlidingPill(activeBrandIdx);
    });
    return () => window.cancelAnimationFrame(frame);
  }, [activeBrandIdx, positionGlidingPill]);

  useEffect(() => {
    const handleOutsidePointer = (e: PointerEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setTouchedBrand(null);
        setActiveBrandIdx(null);
      }
    };
    document.addEventListener("pointerdown", handleOutsidePointer);
    return () => document.removeEventListener("pointerdown", handleOutsidePointer);
  }, []);

  const handleBrandClick = (brand: string, idx: number) => {
    // Touch devices: 1st tap reveals brand name tooltip, 2nd tap opens filtered catalog
    if (lastPointerTypeRef.current === "touch") {
      if (touchedBrand !== brand) {
        setTouchedBrand(brand);
        setActiveBrandIdx(idx);
        return;
      }
      setTouchedBrand(null);
      setActiveBrandIdx(null);
      onSelectBrand(brand);
      return;
    }

    // Desktop mouse / keyboard: hover/focus already shows tooltip, click opens catalog directly
    setTouchedBrand(null);
    setActiveBrandIdx(null);
    onSelectBrand(brand);
  };

  const activeBrandName = activeBrandIdx !== null ? brands[activeBrandIdx] : null;
  const activeBrandCount = activeBrandName ? brandCounts[activeBrandName] || 0 : 0;

  return (
    <section aria-labelledby="brands-showcase-heading" ref={containerRef}>
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-1.5 mb-4 sm:mb-5">
        <div>
          <WordReveal
            as="h2"
            id="brands-showcase-heading"
            text={
              lang === "id"
                ? `${brands.length} Brand Terdata`
                : `${brands.length} Tracked Brands`
            }
            className="text-xl sm:text-2xl font-bold tracking-tight leading-display text-ink"
          />
          <p className="text-xs sm:text-sm text-ink-2 max-w-[65ch] leading-relaxed mt-1.5">
            {touchedBrand
              ? lang === "id"
                ? `Tap ${touchedBrand} sekali lagi untuk membuka katalognya.`
                : `Tap ${touchedBrand} again to open its catalog.`
              : lang === "id"
              ? "Klik logo untuk melihat daftar raket dari brand tersebut."
              : "Select a brand to filter its rackets in the catalog."}
          </p>
        </div>
      </div>

      {/* 3-col on Mobile (7x3=21), 5-col on sm Tablet, 7-col on md/Desktop (3x7=21 zero orphans) */}
      <div
        ref={gridWrapRef}
        onMouseLeave={() => {
          if (!touchedBrand) setActiveBrandIdx(null);
        }}
        className="relative"
      >
        {/* Continuously Gliding Brand Name Pill */}
        <div
          ref={pillRef}
          aria-hidden="true"
          style={{
            opacity: 0,
            transition: prefersReducedMotion
              ? "none"
              : "transform 240ms cubic-bezier(0.22, 1, 0.36, 1), opacity 150ms ease",
          }}
          className="pointer-events-none absolute top-0 left-0 z-30 whitespace-nowrap px-2.5 py-1 rounded-full bg-ink text-paper text-2xs font-semibold shadow-lg flex items-center gap-1.5 will-change-transform"
        >
          <span>{activeBrandName || ""}</span>
          {activeBrandCount > 0 && (
            <span className="font-mono text-2xs text-paper/85 tabular-nums">
              {activeBrandCount}
            </span>
          )}
          {touchedBrand && touchedBrand === activeBrandName && (
            <span className="text-paper/85">
              · {lang === "id" ? "Tap lagi" : "Tap again"}
            </span>
          )}
        </div>

        <div className="rounded-2xl border border-rule/75 bg-rule/55 overflow-hidden grid grid-cols-3 md:grid-cols-7 gap-px">
          {brands.map((brand, idx) => {
            const asset = BRAND_ASSETS[brand];
            const count = brandCounts[brand] || 0;
            const isTouched = touchedBrand === brand;
            const isHighlighted = activeBrandIdx === idx || isTouched;
            const hasFailed = failedLogos[brand];
            const isWhiteOnBlack = asset?.mode === "white-on-black";

            return (
              <button
                key={brand}
                ref={(el) => {
                  tileRefs.current[idx] = el;
                }}
                type="button"
                aria-label={`${brand} (${count} ${lang === "id" ? "raket" : "rackets"})`}
                onPointerDown={(e) => {
                  lastPointerTypeRef.current = e.pointerType || "mouse";
                }}
                onMouseEnter={() => {
                  setActiveBrandIdx(idx);
                }}
                onFocus={() => {
                  setActiveBrandIdx(idx);
                }}
                onBlur={(e) => {
                  if (!gridWrapRef.current?.contains(e.relatedTarget as Node | null)) {
                    setActiveBrandIdx(null);
                  }
                }}
                onClick={() => handleBrandClick(brand, idx)}
                className={`group relative h-14 sm:h-16 px-2.5 flex items-center justify-center cursor-pointer focus-visible:z-20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-rust hover:z-20 transition-colors duration-150 ${
                  isHighlighted
                    ? "z-20 bg-paper-2/75"
                    : "bg-plate hover:bg-paper-2/50"
                }`}
              >
                {/* Clean Brand Logo (Fallback to stylized wordmark if image missing) */}
                {asset && !hasFailed ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={asset.src}
                    alt={brand}
                    width={120}
                    height={44}
                    loading="lazy"
                    fetchPriority="low"
                    decoding="async"
                    onError={() =>
                      setFailedLogos((prev) => ({ ...prev, [brand]: true }))
                    }
                    className={`w-auto object-contain select-none transition-[opacity,transform] duration-200 motion-reduce:transition-none motion-reduce:transform-none ${asset.sizeClass} ${
                      isWhiteOnBlack
                        ? `invert mix-blend-multiply dark:invert-0 dark:mix-blend-screen ${
                            isHighlighted
                              ? "opacity-100 scale-[1.04]"
                              : "opacity-80 group-hover:opacity-100 group-hover:scale-[1.04] group-focus-visible:opacity-100"
                          }`
                        : `grayscale contrast-125 dark:invert ${
                            isHighlighted
                              ? "opacity-100 scale-[1.04]"
                              : "opacity-80 group-hover:opacity-100 group-hover:scale-[1.04] group-focus-visible:opacity-100"
                          }`
                    }`}
                  />
                ) : (
                  <span className="text-xs font-bold tracking-tight text-ink-2 group-hover:text-ink truncate">
                    {brand}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
