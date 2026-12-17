"use client";

import React, { useEffect, useRef, useState } from "react";
import { Bookmark } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import type { Language } from "@/app/i18n";
import { EDITORIAL_EASE, MOTION_DURATION } from "@/lib/motion";
import {
  MAX_SHORTLIST_ITEMS,
  SHORTLIST_CHANGE_EVENT,
  type ShortlistChangeDetail,
} from "@/lib/useShortlist";

interface ShortlistToastProps {
  lang: Language;
}

export default function ShortlistToast({ lang }: ShortlistToastProps) {
  const [message, setMessage] = useState<string | null>(null);
  const timerRef = useRef<number | null>(null);
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    const handleChange = (event: Event) => {
      const detail = (event as CustomEvent<ShortlistChangeDetail | undefined>).detail;
      if (!detail || detail.action === "cleared") return;

      let nextMsg: string;
      if (detail.action === "added") {
        if (detail.replacedOldest) {
          nextMsg =
            lang === "id"
              ? `Tersimpan (${detail.count}/${MAX_SHORTLIST_ITEMS}, item terlama diganti)`
              : `Saved (${detail.count}/${MAX_SHORTLIST_ITEMS}, oldest replaced)`;
        } else {
          nextMsg =
            lang === "id"
              ? `Disimpan ke daftar (${detail.count}/${MAX_SHORTLIST_ITEMS})`
              : `Saved to shortlist (${detail.count}/${MAX_SHORTLIST_ITEMS})`;
        }
      } else {
        nextMsg =
          lang === "id"
            ? `Dihapus dari tersimpan (${detail.count}/${MAX_SHORTLIST_ITEMS})`
            : `Removed from saved (${detail.count}/${MAX_SHORTLIST_ITEMS})`;
      }

      setMessage(nextMsg);
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(() => setMessage(null), 2400);
    };

    window.addEventListener(SHORTLIST_CHANGE_EVENT, handleChange);
    return () => {
      window.removeEventListener(SHORTLIST_CHANGE_EVENT, handleChange);
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, [lang]);

  return (
    <div
      role="status"
      aria-live="polite"
      aria-atomic="true"
      className="pointer-events-none fixed left-1/2 -translate-x-1/2 bottom-4 sm:bottom-6 z-[60] px-4 w-full max-w-sm flex justify-center"
    >
      <AnimatePresence>
        {message && (
          <motion.div
            key={message}
            initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 6 }}
            transition={{
              duration: prefersReducedMotion ? 0 : MOTION_DURATION.fast,
              ease: EDITORIAL_EASE,
            }}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-ink text-paper text-xs font-semibold shadow-popover tabular-nums"
          >
            <Bookmark aria-hidden="true" className="w-3.5 h-3.5 text-rust fill-rust shrink-0" />
            <span>{message}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
