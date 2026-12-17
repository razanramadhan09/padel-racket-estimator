"use client";

import React, { useEffect, useRef } from "react";
import Link from "next/link";
import { ArrowUpRight, Bookmark, Swords, X } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { Currency, Language, formatPrice } from "@/app/i18n";
import RacketImageBase from "@/components/RacketImageBase";
import type { RacketItem } from "@/components/RacketExplorerModal";
import {
  type PyramidTier,
  getControlNote,
  getPowerNote,
  getRecommendedLevel,
} from "@/components/showcase/showcaseGeometry";
import { EDITORIAL_EASE, MOTION_DURATION } from "@/lib/motion";
import { useShortlist } from "@/lib/useShortlist";

interface ExpandedRacketCardProps {
  racket: RacketItem;
  slug: string;
  imageUrl?: string;
  lang: Language;
  currency: Currency;
  shapeLabel: (shape: string) => string;
  activeTier: PyramidTier;
  onHoverTier: (tier: PyramidTier) => void;
  onTogglePinTier: (tier: Exclude<PyramidTier, null>) => void;
  onClose: () => void;
  onSelectRacketForTest: (racket: RacketItem) => void;
  onCompareRacket: (racket: RacketItem) => void;
}

export default function ExpandedRacketCard({
  racket,
  slug,
  imageUrl,
  lang,
  currency,
  shapeLabel,
  activeTier,
  onHoverTier,
  onTogglePinTier,
  onClose,
  onSelectRacketForTest,
  onCompareRacket,
}: ExpandedRacketCardProps) {
  const { isSaved, toggle: toggleShortlist } = useShortlist();
  const saved = isSaved(slug);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    const raf = window.requestAnimationFrame(() => {
      closeBtnRef.current?.focus({ preventScroll: true });
    });
    return () => window.cancelAnimationFrame(raf);
  }, []);

  return (
    <motion.article
      key={`expanded-${slug}`}
      initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 6 }}
      transition={{ duration: prefersReducedMotion ? 0 : MOTION_DURATION.base, ease: EDITORIAL_EASE }}
      aria-label={racket.name}
      className="relative w-full rounded-2xl border border-rule/80 bg-plate shadow-elevated overflow-hidden"
    >
      {/* Top-Right Close Button */}
      <button
        ref={closeBtnRef}
        type="button"
        onClick={onClose}
        aria-label={lang === "id" ? "Tutup tampilan detail raket" : "Close expanded racket view"}
        className="absolute top-3 right-3 sm:top-4 sm:right-4 z-30 min-w-[44px] min-h-[44px] rounded-lg border border-control-border bg-paper-2/80 hover:bg-paper-2 hover:border-ink text-ink active:scale-95 flex items-center justify-center transition-colors cursor-pointer"
      >
        <X aria-hidden="true" className="w-4 h-4" />
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-12">
        {/* LEFT SIDE (~45%): Enlarged Racket on Clean Editorial Stage */}
        <div className="relative lg:col-span-5 bg-paper-2/40 border-b lg:border-b-0 lg:border-r border-rule/70 p-5 sm:p-7 flex flex-col justify-between min-h-[300px] sm:min-h-[360px] lg:min-h-[440px] overflow-hidden">
          <div className="relative z-10 flex items-center gap-2 pr-12 lg:pr-0">
            <span className="type-eyebrow text-muted">
              {shapeLabel(racket.shape)}
            </span>
            {racket.year && (
              <>
                <span aria-hidden="true" className="text-muted">·</span>
                <span className="font-mono tabular-nums text-2xs font-medium text-muted">
                  {racket.year}
                </span>
              </>
            )}
          </div>

          <div className="relative z-10 my-5 sm:my-6 flex items-center justify-center">
            <RacketImageBase
              name={racket.name}
              shape={racket.shape}
              material={racket.material}
              imageUrl={imageUrl}
              size="expanded"
            />
          </div>

          <div className="relative z-10 text-center lg:text-left">
            <span className="block type-eyebrow text-rust">{racket.brand}</span>
            <h3 className="text-base sm:text-lg font-bold tracking-tight text-ink leading-snug mt-1">
              <Link
                href={`/rackets/${slug}`}
                className="inline-flex items-center min-h-[44px] -my-2 hover:text-rust transition-colors"
              >
                {racket.name}
              </Link>
            </h3>
          </div>
        </div>

        {/* RIGHT SIDE (~55%): Interactive 3-Tier Pyramid + Price & Actions */}
        <div className="lg:col-span-7 p-5 sm:p-7 lg:p-8 flex flex-col justify-between gap-6 bg-plate">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 pr-12">
              <span className="type-eyebrow text-muted">
                {lang === "id" ? "KARAKTER PERMAINAN" : "PLAY CHARACTER"}
              </span>
              <span className="text-xs text-muted">
                {lang === "id" ? "Sorot tiap lapisan" : "Inspect each tier"}
              </span>
            </div>

            {/* 3-Tier Stacked Interactive Pyramid (continuous slope with wider readable apex) */}
            <div
              className="mt-5 flex flex-col items-center gap-2 w-full max-w-[500px] mx-auto"
              onMouseLeave={() => onHoverTier(null)}
            >
              {/* TIER 1 (APEX): POWER */}
              <div className="w-full transition-[filter] duration-150 has-[:focus-visible]:[filter:drop-shadow(0_0_2px_var(--color-focus))_drop-shadow(0_0_1px_var(--color-focus))]">
                <div
                  style={{ clipPath: "polygon(10% 0%, 90% 0%, 93.2% 100%, 6.8% 100%)" }}
                  className={`p-[1.5px] has-[:focus-visible]:bg-rust transition-colors duration-150 ${
                    activeTier === "power" ? "bg-rust" : "bg-control-border/80"
                  }`}
                >
                  <button
                    type="button"
                    aria-pressed={activeTier === "power"}
                    onMouseEnter={() => onHoverTier("power")}
                    onFocus={() => onHoverTier("power")}
                    onBlur={() => onHoverTier(null)}
                    onClick={() => onTogglePinTier("power")}
                    style={{ clipPath: "polygon(10% 0%, 90% 0%, 93.2% 100%, 6.8% 100%)" }}
                    className={`w-full min-h-[78px] px-[11%] sm:px-[13%] py-3 flex flex-col items-center justify-center text-center transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:bg-rust-soft ${
                      activeTier === "power"
                        ? "bg-rust-soft"
                        : "bg-paper-2/55 hover:bg-rust-soft/65"
                    }`}
                  >
                    <div className="flex items-baseline justify-center gap-2">
                      <span
                        className={`type-eyebrow transition-colors ${
                          activeTier === "power" ? "text-rust" : "text-muted"
                        }`}
                      >
                        POWER
                      </span>
                      <span className="font-mono text-lg sm:text-xl font-bold text-ink tabular-nums leading-none">
                        {racket.power}
                      </span>
                    </div>
                    <span
                      className={`text-xs mt-1 leading-snug transition-colors ${
                        activeTier === "power" ? "text-ink font-medium" : "text-ink-2"
                      }`}
                    >
                      {getPowerNote(racket.power, lang)}
                    </span>
                  </button>
                </div>
              </div>

              {/* TIER 2 (MIDDLE): CONTROL */}
              <div className="w-full transition-[filter] duration-150 has-[:focus-visible]:[filter:drop-shadow(0_0_2px_var(--color-focus))_drop-shadow(0_0_1px_var(--color-focus))]">
                <div
                  style={{ clipPath: "polygon(6.6% 0%, 93.4% 0%, 96.6% 100%, 3.4% 100%)" }}
                  className={`p-[1.5px] has-[:focus-visible]:bg-rust transition-colors duration-150 ${
                    activeTier === "control" ? "bg-rust" : "bg-control-border/80"
                  }`}
                >
                  <button
                    type="button"
                    aria-pressed={activeTier === "control"}
                    onMouseEnter={() => onHoverTier("control")}
                    onFocus={() => onHoverTier("control")}
                    onBlur={() => onHoverTier(null)}
                    onClick={() => onTogglePinTier("control")}
                    style={{ clipPath: "polygon(6.6% 0%, 93.4% 0%, 96.6% 100%, 3.4% 100%)" }}
                    className={`w-full min-h-[78px] px-[8%] sm:px-[9.5%] py-3 flex flex-col items-center justify-center text-center transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:bg-rust-soft ${
                      activeTier === "control"
                        ? "bg-rust-soft"
                        : "bg-paper-2/55 hover:bg-rust-soft/65"
                    }`}
                  >
                    <div className="flex items-baseline justify-center gap-2">
                      <span
                        className={`type-eyebrow transition-colors ${
                          activeTier === "control" ? "text-rust" : "text-muted"
                        }`}
                      >
                        CONTROL
                      </span>
                      <span className="font-mono text-lg sm:text-xl font-bold text-ink tabular-nums leading-none">
                        {racket.control}
                      </span>
                    </div>
                    <span
                      className={`text-xs mt-1 leading-snug transition-colors ${
                        activeTier === "control" ? "text-ink font-medium" : "text-ink-2"
                      }`}
                    >
                      {getControlNote(racket.control, lang)}
                    </span>
                  </button>
                </div>
              </div>

              {/* TIER 3 (BASE): PROFIL & BENTUK */}
              <div className="w-full transition-[filter] duration-150 has-[:focus-visible]:[filter:drop-shadow(0_0_2px_var(--color-focus))_drop-shadow(0_0_1px_var(--color-focus))]">
                <div
                  style={{ clipPath: "polygon(3.2% 0%, 96.8% 0%, 100% 100%, 0% 100%)" }}
                  className={`p-[1.5px] has-[:focus-visible]:bg-rust transition-colors duration-150 ${
                    activeTier === "profile" ? "bg-rust" : "bg-control-border/80"
                  }`}
                >
                  <button
                    type="button"
                    aria-pressed={activeTier === "profile"}
                    onMouseEnter={() => onHoverTier("profile")}
                    onFocus={() => onHoverTier("profile")}
                    onBlur={() => onHoverTier(null)}
                    onClick={() => onTogglePinTier("profile")}
                    style={{ clipPath: "polygon(3.2% 0%, 96.8% 0%, 100% 100%, 0% 100%)" }}
                    className={`w-full min-h-[82px] px-[5%] sm:px-[6.5%] py-3.5 flex flex-col items-center justify-center text-center transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:bg-rust-soft ${
                      activeTier === "profile"
                        ? "bg-rust-soft"
                        : "bg-paper-2/55 hover:bg-rust-soft/65"
                    }`}
                  >
                    <span
                      className={`type-eyebrow transition-colors ${
                        activeTier === "profile" ? "text-rust" : "text-muted"
                      }`}
                    >
                      {lang === "id" ? "BENTUK KEPALA & LEVEL" : "HEAD SHAPE & LEVEL"}
                    </span>
                    <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-0.5 mt-1">
                      <span className="text-sm font-bold text-ink">
                        {shapeLabel(racket.shape)}
                        {racket.year ? (
                          <span className="font-mono tabular-nums font-semibold">
                            {` • ${racket.year}`}
                          </span>
                        ) : (
                          ""
                        )}
                      </span>
                      <span aria-hidden="true" className="text-muted">
                        ·
                      </span>
                      <span
                        className={`text-xs sm:text-sm font-medium transition-colors ${
                          activeTier === "profile" ? "text-rust font-semibold" : "text-ink-2"
                        }`}
                      >
                        Level: {getRecommendedLevel(racket, lang)}
                      </span>
                    </div>
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Bottom Right: Retail Price + Action Buttons */}
          <div className="pt-4 border-t border-rule/70 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <span className="block type-eyebrow text-muted">
                {lang === "id" ? "Harga ritel" : "Retail price"}
              </span>
              <span className="font-mono text-lg sm:text-xl font-bold text-ink tabular-nums mt-0.5 block">
                {formatPrice(racket.price, currency)}
              </span>
            </div>

            <div className="w-full sm:w-auto flex flex-wrap sm:flex-nowrap items-center gap-2">
              <button
                type="button"
                onClick={() => onSelectRacketForTest(racket)}
                className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-ink text-paper hover:bg-rust hover:text-rust-ink active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rust focus-visible:ring-offset-2 focus-visible:ring-offset-plate text-xs sm:text-sm font-semibold transition-[background-color,color,transform] duration-150 cursor-pointer min-h-[44px] whitespace-nowrap"
              >
                <span>{lang === "id" ? "Coba di Kalkulator" : "Test in Calculator"}</span>
                <ArrowUpRight aria-hidden="true" className="w-4 h-4 shrink-0" />
              </button>
              <button
                type="button"
                onClick={() => onCompareRacket(racket)}
                className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl border border-control-border bg-plate hover:border-ink hover:bg-paper-2/60 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rust focus-visible:ring-offset-2 focus-visible:ring-offset-plate text-ink text-xs sm:text-sm font-semibold transition-[background-color,border-color,transform] duration-150 cursor-pointer min-h-[44px] whitespace-nowrap"
              >
                <Swords aria-hidden="true" className="w-4 h-4 shrink-0" />
                <span>{lang === "id" ? "Bandingkan" : "Compare"}</span>
              </button>
              <button
                type="button"
                aria-pressed={saved}
                onClick={() => toggleShortlist(slug)}
                aria-label={
                  saved
                    ? lang === "id"
                      ? `Hapus ${racket.name} dari tersimpan`
                      : `Remove ${racket.name} from saved`
                    : lang === "id"
                    ? `Simpan ${racket.name}`
                    : `Save ${racket.name}`
                }
                title={
                  saved
                    ? lang === "id"
                      ? "Tersimpan"
                      : "Saved"
                    : lang === "id"
                    ? "Simpan raket"
                    : "Save racket"
                }
                className={`min-w-[44px] min-h-[44px] rounded-xl border flex items-center justify-center transition-colors cursor-pointer shrink-0 ${
                  saved
                    ? "border-ink bg-ink text-paper"
                    : "border-control-border bg-plate text-ink hover:border-ink"
                }`}
              >
                <Bookmark aria-hidden="true" className={`w-4 h-4 ${saved ? "fill-current" : ""}`} />
              </button>
            </div>
          </div>
        </div>
      </div>
    </motion.article>
  );
}
