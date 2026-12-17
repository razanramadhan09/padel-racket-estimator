"use client";

import React, { useMemo, useState } from "react";
import { Language, Currency } from "@/app/i18n";
import landingShowcaseData from "@/data/landingShowcaseData.json";
import FeaturedRacketsShowcase, { ShowcaseTab } from "@/components/FeaturedRacketsShowcase";
import SweetSpotLab, { ShapeLabItem } from "@/components/SweetSpotLab";
import BrandLogoStrip from "@/components/BrandLogoStrip";
import type { RacketItem } from "@/components/RacketExplorerModal";

interface LandingShowcaseDataset {
  totalRacketCount: number;
  tabs: Record<ShowcaseTab, RacketItem[]>;
  featuredImages: Record<string, string>;
  shapeStats: Record<ShapeLabItem["id"], { count: number; minPrice: number }>;
  brandCounts: Record<string, number>;
}

const dataset = landingShowcaseData as LandingShowcaseDataset;

interface LandingShowcaseProps {
  lang: Language;
  currency: Currency;
  brands: string[];
  onOpenCatalog: (filter?: { brand?: string; shape?: string }) => void;
  onSelectRacketForTest: (racket: RacketItem) => void;
  onCompareRacket: (racket: RacketItem) => void;
}

export default function LandingShowcase({
  lang,
  currency,
  brands,
  onOpenCatalog,
  onSelectRacketForTest,
  onCompareRacket,
}: LandingShowcaseProps) {
  const [activeTab, setActiveTab] = useState<ShowcaseTab>("all");

  const tabs: { id: ShowcaseTab; label: string }[] = [
    { id: "all", label: lang === "id" ? "Semua" : "All" },
    { id: "beginner", label: lang === "id" ? "Pemula" : "Beginner" },
    { id: "allround", label: "All-Round" },
    { id: "power", label: "Power" },
  ];

  const featuredRackets = dataset.tabs[activeTab];

  const shapeStats: ShapeLabItem[] = useMemo(() => {
    const shapes: Omit<ShapeLabItem, "count" | "minPrice">[] = [
      {
        id: "round",
        title: lang === "id" ? "Round (Bulat)" : "Round",
        tag: lang === "id" ? "Kontrol & Pemula" : "Control & Beginner",
        desc:
          lang === "id"
            ? "Sweet spot paling lebar di tengah. Bola lebih mudah dikembalikan dengan akurat dan ramah di lengan."
            : "Widest central sweet spot for consistent accuracy, steady defense, and arm comfort.",
      },
      {
        id: "teardrop",
        title: "Teardrop",
        tag: lang === "id" ? "Seimbang (All-Round)" : "Balanced All-Round",
        desc:
          lang === "id"
            ? "Sweet spot sedikit naik ke atas. Fleksibel untuk transisi bertahan dari belakang hingga menyerang di net."
            : "Slightly elevated sweet spot bridging baseline control and attacking volleys at the net.",
      },
      {
        id: "diamond",
        title: "Diamond",
        tag: lang === "id" ? "Power & Smash" : "Power & Smash",
        desc:
          lang === "id"
            ? "Bobot condong ke ujung untuk power smash keras. Cocok bagi pemain tingkat lanjut."
            : "Head-heavy balance for hard overheads and smashes. Best suited for advanced players.",
      },
    ];

    return shapes.map((s) => {
      const stat = dataset.shapeStats[s.id];
      return {
        ...s,
        count: stat?.count ?? 0,
        minPrice: stat?.minPrice ?? 0,
      };
    });
  }, [lang]);

  const shapeLabel = (shape: string) => {
    const s = shape.toLowerCase();
    if (s === "round") return lang === "id" ? "Bulat" : "Round";
    if (s === "teardrop") return "Teardrop";
    if (s === "diamond") return "Diamond";
    if (s === "hybrid") return "Hybrid";
    return shape;
  };

  return (
    <div className="space-y-12 md:space-y-16 lg:space-y-24">
      {/* 1. Expanding Interactive Showcase Card: Sorotan Raket Pilihan */}
      <FeaturedRacketsShowcase
        lang={lang}
        currency={currency}
        activeTab={activeTab}
        onChangeTab={setActiveTab}
        tabs={tabs}
        featuredRackets={featuredRackets}
        featuredImages={dataset.featuredImages}
        shapeLabel={shapeLabel}
        onSelectRacketForTest={onSelectRacketForTest}
        onCompareRacket={onCompareRacket}
      />

      {/* 2. Interactive Sweet-Spot Lab: Morphing Head Geometry & Balance Calibration */}
      <SweetSpotLab
        lang={lang}
        currency={currency}
        shapes={shapeStats}
        onSelectShapeCatalog={(shapeId) => onOpenCatalog({ shape: shapeId })}
      />

      {/* 3. Interactive 21-Brand Logo Wall (Clean logos at rest · Hover/Touch reveals brand name) */}
      <BrandLogoStrip
        lang={lang}
        brands={brands}
        brandCounts={dataset.brandCounts}
        onSelectBrand={(brand) => onOpenCatalog({ brand })}
      />
    </div>
  );
}
