"use client";

import React from "react";
import racketImagesData from "@/data/racketImages.json";
import RacketImageBase from "@/components/RacketImageBase";

const imageMap = racketImagesData as Record<string, string>;

interface RacketImageProps {
  name: string;
  shape: string;
  material?: string;
  size?: "sm" | "md" | "lg" | "showcase" | "split" | "expanded";
}

export default function RacketImage({
  name,
  shape,
  material,
  size = "md",
}: RacketImageProps) {
  return (
    <RacketImageBase
      name={name}
      shape={shape}
      material={material}
      imageUrl={imageMap[name]}
      size={size}
    />
  );
}
