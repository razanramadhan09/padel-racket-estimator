"use client";

import React, { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { AlertTriangle, Camera, ChevronDown, Info, RotateCcw } from "lucide-react";
import { motion } from "motion/react";
import { Currency, Language, formatPrice, translations } from "@/app/i18n";
import AnimatedPrice from "@/components/AnimatedPrice";
import type { RecommendationItem } from "@/components/RecommendationResults";

const RadarChart = dynamic(() => import("@/components/RadarChart"), { ssr: false });

export interface PredictionResult {
  predicted_price: number;
  price_range?: {
    low: number;
    high: number;
    margin: number;
  };
  confidence_level?: "high" | "medium" | "low";
  confidence_reason?: string;
  price_factors?: string[];
  resolved_material?: string;
  resolved_year?: number;
  realism_score?: number;
  realism_warning?: string | null;
  model_metrics?: {
    cv_folds: number;
    cv_rmse: number;
    cv_mae: number;
    cv_r2: number;
  };
  model_info?: {
    model_type: string;
    version: string;
    trained_samples: number;
    ensemble_weights: { gbdt: number; rf: number };
  };
  currency: string;
  recommendations: RecommendationItem[];
}

interface ValuationDockProps {
  lang: Language;
  currency: Currency;
  loading: boolean;
  error: string | null;
  canRetry: boolean;
  onRetry: () => void;
  result: PredictionResult | null;
  activeRadarRacket: RecommendationItem | null;
  userSpecs: {
    power: number;
    control: number;
    handling: number;
    forgiveness: number;
    comfort: number;
  };
  onOpenStoryCard: () => void;
}

export default function ValuationDock({
  lang,
  currency,
  loading,
  error,
  canRetry,
  onRetry,
  result,
  activeRadarRacket,
  userSpecs,
  onOpenStoryCard,
}: ValuationDockProps) {
  const t = translations[lang];
  const [isModelInfoOpen, setIsModelInfoOpen] = useState(false);
  const dockRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const el = dockRef.current;
    if (!el) return;
    el.inert = Boolean(loading);
  }, [loading, result]);

  return (
    <>
      {/* Loading Skeleton mirroring Valuation Dock + Radar layout */}
      {loading && !result && (
        <section
          role="status"
          aria-live="polite"
          className="mb-8 terrazzo-card grid grid-cols-1 md:grid-cols-12 overflow-hidden"
        >
          <div className="md:col-span-6 lg:col-span-7 p-5 sm:p-7 bg-paper-2 md:border-r border-rule flex flex-col justify-between gap-4 md:min-h-[560px]">
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2 min-h-[44px]">
                <span className="text-xs font-semibold text-rust">{t.form.loadingBtn}</span>
                <div className="h-4 w-28 rounded-md bg-paper-3/80 animate-pulse motion-reduce:animate-none" />
              </div>
              <div className="space-y-3 pt-1">
                <div className="h-10 sm:h-11 w-56 max-w-full rounded-lg bg-paper-3/80 animate-pulse motion-reduce:animate-none" />
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="h-4 w-52 max-w-full rounded-md bg-paper-3/70 animate-pulse motion-reduce:animate-none" />
                    <div className="h-6 w-28 rounded-full bg-paper-3/70 animate-pulse motion-reduce:animate-none" />
                  </div>
                  <div className="h-3.5 w-full max-w-sm rounded-md bg-paper-3/60 animate-pulse motion-reduce:animate-none" />
                </div>
                <div className="pt-3 border-t border-rule flex items-center gap-3">
                  <div className="h-4 w-20 rounded-md bg-paper-3/70 animate-pulse motion-reduce:animate-none" />
                  <div className="h-4 w-40 rounded-md bg-paper-3/70 animate-pulse motion-reduce:animate-none" />
                </div>
              </div>
              <div className="space-y-2 pt-1">
                <div className="h-3.5 w-full rounded-md bg-paper-3/60 animate-pulse motion-reduce:animate-none" />
                <div className="h-3.5 w-4/5 rounded-md bg-paper-3/60 animate-pulse motion-reduce:animate-none" />
              </div>
              <div className="pt-2 border-t border-rule/70">
                <div className="h-11 w-full rounded-lg bg-paper-3/60 animate-pulse motion-reduce:animate-none" />
              </div>
            </div>
            <div className="h-11 w-full rounded-xl bg-plate/80 border border-rule animate-pulse motion-reduce:animate-none" />
          </div>
          <div className="md:col-span-6 lg:col-span-5 p-5 sm:p-7 bg-plate border-t md:border-t-0 border-rule flex flex-col justify-between gap-4 min-h-[410px] md:min-h-[560px]">
            <div className="space-y-2">
              <div className="h-5 w-40 rounded-md bg-paper-2 animate-pulse motion-reduce:animate-none" />
              <div className="h-3.5 w-52 max-w-full rounded-md bg-paper-2 animate-pulse motion-reduce:animate-none" />
            </div>
            <div className="flex-1 flex flex-col items-center justify-center gap-4 py-2">
              <div className="w-56 h-56 sm:w-64 sm:h-64 rounded-full bg-paper-2 animate-pulse motion-reduce:animate-none" />
              <div className="flex items-center gap-4">
                <div className="h-3.5 w-24 rounded-md bg-paper-2 animate-pulse motion-reduce:animate-none" />
                <div className="h-3.5 w-28 rounded-md bg-paper-2 animate-pulse motion-reduce:animate-none" />
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Error Alert with Actionable Retry */}
      {error && (
        <div
          role="alert"
          className="mb-8 p-4 rounded-xl border border-danger-border bg-danger-soft text-danger flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle aria-hidden="true" className="w-5 h-5 shrink-0 mt-0.5 text-danger" />
            <div>
              <span className="text-xs sm:text-sm font-bold block">{t.form.errorTitle}</span>
              <p className="text-xs sm:text-sm mt-0.5 max-w-[62ch] leading-relaxed">{error}</p>
            </div>
          </div>
          {canRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl border border-danger-border bg-plate text-danger hover:border-danger text-xs font-semibold transition-colors cursor-pointer min-h-[44px] shrink-0"
            >
              <RotateCcw aria-hidden="true" className="w-3.5 h-3.5 shrink-0" />
              <span>{lang === "id" ? "Coba Lagi" : "Retry"}</span>
            </button>
          )}
        </div>
      )}

      {/* Revealed Valuation + 5-Axis Radar */}
      {result && (
        <motion.section
          ref={dockRef}
          id="valuation-dock"
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          aria-busy={loading}
          className={`relative scroll-mt-20 terrazzo-card grid grid-cols-1 md:grid-cols-12 overflow-hidden transition-opacity duration-150 ${
            loading ? "opacity-65 pointer-events-none" : "opacity-100"
          }`}
        >
          {loading && (
            <div
              role="status"
              className="absolute top-3 right-3 z-20 px-3 py-1 rounded-full bg-ink text-paper text-xs font-semibold shadow-md"
            >
              {t.form.loadingBtn}
            </div>
          )}

          {/* Left Cols: Valuation + Confidence */}
          <div className="md:col-span-6 lg:col-span-7 p-5 sm:p-7 bg-paper-2 md:border-r border-rule flex flex-col justify-between gap-4">
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-rust">
                  {lang === "id" ? "Estimasi Harga Pasar" : "Estimated Market Price"}
                </span>
              </div>

              <div className="pt-1 space-y-3">
                <div className="font-mono text-2xl min-[375px]:text-3xl sm:text-4xl font-bold tracking-tight tabular-nums text-ink">
                  <AnimatedPrice value={result.predicted_price} currency={currency} />
                </div>
                {result.price_range && (
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="text-ink-2">
                        {lang === "id" ? "Kisaran pasar:" : "Market range:"}{" "}
                        <strong className="font-mono text-ink tabular-nums">
                          {formatPrice(result.price_range.low, currency)} –{" "}
                          {formatPrice(result.price_range.high, currency)}
                        </strong>
                      </span>
                      {result.confidence_level && (
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                            result.confidence_level === "high"
                              ? "bg-success-soft text-success"
                              : result.confidence_level === "medium"
                              ? "bg-warning-soft text-warning"
                              : "bg-danger-soft text-danger"
                          }`}
                        >
                          {lang === "id"
                            ? result.confidence_level === "high"
                              ? "Akurasi Tinggi"
                              : result.confidence_level === "medium"
                              ? "Estimasi Moderat"
                              : "Perkiraan Kasar"
                            : result.confidence_level === "high"
                            ? "High Accuracy"
                            : result.confidence_level === "medium"
                            ? "Moderate Estimate"
                            : "Rough Estimate"}
                        </span>
                      )}
                    </div>
                    {result.confidence_reason && (
                      <p className="text-xs text-muted max-w-[62ch] leading-relaxed">{result.confidence_reason}</p>
                    )}
                  </div>
                )}
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-3 border-t border-rule text-xs text-muted">
                  {currency !== "EUR" && (
                    <span className="font-mono tabular-nums">€{result.predicted_price.toFixed(2)}</span>
                  )}
                  <span>
                    {t.results.categoryLabel}:{" "}
                    <strong className="text-ink font-semibold">
                      {result.predicted_price >= 300
                        ? t.results.categories.pro
                        : result.predicted_price >= 180
                        ? t.results.categories.advanced
                        : t.results.categories.entry}
                    </strong>
                  </span>
                </div>
              </div>

              {result.realism_warning && (
                <div className="p-3 rounded-xl border border-warning-border bg-warning-soft text-warning flex items-start gap-2 text-xs leading-relaxed">
                  <AlertTriangle aria-hidden="true" className="w-4 h-4 text-warning shrink-0 mt-0.5" />
                  <span>{result.realism_warning}</span>
                </div>
              )}

              {result.price_factors && result.price_factors.length > 0 && (
                <p className="text-xs text-muted max-w-[62ch] leading-relaxed">
                  {result.price_factors.join(" · ")}
                </p>
              )}

              {result.model_metrics && (
                <div className="pt-2 border-t border-rule/70">
                  <button
                    type="button"
                    aria-expanded={isModelInfoOpen}
                    aria-controls="ml-transparency-panel"
                    onClick={() => setIsModelInfoOpen((prev) => !prev)}
                    className="w-full flex items-center justify-between gap-2 text-xs font-semibold text-ink-2 hover:text-ink transition-colors cursor-pointer min-h-[44px] py-1"
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <Info aria-hidden="true" className="w-3.5 h-3.5 text-rust shrink-0" />
                      <span>
                        {lang === "id"
                          ? "Cara Hitung & Akurasi Model"
                          : "How This Estimate Works"}
                      </span>
                    </span>
                    <ChevronDown
                      aria-hidden="true"
                      className={`w-4 h-4 text-muted transition-transform duration-150 ${
                        isModelInfoOpen ? "rotate-180" : ""
                      }`}
                    />
                  </button>

                  {isModelInfoOpen && (
                    <div
                      id="ml-transparency-panel"
                      className="mt-1 pt-2.5 border-t border-rule/70 space-y-2.5 text-xs"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-1 text-muted">
                        <span className="font-semibold text-ink tabular-nums">
                          Hybrid GBDT ({Math.round((result.model_info?.ensemble_weights.gbdt ?? 0.65) * 100)}%) + RF (
                          {Math.round((result.model_info?.ensemble_weights.rf ?? 0.35) * 100)}%)
                        </span>
                        <span className="font-mono tabular-nums">
                          {result.model_info?.trained_samples ?? 227}{" "}
                          {lang === "id" ? "sampel ritel" : "retail samples"}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-y-2.5 sm:gap-y-0 sm:divide-x sm:divide-rule/70 py-2 border-y border-rule/70">
                        <div className="pr-3 sm:pl-0">
                          <span className="block text-2xs text-muted">
                            {result.model_metrics.cv_folds}-Fold MAE
                          </span>
                          <strong className="font-mono text-xs font-bold tabular-nums text-ink">
                            ±{formatPrice(result.model_metrics.cv_mae, currency)}
                          </strong>
                        </div>
                        <div className="pl-3 sm:px-3">
                          <span className="block text-2xs text-muted">RMSE</span>
                          <strong className="font-mono text-xs font-bold tabular-nums text-ink">
                            {formatPrice(result.model_metrics.cv_rmse, currency)}
                          </strong>
                        </div>
                        <div className="pr-3 sm:px-3">
                          <span className="block text-2xs text-muted">R² Score</span>
                          <strong className="font-mono text-xs font-bold tabular-nums text-ink">
                            {result.model_metrics.cv_r2.toFixed(2)}
                          </strong>
                        </div>
                        <div className="pl-3 sm:pr-0">
                          <span className="block text-2xs text-muted">
                            {lang === "id" ? "Realisme Spek" : "Spec Realism"}
                          </span>
                          <strong className="font-mono text-xs font-bold tabular-nums text-ink">
                            {result.realism_score ?? 100}/100
                          </strong>
                        </div>
                      </div>

                      <p className="text-2xs text-muted max-w-[62ch] leading-relaxed">
                        {lang === "id"
                          ? "Angka ini perkiraan harga pasar dari 21 brand, bukan harga resmi di toko."
                          : "Market reference across 21 brands, not an official store quote."}
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={onOpenStoryCard}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-control-border bg-plate hover:border-ink text-xs font-semibold text-ink transition-colors min-h-[44px] cursor-pointer"
            >
              <Camera aria-hidden="true" className="w-4 h-4" />
              <span>{t.results.storyCardBtn}</span>
            </button>
          </div>

          {/* Right Cols: 5-Axis Radar Chart */}
          <div className="md:col-span-6 lg:col-span-5 p-5 sm:p-7 flex flex-col justify-between bg-plate border-t md:border-t-0 border-rule">
            <div className="mb-3">
              <h2 className="text-sm sm:text-base font-bold text-ink">
                {t.results.radarTitle}
              </h2>
              <p className="text-xs text-muted mt-0.5 leading-relaxed">
                {activeRadarRacket
                  ? lang === "id"
                    ? `Spekmu vs ${activeRadarRacket.name}`
                    : `Your specs vs ${activeRadarRacket.name}`
                  : t.results.radarSubtitle}
              </p>
            </div>

            <div className="py-1 flex justify-center">
              <RadarChart
                lang={lang}
                userSpecs={userSpecs}
                racketSpecs={
                  activeRadarRacket
                    ? {
                        power: activeRadarRacket.power,
                        control: activeRadarRacket.control,
                        handling: activeRadarRacket.handling,
                        forgiveness: activeRadarRacket.forgiveness,
                        comfort: activeRadarRacket.comfort,
                        name: activeRadarRacket.name,
                      }
                    : undefined
                }
                labels={{ power: "PWR", control: "CTL", handling: "HND", forgiveness: "FRG", comfort: "CMF" }}
                userLegend={t.results.userSpecLegend}
                racketLegend={activeRadarRacket ? activeRadarRacket.name : t.results.racketSpecLegend}
              />
            </div>
          </div>
        </motion.section>
      )}
    </>
  );
}
