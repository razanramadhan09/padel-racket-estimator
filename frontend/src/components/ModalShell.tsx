"use client";

import React, { useEffect, useRef } from "react";
import { AnimatePresence, motion } from "motion/react";
import { setBackgroundScrollLocked } from "@/lib/scrollSync";

const FOCUSABLE_SELECTOR = [
  'a[href]:not([tabindex="-1"])',
  'button:not([disabled]):not([tabindex="-1"])',
  'input:not([disabled]):not([type="hidden"]):not([tabindex="-1"])',
  'select:not([disabled]):not([tabindex="-1"])',
  'textarea:not([disabled]):not([tabindex="-1"])',
  '[tabindex]:not([tabindex="-1"])',
].join(", ");

let savedPageFocusEl: HTMLElement | null = null;

interface ModalShellProps {
  isOpen: boolean;
  onClose: () => void;
  ariaLabel: string;
  ariaLabelledBy?: string;
  maxWidthClass?: string;
  maxHeightClass?: string;
  /** Return true when Escape was consumed by an inner popover/dropdown */
  onEscape?: () => boolean | void;
  children: React.ReactNode;
}

export default function ModalShell({
  isOpen,
  onClose,
  ariaLabel,
  ariaLabelledBy,
  maxWidthClass = "max-w-2xl",
  maxHeightClass = "max-h-[90dvh] sm:max-h-[88dvh]",
  onEscape,
  children,
}: ModalShellProps) {
  const panelRef = useRef<HTMLDivElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const onCloseRef = useRef(onClose);
  const onEscapeRef = useRef(onEscape);

  useEffect(() => {
    onCloseRef.current = onClose;
    onEscapeRef.current = onEscape;
  }, [onClose, onEscape]);

  useEffect(() => {
    if (!isOpen) return;

    const prevBodyOverflow = document.body.style.overflow;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";
    setBackgroundScrollLocked(true);

    const activeEl =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const isInsideDialog = Boolean(activeEl?.closest('[role="dialog"]'));
    if (activeEl && !isInsideDialog) {
      savedPageFocusEl = activeEl;
    }
    previousFocusRef.current = isInsideDialog ? savedPageFocusEl : activeEl;

    const currentPanel = panelRef.current;
    const backgroundLandmarks = Array.from(
      document.querySelectorAll<HTMLElement>("header, main, footer")
    )
      .filter((el) => !currentPanel || !el.contains(currentPanel))
      .map((el) => ({ el, wasInert: el.inert }));
    backgroundLandmarks.forEach(({ el }) => {
      el.inert = true;
    });

    const focusInitial = () => {
      const panel = panelRef.current;
      if (!panel) return;
      if (panel.contains(document.activeElement)) return;
      const isFinePointer =
        typeof window !== "undefined" &&
        window.matchMedia?.("(pointer: fine)").matches;
      if (isFinePointer) {
        const autoTarget = panel.querySelector<HTMLElement>("[data-autofocus]");
        if (autoTarget && autoTarget.offsetParent !== null) {
          autoTarget.focus({ preventScroll: true });
          return;
        }
      }
      panel.focus({ preventScroll: true });
    };

    const rafId = window.requestAnimationFrame(focusInitial);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        const consumed = onEscapeRef.current?.();
        if (!consumed) {
          onCloseRef.current();
        }
        return;
      }

      if (e.key !== "Tab") return;
      const panel = panelRef.current;
      if (!panel) return;

      const focusables = Array.from(
        panel.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)
      ).filter((el) => el.offsetParent !== null);

      if (focusables.length === 0) {
        e.preventDefault();
        panel.focus();
        return;
      }

      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      const active = document.activeElement;

      if (e.shiftKey) {
        if (active === first || !panel.contains(active)) {
          e.preventDefault();
          last.focus();
        }
      } else if (active === last || !panel.contains(active)) {
        e.preventDefault();
        first.focus();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = prevBodyOverflow;
      document.documentElement.style.overflow = prevHtmlOverflow;
      setBackgroundScrollLocked(false);
      backgroundLandmarks.forEach(({ el, wasInert }) => {
        el.inert = wasInert;
      });
      const prev = previousFocusRef.current ?? savedPageFocusEl;
      if (prev && prev.isConnected && !currentPanel?.contains(prev)) {
        prev.focus({ preventScroll: true });
      }
      if (!document.querySelector('[role="dialog"]')) {
        savedPageFocusEl = null;
      }
    };
  }, [isOpen]);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          data-lenis-prevent
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-2 sm:p-4 lg:p-6 bg-scrim/60 backdrop-blur-sm"
        >
          <motion.div
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby={ariaLabelledBy}
            aria-label={ariaLabelledBy ? undefined : ariaLabel}
            tabIndex={-1}
            initial={{ opacity: 0, scale: 0.97, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 16 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            className={`relative w-full ${maxWidthClass} rounded-2xl bg-plate border border-rule shadow-modal ${maxHeightClass} flex flex-col overflow-hidden focus:outline-none`}
          >
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
