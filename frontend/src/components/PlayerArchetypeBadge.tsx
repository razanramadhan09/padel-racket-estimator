"use client";

import React from "react";
import { Language } from "@/app/i18n";

interface PlayerArchetypeBadgeProps {
  power: number;
  control: number;
  handling: number;
  forgiveness: number;
  comfort: number;
  lang: Language;
}

export default function PlayerArchetypeBadge({
  power,
  control,
  handling,
  forgiveness,
  comfort,
  lang,
}: PlayerArchetypeBadgeProps) {
  let title = lang === "id" ? "Seimbang (All-Round)" : "Balanced (All-Round)";
  let description =
    lang === "id"
      ? "Seimbang untuk bertahan dari belakang maupun menyerang di net."
      : "Even balance between back-glass defense and net play.";

  if (power >= 80 && power >= control) {
    title = lang === "id" ? "Menyerang (Power)" : "Attacking (Power)";
    description =
      lang === "id"
        ? "Fokus tenaga untuk smash keras dan finishing di depan net."
        : "Built for hard smashes and aggressive overhead finishes.";
  } else if (control >= 80 && control > power) {
    title = lang === "id" ? "Kontrol & Penempatan" : "Control & Placement";
    description =
      lang === "id"
        ? "Fokus akurasi arah bola, lob stabil, dan permainan taktis."
        : "Focused on ball placement, steady lobs, and tactical rallies.";
  } else if (handling >= 78 && comfort >= 75) {
    title = lang === "id" ? "Lincah & Ramah Siku" : "Agile & Arm-Friendly";
    description =
      lang === "id"
        ? "Cepat digerakkan saat volley dan lebih lembut di lengan."
        : "Quick hand speed at the net with softer impact on the arm.";
  } else if (forgiveness >= 80) {
    title = lang === "id" ? "Sweet Spot Luas" : "High Forgiveness";
    description =
      lang === "id"
        ? "Lebih aman saat kontak bola tidak kena tepat di tengah."
        : "More forgiving on off-center hits for steadier returns.";
  }

  return (
    <div className="mb-3.5 px-3.5 py-2.5 rounded-xl bg-paper-2/70 flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-xs">
      <span className="font-bold text-ink shrink-0">{title}</span>
      <span className="text-muted sm:text-right">{description}</span>
    </div>
  );
}
