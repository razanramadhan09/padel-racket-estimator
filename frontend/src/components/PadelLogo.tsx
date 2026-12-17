import React from "react";

interface PadelLogoProps {
  /** "full" renders logomark + padel.ai wordmark; "mark" renders standalone icon */
  variant?: "full" | "mark";
  /** Visual scale preset; "mark" can also be sized via className */
  size?: "xs" | "sm" | "md" | "lg";
  /** Enable subtle crosshair caliper lock-in on hover (respects prefers-reduced-motion) */
  interactive?: boolean;
  className?: string;
}

const MARK_SIZES: Record<NonNullable<PadelLogoProps["size"]>, string> = {
  xs: "w-4 h-4",
  sm: "w-5 h-5",
  md: "w-6 h-6 sm:w-[26px] sm:h-[26px]",
  lg: "w-8 h-8",
};

const TEXT_SIZES: Record<NonNullable<PadelLogoProps["size"]>, { base: string; suffix: string; gap: string }> = {
  xs: { base: "text-sm", suffix: "text-xs", gap: "gap-1.5" },
  sm: { base: "text-base", suffix: "text-xs", gap: "gap-1.5" },
  md: { base: "text-lg", suffix: "text-sm", gap: "gap-2" },
  lg: { base: "text-xl sm:text-2xl", suffix: "text-base sm:text-lg", gap: "gap-2.5" },
};

export default function PadelLogo({
  variant = "full",
  size = "md",
  interactive = false,
  className = "",
}: PadelLogoProps) {
  const markSizeClass = MARK_SIZES[size];
  const textScale = TEXT_SIZES[size];
  const isMicro = size === "xs";
  const interactiveClass = interactive ? "padel-logo-interactive" : "";

  const markSvg = (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role={variant === "mark" ? "img" : undefined}
      aria-label={variant === "mark" ? "padel.ai" : undefined}
      aria-hidden={variant === "full" ? "true" : undefined}
      className={`${markSizeClass} shrink-0 text-ink overflow-visible`}
    >
      {/* Precision teardrop padel head outline */}
      <path
        d="M16 3.25C21.85 3.25 25.5 7.2 25.5 13C25.5 18.65 21.85 22.8 18.05 24.45L16 25.35L13.95 24.45C10.15 22.8 6.5 18.65 6.5 13C6.5 7.2 10.15 3.25 16 3.25Z"
        stroke="currentColor"
        strokeWidth={isMicro ? 2 : 1.55}
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Minimal throat stem & butt cap */}
      <path
        d="M16 25.35V29M14.3 29H17.7"
        stroke="currentColor"
        strokeWidth={isMicro ? 2 : 1.55}
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* 4-axis hairline calibration caliper converging on upper sweet spot (16, 12.25) */}
      <g
        stroke="var(--color-muted)"
        strokeOpacity="0.68"
        strokeWidth={isMicro ? 1.4 : 1.05}
        strokeLinecap="round"
      >
        <line className="padel-caliper-top" x1="16" y1="5.5" x2="16" y2="8.5" />
        <line className="padel-caliper-bottom" x1="16" y1="16" x2="16" y2="21.25" />
        <line className="padel-caliper-left" x1="8.75" y1="12.25" x2="12.15" y2="12.25" />
        <line className="padel-caliper-right" x1="19.85" y1="12.25" x2="23.25" y2="12.25" />
      </g>

      {/* Solid terracotta sweet-spot calibration dot */}
      <circle
        className="padel-sweet-spot-dot"
        cx="16"
        cy="12.25"
        r={isMicro ? 2.55 : 2.25}
        fill="var(--color-accent)"
      />
    </svg>
  );

  if (variant === "mark") {
    return (
      <span
        className={`inline-flex items-center justify-center leading-none select-none ${interactiveClass} ${className}`}
      >
        {markSvg}
      </span>
    );
  }

  return (
    <span
      role="img"
      aria-label="padel.ai"
      className={`inline-flex items-center leading-none select-none ${textScale.gap} ${interactiveClass} ${className}`}
    >
      {markSvg}
      <span aria-hidden="true" className="inline-flex items-baseline">
        <span
          className={`font-sans font-semibold tracking-[-0.03em] text-ink ${textScale.base}`}
        >
          padel
        </span>
        <span
          className={`font-mono font-semibold text-rust mx-[0.5px] ${textScale.suffix}`}
        >
          .
        </span>
        <span
          className={`font-mono font-medium tracking-[0.02em] text-muted padel-logo-suffix ${textScale.suffix}`}
        >
          ai
        </span>
      </span>
    </span>
  );
}
