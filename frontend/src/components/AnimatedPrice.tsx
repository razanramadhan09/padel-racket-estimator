"use client";

import React, { useEffect, useRef, useState } from "react";
import { animate } from "motion/react";
import { Currency, formatPrice } from "@/app/i18n";

interface AnimatedPriceProps {
  value: number;
  currency: Currency;
}

export default function AnimatedPrice({ value, currency }: AnimatedPriceProps) {
  const [displayValue, setDisplayValue] = useState<number>(value);
  const latestValueRef = useRef<number>(0);

  useEffect(() => {
    const prefersReducedMotion =
      typeof window !== "undefined" &&
      Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches);
    if (prefersReducedMotion || latestValueRef.current === value) {
      setDisplayValue(value);
      latestValueRef.current = value;
      return;
    }

    const from = latestValueRef.current;
    const controls = animate(from, value, {
      duration: 0.38,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (latest) => {
        latestValueRef.current = latest;
        setDisplayValue(latest);
      },
      onComplete: () => {
        latestValueRef.current = value;
      },
    });

    return () => {
      controls.stop();
    };
  }, [value]);

  return <span className="tabular-nums">{formatPrice(displayValue, currency)}</span>;
}
