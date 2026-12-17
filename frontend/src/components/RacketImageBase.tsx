"use client";

import React, { useState, useEffect } from "react";
import RacketSilhouette from "@/components/RacketSilhouette";

function optimizeRacketImageUrl(url: string | undefined, targetWidth: number): string | undefined {
  if (!url) return url;
  // Downsize Shopify CDN & similar width=1920 product URLs so thumbnails never steal LCP bandwidth on mobile 4G
  if (/[?&]width=\d+/i.test(url)) {
    return url.replace(/([?&]width=)\d+/i, `$1${targetWidth}`);
  }
  return url;
}

export interface RacketImageBaseProps {
  name: string;
  shape: string;
  material?: string;
  imageUrl?: string;
  size?: "sm" | "md" | "lg" | "showcase" | "split" | "expanded";
  disableHoverScale?: boolean;
}

export default function RacketImageBase({
  name,
  shape,
  material,
  imageUrl: rawImageUrl,
  size = "md",
  disableHoverScale = false,
}: RacketImageBaseProps) {
  const targetWidth = size === "expanded" ? 640 : 360;
  const imageUrl = optimizeRacketImageUrl(rawImageUrl, targetWidth);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [name, imageUrl]);

  if (!imageUrl || failed) {
    if (size === "showcase" || size === "split" || size === "expanded") {
      return (
        <div
          className={
            disableHoverScale || size === "expanded"
              ? ""
              : "transition-transform duration-300 ease-out group-hover:scale-[1.03] motion-reduce:transform-none"
          }
        >
          <RacketSilhouette shape={shape} material={material} size="md" />
        </div>
      );
    }
    return (
      <RacketSilhouette
        shape={shape}
        material={material}
        size={size === "sm" ? "sm" : "md"}
      />
    );
  }

  if (size === "showcase" || size === "split" || size === "expanded") {
    const isSplit = size === "split";
    const isExpanded = size === "expanded";
    const isOpaquePhoto = /\.jpe?g(\?|$)/i.test(imageUrl);
    const stageSize = isExpanded
      ? "w-40 h-48 sm:w-48 sm:h-56 lg:w-52 lg:h-60"
      : isSplit
      ? "w-24 h-28 sm:w-28 sm:h-32"
      : "w-28 h-32 sm:w-32 sm:h-36";
    return (
      <div
        className={`${stageSize} flex items-center justify-center select-none transition-transform duration-300 ease-out ${
          isOpaquePhoto ? "racket-photo-mat" : ""
        } ${isExpanded || disableHoverScale ? "" : "group-hover:scale-[1.03] motion-reduce:transform-none"}`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={imageUrl}
          alt={name}
          width={isExpanded ? 208 : 128}
          height={isExpanded ? 240 : 144}
          loading={isExpanded ? "eager" : "lazy"}
          fetchPriority={isExpanded ? "auto" : "low"}
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className={`w-full h-full object-contain ${
            isOpaquePhoto
              ? "mix-blend-multiply"
              : isExpanded
              ? "racket-drop-shadow-expanded"
              : isSplit
              ? "racket-drop-shadow-split"
              : "racket-drop-shadow"
          }`}
        />
      </div>
    );
  }

  const isOpaquePhoto = /\.jpe?g(\?|$)/i.test(imageUrl);
  const dim =
    size === "sm"
      ? "w-14 h-16"
      : size === "lg"
      ? "w-24 h-28 sm:w-28 sm:h-32"
      : "w-16 h-20 sm:w-20 sm:h-24";

  return (
    <div
      className={`${dim} rounded-xl bg-plate ring-1 ring-inset ring-rule/60 p-1.5 flex items-center justify-center shrink-0 overflow-hidden select-none ${
        isOpaquePhoto ? "racket-photo-mat racket-photo-mat-thumb" : ""
      }`}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={imageUrl}
        alt={name}
        width={112}
        height={128}
        loading="lazy"
        fetchPriority="low"
        decoding="async"
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={`w-full h-full object-contain ${isOpaquePhoto ? "mix-blend-multiply" : ""}`}
      />
    </div>
  );
}
