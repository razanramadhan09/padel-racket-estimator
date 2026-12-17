"use client";

import React, { useState } from "react";
import { Search } from "lucide-react";
import { AnimatePresence, domMax, LayoutGroup, LazyMotion, useReducedMotion } from "motion/react";
import * as m from "motion/react-m";
import { Language } from "@/app/i18n";
import landingShowcaseData from "@/data/landingShowcaseData.json";
import { SNAPPY_SPRING } from "@/lib/motion";

const TOTAL_RACKETS = landingShowcaseData.totalRacketCount;

interface FloatingTelemetryRailProps {
  lang: Language;
  onOpenCatalog: () => void;
  onOpenCompare: () => void;
  onOpenCalculator: () => void;
}

export default function FloatingTelemetryRail({
  lang,
  onOpenCatalog,
  onOpenCompare,
  onOpenCalculator,
}: FloatingTelemetryRailProps) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [focusedIdx, setFocusedIdx] = useState<number | null>(null);
  const prefersReducedMotion = useReducedMotion();

  const activeIdx = hoveredIdx ?? focusedIdx;

  const items = [
    {
      id: "catalog",
      prefixTitle: "",
      shortTitle: lang === "id" ? "Katalog" : "Catalog",
      suffixTitle: "",
      badge: String(TOTAL_RACKETS),
      icon: (isActive: boolean) => (
        <Search
          aria-hidden="true"
          className={`w-4 h-4 shrink-0 transition-colors duration-150 ${
            isActive ? "text-rust" : "text-ink-2"
          }`}
        />
      ),
      onClick: onOpenCatalog,
    },
    {
      id: "compare",
      prefixTitle: "",
      shortTitle: lang === "id" ? "Bandingkan" : "Compare",
      suffixTitle: lang === "id" ? " 2 Raket" : " 2 Rackets",
      badge: null,
      icon: (isActive: boolean) => (
        <svg
          viewBox="0 0 20 20"
          className={`w-4 h-4 shrink-0 transition-colors duration-150 ${
            isActive ? "text-rust" : "text-ink-2"
          }`}
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          aria-hidden="true"
        >
          <line x1="3" y1="7" x2="14" y2="7" />
          <line x1="3" y1="13" x2="17" y2="13" />
        </svg>
      ),
      onClick: onOpenCompare,
    },
    {
      id: "calculator",
      prefixTitle: lang === "id" ? "" : "Manual ",
      shortTitle: lang === "id" ? "Kalkulator" : "Calculator",
      suffixTitle: lang === "id" ? " Manual" : "",
      badge: null,
      icon: (isActive: boolean) => (
        <svg
          viewBox="0 0 20 20"
          className={`w-4 h-4 shrink-0 transition-colors duration-150 ${
            isActive ? "text-rust" : "text-ink-2"
          }`}
          fill="none"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
          aria-hidden="true"
        >
          <line x1="3" y1="7" x2="17" y2="7" />
          <circle cx="12" cy="7" r="2" className="fill-studio" />
          <line x1="3" y1="13" x2="17" y2="13" />
          <circle cx="7" cy="13" r="2" className="fill-studio" />
        </svg>
      ),
      onClick: onOpenCalculator,
    },
  ];

  return (
    <LazyMotion features={domMax}>
      <nav
        id="hero-quick-dock"
        aria-label={lang === "id" ? "Akses cepat fitur utama" : "Quick access primary tools"}
        className="relative z-20 -mt-px mb-10 sm:mb-14 lg:mb-20 flex justify-center"
      >
        <LayoutGroup id="hero-notch-shelf">
        <div
          onMouseLeave={() => setHoveredIdx(null)}
          className="hero-enter-rail relative w-full sm:w-auto grid grid-cols-3 divide-x divide-rule/50 sm:divide-x-0 sm:inline-flex sm:flex-nowrap items-stretch sm:items-center justify-center bg-studio border-x border-b border-rule/80 rounded-b-2xl px-1 sm:px-5 pt-1.5 pb-2 shadow-rail max-w-full"
        >
          {items.map((item, idx) => {
            const isActive = activeIdx === idx;
            return (
              <React.Fragment key={item.id}>
                {idx > 0 && (
                  <span
                    aria-hidden="true"
                    className="hidden sm:block w-1 h-1 rounded-full bg-rule mx-1 shrink-0"
                  />
                )}
                <button
                  type="button"
                  onClick={item.onClick}
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onFocus={() => setFocusedIdx(idx)}
                  onBlur={() => setFocusedIdx((prev) => (prev === idx ? null : prev))}
                  className="group relative min-h-[50px] sm:min-h-[44px] px-1.5 sm:px-4 py-1.5 sm:py-0 sm:rounded-xl flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-2 text-2xs min-[375px]:text-xs sm:text-sm font-semibold text-ink hover:text-rust transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rust"
                >
                  {item.icon(isActive)}
                  <span className="inline-flex items-center gap-1">
                    <span>
                      {item.prefixTitle && (
                        <span className="sr-only sm:not-sr-only">{item.prefixTitle}</span>
                      )}
                      {item.shortTitle}
                      {item.suffixTitle && (
                        <span className="sr-only sm:not-sr-only">{item.suffixTitle}</span>
                      )}
                    </span>
                    {item.badge && (
                      <span className="font-mono tabular-nums text-2xs min-[375px]:text-xs font-medium text-muted">
                        {item.badge}
                      </span>
                    )}
                  </span>

                  {/* Sliding Terracotta Underline Indicator */}
                  <AnimatePresence>
                    {isActive && (
                      <m.span
                        layoutId="notch-shelf-active"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={prefersReducedMotion ? { duration: 0 } : SNAPPY_SPRING}
                        aria-hidden="true"
                        className="pointer-events-none hidden sm:block absolute left-3 right-3 -bottom-2 h-[2.5px] rounded-full bg-rust"
                      />
                    )}
                  </AnimatePresence>
                </button>
              </React.Fragment>
            );
          })}
        </div>
        </LayoutGroup>
      </nav>
    </LazyMotion>
  );
}
