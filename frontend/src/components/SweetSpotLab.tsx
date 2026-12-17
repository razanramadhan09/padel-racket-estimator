"use client";

import React, { useState } from "react";
import { ArrowRight } from "lucide-react";
import {
  AnimatePresence,
  LayoutGroup,
  motion,
  useReducedMotion,
} from "motion/react";
import { Currency, Language, formatPrice } from "@/app/i18n";
import WordReveal from "@/components/WordReveal";
import { EDITORIAL_EASE, FLUID_SPRING, MOTION_DURATION, SNAPPY_SPRING } from "@/lib/motion";

export interface ShapeLabItem {
  id: "round" | "teardrop" | "diamond";
  title: string;
  tag: string;
  desc: string;
  count: number;
  minPrice: number;
}

interface SweetSpotLabProps {
  lang: Language;
  currency: Currency;
  shapes: ShapeLabItem[];
  onSelectShapeCatalog: (shapeId: string) => void;
}

interface ShapeBlueprintSpec {
  index: string;
  /** Identical 4-cubic-segment topology with dramatically distinct silhouettes for unmistakable morphing */
  headPath: string;
  sweetSpotCy: number;
  sweetSpotR: number;
  balanceY: number;
  balanceMm: string;
  balanceLabelId: string;
  balanceLabelEn: string;
  sweetSpotLabelId: string;
  sweetSpotLabelEn: string;
  scores: {
    power: number;
    control: number;
    sweetSpot: number;
  };
}

const BLUEPRINTS: Record<ShapeLabItem["id"], ShapeBlueprintSpec> = {
  round: {
    index: "01",
    // True broad circular head centered at y = 104
    headPath:
      "M 110 38 C 148 38 176 66 176 104 C 176 142 148 168 110 168 C 72 168 44 142 44 104 C 44 66 72 38 110 38 Z",
    sweetSpotCy: 104,
    sweetSpotR: 36,
    balanceY: 122,
    balanceMm: "255 mm",
    balanceLabelId: "Rendah",
    balanceLabelEn: "Low",
    sweetSpotLabelId: "Luas di tengah",
    sweetSpotLabelEn: "Wide center",
    scores: { power: 48, control: 92, sweetSpot: 95 },
  },
  teardrop: {
    index: "02",
    // Classic elongated teardrop: fuller upper dome, smoothly tapered waist toward throat
    headPath:
      "M 110 22 C 154 22 176 54 170 98 C 164 138 136 168 110 168 C 84 168 56 138 50 98 C 44 54 66 22 110 22 Z",
    sweetSpotCy: 84,
    sweetSpotR: 26,
    balanceY: 96,
    balanceMm: "264 mm",
    balanceLabelId: "Tengah",
    balanceLabelEn: "Mid",
    sweetSpotLabelId: "Menengah–atas",
    sweetSpotLabelEn: "Mid-upper",
    scores: { power: 74, control: 78, sweetSpot: 76 },
  },
  diamond: {
    index: "03",
    // Unmistakable aggressive diamond: wide high-shoulder crown, sharp V-taper down to throat
    headPath:
      "M 110 18 C 172 18 190 42 174 86 C 160 124 132 168 110 168 C 88 168 60 124 46 86 C 30 42 48 18 110 18 Z",
    sweetSpotCy: 60,
    sweetSpotR: 18,
    balanceY: 70,
    balanceMm: "272 mm",
    balanceLabelId: "Tinggi",
    balanceLabelEn: "High",
    sweetSpotLabelId: "Kompak di ujung",
    sweetSpotLabelEn: "Compact high",
    scores: { power: 94, control: 56, sweetSpot: 52 },
  },
};

export default function SweetSpotLab({
  lang,
  currency,
  shapes,
  onSelectShapeCatalog,
}: SweetSpotLabProps) {
  const [activeId, setActiveId] = useState<ShapeLabItem["id"]>("round");
  const [switchCount, setSwitchCount] = useState<number>(0);
  const prefersReducedMotion = useReducedMotion();

  const activeShape = shapes.find((s) => s.id === activeId) ?? shapes[0];
  if (!activeShape) return null;

  const spec = BLUEPRINTS[activeShape.id];
  const balanceText = `${spec.balanceMm} · ${lang === "id" ? spec.balanceLabelId : spec.balanceLabelEn}`;
  const sweetSpotText = lang === "id" ? spec.sweetSpotLabelId : spec.sweetSpotLabelEn;

  const metricRows = [
    { key: "power", label: "Power", value: spec.scores.power },
    { key: "control", label: lang === "id" ? "Kontrol" : "Control", value: spec.scores.control },
    { key: "sweetSpot", label: "Sweet Spot", value: spec.scores.sweetSpot },
  ];

  const handleSelectShape = (nextId: ShapeLabItem["id"]) => {
    if (nextId === activeId) return;
    setActiveId(nextId);
    setSwitchCount((c) => c + 1);
  };

  return (
    <section aria-labelledby="shape-guide-heading">
      <div className="mb-5 sm:mb-6">
        <WordReveal
          as="h2"
          id="shape-guide-heading"
          text={
            lang === "id"
              ? "Kenali 3 Bentuk Kepala Raket"
              : "Understand the 3 Racket Shapes"
          }
          className="text-xl sm:text-2xl font-bold tracking-tight leading-display text-ink"
        />
        <p className="text-xs sm:text-sm text-ink-2 max-w-[65ch] leading-relaxed mt-1.5">
          {lang === "id"
            ? "Pilih bentuk kepala untuk melihat posisi sweet spot dan titik beratnya."
            : "Pick a head shape to see how the sweet spot and balance point shift."}
        </p>
      </div>

      {/* Unified 2-Column Sweet-Spot Lab (Single Clean Outer Container — Zero Nested Borders) */}
      <div className="rounded-2xl border border-rule/75 bg-plate overflow-hidden shadow-card grid grid-cols-1 lg:grid-cols-12">
        {/* LEFT COLUMN: Live Morphing Caliper Blueprint Stage */}
        <div className="relative lg:col-span-5 bg-paper-2/45 dark:bg-paper-2/40 border-b lg:border-b-0 lg:border-r border-rule/60 p-5 sm:p-7 flex flex-col justify-between min-h-[310px] sm:min-h-[355px] overflow-hidden">
          <div className="relative z-10 flex items-center justify-between gap-2">
            <span className="type-eyebrow text-muted">
              {lang === "id" ? "POSISI SWEET SPOT" : "SWEET-SPOT GUIDE"}
            </span>
            <div className="h-5 overflow-hidden flex items-center">
              <AnimatePresence mode="wait" initial={false}>
                <motion.span
                  key={balanceText}
                  initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -10 }}
                  transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                  className="font-mono tabular-nums text-xs font-semibold text-ink block"
                >
                  {balanceText}
                </motion.span>
              </AnimatePresence>
            </div>
          </div>

          {/* Interactive SVG Caliper Blueprint (optically centered without scroll drift) */}
          <div className="relative z-10 my-4 sm:my-5 flex items-center justify-center">
            <svg
              viewBox="0 0 220 250"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden="true"
              className="w-[172px] min-[375px]:w-[192px] sm:w-[222px] h-auto overflow-visible select-none"
            >
              {/* Left Technical Measurement Ruler */}
              <g stroke="var(--color-muted)" strokeOpacity="0.38" strokeWidth="1">
                <line x1="20" y1="22" x2="20" y2="168" />
                <line x1="16" y1="44" x2="23" y2="44" />
                <line x1="15" y1="70" x2="25" y2="70" />
                <line x1="15" y1="96" x2="25" y2="96" />
                <line x1="15" y1="122" x2="25" y2="122" />
                <line x1="16" y1="148" x2="23" y2="148" />
              </g>

              {/* Center Vertical Axis Hairline */}
              <line
                x1="110"
                y1="10"
                x2="110"
                y2="242"
                stroke="var(--color-muted)"
                strokeOpacity="0.24"
                strokeWidth="1"
                strokeDasharray="3 4"
              />

              {/* Animated CG Balance Caliper Line with Active Terracotta Highlight Dot */}
              <motion.g
                initial={false}
                animate={{ y: spec.balanceY }}
                transition={prefersReducedMotion ? { duration: 0 } : FLUID_SPRING}
              >
                <line
                  x1="20"
                  y1="0"
                  x2="194"
                  y2="0"
                  stroke="var(--color-muted)"
                  strokeOpacity="0.55"
                  strokeWidth="1.15"
                  strokeDasharray="3.5 3"
                />
                <circle cx="20" cy="0" r="3.6" fill="var(--color-accent)" />
                <text
                  x="198"
                  y="3.5"
                  fill="var(--color-ink)"
                  fontSize="9.5"
                  fontFamily="var(--font-mono), monospace"
                  fontWeight="700"
                >
                  CG
                </text>
              </motion.g>

              {/* Racket Throat Bridge & Minimal Handle */}
              <path
                d="M 94 166 L 103 188 L 117 188 L 126 166"
                stroke="var(--color-ink)"
                strokeWidth="2.1"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M 103 188 L 103 232 C 103 234 104.5 235.5 106.5 235.5 L 113.5 235.5 C 115.5 235.5 117 234 117 232 L 117 188 Z"
                fill="var(--color-plate)"
                stroke="var(--color-ink)"
                strokeWidth="2"
                strokeLinejoin="round"
              />
              <line x1="103" y1="201" x2="117" y2="201" stroke="var(--color-muted)" strokeOpacity="0.45" strokeWidth="1" />
              <line x1="103" y1="213" x2="117" y2="213" stroke="var(--color-muted)" strokeOpacity="0.45" strokeWidth="1" />
              <line x1="103" y1="225" x2="117" y2="225" stroke="var(--color-muted)" strokeOpacity="0.45" strokeWidth="1" />

              {/* Morphing Padel Head Silhouette with Crisp Spring Elasticity */}
              <motion.g
                key={`head-pulse-${switchCount}`}
                initial={prefersReducedMotion || switchCount === 0 ? false : { scale: 0.965 }}
                animate={{ scale: 1 }}
                transition={{ type: "spring", stiffness: 320, damping: 20 }}
                style={{ transformOrigin: "110px 104px" }}
              >
                <motion.path
                  initial={false}
                  animate={{ d: spec.headPath }}
                  transition={prefersReducedMotion ? { duration: 0 } : FLUID_SPRING}
                  fill="var(--color-plate)"
                  stroke="var(--color-ink)"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </motion.g>

              {/* Single Calibration Lock Ripple Fired on Every Shape Switch */}
              {!prefersReducedMotion && switchCount > 0 && (
                <motion.circle
                  key={`ripple-${switchCount}`}
                  cx="110"
                  cy={spec.sweetSpotCy}
                  initial={{ r: Math.max(10, spec.sweetSpotR * 0.7), opacity: 0.72, strokeWidth: 2 }}
                  animate={{ r: spec.sweetSpotR * 1.52, opacity: 0, strokeWidth: 0.75 }}
                  transition={{ duration: 0.62, ease: [0.22, 1, 0.36, 1] }}
                  fill="none"
                  stroke="var(--color-accent)"
                />
              )}

              {/* Animated Sweet-Spot Zone (Shrinks & Climbs Smoothly from Round -> Teardrop -> Diamond) */}
              <motion.circle
                cx="110"
                initial={false}
                animate={{ cy: spec.sweetSpotCy, r: spec.sweetSpotR }}
                transition={prefersReducedMotion ? { duration: 0 } : FLUID_SPRING}
                fill="var(--color-accent)"
                fillOpacity="0.18"
                stroke="var(--color-accent)"
                strokeWidth="1.65"
                strokeDasharray="4 3"
              />

              {/* Moving Caliper Crosshair & Core with Subtle Lock-In Twist on Switch */}
              <motion.g
                initial={false}
                animate={{ y: spec.sweetSpotCy }}
                transition={prefersReducedMotion ? { duration: 0 } : FLUID_SPRING}
              >
                <motion.g
                  key={`caliper-lock-${switchCount}`}
                  initial={
                    prefersReducedMotion || switchCount === 0
                      ? false
                      : { scale: 1.32, rotate: -22, opacity: 0.5 }
                  }
                  animate={{ scale: 1, rotate: 0, opacity: 1 }}
                  transition={{ type: "spring", stiffness: 280, damping: 20 }}
                  style={{ transformOrigin: "110px 0px" }}
                >
                  <g stroke="var(--color-accent)" strokeOpacity="0.82" strokeWidth="1.35" strokeLinecap="round">
                    <line x1="110" y1="-15" x2="110" y2="-7" />
                    <line x1="110" y1="7" x2="110" y2="15" />
                    <line x1="95" y1="0" x2="103" y2="0" />
                    <line x1="117" y1="0" x2="125" y2="0" />
                  </g>
                  <circle cx="110" cy="0" r="3.8" fill="var(--color-accent)" />
                </motion.g>
              </motion.g>
            </svg>
          </div>

          {/* Bottom Caliper Readout (Animated Cross-Slide) */}
          <div className="relative z-10 flex flex-wrap items-center justify-between gap-x-2 gap-y-1 pt-3 border-t border-rule/50 text-xs">
            <div className="h-5 overflow-hidden flex items-center">
              <AnimatePresence mode="wait" initial={false}>
                <motion.span
                  key={sweetSpotText}
                  initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
                  transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                  className="inline-flex items-center gap-2 text-ink-2 font-medium"
                >
                  <span aria-hidden="true" className="w-2 h-2 rounded-full bg-rust shrink-0" />
                  <span>
                    Sweet Spot: <strong className="text-ink font-semibold">{sweetSpotText}</strong>
                  </span>
                </motion.span>
              </AnimatePresence>
            </div>
            <span className="font-mono tabular-nums text-muted shrink-0">
              {spec.index} / 03
            </span>
          </div>
        </div>

        {/* RIGHT COLUMN: 3 Interactive Shape Selector Rows with Sliding Terracotta Rail */}
        <LayoutGroup id="sweet-spot-lab-rows">
          <div className="lg:col-span-7 divide-y divide-rule/60 flex flex-col justify-center bg-plate">
            {shapes.map((shape) => {
              const isActive = shape.id === activeShape.id;
              const rowSpec = BLUEPRINTS[shape.id];

              return (
                <div
                  key={shape.id}
                  className={`relative transition-colors duration-150 ${
                    isActive ? "bg-plate" : "bg-plate hover:bg-paper-2/35"
                  }`}
                >
                  {/* Sliding Active Terracotta Indicator Bar */}
                  {isActive && (
                    <motion.span
                      layoutId="sweet-spot-active-bar"
                      transition={prefersReducedMotion ? { duration: 0 } : SNAPPY_SPRING}
                      aria-hidden="true"
                      className="pointer-events-none absolute left-0 top-3 bottom-3 w-[3px] rounded-r-full bg-rust"
                    />
                  )}

                  <h3 className="m-0">
                    <button
                      type="button"
                      aria-expanded={isActive}
                      aria-controls={`shape-panel-${shape.id}`}
                      id={`shape-btn-${shape.id}`}
                      onClick={() => handleSelectShape(shape.id)}
                      className="w-full text-left px-4 sm:px-7 py-4 sm:py-5 flex flex-wrap sm:flex-nowrap items-center justify-between gap-x-3 gap-y-1 cursor-pointer min-h-[56px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-rust"
                    >
                      <span className="flex items-baseline gap-3 min-w-0">
                        <span
                          className={`font-mono tabular-nums text-xs font-semibold transition-colors ${
                            isActive ? "text-rust" : "text-muted"
                          }`}
                        >
                          {rowSpec.index}
                        </span>
                        <span
                          className={`text-base sm:text-lg font-bold tracking-tight transition-colors ${
                            isActive ? "text-ink" : "text-ink-2"
                          }`}
                        >
                          {shape.title}
                        </span>
                      </span>

                      <span
                        className={`type-eyebrow shrink-0 transition-colors ${
                          isActive ? "text-rust" : "text-muted"
                        }`}
                      >
                        {shape.tag}
                      </span>
                    </button>
                  </h3>

                  <AnimatePresence initial={false}>
                    {isActive && (
                      <motion.div
                        id={`shape-panel-${shape.id}`}
                        role="region"
                        aria-labelledby={`shape-btn-${shape.id}`}
                        initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, height: 0 }}
                        transition={{ duration: prefersReducedMotion ? 0 : MOTION_DURATION.base, ease: EDITORIAL_EASE }}
                        className="overflow-hidden"
                      >
                        <div className="px-4 sm:px-7 sm:pl-[3.25rem] pb-5 sm:pb-6 space-y-4">
                          <p className="text-xs sm:text-sm text-ink-2 leading-relaxed max-w-[56ch]">
                            {shape.desc}
                          </p>

                          {/* 3 Precision Mini Spec Bars: 1-col stack on mobile, 3-col on tablet/desktop */}
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-6 max-w-lg">
                            {metricRows.map((m, mIdx) => (
                              <div key={m.key}>
                                <div className="flex items-baseline justify-between gap-2 text-xs sm:text-2xs mb-1">
                                  <span className="text-muted font-medium">{m.label}</span>
                                  <span className="font-mono tabular-nums font-semibold text-ink">
                                    {m.value}
                                  </span>
                                </div>
                                <div className="h-2 sm:h-1.5 w-full rounded-full bg-paper-2 overflow-hidden">
                                  <motion.div
                                    initial={prefersReducedMotion ? false : { width: 0 }}
                                    animate={{ width: `${m.value}%` }}
                                    transition={{
                                      duration: prefersReducedMotion ? 0 : MOTION_DURATION.moderate,
                                      delay: prefersReducedMotion ? 0 : mIdx * 0.04,
                                      ease: EDITORIAL_EASE,
                                    }}
                                    className={`h-full rounded-full ${
                                      m.value >= 85 ? "bg-rust" : "bg-ink"
                                    }`}
                                  />
                                </div>
                              </div>
                            ))}
                          </div>

                          {/* Price Start + Direct Catalog CTA */}
                          <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3.5">
                            <span className="text-xs sm:text-sm text-muted leading-none">
                              {lang === "id" ? "Mulai " : "From "}
                              <strong className="font-mono font-semibold text-ink tabular-nums">
                                {formatPrice(shape.minPrice, currency)}
                              </strong>
                            </span>

                            <button
                              type="button"
                              onClick={() => onSelectShapeCatalog(shape.id)}
                              className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-full bg-ink text-paper hover:bg-rust hover:text-rust-ink active:scale-[0.98] text-xs sm:text-sm font-semibold leading-none transition-colors cursor-pointer whitespace-nowrap min-h-[44px]"
                            >
                              <span className="tabular-nums">
                                {lang === "id"
                                  ? `Lihat ${shape.count} Raket ${shape.title.split(" ")[0]}`
                                  : `Browse ${shape.count} ${shape.title} Rackets`}
                              </span>
                              <ArrowRight aria-hidden="true" className="w-3.5 h-3.5 shrink-0" />
                            </button>
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </LayoutGroup>
      </div>
    </section>
  );
}
