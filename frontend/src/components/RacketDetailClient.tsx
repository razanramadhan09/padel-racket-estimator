"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowUpRight,
  Bookmark,
  ChevronRight,
  ExternalLink,
  Menu,
  Moon,
  Sliders,
  Sun,
  Swords,
  X,
} from "lucide-react";
import { Currency, Language, formatPrice, translations } from "@/app/i18n";
import PadelBackToTop from "@/components/PadelBackToTop";
import PadelLogo from "@/components/PadelLogo";
import RacketImageBase from "@/components/RacketImageBase";
import ShortlistToast from "@/components/ShortlistToast";
import SiteFooter from "@/components/SiteFooter";
import {
  type CatalogRacket,
  computeDealAssessment,
  formatMaterialLabel,
  formatShapeLabel,
  getSafeExternalUrl,
} from "@/lib/racketMeta";
import { buildCompareQueryString, buildPredictionQueryString } from "@/lib/shareUrl";
import { safeLocalStorageGet, safeLocalStorageSet } from "@/lib/storage";
import { useShortlist } from "@/lib/useShortlist";

interface RacketDetailClientProps {
  racket: CatalogRacket;
  slug: string;
  imageUrl?: string;
  fairValue: {
    predictedPrice: number;
    low: number;
    high: number;
  };
  related: Array<{
    racket: CatalogRacket;
    slug: string;
    imageUrl?: string;
  }>;
  modelMetrics: {
    cv_folds: number;
    cv_mae: number;
    cv_rmse: number;
    cv_r2: number;
  };
  trainedSamples: number;
}

export default function RacketDetailClient({
  racket,
  slug,
  imageUrl,
  fairValue,
  related,
  modelMetrics,
  trainedSamples,
}: RacketDetailClientProps) {
  const [lang, setLang] = useState<Language>("id");
  const [currency, setCurrency] = useState<Currency>("IDR");
  const [isDark, setIsDark] = useState<boolean>(false);
  const [isMenuOpen, setIsMenuOpen] = useState<boolean>(false);
  const menuTriggerRef = useRef<HTMLButtonElement | null>(null);
  const { isSaved, toggle, count: shortlistCount } = useShortlist();
  const t = translations[lang];

  useEffect(() => {
    const savedTheme = safeLocalStorageGet("padel_ai_theme");
    const dark = savedTheme === "dark";
    setIsDark(dark);
    document.documentElement.classList.toggle("dark", dark);

    const savedLang = safeLocalStorageGet("padel_ai_lang") as Language | null;
    if (savedLang === "id" || savedLang === "en") {
      setLang(savedLang);
      document.documentElement.lang = savedLang;
    }

    const savedCurrency = safeLocalStorageGet("padel_ai_currency") as Currency | null;
    if (savedCurrency === "EUR" || savedCurrency === "IDR" || savedCurrency === "USD") {
      setCurrency(savedCurrency);
    }

    const handleStorageSync = (e: StorageEvent) => {
      if (e.key === "padel_ai_theme") {
        const nextDark = e.newValue === "dark";
        setIsDark(nextDark);
        document.documentElement.classList.toggle("dark", nextDark);
      } else if (e.key === "padel_ai_lang" && (e.newValue === "id" || e.newValue === "en")) {
        setLang(e.newValue);
        document.documentElement.lang = e.newValue;
      } else if (
        e.key === "padel_ai_currency" &&
        (e.newValue === "EUR" || e.newValue === "IDR" || e.newValue === "USD")
      ) {
        setCurrency(e.newValue);
      }
    };
    window.addEventListener("storage", handleStorageSync);
    return () => window.removeEventListener("storage", handleStorageSync);
  }, []);

  useEffect(() => {
    if (!isMenuOpen) return;
    const openScrollY = window.scrollY;
    const handleClickOutside = (e: MouseEvent) => {
      if (!(e.target instanceof Element) || !e.target.closest("#detail-header-menu-container")) {
        setIsMenuOpen(false);
      }
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        setIsMenuOpen(false);
        menuTriggerRef.current?.focus();
      }
    };
    const handleScrollClose = () => {
      if (Math.abs(window.scrollY - openScrollY) > 40) {
        setIsMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    window.addEventListener("keydown", handleEscape);
    window.addEventListener("scroll", handleScrollClose, { passive: true });
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      window.removeEventListener("keydown", handleEscape);
      window.removeEventListener("scroll", handleScrollClose);
    };
  }, [isMenuOpen]);

  const handleSetDark = (nextDark: boolean) => {
    if (nextDark === isDark) return;
    setIsDark(nextDark);
    document.documentElement.classList.toggle("dark", nextDark);
    safeLocalStorageSet("padel_ai_theme", nextDark ? "dark" : "light");
  };

  const handleSelectCurrency = (next: Currency) => {
    setCurrency(next);
    safeLocalStorageSet("padel_ai_currency", next);
  };

  const handleSelectLang = (next: Language) => {
    setLang(next);
    document.documentElement.lang = next;
    safeLocalStorageSet("padel_ai_lang", next);
  };

  const deal = computeDealAssessment(racket.price, fairValue.predictedPrice, lang);
  const saved = isSaved(slug);

  const simulatorQuery = buildPredictionQueryString({
    brand: racket.brand,
    shape: racket.shape,
    material: racket.material,
    year: racket.year,
    power: racket.power,
    control: racket.control,
    handling: racket.handling,
    forgiveness: racket.forgiveness,
    comfort: racket.comfort,
    maxBudget: 0,
  });

  const firstRelatedSlug = related.find((item) => item.slug !== slug)?.slug ?? null;
  const compareHref = firstRelatedSlug ? `/?${buildCompareQueryString(slug, firstRelatedSlug)}` : "/?open=compare";
  const safeProductUrl = getSafeExternalUrl(racket.product_url);

  const specs = [
    {
      label: "Power",
      val: racket.power,
      hint: lang === "id" ? "Akselerasi pukulan & smash" : "Ball speed on overheads and smashes",
    },
    {
      label: "Control",
      val: racket.control,
      hint: lang === "id" ? "Akurasi penempatan bola" : "Directional placement precision",
    },
    {
      label: "Handling",
      val: racket.handling,
      hint: lang === "id" ? "Kelincahan ayunan di net" : "Maneuverability during fast volleys",
    },
    {
      label: "Forgiveness",
      val: racket.forgiveness,
      hint: lang === "id" ? "Toleransi area sweet spot" : "Sweet-spot tolerance on off-center hits",
    },
    {
      label: "Comfort",
      val: racket.comfort,
      hint: lang === "id" ? "Redam getaran untuk siku" : "Shock absorption for elbow comfort",
    },
  ];

  const dealBadgeClass =
    deal?.status === "undervalued"
      ? "bg-success-soft text-success border-success-border"
      : deal?.status === "premium"
      ? "bg-warning-soft text-warning border-warning-border"
      : "bg-paper-2 text-ink border-rule";

  return (
    <div className="min-h-screen bg-paper text-ink antialiased flex flex-col overflow-x-clip transition-colors duration-150">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2.5 focus:rounded-full focus:bg-ink focus:text-paper focus:text-xs focus:font-semibold focus:shadow-lg"
      >
        {lang === "id" ? "Langsung ke konten utama" : "Skip to main content"}
      </a>

      {/* Compact Editorial Top Bar */}
      <header className="sticky top-0 z-40 border-b border-rule/80 bg-paper/90 backdrop-blur-md">
        <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between gap-2 sm:gap-3">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <Link
              href="/"
              aria-label={lang === "id" ? "Kembali ke Beranda" : "Back to Home"}
              className="min-w-[44px] min-h-[44px] px-2 -ml-2 inline-flex items-center justify-center sm:justify-start gap-1.5 text-xs font-semibold text-ink hover:text-rust transition-colors shrink-0"
            >
              <ArrowLeft aria-hidden="true" className="w-4 h-4" />
              <span className="hidden sm:inline">
                {lang === "id" ? "Kembali ke Beranda" : "Back to Home"}
              </span>
            </Link>
            <span aria-hidden="true" className="h-4 w-px bg-rule shrink-0" />
            <Link
              href="/"
              aria-label={lang === "id" ? "Beranda PADEL.AI" : "PADEL.AI Home"}
              className="padel-logo-trigger min-h-[44px] px-1 inline-flex items-center shrink-0"
            >
              <PadelLogo variant="full" size="sm" interactive />
            </Link>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <Link
              href="/?open=shortlist"
              aria-label={
                lang === "id"
                  ? `Daftar tersimpan (${shortlistCount})`
                  : `Saved rackets (${shortlistCount})`
              }
              title={lang === "id" ? "Raket tersimpan" : "Saved rackets"}
              className="relative w-11 h-11 lg:w-9 lg:h-9 rounded-full inline-flex items-center justify-center text-ink hover:bg-ink/[0.06] hover:text-rust active:bg-ink/[0.10] transition-colors shrink-0"
            >
              <Bookmark
                aria-hidden="true"
                className={`w-4 h-4 shrink-0 ${shortlistCount > 0 ? "fill-rust text-rust" : ""}`}
              />
              {shortlistCount > 0 && (
                <span className="pointer-events-none absolute top-1 right-0.5 lg:top-0 lg:-right-0.5 min-w-[16px] h-[16px] px-1 rounded-full bg-rust text-rust-ink font-mono tabular-nums text-2xs font-bold leading-none flex items-center justify-center">
                  {shortlistCount}
                </span>
              )}
            </Link>

            <div id="detail-header-menu-container" className="relative shrink-0">
              <button
                ref={menuTriggerRef}
                type="button"
                aria-expanded={isMenuOpen}
                aria-haspopup="true"
                aria-controls="detail-header-menu-panel"
                onClick={() => setIsMenuOpen((prev) => !prev)}
                className={`min-w-[64px] min-h-[44px] lg:min-h-[36px] px-2.5 py-1.5 rounded-full flex items-center justify-center gap-1.5 text-xs font-semibold leading-none transition-colors cursor-pointer whitespace-nowrap ${
                  isMenuOpen
                    ? "bg-ink/[0.09] text-ink"
                    : "bg-transparent text-ink hover:bg-ink/[0.06] hover:text-rust active:bg-ink/[0.10]"
                }`}
              >
                {isMenuOpen ? (
                  <X aria-hidden="true" className="w-3.5 h-3.5" />
                ) : (
                  <Menu aria-hidden="true" className="w-3.5 h-3.5" />
                )}
                <span>Menu</span>
              </button>

              {isMenuOpen && (
                <div
                  id="detail-header-menu-panel"
                  className="absolute top-full right-0 mt-2 w-64 max-w-[calc(100vw-1.5rem)] rounded-xl bg-plate border border-rule/90 shadow-popover z-50 overflow-hidden divide-y divide-rule"
                >
                  <div className="p-3.5">
                    <span className="block type-eyebrow text-muted mb-2">
                      {lang === "id" ? "Mata Uang" : "Currency"}
                    </span>
                    <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-paper-2">
                      {(["IDR", "EUR", "USD"] as Currency[]).map((code) => (
                        <button
                          key={code}
                          type="button"
                          aria-pressed={currency === code}
                          onClick={() => handleSelectCurrency(code)}
                          className={`px-2 py-2 rounded-lg font-mono tabular-nums text-xs font-semibold transition-colors cursor-pointer min-h-[44px] flex items-center justify-center gap-1 ${
                            currency === code
                              ? "bg-ink text-paper shadow-sm"
                              : "text-ink-2 hover:text-ink hover:bg-paper-3/60"
                          }`}
                        >
                          <span>{code}</span>
                          <span className={`text-2xs ${currency === code ? "text-paper/85" : "text-muted"}`}>
                            {code === "IDR" ? "Rp" : code === "EUR" ? "€" : "$"}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="p-3.5">
                    <span className="block type-eyebrow text-muted mb-2">
                      {lang === "id" ? "Bahasa" : "Language"}
                    </span>
                    <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-paper-2">
                      {[
                        { code: "id" as Language, label: "ID · Bahasa" },
                        { code: "en" as Language, label: "EN · English" },
                      ].map((l) => (
                        <button
                          key={l.code}
                          type="button"
                          aria-pressed={lang === l.code}
                          onClick={() => handleSelectLang(l.code)}
                          className={`px-2.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer min-h-[44px] ${
                            lang === l.code
                              ? "bg-ink text-paper shadow-sm"
                              : "text-ink-2 hover:text-ink hover:bg-paper-3/60"
                          }`}
                        >
                          {l.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="p-3.5">
                    <span className="block type-eyebrow text-muted mb-2">
                      {lang === "id" ? "Tema Tampilan" : "Appearance"}
                    </span>
                    <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-paper-2">
                      <button
                        type="button"
                        aria-pressed={!isDark}
                        onClick={() => handleSetDark(false)}
                        className={`px-2.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer flex items-center justify-center gap-1.5 min-h-[44px] ${
                          !isDark
                            ? "bg-ink text-paper shadow-sm"
                            : "text-ink-2 hover:text-ink hover:bg-paper-3/60"
                        }`}
                      >
                        <Sun aria-hidden="true" className="w-3.5 h-3.5" />
                        <span>{t.theme.light}</span>
                      </button>
                      <button
                        type="button"
                        aria-pressed={isDark}
                        onClick={() => handleSetDark(true)}
                        className={`px-2.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer flex items-center justify-center gap-1.5 min-h-[44px] ${
                          isDark
                            ? "bg-ink text-paper shadow-sm"
                            : "text-ink-2 hover:text-ink hover:bg-paper-3/60"
                        }`}
                      >
                        <Moon aria-hidden="true" className="w-3.5 h-3.5" />
                        <span>{t.theme.dark}</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      <main
        id="main-content"
        tabIndex={-1}
        className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10 lg:py-12 focus:outline-none"
      >
        {/* Breadcrumb */}
        <nav aria-label={lang === "id" ? "Navigasi halaman" : "Breadcrumb"} className="mb-5">
          <ol className="flex flex-wrap items-center gap-1.5 text-xs text-muted">
            <li>
              <Link
                href="/"
                className="inline-flex items-center min-h-[44px] lg:min-h-0 -my-2.5 lg:my-0 hover:text-ink transition-colors"
              >
                PADEL.AI
              </Link>
            </li>
            <li aria-hidden="true" className="inline-flex items-center">
              <ChevronRight className="w-3.5 h-3.5" />
            </li>
            <li>
              <Link
                href={`/?open=catalog&brand=${encodeURIComponent(racket.brand)}`}
                className="inline-flex items-center min-h-[44px] lg:min-h-0 -my-2.5 lg:my-0 hover:text-ink transition-colors"
              >
                {racket.brand}
              </Link>
            </li>
            <li aria-hidden="true" className="inline-flex items-center">
              <ChevronRight className="w-3.5 h-3.5" />
            </li>
            <li className="min-w-0">
              <span aria-current="page" className="text-ink font-medium truncate block">
                {racket.name}
              </span>
            </li>
          </ol>
        </nav>

        {/* Hero Detail Card */}
        <section className="terrazzo-card grid grid-cols-1 lg:grid-cols-12 overflow-hidden">
          {/* Left Studio Stage */}
          <div className="lg:col-span-5 p-6 sm:p-8 bg-paper-2/50 border-b lg:border-b-0 lg:border-r border-rule flex flex-col items-center justify-between gap-6">
            <div className="w-full flex items-center justify-between gap-2">
              <span className="px-2.5 py-1 rounded-full bg-plate border border-rule text-xs font-semibold text-ink">
                {formatShapeLabel(racket.shape, lang)}
              </span>
              <span className="font-mono text-xs font-semibold text-muted tabular-nums">
                {racket.year} · {formatMaterialLabel(racket.material, lang)}
              </span>
            </div>

            <div className="py-4 flex items-center justify-center">
              <RacketImageBase
                name={racket.name}
                shape={racket.shape}
                material={racket.material}
                imageUrl={imageUrl}
                size="expanded"
              />
            </div>

            <div className="w-full flex items-center justify-between gap-2 pt-3 border-t border-rule/70">
              <span className="type-eyebrow text-rust">{racket.brand}</span>
              <button
                type="button"
                aria-pressed={saved}
                onClick={() => toggle(slug)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border text-xs font-semibold transition-colors cursor-pointer min-h-[44px] ${
                  saved
                    ? "border-ink bg-ink text-paper"
                    : "border-control-border bg-plate text-ink hover:border-ink"
                }`}
              >
                <Bookmark
                  aria-hidden="true"
                  className={`w-3.5 h-3.5 ${saved ? "fill-current" : ""}`}
                />
                <span>
                  {saved
                    ? lang === "id"
                      ? "Tersimpan"
                      : "Saved"
                    : lang === "id"
                    ? "Simpan"
                    : "Save"}
                </span>
              </button>
            </div>
          </div>

          {/* Right Overview, Valuation & Specs */}
          <div className="lg:col-span-7 p-6 sm:p-8 bg-plate flex flex-col justify-between gap-6">
            <div className="space-y-5">
              <div>
                <h1 className="text-xl min-[375px]:text-2xl sm:text-3xl font-bold tracking-tight text-ink leading-tight">
                  {racket.name}
                </h1>
                <p className="text-xs sm:text-sm text-ink-2 mt-2 max-w-[62ch] leading-relaxed">
                  {lang === "id"
                    ? `Raket padel ${racket.brand} seri ${racket.year} dengan bentuk kepala ${formatShapeLabel(racket.shape, lang)} dan permukaan ${formatMaterialLabel(racket.material, lang)}.`
                    : `${racket.brand} ${racket.year} padel racket featuring a ${formatShapeLabel(racket.shape, lang)} head shape and ${formatMaterialLabel(racket.material, lang)} face.`}
                </p>
              </div>

              {/* Retail Price vs ML Fair Value Assessment */}
              <div className="p-4 sm:p-5 rounded-xl bg-paper-2/65 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <span className="block type-eyebrow text-muted">
                      {lang === "id" ? "Harga Ritel Tercatat" : "Listed Retail Price"}
                    </span>
                    <div className="font-mono text-2xl sm:text-3xl font-bold tabular-nums text-rust mt-1">
                      {formatPrice(racket.price, currency)}
                    </div>
                  </div>
                  {deal && (
                    <span
                      className={`inline-flex items-center px-3 py-1 rounded-full border text-xs font-semibold tabular-nums ${dealBadgeClass}`}
                    >
                      {deal.shortLabel}
                    </span>
                  )}
                </div>

                <div className="pt-3 border-t border-rule/80 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div>
                    <span className="text-muted block">
                      {lang === "id" ? "Estimasi Harga Wajar" : "Estimated Fair Price"}
                    </span>
                    <strong className="font-mono text-sm font-bold text-ink tabular-nums">
                      {formatPrice(fairValue.predictedPrice, currency)}
                    </strong>
                  </div>
                  <div>
                    <span className="text-muted block">
                      {lang === "id" ? "Kisaran Pasar Wajar" : "Fair Market Range"}
                    </span>
                    <strong className="font-mono text-sm font-bold text-ink tabular-nums">
                      {formatPrice(fairValue.low, currency)} - {formatPrice(fairValue.high, currency)}
                    </strong>
                  </div>
                </div>

                {deal && <p className="text-xs text-ink-2 max-w-[62ch] leading-relaxed">{deal.summary}</p>}
              </div>

              {/* 5-Axis Spec Bars */}
              <div className="space-y-3">
                <h2 className="type-eyebrow text-muted">
                  {lang === "id" ? "Skor Performa" : "Performance Scores"}
                </h2>
                <div className="space-y-2.5">
                  {specs.map((s) => (
                    <div key={s.label}>
                      <div className="flex items-baseline justify-between gap-2 text-xs mb-1">
                        <span className="font-semibold text-ink">
                          {s.label}{" "}
                          <span className="font-normal text-muted hidden sm:inline">· {s.hint}</span>
                        </span>
                        <span className="font-mono font-bold tabular-nums text-ink">{s.val}/100</span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-paper-2 overflow-hidden">
                        <div
                          className={`h-full rounded-full ${s.val >= 80 ? "bg-rust" : "bg-ink"}`}
                          style={{ width: `${Math.min(100, s.val)}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="space-y-2.5 pt-4 border-t border-rule/70">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <Link
                  href={`/?${simulatorQuery}`}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-ink text-paper hover:bg-rust hover:text-rust-ink text-xs font-semibold transition-colors min-h-[44px]"
                >
                  <Sliders aria-hidden="true" className="w-3.5 h-3.5 shrink-0" />
                  <span>{lang === "id" ? "Coba di Kalkulator" : "Test in Calculator"}</span>
                </Link>

                <Link
                  href={compareHref}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl border border-control-border bg-plate hover:border-ink text-ink text-xs font-semibold transition-colors min-h-[44px]"
                >
                  <Swords aria-hidden="true" className="w-3.5 h-3.5 shrink-0" />
                  <span>{lang === "id" ? "Bandingkan" : "Compare"}</span>
                </Link>

                {safeProductUrl && (
                  <a
                    href={safeProductUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl border border-control-border bg-paper-2/70 hover:border-ink text-ink text-xs font-semibold transition-colors min-h-[44px]"
                  >
                    <span>{lang === "id" ? "Lihat Produk" : "View Product"}</span>
                    <ExternalLink aria-hidden="true" className="w-3.5 h-3.5 shrink-0" />
                  </a>
                )}
              </div>

              {(currency === "IDR" || lang === "id") && (
                <div className="grid grid-cols-2 gap-2">
                  <a
                    href={`https://www.tokopedia.com/search?st=product&q=${encodeURIComponent(racket.name)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-1 py-2 px-3 rounded-xl bg-paper-2/75 hover:bg-paper-3/80 text-ink text-xs font-medium transition-colors min-h-[44px]"
                  >
                    <span>{lang === "id" ? "Cari di Tokopedia" : "Search Tokopedia"}</span>
                    <ArrowUpRight aria-hidden="true" className="w-3.5 h-3.5 text-muted" />
                  </a>
                  <a
                    href={`https://shopee.co.id/search?keyword=${encodeURIComponent(racket.name)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-1 py-2 px-3 rounded-xl bg-paper-2/75 hover:bg-paper-3/80 text-ink text-xs font-medium transition-colors min-h-[44px]"
                  >
                    <span>{lang === "id" ? "Cari di Shopee" : "Search Shopee"}</span>
                    <ArrowUpRight aria-hidden="true" className="w-3.5 h-3.5 text-muted" />
                  </a>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Compact Model Methodology Note */}
        <section className="mt-6 p-4 sm:p-5 rounded-2xl border border-rule bg-paper-2/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-ink-2">
          <div>
            <strong className="text-ink font-semibold block">
              {lang === "id" ? "Cara Perhitungan Estimasi" : "How the Estimate Is Calculated"}
            </strong>
            <span className="block text-muted max-w-[62ch] leading-relaxed">
              {lang === "id"
                ? `Dilatih pada ${trainedSamples} raket ritel (Hybrid GBDT 65% + Random Forest 35%, ${modelMetrics.cv_folds}-fold CV).`
                : `Trained on ${trainedSamples} retail rackets (Hybrid GBDT 65% + Random Forest 35%, ${modelMetrics.cv_folds}-fold CV).`}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-3 font-mono tabular-nums text-xs shrink-0">
            <span>MAE €{modelMetrics.cv_mae.toFixed(1)}</span>
            <span aria-hidden="true" className="text-rule">|</span>
            <span>RMSE €{modelMetrics.cv_rmse.toFixed(1)}</span>
            <span aria-hidden="true" className="text-rule">|</span>
            <span>R² {modelMetrics.cv_r2.toFixed(2)}</span>
          </div>
        </section>

        {/* Related Rackets */}
        {related.length > 0 && (
          <section className="mt-10 sm:mt-12" aria-labelledby="related-rackets-heading">
            <div className="flex items-baseline justify-between gap-2 mb-4">
              <h2 id="related-rackets-heading" className="text-lg sm:text-xl font-bold tracking-tight text-ink">
                {lang === "id" ? "Raket dengan Karakter Serupa" : "Rackets with Similar Character"}
              </h2>
              <Link
                href="/?open=calculator"
                className="text-xs font-semibold text-rust hover:underline min-h-[44px] inline-flex items-center"
              >
                {lang === "id" ? "Buka Kalkulator" : "Open Calculator"}
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {related.map((item) => (
                <Link
                  key={item.slug}
                  href={`/rackets/${item.slug}`}
                  className="group rounded-2xl border border-rule bg-plate p-4 flex flex-col justify-between gap-3 hover:border-ink transition-colors"
                >
                  <div className="flex items-center gap-3.5">
                    <RacketImageBase
                      name={item.racket.name}
                      shape={item.racket.shape}
                      material={item.racket.material}
                      imageUrl={item.imageUrl}
                      size="md"
                    />
                    <div className="min-w-0 flex-1">
                      <span className="block text-2xs font-semibold uppercase tracking-wider text-muted">
                        {item.racket.brand} · {item.racket.shape}
                      </span>
                      <h3 className="text-sm font-bold text-ink leading-snug group-hover:text-rust transition-colors line-clamp-2 mt-0.5">
                        {item.racket.name}
                      </h3>
                      <span className="block font-mono text-xs font-bold tabular-nums text-ink mt-1">
                        {formatPrice(item.racket.price, currency)}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center justify-between text-2xs text-muted pt-2.5 border-t border-rule/60">
                    <span className="font-mono tabular-nums">
                      PWR {item.racket.power} · CTL {item.racket.control}
                    </span>
                    <span className="font-semibold text-ink group-hover:text-rust inline-flex items-center gap-0.5">
                      {lang === "id" ? "Detail" : "Inspect"}
                      <ArrowUpRight aria-hidden="true" className="w-3 h-3" />
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}
      </main>

      <ShortlistToast lang={lang} />
      <PadelBackToTop lang={lang} />
      <SiteFooter />
    </div>
  );
}
