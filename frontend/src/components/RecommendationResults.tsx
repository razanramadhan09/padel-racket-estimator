"use client";

import React from "react";
import Link from "next/link";
import { AlertTriangle, ArrowUpRight, Bookmark, ExternalLink, RotateCcw, Sliders, Swords, X } from "lucide-react";
import { motion } from "motion/react";
import { Currency, Language, formatMatchReason, formatPrice, translations } from "@/app/i18n";
import EmptyState from "@/components/EmptyState";
import RacketImage from "@/components/RacketImage";
import { computeDealAssessment, getSafeExternalUrl } from "@/lib/racketMeta";
import { slugifyRacketName } from "@/lib/slug";
import { useShortlist } from "@/lib/useShortlist";

export interface RecommendationItem {
  slug?: string;
  name: string;
  brand: string;
  shape: string;
  year?: number;
  material?: string;
  price: number;
  estimated_fair_price?: number;
  deal_delta_pct?: number;
  power: number;
  control: number;
  handling: number;
  forgiveness: number;
  comfort: number;
  product_url: string;
  similarity_percentage?: number;
  match_reason?: string;
  brand_match?: boolean;
  shape_match?: boolean;
  specs_sim?: number;
}

interface RecommendationResultsProps {
  recommendations: RecommendationItem[];
  activeRadarRacket: RecommendationItem | null;
  lang: Language;
  currency: Currency;
  resultSource: "quiz" | "calculator";
  onEditSource: () => void;
  onCloseResults: () => void;
  onSelectRadar: (racket: RecommendationItem) => void;
  onOpenCompare: (racketA: RecommendationItem, racketB?: RecommendationItem) => void;
  onResetBudget: () => void;
}

export default function RecommendationResults({
  recommendations,
  activeRadarRacket,
  lang,
  currency,
  resultSource,
  onEditSource,
  onCloseResults,
  onSelectRadar,
  onOpenCompare,
  onResetBudget,
}: RecommendationResultsProps) {
  const t = translations[lang];
  const { isSaved, toggle: toggleShortlist } = useShortlist();
  const primaryCandidate = recommendations[0] || null;
  const secondaryCandidates = recommendations.slice(1);

  const renderDealBadge = (item: RecommendationItem) => {
    if (!item.estimated_fair_price || item.price <= 0) return null;
    const deal = computeDealAssessment(item.price, item.estimated_fair_price, lang);
    if (!deal) return null;
    const toneClass =
      deal.status === "undervalued"
        ? "bg-success-soft text-success"
        : deal.status === "premium"
        ? "bg-warning-soft text-warning"
        : "bg-paper-2 text-ink-2";
    return (
      <span
        title={deal.summary}
        className={`inline-flex items-center px-2 py-0.5 rounded-full text-2xs font-semibold tabular-nums ${toneClass}`}
      >
        {deal.shortLabel}
      </span>
    );
  };

  const getRenderedMatchReason = (item: RecommendationItem) => {
    if (item.brand_match !== undefined || item.shape_match !== undefined || item.specs_sim !== undefined) {
      return formatMatchReason(
        {
          brand: item.brand,
          shape: item.shape,
          brandMatch: Boolean(item.brand_match),
          shapeMatch: Boolean(item.shape_match),
          specsSim: item.specs_sim ?? ((item.similarity_percentage ?? 80) / 100),
        },
        lang
      );
    }
    return item.match_reason;
  };

  const formatMaterialLabel = (material?: string) => {
    if (material === "premium_carbon") return "Carbon 15K–24K";
    if (material === "fiberglass") return "Fiberglass";
    if (material === "carbon") return "Carbon 3K–12K";
    return null;
  };

  const buildMetaLine = (item: RecommendationItem) => {
    const parts = [
      item.brand,
      item.shape.charAt(0).toUpperCase() + item.shape.slice(1),
      item.year ? String(item.year) : null,
      formatMaterialLabel(item.material),
    ].filter(Boolean);
    return parts.join(" · ");
  };

  return (
    <motion.section
      id="results-section"
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
      className="mt-6 sm:mt-8 terrazzo-card overflow-hidden"
    >
      {/* Clean Header with Explicit Subtle Edit & Close Controls */}
      <div className="border-b border-rule bg-paper-2/50 px-5 py-4 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5 min-w-0">
          <h2 className="text-base sm:text-lg font-bold tracking-tight text-ink">
            {t.results.recommendationsTitle}
          </h2>
          <span className="font-mono text-xs font-medium text-muted shrink-0">
            · {t.results.topMatches}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onEditSource}
            aria-label={
              resultSource === "quiz"
                ? lang === "id"
                  ? "Ulangi kuis rekomendasi"
                  : "Retake recommendation quiz"
                : lang === "id"
                ? "Ubah parameter kalkulator"
                : "Edit calculator parameters"
            }
            className="inline-flex items-center justify-center gap-1.5 min-h-[44px] lg:min-h-[36px] px-3 py-1.5 rounded-lg border border-control-border bg-plate/80 hover:bg-plate hover:border-ink text-xs font-semibold text-ink transition-colors cursor-pointer whitespace-nowrap"
          >
            {resultSource === "quiz" ? (
              <RotateCcw aria-hidden="true" className="w-3.5 h-3.5 shrink-0" />
            ) : (
              <Sliders aria-hidden="true" className="w-3.5 h-3.5 shrink-0" />
            )}
            <span>
              {resultSource === "quiz"
                ? lang === "id"
                  ? "Ulangi Kuis"
                  : "Retake Quiz"
                : lang === "id"
                ? "Ubah Parameter"
                : "Edit Parameters"}
            </span>
          </button>

          <button
            type="button"
            onClick={onCloseResults}
            aria-label={lang === "id" ? "Tutup hasil rekomendasi" : "Close recommendations"}
            title={lang === "id" ? "Tutup hasil rekomendasi" : "Close recommendations"}
            className="inline-flex items-center justify-center gap-1.5 min-h-[44px] lg:min-h-[36px] px-3 py-1.5 rounded-lg border border-control-border bg-plate/80 hover:bg-plate hover:border-ink text-xs font-semibold text-ink-2 hover:text-ink transition-colors cursor-pointer whitespace-nowrap"
          >
            <X aria-hidden="true" className="w-3.5 h-3.5 shrink-0" />
            <span>{lang === "id" ? "Tutup" : "Close"}</span>
          </button>
        </div>
      </div>

      {recommendations.length === 0 ? (
        <EmptyState
          icon={<AlertTriangle className="w-5 h-5" />}
          title={
            lang === "id"
              ? "Belum ada model yang masuk batas budget ini."
              : "No models fit within this budget limit."
          }
          description={
            lang === "id"
              ? "Naikkan budget di kalkulator atau lepas batas harga."
              : "Raise your budget in the calculator or remove the limit."
          }
          actionLabel={lang === "id" ? "Lepas Batas Budget" : "Remove Budget Limit"}
          onAction={onResetBudget}
          actionVariant="primary"
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 bg-plate">
          {/* Primary Candidate #01 */}
          {primaryCandidate && (
            <div className="lg:col-span-5 p-5 sm:p-7 lg:border-r border-rule flex flex-col justify-between bg-plate">
              <div>
                <div className="flex items-center justify-between pb-3.5 mb-4 border-b border-rule/70">
                  <div className="flex items-center gap-2">
                    <span className="font-mono tabular-nums text-xs font-bold px-2 py-0.5 rounded-md bg-ink text-paper">
                      #1
                    </span>
                    <span className="text-xs font-semibold text-ink">
                      {lang === "id" ? "Pilihan Utama" : "Top Match"}
                    </span>
                  </div>
                  <span className="font-mono text-xs font-bold tabular-nums px-2.5 py-0.5 rounded-full bg-success-soft text-success">
                    {primaryCandidate.similarity_percentage}% {lang === "id" ? "Cocok" : "Match"}
                  </span>
                </div>

                {/* Photo + Title + Single Clean Meta Line */}
                <div className="flex items-start gap-4 mb-4">
                  <RacketImage
                    name={primaryCandidate.name}
                    shape={primaryCandidate.shape}
                    material={primaryCandidate.material}
                    size="lg"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-medium text-muted mb-1">
                      {buildMetaLine(primaryCandidate)}
                    </p>
                    <h3 className="text-base sm:text-lg font-bold tracking-tight text-ink leading-snug">
                      <Link
                        href={`/rackets/${primaryCandidate.slug || slugifyRacketName(primaryCandidate.name)}`}
                        className="inline-flex items-center min-h-[44px] -my-2 hover:text-rust transition-colors"
                      >
                        {primaryCandidate.name}
                      </Link>
                    </h3>
                    <div className="flex flex-wrap items-center gap-2 mt-2">
                      <span className="font-mono text-base sm:text-lg font-bold tabular-nums text-rust">
                        {primaryCandidate.price > 0 ? formatPrice(primaryCandidate.price, currency) : "N/A"}
                      </span>
                      {renderDealBadge(primaryCandidate)}
                    </div>
                    {primaryCandidate.estimated_fair_price && primaryCandidate.price > 0 && (
                      <p className="text-2xs text-muted font-mono tabular-nums mt-1">
                        {lang === "id" ? "Est. harga wajar:" : "Est. fair price:"}{" "}
                        {formatPrice(primaryCandidate.estimated_fair_price, currency)}
                      </p>
                    )}
                  </div>
                </div>

                {/* Match Reason */}
                <div className="mb-5 p-3.5 rounded-xl bg-paper-2/75">
                  <span className="text-xs font-semibold text-ink block mb-1">
                    {t.results.matchReasonLabel}
                  </span>
                  <p className="text-xs sm:text-sm text-ink-2 leading-relaxed">
                    {getRenderedMatchReason(primaryCandidate)}
                  </p>
                </div>

                {/* 5-Axis Bars */}
                <div className="space-y-2.5 mb-5 text-xs">
                  {[
                    { label: "Power", val: primaryCandidate.power },
                    { label: "Control", val: primaryCandidate.control },
                    { label: "Handling", val: primaryCandidate.handling },
                    { label: "Forgiveness", val: primaryCandidate.forgiveness },
                    { label: "Comfort", val: primaryCandidate.comfort },
                  ].map((stat) => (
                    <div key={stat.label}>
                      <div className="flex justify-between text-xs text-muted mb-1">
                        <span>{stat.label}</span>
                        <span className="font-mono tabular-nums font-semibold text-ink">
                          {stat.val}
                        </span>
                      </div>
                      <div className="w-full bg-paper-2 h-1.5 rounded-full overflow-hidden">
                        <div className="bg-ink h-full rounded-full" style={{ width: `${Math.min(100, stat.val)}%` }} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Clean Actions */}
              <div className="space-y-2.5 pt-4 border-t border-rule/70">
                {activeRadarRacket?.name === primaryCandidate.name ? (
                  <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-rust-soft/70 text-xs font-semibold text-ink min-h-[44px]">
                    <span>{lang === "id" ? "Sedang tampil di grafik" : "Shown on chart"}</span>
                    <span aria-hidden="true" className="w-2 h-2 rounded-full bg-rust" />
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => onSelectRadar(primaryCandidate)}
                    className="w-full flex items-center justify-center py-2 px-3 rounded-xl border border-control-border bg-paper-2/60 hover:border-ink text-xs font-semibold text-ink cursor-pointer transition-colors min-h-[44px]"
                  >
                    <span>{lang === "id" ? "Tampilkan di grafik" : "Show on chart"}</span>
                  </button>
                )}

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onOpenCompare(primaryCandidate, secondaryCandidates[0])}
                    className="flex-1 flex items-center justify-center gap-1.5 py-2.5 px-2.5 sm:px-3 rounded-xl border border-control-border bg-plate hover:border-ink text-ink text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer min-h-[44px]"
                  >
                    <Swords aria-hidden="true" className="w-3.5 h-3.5 shrink-0" />
                    <span>{t.results.compareBtn}</span>
                  </button>

                  {(() => {
                    const safeUrl = getSafeExternalUrl(primaryCandidate.product_url);
                    if (!safeUrl) return null;
                    return (
                      <a
                        href={safeUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex-1 flex items-center justify-center gap-1.5 py-2.5 px-2.5 sm:px-3 rounded-xl bg-ink text-paper hover:bg-rust hover:text-rust-ink text-xs font-semibold whitespace-nowrap transition-colors min-h-[44px]"
                      >
                        <span className="min-[360px]:hidden">
                          {lang === "id" ? "Lihat" : "View"}
                        </span>
                        <span className="hidden min-[360px]:inline">
                          {t.results.viewProduct}
                        </span>
                        <ExternalLink aria-hidden="true" className="w-3.5 h-3.5 shrink-0" />
                      </a>
                    );
                  })()}

                  <button
                    type="button"
                    aria-pressed={isSaved(primaryCandidate.name)}
                    onClick={() => toggleShortlist(primaryCandidate.name)}
                    title={
                      isSaved(primaryCandidate.name)
                        ? lang === "id"
                          ? "Hapus dari tersimpan"
                          : "Remove from saved"
                        : lang === "id"
                        ? "Simpan raket"
                        : "Save racket"
                    }
                    aria-label={
                      isSaved(primaryCandidate.name)
                        ? lang === "id"
                          ? `Hapus ${primaryCandidate.name} dari daftar tersimpan`
                          : `Remove ${primaryCandidate.name} from saved list`
                        : lang === "id"
                        ? `Simpan ${primaryCandidate.name}`
                        : `Save ${primaryCandidate.name}`
                    }
                    className={`inline-flex items-center justify-center min-w-[44px] min-h-[44px] rounded-xl border transition-colors cursor-pointer shrink-0 ${
                      isSaved(primaryCandidate.name)
                        ? "border-ink bg-ink text-paper"
                        : "border-control-border bg-plate text-ink hover:border-ink"
                    }`}
                  >
                    <Bookmark
                      aria-hidden="true"
                      className={`w-4 h-4 ${isSaved(primaryCandidate.name) ? "fill-current" : ""}`}
                    />
                  </button>
                </div>

                {(currency === "IDR" || lang === "id") && (
                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <a
                      href={`https://www.tokopedia.com/search?st=product&q=${encodeURIComponent(primaryCandidate.name)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-center gap-1 py-2 px-2.5 rounded-xl bg-paper-2/70 hover:bg-paper-3/80 text-ink text-xs font-medium transition-colors min-h-[44px]"
                    >
                      <span>Tokopedia</span>
                      <ArrowUpRight aria-hidden="true" className="w-3.5 h-3.5 text-muted" />
                    </a>
                    <a
                      href={`https://shopee.co.id/search?keyword=${encodeURIComponent(primaryCandidate.name)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-center gap-1 py-2 px-2.5 rounded-xl bg-paper-2/70 hover:bg-paper-3/80 text-ink text-xs font-medium transition-colors min-h-[44px]"
                    >
                      <span>Shopee</span>
                      <ArrowUpRight aria-hidden="true" className="w-3.5 h-3.5 text-muted" />
                    </a>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Secondary Candidates #02 & #03 */}
          <div className="lg:col-span-7 divide-y divide-rule/70 flex flex-col justify-between border-t lg:border-t-0 border-rule bg-plate">
            {secondaryCandidates.map((item, idx) => {
              const rankNum = idx + 2;

              return (
                <div
                  key={item.name}
                  className="p-5 sm:p-7 flex-1 flex flex-col justify-between hover:bg-paper-2/25 transition-colors"
                >
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                      <div className="flex items-center gap-2 text-xs">
                        <span className="font-mono font-bold px-2 py-0.5 rounded-md bg-paper-2 text-ink tabular-nums">
                          #{rankNum}
                        </span>
                        <span className="text-muted font-medium">
                          {buildMetaLine(item)}
                        </span>
                      </div>

                      <span className="font-mono text-xs font-bold tabular-nums px-2.5 py-0.5 rounded-full bg-success-soft text-success">
                        {item.similarity_percentage}% {lang === "id" ? "Cocok" : "Match"}
                      </span>
                    </div>

                    <div className="flex items-start gap-3.5 mb-3">
                      <RacketImage
                        name={item.name}
                        shape={item.shape}
                        material={item.material}
                        size="md"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1 mb-1">
                          <h3
                            title={item.name}
                            className="text-sm sm:text-base font-bold tracking-tight text-ink leading-snug min-w-0"
                          >
                            <Link
                              href={`/rackets/${item.slug || slugifyRacketName(item.name)}`}
                              className="inline-flex items-center min-h-[44px] -my-2 hover:text-rust transition-colors"
                            >
                              <span className="line-clamp-2">{item.name}</span>
                            </Link>
                          </h3>
                          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                            <span className="font-mono text-sm sm:text-base font-bold tabular-nums text-ink">
                              {item.price > 0 ? formatPrice(item.price, currency) : "N/A"}
                            </span>
                            {renderDealBadge(item)}
                          </div>
                        </div>
                        <p className="text-xs sm:text-sm text-ink-2 max-w-[60ch] leading-relaxed">
                          {getRenderedMatchReason(item)}
                        </p>
                      </div>
                    </div>

                    {/* Clean Compact 5-Metric Row */}
                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted mb-4">
                      {[
                        { k: "Power", v: item.power },
                        { k: "Control", v: item.control },
                        { k: "Handling", v: item.handling },
                        { k: "Forgiveness", v: item.forgiveness },
                        { k: "Comfort", v: item.comfort },
                      ].map((s) => (
                        <span key={s.k} className="inline-flex items-center gap-1">
                          <span>{s.k}</span>
                          <strong className="font-mono font-semibold tabular-nums text-ink">{s.v}</strong>
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Row Footer Actions */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-3 border-t border-rule/70">
                    <div className="flex flex-wrap items-center gap-2">
                      {activeRadarRacket?.name === item.name ? (
                        <span className="inline-flex items-center gap-1.5 py-2 px-3 rounded-xl bg-rust-soft/70 text-xs font-semibold text-ink min-h-[44px]">
                          <span aria-hidden="true" className="w-1.5 h-1.5 rounded-full bg-rust" />
                          <span>{lang === "id" ? "Tampil di grafik" : "Shown on chart"}</span>
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onSelectRadar(item)}
                          className="inline-flex items-center py-2 px-3 rounded-xl border border-control-border bg-paper-2/60 hover:border-ink text-xs font-semibold text-ink cursor-pointer transition-colors min-h-[44px]"
                        >
                          {lang === "id" ? "Tampilkan di grafik" : "Show on chart"}
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => onOpenCompare(primaryCandidate || item, item)}
                        className="inline-flex items-center gap-1.5 py-2 px-3 rounded-xl border border-control-border bg-plate hover:border-ink text-ink text-xs font-semibold transition-colors cursor-pointer min-h-[44px]"
                      >
                        <Swords aria-hidden="true" className="w-3.5 h-3.5" />
                        <span>{t.results.compareBtn}</span>
                      </button>

                      {(() => {
                        const safeUrl = getSafeExternalUrl(item.product_url);
                        if (!safeUrl) return null;
                        return (
                          <a
                            href={safeUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 py-2 px-3 rounded-xl bg-ink text-paper hover:bg-rust hover:text-rust-ink text-xs font-semibold transition-colors min-h-[44px]"
                          >
                            <span>{t.results.viewProduct}</span>
                            <ExternalLink aria-hidden="true" className="w-3.5 h-3.5" />
                          </a>
                        );
                      })()}

                      <button
                        type="button"
                        aria-pressed={isSaved(item.name)}
                        onClick={() => toggleShortlist(item.name)}
                        title={
                          isSaved(item.name)
                            ? lang === "id"
                              ? "Hapus dari tersimpan"
                              : "Remove from saved"
                            : lang === "id"
                            ? "Simpan raket"
                            : "Save racket"
                        }
                        aria-label={
                          isSaved(item.name)
                            ? lang === "id"
                              ? `Hapus ${item.name} dari daftar tersimpan`
                              : `Remove ${item.name} from saved list`
                            : lang === "id"
                            ? `Simpan ${item.name}`
                            : `Save ${item.name}`
                        }
                        className={`inline-flex items-center justify-center min-w-[44px] min-h-[44px] rounded-xl border transition-colors cursor-pointer ${
                          isSaved(item.name)
                            ? "border-ink bg-ink text-paper"
                            : "border-control-border bg-plate text-ink hover:border-ink"
                        }`}
                      >
                        <Bookmark
                          aria-hidden="true"
                          className={`w-4 h-4 ${isSaved(item.name) ? "fill-current" : ""}`}
                        />
                      </button>
                    </div>

                    {(currency === "IDR" || lang === "id") && (
                      <div className="flex items-center gap-1.5 text-xs font-medium">
                        <a
                          href={`https://www.tokopedia.com/search?st=product&q=${encodeURIComponent(item.name)}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 py-2 px-2.5 rounded-xl bg-paper-2/70 hover:bg-paper-3/80 text-ink min-h-[44px]"
                        >
                          <span>Tokopedia</span>
                          <ArrowUpRight aria-hidden="true" className="w-3.5 h-3.5 text-muted" />
                        </a>
                        <a
                          href={`https://shopee.co.id/search?keyword=${encodeURIComponent(item.name)}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 py-2 px-2.5 rounded-xl bg-paper-2/70 hover:bg-paper-3/80 text-ink min-h-[44px]"
                        >
                          <span>Shopee</span>
                          <ArrowUpRight aria-hidden="true" className="w-3.5 h-3.5 text-muted" />
                        </a>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </motion.section>
  );
}
