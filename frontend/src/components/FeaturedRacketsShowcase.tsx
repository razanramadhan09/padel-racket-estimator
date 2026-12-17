"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import {
  AnimatePresence,
  domMax,
  LayoutGroup,
  LazyMotion,
  animate,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
} from "motion/react";
import * as m from "motion/react-m";
import type { Currency, Language } from "@/app/i18n";
import WordReveal from "@/components/WordReveal";
import type { RacketItem } from "@/components/RacketExplorerModal";
import ArcGalleryCard from "@/components/showcase/ArcGalleryCard";
import CategoryFilterTabs from "@/components/showcase/CategoryFilterTabs";
import ExpandedRacketCard from "@/components/showcase/ExpandedRacketCard";
import {
  AUTOPLAY_GLIDE_DURATION_S,
  DWELL_MS,
  GLIDE_EASE,
  MANUAL_GLIDE_DURATION_S,
  type PyramidTier,
  type ShowcaseTab,
  type ViewportTier,
  computeArcPose,
  modPositive,
  wrapSignedDistance,
} from "@/components/showcase/showcaseGeometry";
import { EDITORIAL_EASE, MOTION_DURATION, SNAPPY_SPRING } from "@/lib/motion";
import { slugifyRacketName } from "@/lib/slug";

export type { ShowcaseTab };

interface FeaturedRacketsShowcaseProps {
  lang: Language;
  currency: Currency;
  activeTab: ShowcaseTab;
  onChangeTab: (tab: ShowcaseTab) => void;
  tabs: { id: ShowcaseTab; label: string }[];
  featuredRackets: RacketItem[];
  featuredImages: Record<string, string>;
  shapeLabel: (shape: string) => string;
  onSelectRacketForTest: (racket: RacketItem) => void;
  onCompareRacket: (racket: RacketItem) => void;
}

export default function FeaturedRacketsShowcase({
  lang,
  currency,
  activeTab,
  onChangeTab,
  tabs,
  featuredRackets,
  featuredImages,
  shapeLabel,
  onSelectRacketForTest,
  onCompareRacket,
}: FeaturedRacketsShowcaseProps) {
  const count = featuredRackets.length;
  const [activeIndex, setActiveIndex] = useState<number>(0);
  const [viewportTier, setViewportTier] = useState<ViewportTier>("desktop");
  const [isInView, setIsInView] = useState<boolean>(false);
  const [isHoverPaused, setIsHoverPaused] = useState<boolean>(false);
  const [isFocusPaused, setIsFocusPaused] = useState<boolean>(false);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [isPageHidden, setIsPageHidden] = useState<boolean>(false);
  const [cycleTick, setCycleTick] = useState<number>(0);

  const sectionRef = useRef<HTMLElement | null>(null);
  const galleryWrapRef = useRef<HTMLDivElement | null>(null);
  const cardRefs = useRef<(HTMLElement | null)[]>([]);
  const animRef = useRef<ReturnType<typeof animate> | null>(null);
  const shouldRestoreFocusRef = useRef<boolean>(false);
  const trackPos = useMotionValue(0);

  const pointerDragRef = useRef<{
    pointerId: number | null;
    startX: number;
    startY: number;
    startPos: number;
    lockedHorizontal: boolean;
    didSwipe: boolean;
  }>({
    pointerId: null,
    startX: 0,
    startY: 0,
    startPos: 0,
    lockedHorizontal: false,
    didSwipe: false,
  });

  const prefersReducedMotion = useReducedMotion();

  const [selectedRacket, setSelectedRacket] = useState<RacketItem | null>(null);
  const [hoveredTier, setHoveredTier] = useState<PyramidTier>(null);
  const [pinnedTier, setPinnedTier] = useState<PyramidTier>(null);

  const activeTier: PyramidTier = hoveredTier ?? pinnedTier;
  const safeActiveIndex = count > 0 ? modPositive(activeIndex, count) : 0;
  const selectedSlug = selectedRacket ? slugifyRacketName(selectedRacket.name) : null;

  const applyPoseToCardElement = useCallback(
    (card: HTMLElement, idx: number, pos: number) => {
      if (count === 0) return;
      const d = wrapSignedDistance(idx, pos, count);
      const pose = computeArcPose(d, viewportTier, Boolean(prefersReducedMotion));

      const isHiddenCard = pose.opacity < 0.05;
      card.style.transform = `translate3d(${pose.x.toFixed(2)}px, ${pose.y.toFixed(2)}px, ${pose.z.toFixed(2)}px) rotateY(${pose.rotateY.toFixed(2)}deg) scale(${pose.scale.toFixed(4)})`;
      card.style.opacity = pose.opacity.toFixed(3);
      card.style.visibility = isHiddenCard ? "hidden" : "visible";
      card.style.zIndex = String(pose.zIndex);
      card.style.pointerEvents = isHiddenCard ? "none" : "auto";

      const cta = card.querySelector<HTMLElement>("[data-arc-cta]");
      if (cta) {
        const isHiddenCta = pose.ctaOpacity < 0.05;
        cta.style.opacity = pose.ctaOpacity.toFixed(3);
        cta.style.visibility = isHiddenCta ? "hidden" : "visible";
        cta.style.transform = `translate3d(0, ${pose.ctaY.toFixed(2)}px, 0)`;
      }
    },
    [count, viewportTier, prefersReducedMotion]
  );

  const applyTransformsForPos = useCallback(
    (pos: number) => {
      if (count === 0) return;
      for (let idx = 0; idx < count; idx++) {
        const card = cardRefs.current[idx];
        if (!card) continue;
        applyPoseToCardElement(card, idx, pos);
      }
      const nearest = modPositive(Math.round(pos), count);
      setActiveIndex((prev) => (prev === nearest ? prev : nearest));
    },
    [applyPoseToCardElement, count]
  );

  useMotionValueEvent(trackPos, "change", (latest) => {
    applyTransformsForPos(latest);
  });

  useEffect(() => {
    if (selectedRacket) return;
    const raf = window.requestAnimationFrame(() => {
      applyTransformsForPos(trackPos.get());
    });
    return () => window.cancelAnimationFrame(raf);
  }, [applyTransformsForPos, selectedRacket, activeTab, trackPos]);

  useEffect(() => {
    const syncTier = () => {
      const w = window.innerWidth;
      if (w < 768) setViewportTier("mobile");
      else if (w < 1024) setViewportTier("tablet");
      else setViewportTier("desktop");
    };
    syncTier();
    window.addEventListener("resize", syncTier);
    return () => window.removeEventListener("resize", syncTier);
  }, []);

  useEffect(() => {
    animRef.current?.stop();
    trackPos.set(0);
    cardRefs.current = [];
    setActiveIndex(0);
    setSelectedRacket(null);
    setHoveredTier(null);
    setPinnedTier(null);
    setIsHoverPaused(false);
    setCycleTick((t) => t + 1);
  }, [activeTab, count, trackPos]);

  useEffect(() => {
    const node = sectionRef.current;
    if (!node || typeof IntersectionObserver === "undefined") {
      setIsInView(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry) setIsInView(entry.isIntersecting);
      },
      { threshold: 0.1 }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (typeof document === "undefined") return;
    const syncVisibility = () => setIsPageHidden(document.hidden);
    syncVisibility();
    document.addEventListener("visibilitychange", syncVisibility);
    return () => document.removeEventListener("visibilitychange", syncVisibility);
  }, []);

  useEffect(() => {
    if (!selectedRacket) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (document.querySelector('[role="dialog"]')) return;
        shouldRestoreFocusRef.current = true;
        setSelectedRacket(null);
        setHoveredTier(null);
        setPinnedTier(null);
        setIsHoverPaused(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [selectedRacket]);

  const glideToPosition = useCallback(
    (targetPos: number, duration = MANUAL_GLIDE_DURATION_S, onDone?: () => void) => {
      animRef.current?.stop();
      if (prefersReducedMotion) {
        trackPos.set(targetPos);
        applyTransformsForPos(targetPos);
        onDone?.();
        return;
      }
      animRef.current = animate(trackPos, targetPos, {
        duration,
        ease: GLIDE_EASE,
        onComplete: () => {
          onDone?.();
        },
      });
    },
    [applyTransformsForPos, prefersReducedMotion, trackPos]
  );

  const stepBy = useCallback(
    (delta: number) => {
      if (count <= 1) return;
      const base = Math.round(trackPos.get());
      glideToPosition(base + delta, MANUAL_GLIDE_DURATION_S, () => {
        setCycleTick((t) => t + 1);
      });
    },
    [count, glideToPosition, trackPos]
  );

  const glideToCardIndex = useCallback(
    (targetIdx: number) => {
      if (count <= 1) return;
      const currentPos = trackPos.get();
      const d = wrapSignedDistance(targetIdx, currentPos, count);
      if (Math.abs(d) < 0.01) return;
      glideToPosition(currentPos + d, MANUAL_GLIDE_DURATION_S, () => {
        setCycleTick((t) => t + 1);
      });
    },
    [count, glideToPosition, trackPos]
  );

  useEffect(() => {
    if (
      prefersReducedMotion ||
      count <= 1 ||
      !isInView ||
      isHoverPaused ||
      isFocusPaused ||
      isDragging ||
      isPageHidden ||
      Boolean(selectedRacket)
    ) {
      return;
    }

    const timer = window.setTimeout(() => {
      if (document.querySelector('[role="dialog"]')) {
        setCycleTick((t) => t + 1);
        return;
      }
      const nextTarget = Math.round(trackPos.get()) + 1;
      glideToPosition(nextTarget, AUTOPLAY_GLIDE_DURATION_S, () => {
        setCycleTick((t) => t + 1);
      });
    }, DWELL_MS);

    return () => window.clearTimeout(timer);
  }, [
    cycleTick,
    count,
    glideToPosition,
    isDragging,
    isFocusPaused,
    isHoverPaused,
    isInView,
    isPageHidden,
    prefersReducedMotion,
    selectedRacket,
    trackPos,
  ]);

  useEffect(() => {
    return () => {
      animRef.current?.stop();
    };
  }, []);

  const handleTabChange = (tab: ShowcaseTab) => {
    if (tab === activeTab) return;
    onChangeTab(tab);
  };

  const handleCloseExpanded = () => {
    shouldRestoreFocusRef.current = true;
    setSelectedRacket(null);
    setHoveredTier(null);
    setPinnedTier(null);
    setIsHoverPaused(false);
  };

  const handleTogglePinTier = (tier: Exclude<PyramidTier, null>) => {
    setPinnedTier((prev) => (prev === tier ? null : tier));
  };

  const handleStagePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button > 0 || count <= 1) return;
    pointerDragRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      startPos: trackPos.get(),
      lockedHorizontal: false,
      didSwipe: false,
    };
  };

  const handleStagePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const state = pointerDragRef.current;
    if (state.pointerId !== e.pointerId) return;

    const dx = e.clientX - state.startX;
    const dy = e.clientY - state.startY;

    if (!state.lockedHorizontal) {
      if (Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy) * 1.15) {
        state.lockedHorizontal = true;
        state.didSwipe = true;
        animRef.current?.stop();
        state.startPos = trackPos.get();
        setIsDragging(true);
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {
          // Ignore capture issues on synthetic pointer events
        }
      } else if (Math.abs(dy) > 14) {
        state.pointerId = null;
        return;
      }
    }

    if (state.lockedHorizontal) {
      const pxPerSlot = viewportTier === "mobile" ? 160 : viewportTier === "tablet" ? 200 : 230;
      trackPos.set(state.startPos - dx / pxPerSlot);
    }
  };

  const finishStagePointer = (e: React.PointerEvent<HTMLDivElement>) => {
    const state = pointerDragRef.current;
    if (state.pointerId !== e.pointerId) return;

    const wasLocked = state.lockedHorizontal;
    const dx = e.clientX - state.startX;

    state.pointerId = null;
    state.lockedHorizontal = false;
    setIsDragging(false);

    if (wasLocked) {
      const current = trackPos.get();
      let target = Math.round(current);
      if (Math.abs(current - state.startPos) < 0.5 && Math.abs(dx) >= 32) {
        target = Math.round(state.startPos) + (dx < 0 ? 1 : -1);
      }
      glideToPosition(target, MANUAL_GLIDE_DURATION_S, () => {
        setCycleTick((t) => t + 1);
      });

      window.setTimeout(() => {
        pointerDragRef.current.didSwipe = false;
      }, 60);
    }
  };

  const handleStageKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (selectedRacket) return;
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      stepBy(-1);
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      stepBy(1);
    }
  };

  return (
    <LazyMotion features={domMax}>
      <section ref={sectionRef} aria-labelledby="featured-rackets-heading" className="relative overflow-x-clip">
      {/* Section Header + Category Filter Pills */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-3.5 mb-4 sm:mb-6">
        <div className="min-w-0">
          <WordReveal
            as="h2"
            id="featured-rackets-heading"
            text={lang === "id" ? "Sorotan Raket Pilihan" : "Featured Rackets"}
            className="text-xl sm:text-2xl font-bold tracking-tight leading-display text-ink"
          />
          <p className="text-xs sm:text-sm text-ink-2 max-w-[65ch] leading-relaxed mt-1.5">
            {lang === "id"
              ? "Geser galeri atau klik kartu di tengah untuk cek skor power, kontrol, dan kisaran harganya."
              : "Browse the gallery or click the center card to inspect power, control, and price."}
          </p>
        </div>

        {/* Category Filter Pills */}
        <div className="shrink-0">
          <CategoryFilterTabs
            tabs={tabs}
            activeTab={activeTab}
            onSelectTab={handleTabChange}
          />
        </div>
      </div>

      {/* Gallery Stage */}
      <div>
        <AnimatePresence mode="wait" initial={false}>
          {selectedRacket && selectedSlug ? (
            <ExpandedRacketCard
              racket={selectedRacket}
              slug={selectedSlug}
              imageUrl={featuredImages[selectedRacket.name]}
              lang={lang}
              currency={currency}
              shapeLabel={shapeLabel}
              activeTier={activeTier}
              onHoverTier={setHoveredTier}
              onTogglePinTier={handleTogglePinTier}
              onClose={handleCloseExpanded}
              onSelectRacketForTest={onSelectRacketForTest}
              onCompareRacket={onCompareRacket}
            />
          ) : (
            <m.div
              ref={galleryWrapRef}
              key="coverflow-gallery-stage"
              initial={false}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: prefersReducedMotion ? 0 : MOTION_DURATION.fast }}
              onFocusCapture={(e) => {
                if ((e.target as HTMLElement | null)?.matches?.(":focus-visible")) {
                  setIsFocusPaused(true);
                }
              }}
              onBlurCapture={(e) => {
                if (!galleryWrapRef.current?.contains(e.relatedTarget as Node | null)) {
                  setIsFocusPaused(false);
                }
              }}
              onKeyDown={handleStageKeyDown}
              className="relative overflow-x-clip"
            >
              <m.div
                key={activeTab}
                initial={false}
                animate={{ opacity: 1 }}
                transition={{ duration: prefersReducedMotion ? 0 : MOTION_DURATION.base, ease: EDITORIAL_EASE }}
                onPointerDown={handleStagePointerDown}
                onPointerMove={handleStagePointerMove}
                onPointerUp={finishStagePointer}
                onPointerCancel={finishStagePointer}
                style={{ perspective: "900px", touchAction: "pan-y" }}
                className="relative z-10 w-full min-h-[395px] sm:min-h-[435px] lg:min-h-[455px] flex items-center justify-center overflow-x-clip py-4 select-none cursor-grab active:cursor-grabbing [transform-style:preserve-3d]"
              >
                {count > 1 && (
                  <>
                    <button
                      type="button"
                      onPointerDown={(e) => e.stopPropagation()}
                      onClick={(e) => {
                        e.stopPropagation();
                        stepBy(-1);
                      }}
                      aria-label={lang === "id" ? "Raket sebelumnya" : "Previous racket"}
                      title={lang === "id" ? "Sebelumnya" : "Previous"}
                      className="hidden md:flex absolute left-1 lg:left-3 top-1/2 -translate-y-1/2 z-50 w-11 h-11 rounded-full border border-control-border bg-plate/90 hover:bg-plate hover:border-ink text-ink shadow-card items-center justify-center transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rust"
                    >
                      <ChevronLeft aria-hidden="true" className="w-5 h-5" />
                    </button>
                    <button
                      type="button"
                      onPointerDown={(e) => e.stopPropagation()}
                      onClick={(e) => {
                        e.stopPropagation();
                        stepBy(1);
                      }}
                      aria-label={lang === "id" ? "Raket berikutnya" : "Next racket"}
                      title={lang === "id" ? "Berikutnya" : "Next"}
                      className="hidden md:flex absolute right-1 lg:right-3 top-1/2 -translate-y-1/2 z-50 w-11 h-11 rounded-full border border-control-border bg-plate/90 hover:bg-plate hover:border-ink text-ink shadow-card items-center justify-center transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rust"
                    >
                      <ChevronRight aria-hidden="true" className="w-5 h-5" />
                    </button>
                  </>
                )}
                {featuredRackets.map((racket, idx) => {
                  const isCenter = idx === safeActiveIndex;

                  return (
                    <ArcGalleryCard
                      key={`${activeTab}-${racket.name}`}
                      racket={racket}
                      imageUrl={featuredImages[racket.name]}
                      isCenter={isCenter}
                      lang={lang}
                      shapeLabel={shapeLabel}
                      cardRef={(el) => {
                        cardRefs.current[idx] = el;
                        if (el) {
                          applyPoseToCardElement(el, idx, trackPos.get());
                          if (idx === safeActiveIndex && shouldRestoreFocusRef.current) {
                            shouldRestoreFocusRef.current = false;
                            window.requestAnimationFrame(() => {
                              el.querySelector("button")?.focus({ preventScroll: true });
                            });
                          }
                        }
                      }}
                      onMouseEnter={() => {
                        if (isCenter) setIsHoverPaused(true);
                      }}
                      onMouseLeave={() => setIsHoverPaused(false)}
                      onClick={() => {
                        if (pointerDragRef.current.didSwipe) return;
                        const currentD = wrapSignedDistance(idx, trackPos.get(), count);
                        if (Math.abs(currentD) > 0.25) {
                          glideToCardIndex(idx);
                          return;
                        }
                        animRef.current?.stop();
                        setHoveredTier(null);
                        setPinnedTier(null);
                        setSelectedRacket(racket);
                      }}
                    />
                  );
                })}
              </m.div>

              {/* Sliding Pagination Indicator */}
              {count > 1 && (
                <div className="relative z-20 mt-2 flex items-center justify-center">
                  <LayoutGroup id="sorotan-carousel-dots">
                    <div
                      role="group"
                      className="flex items-center justify-center gap-0.5"
                      aria-label={lang === "id" ? "Indikator galeri raket" : "Racket gallery indicators"}
                    >
                      {featuredRackets.map((r, i) => {
                        const isCurrent = i === safeActiveIndex;
                        return (
                          <button
                            key={r.name}
                            type="button"
                            onClick={() => glideToCardIndex(i)}
                            aria-label={`${r.name} (${i + 1} / ${count})`}
                            aria-current={isCurrent ? "true" : undefined}
                            className="group min-w-[44px] min-h-[44px] lg:min-w-[36px] px-1.5 py-2.5 cursor-pointer flex items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rust"
                          >
                            <span className="relative flex items-center justify-center w-6 h-1.5">
                              <span
                                aria-hidden="true"
                                className="w-1.5 h-1.5 rounded-full bg-control-border group-hover:bg-ink transition-colors"
                              />
                              {isCurrent && (
                                <m.span
                                  layoutId="carouselActiveDot"
                                  initial={false}
                                  transition={
                                    prefersReducedMotion
                                      ? { duration: 0 }
                                      : SNAPPY_SPRING
                                  }
                                  aria-hidden="true"
                                  className="absolute inset-0 rounded-full bg-rust"
                                />
                              )}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </LayoutGroup>
                </div>
              )}
            </m.div>
          )}
        </AnimatePresence>
      </div>
    </section>
    </LazyMotion>
  );
}
