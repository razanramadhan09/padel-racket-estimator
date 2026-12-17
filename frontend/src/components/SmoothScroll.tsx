"use client";

import { useEffect } from "react";
import {
  registerScrollLock,
  registerScrollToElement,
  registerScrollToTop,
} from "@/lib/scrollSync";

export default function SmoothScroll() {
  useEffect(() => {
    if (typeof window === "undefined") return;

    // Respect reduced motion and keep native touch momentum on mobile/tablets
    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    const isFinePointer = window.matchMedia("(pointer: fine)").matches;
    if (prefersReduced || !isFinePointer) return;

    let cancelled = false;
    let rafId = 0;
    let destroyLenis: (() => void) | null = null;
    let removeAnchorListener: (() => void) | null = null;

    const boot = async () => {
      const { default: Lenis } = await import("lenis");
      if (cancelled) return;

      const lenis = new Lenis({
        duration: 0.8,
        easing: (t: number) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        orientation: "vertical",
        gestureOrientation: "vertical",
        smoothWheel: true,
        wheelMultiplier: 0.95,
        touchMultiplier: 1,
        autoRaf: false,
      });

      const unregisterTop = registerScrollToTop(() => {
        lenis.scrollTo(0, { duration: 0.75 });
      });

      const unregisterElement = registerScrollToElement((el) => {
        lenis.scrollTo(el, { offset: -88, duration: 0.7 });
      });

      const unregisterLock = registerScrollLock((locked) => {
        if (locked) {
          lenis.stop();
        } else {
          lenis.start();
        }
      });

      const raf = (time: number) => {
        if (cancelled) return;
        lenis.raf(time);
        rafId = window.requestAnimationFrame(raf);
      };
      rafId = window.requestAnimationFrame(raf);

      const handleAnchorClick = (event: MouseEvent) => {
        const target = event.target as HTMLElement | null;
        const anchor = target?.closest<HTMLAnchorElement>('a[href^="#"]');
        if (!anchor) return;
        const href = anchor.getAttribute("href");
        if (!href || href === "#") return;

        const dest = document.querySelector<HTMLElement>(href);
        if (!dest) return;

        event.preventDefault();
        lenis.scrollTo(dest, { offset: -96 });
        if (dest.tabIndex >= -1) {
          dest.focus({ preventScroll: true });
        }
      };

      document.addEventListener("click", handleAnchorClick);
      removeAnchorListener = () =>
        document.removeEventListener("click", handleAnchorClick);
      destroyLenis = () => {
        unregisterTop();
        unregisterElement();
        unregisterLock();
        lenis.destroy();
      };
    };

    // Defer boot until after initial paint so LCP / FCP stay unaffected
    const win = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };

    let idleId: number | null = null;
    let timerId: number | null = null;

    if (typeof win.requestIdleCallback === "function") {
      idleId = win.requestIdleCallback(() => void boot(), { timeout: 300 });
    } else {
      timerId = window.setTimeout(() => void boot(), 120);
    }

    return () => {
      cancelled = true;
      if (idleId !== null && typeof win.cancelIdleCallback === "function") {
        win.cancelIdleCallback(idleId);
      }
      if (timerId !== null) {
        window.clearTimeout(timerId);
      }
      if (rafId) {
        window.cancelAnimationFrame(rafId);
      }
      removeAnchorListener?.();
      destroyLenis?.();
    };
  }, []);

  return null;
}
