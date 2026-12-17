import type { Language } from "@/app/i18n";
import type { RacketItem } from "@/components/RacketExplorerModal";

export type ShowcaseTab = "all" | "beginner" | "allround" | "power";
export type PyramidTier = "power" | "control" | "profile" | null;
export type ViewportTier = "mobile" | "tablet" | "desktop";

/** Snappy manual click glide (0.45s), calm autoplay glide (0.75s), readable 2.6s center dwell */
export const MANUAL_GLIDE_DURATION_S = 0.45;
export const AUTOPLAY_GLIDE_DURATION_S = 0.75;
export const GLIDE_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];
export const DWELL_MS = 2600;

export function modPositive(n: number, m: number): number {
  if (m <= 0) return 0;
  return ((n % m) + m) % m;
}

/**
 * Continuous signed distance along the circular gallery track in (-count/2, +count/2].
 * Cards flow in one direction (right -> left) and reach opacity 0 before crossing the wrap seam.
 */
export function wrapSignedDistance(idx: number, pos: number, count: number): number {
  if (count <= 1) return 0;
  let d = modPositive(idx - pos, count);
  if (d > count / 2) d -= count;
  return d;
}

export function computeArcPose(
  d: number,
  tier: ViewportTier,
  reducedMotion: boolean
) {
  const absD = Math.abs(d);
  const sign = Math.sign(d);

  const linearX = tier === "mobile" ? 136 : tier === "tablet" ? 178 : 226;
  const curveDrop = tier === "mobile" ? 10 : tier === "tablet" ? 14 : 18;
  const x = sign * (linearX * absD - curveDrop * absD * absD);
  const y = 0;
  const z = reducedMotion
    ? 0
    : tier === "mobile"
    ? 40 - 95 * absD
    : 68 - 122 * absD;
  const scale = Math.max(0.5, 1 - 0.19 * absD);
  const rotateY = reducedMotion
    ? 0
    : -sign * Math.min(48, 28 * absD - 3 * absD * absD);
  const brightness = Math.max(0.84, 1 - 0.075 * absD);

  let opacity = 1;
  if (tier === "mobile") {
    if (absD <= 1.82) {
      opacity = 1;
    } else if (absD < 1.98) {
      opacity = 1 - (absD - 1.82) / 0.16;
    } else {
      opacity = 0;
    }
  } else {
    if (absD <= 2.15) {
      opacity = 1;
    } else if (absD < 2.38) {
      opacity = 1 - (absD - 2.15) / 0.23;
    } else {
      opacity = 0;
    }
  }

  const zIndex = Math.max(1, Math.round(40 - absD * 14));
  const ctaOpacity = Math.max(0, Math.min(1, 1 - absD * 2.25));
  const ctaY = Math.min(8, absD * 16);
  const imgScale = reducedMotion ? 1 : 0.94 + Math.max(0, 1 - absD) * 0.12;

  return {
    x,
    y,
    z,
    scale,
    rotateY,
    brightness,
    opacity,
    zIndex,
    ctaOpacity,
    ctaY,
    imgScale,
  };
}

export function getPowerNote(power: number, lang: Language): string {
  if (power >= 75) {
    return lang === "id" ? "Power smash tinggi, bola melaju cepat" : "High smash power, fast ball output";
  }
  if (power >= 55) {
    return lang === "id" ? "Tenaga cukup untuk serang di net" : "Solid pace for net volleys";
  }
  return lang === "id" ? "Ayunan ringan, nyaman untuk rally panjang" : "Light swing, steady for long rallies";
}

export function getControlNote(control: number, lang: Language): string {
  if (control >= 75) {
    return lang === "id" ? "Kontrol di net dan lob sangat akurat" : "Accurate net control and lobs";
  }
  if (control >= 55) {
    return lang === "id" ? "Stabil saat bertahan maupun menyerang" : "Steady in defense and attack";
  }
  return lang === "id" ? "Sensitif, butuh timing pukulan tepat" : "Direct response, rewards clean timing";
}

export function getRecommendedLevel(racket: RacketItem, lang: Language): string {
  const s = racket.shape.toLowerCase();
  if (s === "round" && racket.forgiveness >= 65) {
    return lang === "id" ? "Pemula" : "Beginner";
  }
  if (s === "diamond" || racket.power >= 76) {
    return lang === "id" ? "Mahir / Pro" : "Advanced / Pro";
  }
  return lang === "id" ? "Menengah" : "Intermediate";
}
