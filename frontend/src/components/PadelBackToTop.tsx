"use client";

import React, { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Language } from "@/app/i18n";
import { EDITORIAL_EASE, MOTION_DURATION } from "@/lib/motion";
import { scrollToTopSmooth } from "@/lib/scrollSync";

interface PadelBackToTopProps {
  lang?: Language;
  threshold?: number;
}

const UpArrowGlyph = ({ className = "" }: { className?: string }) => (
  <svg
    viewBox="0 0 20 20"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.1"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    className={`w-[18px] h-[18px] ${className}`}
  >
    <path d="M10 15.5V4.5" />
    <path d="M5.5 9L10 4.5L14.5 9" />
  </svg>
);

export default function PadelBackToTop({
  lang = "id",
  threshold = 360,
}: PadelBackToTopProps) {
  const [visible, setVisible] = useState(false);
  const [footerInView, setFooterInView] = useState(false);
  const rafRef = useRef<number | null>(null);
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    if (typeof window === "undefined") return;
    const footerEl = document.getElementById("site-footer");
    if (!footerEl || typeof IntersectionObserver === "undefined") return;

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry) {
          setFooterInView(entry.isIntersecting);
        }
      },
      { threshold: 0.05 }
    );
    observer.observe(footerEl);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const syncFromScroll = () => {
      rafRef.current = null;
      const y = window.scrollY;
      setVisible((prev) => {
        const next = y > threshold;
        return prev === next ? prev : next;
      });
    };

    const onScroll = () => {
      if (rafRef.current !== null) return;
      rafRef.current = window.requestAnimationFrame(syncFromScroll);
    };

    syncFromScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
      }
    };
  }, [threshold]);

  const handleClick = () => {
    scrollToTopSmooth(Boolean(prefersReducedMotion));
  };

  return (
    <div
      className="fixed right-3 sm:right-6 z-30 pointer-events-none"
      style={{
        bottom: "max(1rem, env(safe-area-inset-bottom))",
        transform: footerInView ? "translate3d(0, -64px, 0)" : "translate3d(0, 0, 0)",
        transition: prefersReducedMotion
          ? "none"
          : "transform 220ms cubic-bezier(0.22, 1, 0.36, 1)",
      }}
    >
      <AnimatePresence>
        {visible && (
          <motion.button
            key="padel-back-to-top"
            type="button"
            onClick={handleClick}
            aria-label={lang === "id" ? "Kembali ke atas" : "Back to top"}
            title={lang === "id" ? "Kembali ke atas" : "Back to top"}
            initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 8 }}
            transition={{
              duration: prefersReducedMotion ? 0 : MOTION_DURATION.fast,
              ease: EDITORIAL_EASE,
            }}
            className="padel-btt-btn group pointer-events-auto relative w-11 h-11 sm:w-12 sm:h-12 min-w-[44px] min-h-[44px] rounded-full cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rust focus-visible:ring-offset-2 focus-visible:ring-offset-paper"
          >
            {/* Calm Editorial Padel-Ball Shell */}
            <span className="padel-btt-shell relative w-full h-full rounded-full bg-plate border-[1.5px] border-control-border group-hover:border-rust group-focus-visible:border-rust shadow-btt group-hover:shadow-btt-hover flex items-center justify-center overflow-hidden">
              {/* Subtle Static Padel Ball Seam Mark */}
              <svg
                viewBox="0 0 48 48"
                fill="none"
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 w-full h-full text-rust opacity-35 group-hover:opacity-65 transition-opacity duration-150"
              >
                <path
                  d="M 12.5 5.5 C 19.5 14.5, 19.5 33.5, 12.5 42.5"
                  stroke="currentColor"
                  strokeWidth="1.65"
                  strokeLinecap="round"
                />
                <path
                  d="M 35.5 5.5 C 28.5 14.5, 28.5 33.5, 35.5 42.5"
                  stroke="currentColor"
                  strokeWidth="1.65"
                  strokeLinecap="round"
                />
              </svg>

              {/* Single Crisp Up Arrow */}
              <span
                aria-hidden="true"
                className="relative z-10 w-5 h-5 flex items-center justify-center text-ink group-hover:text-rust transition-colors duration-150"
              >
                <UpArrowGlyph className="transition-transform duration-150 group-hover:-translate-y-0.5 motion-reduce:transform-none" />
              </span>
            </span>
          </motion.button>
        )}
      </AnimatePresence>
    </div>
  );
}
