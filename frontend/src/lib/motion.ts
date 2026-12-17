/** Shared editorial easing and spring tokens for consistent motion across the app. */
export const EDITORIAL_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export const MOTION_DURATION = {
  fast: 0.15,
  base: 0.22,
  moderate: 0.32,
} as const;

/** Snappy spring for active pills, tabs, dots, and rail indicators */
export const SNAPPY_SPRING = {
  type: "spring" as const,
  stiffness: 380,
  damping: 32,
};

/** Fluid spring for functional SVG morphing (Sweet-Spot Lab & Radar Chart) */
export const FLUID_SPRING = {
  type: "spring" as const,
  stiffness: 240,
  damping: 24,
  mass: 0.85,
};
