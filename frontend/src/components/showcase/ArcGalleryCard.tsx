"use client";

import React from "react";
import { ChevronRight } from "lucide-react";
import type { Language } from "@/app/i18n";
import RacketImageBase from "@/components/RacketImageBase";
import type { RacketItem } from "@/components/RacketExplorerModal";

interface ArcGalleryCardProps {
  racket: RacketItem;
  imageUrl?: string;
  isCenter: boolean;
  lang: Language;
  shapeLabel: (shape: string) => string;
  cardRef: (el: HTMLDivElement | null) => void;
  onMouseEnter: () => void;
  onMouseLeave: () => void;
  onClick: () => void;
}

export default function ArcGalleryCard({
  racket,
  imageUrl,
  isCenter,
  lang,
  shapeLabel,
  cardRef,
  onMouseEnter,
  onMouseLeave,
  onClick,
}: ArcGalleryCardProps) {
  return (
    <div
      ref={cardRef}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
      className="absolute w-[216px] min-[375px]:w-[238px] sm:w-[264px] lg:w-[278px] [transform-style:preserve-3d] [backface-visibility:hidden] will-change-[transform,opacity]"
    >
      <article
        className={`group w-full rounded-2xl bg-plate border transition-[border-color,box-shadow] duration-200 [backface-visibility:hidden] ${
          isCenter
            ? "is-center-card border-rule/90 dark:border-rule shadow-focal"
            : "border-rule/50 shadow-side-card hover:border-rule"
        }`}
      >
        <button
          type="button"
          onClick={onClick}
          className="relative w-full text-center flex flex-col justify-between p-4 sm:p-5 rounded-2xl overflow-hidden cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-rust"
        >
          <span className="sr-only">
            {isCenter
              ? lang === "id"
                ? "Buka spek dan harga "
                : "Open specs and price for "
              : lang === "id"
              ? "Geser ke tengah "
              : "Bring to center "}
          </span>
          {/* Quiet Top Meta Row (Shape + Year) */}
          <div className="flex items-center justify-between gap-2 text-2xs">
            <span className="type-eyebrow text-muted">{shapeLabel(racket.shape)}</span>
            {racket.year && (
              <span className="font-mono tabular-nums font-medium text-muted">
                {racket.year}
              </span>
            )}
          </div>

          {/* Clean Product Stage (stable single GPU layer, zero layoutId/scale shimmer mid-glide) */}
          <div className="relative h-44 sm:h-48 my-3 flex items-center justify-center">
            <div className="relative z-[1] focal-racket-lift">
              <RacketImageBase
                name={racket.name}
                shape={racket.shape}
                material={racket.material}
                imageUrl={imageUrl}
                size="showcase"
                disableHoverScale
              />
            </div>
          </div>

          {/* Centered Editorial Typography (Brand + Name) */}
          <div className="px-1">
            <span className="block type-eyebrow text-rust">{racket.brand}</span>
            <span className="block text-sm sm:text-base font-bold tracking-tight text-ink leading-snug mt-1 line-clamp-2 min-h-[2.6rem]">
              {racket.name}
            </span>
          </div>

          {/* Center-Only Action Pill */}
          <div className="mt-3.5 h-10 flex items-center justify-center">
            <span
              data-arc-cta
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold bg-ink text-paper group-hover:bg-rust group-hover:text-rust-ink transition-colors duration-150 will-change-[transform,opacity]"
            >
              <span>{lang === "id" ? "Lihat Spek" : "View Specs"}</span>
              <ChevronRight
                aria-hidden="true"
                className="w-3.5 h-3.5 shrink-0 transition-transform duration-150 group-hover:translate-x-0.5 motion-reduce:transform-none"
              />
            </span>
          </div>
        </button>
      </article>
    </div>
  );
}
