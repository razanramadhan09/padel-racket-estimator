/**
 * Single source of truth for literal hex colors required by non-CSS contexts
 * (HTML5 Canvas 2D in StoryCardModal and Satori Edge ImageResponse in opengraph-image).
 * Values stay 1:1 with `:root` and `.dark` tokens in `src/app/globals.css`.
 */
export const THEME_PALETTE = {
  light: {
    paper: "#F5F2EB",
    studio: "#F6F1E7",
    paper2: "#EBE6DA",
    paper3: "#DDD6C7",
    plate: "#FEFDFB",
    ink: "#1A1917",
    ink2: "#383531",
    muted: "#5E5951",
    rule: "#CFC8B8",
    accent: "#AD3D26",
    accentSoft: "#F3E0DA",
  },
  dark: {
    paper: "#141312",
    studio: "#1B1917",
    paper2: "#24221F",
    paper3: "#302D29",
    plate: "#1B1A18",
    ink: "#F3EFE6",
    ink2: "#D4CFC4",
    muted: "#9E988D",
    rule: "#34312D",
    accent: "#E0745B",
    accentSoft: "#2E1D19",
  },
} as const;
