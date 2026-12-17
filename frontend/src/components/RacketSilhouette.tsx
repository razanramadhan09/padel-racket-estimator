"use client";

import React from "react";
import { motion, useReducedMotion } from "motion/react";

interface RacketSilhouetteProps {
  shape: string;
  material?: string;
  size?: "sm" | "md";
  /** Draw the racket frame SVG path smoothly when scrolled into view */
  animateDraw?: boolean;
}

export default function RacketSilhouette({
  shape,
  material,
  size = "md",
  animateDraw = false,
}: RacketSilhouetteProps) {
  const prefersReducedMotion = useReducedMotion();
  const s = (shape || "teardrop").toLowerCase();
  const dim = size === "sm" ? "w-11 h-14" : "w-16 h-20";

  const headPath =
    s === "diamond"
      ? "M32 6 C49 6 54 19 48 39 C44 50 38 56 32 56 C26 56 20 50 16 39 C10 19 15 6 32 6 Z"
      : s === "round"
      ? "M32 10 C46 10 54 20 54 33 C54 46 46 56 32 56 C18 56 10 46 10 33 C10 20 18 10 32 10 Z"
      : s === "hybrid"
      ? "M32 7 C48 7 53 19 49 38 C45 49 39 56 32 56 C25 56 19 49 15 38 C11 19 16 7 32 7 Z"
      : "M32 7 C47 7 52 21 47 40 C43 50 38 56 32 56 C26 56 21 50 17 40 C12 21 17 7 32 7 Z";

  const sweetSpotCy = s === "diamond" ? 23 : s === "round" ? 33 : s === "hybrid" ? 29 : 27;
  const sweetSpotR = s === "diamond" ? 8 : s === "round" ? 13 : 10;

  const isPremium = material === "premium_carbon";
  const isFiberglass = material === "fiberglass";
  const accentColor = isPremium
    ? "var(--color-accent)"
    : isFiberglass
    ? "var(--color-muted)"
    : "var(--color-ink)";
  const shouldDraw = animateDraw && !prefersReducedMotion;

  return (
    <div
      className={`${dim} rounded-xl bg-paper-2/75 dark:bg-paper-2/60 flex items-center justify-center shrink-0 select-none`}
      aria-hidden="true"
    >
      <svg viewBox="0 0 64 80" className="w-full h-full p-1 overflow-visible" fill="none">
        {/* Racket head fill + animated stroke line-draw */}
        <path d={headPath} fill="var(--color-plate)" stroke="none" />
        {shouldDraw ? (
          <motion.path
            d={headPath}
            fill="none"
            stroke="var(--color-ink)"
            strokeWidth="2.5"
            strokeLinecap="round"
            initial={{ pathLength: 0, opacity: 0.35 }}
            whileInView={{ pathLength: 1, opacity: 1 }}
            viewport={{ once: true, amount: "some" }}
            transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
          />
        ) : (
          <path d={headPath} fill="none" stroke="var(--color-ink)" strokeWidth="2.5" />
        )}

        {/* Single tactile ripple ring fired once on parent card hover/focus */}
        {animateDraw && (
          <circle
            cx="32"
            cy={sweetSpotCy}
            r={sweetSpotR}
            fill="none"
            stroke={accentColor}
            strokeWidth="1.6"
            opacity="0"
            className="sweet-spot-ripple"
          />
        )}

        {/* Sweet spot zone */}
        <circle
          cx="32"
          cy={sweetSpotCy}
          r={sweetSpotR}
          fill={accentColor}
          fillOpacity="0.22"
          stroke={accentColor}
          strokeWidth="1.5"
          strokeDasharray="2.5 2"
        />
        <circle cx="32" cy={sweetSpotCy} r="2.2" fill={accentColor} />

        {/* Throat / Bridge */}
        <path d="M26 55 L32 62 L38 55" stroke="var(--color-ink)" strokeWidth="2.2" strokeLinejoin="round" />
        {/* Handle */}
        <rect x="29.5" y="61" width="5" height="14" fill="var(--color-ink)" />
      </svg>
    </div>
  );
}
