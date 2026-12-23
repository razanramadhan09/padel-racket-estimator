"use client";

import React, { useRef, useState, useEffect, useCallback } from "react";
import { X, Download, Share2, Check, Sun, Moon } from "lucide-react";
import { translations, Language, Currency, formatPrice } from "@/app/i18n";
import ModalShell from "@/components/ModalShell";
import { copyTextToClipboard } from "@/lib/clipboard";
import { THEME_PALETTE } from "@/lib/themePalette";

interface StoryCardModalProps {
  isOpen: boolean;
  onClose: () => void;
  lang: Language;
  currency: Currency;
  isDark?: boolean;
  specs: {
    power: number;
    control: number;
    handling: number;
    forgiveness: number;
    comfort: number;
  };
  brand: string;
  shape: string;
  topRacket?: {
    name: string;
    brand: string;
    shape: string;
    similarity_percentage?: number;
    price: number;
  };
  predictedPrice: number;
  shareUrl?: string;
}

export default function StoryCardModal({
  isOpen,
  onClose,
  lang,
  currency,
  isDark = false,
  specs,
  brand,
  shape,
  topRacket,
  predictedPrice,
  shareUrl,
}: StoryCardModalProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const copiedTimerRef = useRef<number | null>(null);
  const downloadedTimerRef = useRef<number | null>(null);
  const [cardTheme, setCardTheme] = useState<"light" | "dark">(isDark ? "dark" : "light");
  const [copied, setCopied] = useState<boolean>(false);
  const [copyError, setCopyError] = useState<boolean>(false);
  const [downloaded, setDownloaded] = useState<boolean>(false);
  const [imageUrl, setImageUrl] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (copiedTimerRef.current !== null) window.clearTimeout(copiedTimerRef.current);
      if (downloadedTimerRef.current !== null) window.clearTimeout(downloadedTimerRef.current);
    };
  }, []);

  const t = translations[lang];

  // Sync with global theme when modal opens
  useEffect(() => {
    setCardTheme(isDark ? "dark" : "light");
  }, [isDark, isOpen]);

  let archetype = lang === "id" ? "SERBA BISA (ALL-ROUND)" : "ALL-ROUND HYBRID";
  if (specs.power >= 80) {
    archetype = lang === "id" ? "MENYERANG (POWER)" : "OFFENSIVE BASELINER";
  } else if (specs.control >= 80) {
    archetype = lang === "id" ? "KONTROL & PENEMPATAN" : "TACTICAL PLACEMENT";
  } else if (specs.comfort >= 80) {
    archetype = lang === "id" ? "REDAMAN & KENYAMANAN" : "LOW-VIBRATION CONTROL";
  } else if (specs.handling >= 75) {
    archetype = lang === "id" ? "LINCAH DI NET" : "FAST NET VOLLEYER";
  }

  const generateCanvas = useCallback(async (isCancelled?: () => boolean) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    if (typeof document !== "undefined" && document.fonts?.ready) {
      try {
        await document.fonts.ready;
      } catch {
        // Proceed with fallback fonts if font loading API rejects
      }
    }
    if (isCancelled?.()) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const rootStyle =
      typeof window !== "undefined" ? getComputedStyle(document.documentElement) : null;
    const sansVar = rootStyle?.getPropertyValue("--font-sans").trim();
    const monoVar = rootStyle?.getPropertyValue("--font-mono").trim();
    const sansFont = sansVar
      ? `${sansVar}, "Instrument Sans", system-ui, -apple-system, sans-serif`
      : '"Instrument Sans", system-ui, -apple-system, sans-serif';
    const monoFont = monoVar
      ? `${monoVar}, "IBM Plex Mono", ui-monospace, monospace`
      : '"IBM Plex Mono", ui-monospace, monospace';

    const width = 1080;
    const height = 1920;
    canvas.width = width;
    canvas.height = height;

    const isCardDark = cardTheme === "dark";

    const palette = isCardDark ? THEME_PALETTE.dark : THEME_PALETTE.light;
    const bgCol = palette.paper; // #F5F2EB (light) / #141312 (dark)
    const plateCol = palette.plate;
    const paper2Col = palette.paper2;
    const ruleCol = palette.rule;
    const textMain = isCardDark ? palette.ink : THEME_PALETTE.dark.paper; // #F3EFE6 (dark) / #141312 (light)
    const textMuted = palette.muted;
    const accentCol = palette.accent; // #AD3D26 (light) / #E0745B (dark)
    const accentSoftCol = palette.accentSoft;

    const drawRoundedRect = (
      x: number,
      y: number,
      w: number,
      h: number,
      r: number
    ) => {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.lineTo(x + w - r, y);
      ctx.quadraticCurveTo(x + w, y, x + w, y + r);
      ctx.lineTo(x + w, y + h - r);
      ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
      ctx.lineTo(x + r, y + h);
      ctx.quadraticCurveTo(x, y + h, x, y + h - r);
      ctx.lineTo(x, y + r);
      ctx.quadraticCurveTo(x, y, x + r, y);
      ctx.closePath();
    };

    const drawWrappedLines = (
      text: string,
      x: number,
      y: number,
      maxWidth: number,
      lineHeight: number,
      maxLines = 2
    ): number => {
      const words = text.trim().split(/\s+/).filter(Boolean);
      if (words.length === 0) return 0;

      const lines: string[] = [];
      let current = words[0];

      for (let i = 1; i < words.length; i++) {
        const candidate = `${current} ${words[i]}`;
        if (ctx.measureText(candidate).width <= maxWidth) {
          current = candidate;
        } else {
          lines.push(current);
          current = words[i];
          if (lines.length === maxLines - 1) {
            const remainder = [current, ...words.slice(i + 1)].join(" ");
            let fitted = remainder;
            if (ctx.measureText(fitted).width > maxWidth) {
              while (fitted.length > 1 && ctx.measureText(`${fitted}...`).width > maxWidth) {
                fitted = fitted.slice(0, -1).trimEnd();
              }
              fitted = `${fitted}...`;
            }
            lines.push(fitted);
            current = "";
            break;
          }
        }
      }

      if (current && lines.length < maxLines) {
        let fitted = current;
        if (ctx.measureText(fitted).width > maxWidth) {
          while (fitted.length > 1 && ctx.measureText(`${fitted}...`).width > maxWidth) {
            fitted = fitted.slice(0, -1).trimEnd();
          }
          fitted = `${fitted}...`;
        }
        lines.push(fitted);
      }

      lines.forEach((line, idx) => {
        ctx.fillText(line, x, y + idx * lineHeight, maxWidth);
      });
      return lines.length;
    };

    const contentW = width - 216;
    const innerCardW = width - 284;

    // 1. Editorial Paper Background (flat, zero gradients/glows)
    ctx.fillStyle = bgCol;
    ctx.fillRect(0, 0, width, height);

    // Subtle Terracotta Top Hairline Accent
    ctx.fillStyle = accentCol;
    ctx.fillRect(0, 0, width, 4);

    // 2. Clean Outer Editorial Frame (hairline border, zero drop shadow)
    drawRoundedRect(56, 62, width - 112, height - 124, 28);
    ctx.fillStyle = plateCol;
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = ruleCol;
    ctx.stroke();

    // 3. Header Pill (dynamically sized to measured text width) & Editorial Wordmark
    const pillText = lang === "id" ? "RINGKASAN RAKET PADEL" : "PADEL RACKET SUMMARY";
    ctx.font = `600 19px ${monoFont}`;
    const pillPadX = 26;
    const pillW = Math.min(contentW, Math.ceil(ctx.measureText(pillText).width + pillPadX * 2));
    drawRoundedRect(108, 118, pillW, 48, 24);
    ctx.fillStyle = accentSoftCol;
    ctx.fill();

    ctx.fillStyle = accentCol;
    ctx.fillText(pillText, 108 + pillPadX, 149, pillW - pillPadX * 2);

    // Wordmark: padel.ai
    ctx.fillStyle = textMain;
    ctx.font = `700 68px ${sansFont}`;
    ctx.fillText("padel", 108, 244, contentW);
    const padelWidth = ctx.measureText("padel").width;
    ctx.fillStyle = accentCol;
    ctx.font = `600 58px ${monoFont}`;
    ctx.fillText(".", 108 + padelWidth + 2, 244);
    const dotWidth = ctx.measureText(".").width;
    ctx.fillStyle = textMuted;
    ctx.font = `600 56px ${monoFont}`;
    ctx.fillText("ai", 108 + padelWidth + dotWidth + 2, 244);

    ctx.fillStyle = textMuted;
    ctx.font = `500 22px ${sansFont}`;
    ctx.fillText(
      lang === "id" ? "Panduan spek & estimasi harga pasar" : "Racket specification & fair market guide",
      108,
      290,
      contentW
    );

    // Hairline Divider
    ctx.strokeStyle = ruleCol;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(108, 330);
    ctx.lineTo(width - 108, 330);
    ctx.stroke();

    // 4. Player Classification Block (Flat Terrazzo Plate — Zero Hard Offset Shadow)
    drawRoundedRect(108, 368, contentW, 198, 24);
    ctx.fillStyle = paper2Col;
    ctx.fill();
    ctx.strokeStyle = ruleCol;
    ctx.lineWidth = 2;
    ctx.stroke();

    const archMaxW = width - 292;
    ctx.fillStyle = textMuted;
    ctx.font = `600 20px ${monoFont}`;
    ctx.fillText(t.storyModal.archetypeLabel, 146, 418, archMaxW);

    ctx.fillStyle = textMain;
    ctx.font = `700 46px ${sansFont}`;
    ctx.fillText(archetype, 146, 480, archMaxW);

    ctx.fillStyle = accentCol;
    ctx.font = `600 23px ${monoFont}`;
    const brandText = brand.trim() ? brand.toUpperCase() : (lang === "id" ? "SEMUA BRAND" : "ALL BRANDS");
    const shapeLabel = lang === "id" ? "BENTUK" : "SHAPE";
    const shapeText = shape.trim() ? shape.toUpperCase() : (lang === "id" ? "BEBAS" : "ANY");
    ctx.fillText(`BRAND: ${brandText} · ${shapeLabel} ${shapeText}`, 146, 530, archMaxW);

    // 5. Performance Indices Section (Single Accent Rust + Ink Hierarchy)
    ctx.fillStyle = textMuted;
    ctx.font = `600 21px ${monoFont}`;
    ctx.fillText(
      lang === "id" ? "SKOR PERFORMA RAKET (0-100)" : "RACKET PERFORMANCE SCORES (0-100)",
      108,
      632,
      contentW
    );

    const metricsList = [
      { idx: "01", name: "POWER", val: specs.power },
      { idx: "02", name: "CONTROL", val: specs.control },
      { idx: "03", name: "HANDLING", val: specs.handling },
      { idx: "04", name: "FORGIVENESS", val: specs.forgiveness },
      { idx: "05", name: "COMFORT", val: specs.comfort },
    ];

    let startY = 674;
    metricsList.forEach((m) => {
      const isHighlight = m.val >= 80;
      const barColor = isHighlight ? accentCol : textMain;

      ctx.fillStyle = textMuted;
      ctx.font = `600 21px ${monoFont}`;
      ctx.fillText(m.idx, 108, startY + 26);

      ctx.fillStyle = textMain;
      ctx.font = `700 24px ${sansFont}`;
      ctx.fillText(m.name, 164, startY + 26, contentW - 180);

      ctx.fillStyle = isHighlight ? accentCol : textMain;
      ctx.font = `600 25px ${monoFont}`;
      const valText = `${m.val}/100`;
      const valW = ctx.measureText(valText).width;
      ctx.fillText(valText, width - 108 - valW, startY + 26);

      // Rounded Track
      drawRoundedRect(108, startY + 42, contentW, 14, 7);
      ctx.fillStyle = paper2Col;
      ctx.fill();

      // Fill Bar
      const clampedVal = Math.max(0, Math.min(100, m.val));
      const fillW = Math.max(14, (contentW * clampedVal) / 100);
      drawRoundedRect(108, startY + 42, fillW, 14, 7);
      ctx.fillStyle = barColor;
      ctx.fill();

      startY += 102;
    });

    // 6. Primary Candidate & Valuation Block (balanced vertical spacing between metrics & footer)
    const cardY = startY + 52;
    const cardH = 446;
    drawRoundedRect(108, cardY, contentW, cardH, 24);
    ctx.fillStyle = paper2Col;
    ctx.fill();
    ctx.strokeStyle = ruleCol;
    ctx.lineWidth = 2;
    ctx.stroke();

    // Match Pill (honest: only render similarity % when real data exists)
    const matchText =
      topRacket?.similarity_percentage !== undefined
        ? lang === "id"
          ? `#01 REKOMENDASI · ${topRacket.similarity_percentage}% COCOK`
          : `#01 TOP MATCH · ${topRacket.similarity_percentage}% MATCH`
        : topRacket
        ? lang === "id"
          ? "#01 REKOMENDASI"
          : "#01 TOP MATCH"
        : lang === "id"
        ? "ESTIMASI PROFIL"
        : "PROFILE ESTIMATE";
    ctx.font = `600 19px ${monoFont}`;
    const matchPillW = Math.min(innerCardW, Math.ceil(ctx.measureText(matchText).width + 44));
    drawRoundedRect(142, cardY + 34, matchPillW, 42, 21);
    ctx.fillStyle = accentSoftCol;
    ctx.fill();
    ctx.fillStyle = accentCol;
    ctx.fillText(matchText, 164, cardY + 62, matchPillW - 44);

    // Racket Name (pixel-measured up to 2 lines so 67-char names keep model & year)
    ctx.fillStyle = textMain;
    ctx.font = `700 36px ${sansFont}`;
    const rName = topRacket?.name || (lang === "id" ? "Profil Spek Kustom" : "Custom Spec Profile");
    const nameLines = drawWrappedLines(rName, 142, cardY + 124, innerCardW, 44, 2);

    // Shape & Brand
    ctx.fillStyle = textMuted;
    ctx.font = `600 21px ${monoFont}`;
    const recBrand = (topRacket?.brand || brand || (lang === "id" ? "SEMUA BRAND" : "ALL BRANDS")).toUpperCase();
    const recShape = (topRacket?.shape || shape || (lang === "id" ? "BEBAS" : "ANY")).toUpperCase();
    const metaY = cardY + 124 + Math.max(0, nameLines - 1) * 44 + 40;
    ctx.fillText(`${recBrand} · ${recShape}`, 142, metaY, innerCardW);

    // Valuation Inner Surface
    const valBoxY = cardY + 264;
    const valBoxH = 148;
    drawRoundedRect(142, valBoxY, innerCardW, valBoxH, 18);
    ctx.fillStyle = plateCol;
    ctx.fill();
    ctx.strokeStyle = ruleCol;
    ctx.lineWidth = 2;
    ctx.stroke();

    const valInnerW = innerCardW - 64;
    ctx.fillStyle = textMuted;
    ctx.font = `600 19px ${monoFont}`;
    ctx.fillText(
      lang === "id" ? "ESTIMASI HARGA PASAR WAJAR" : "FAIR MARKET ESTIMATE",
      174,
      valBoxY + 48,
      valInnerW
    );

    ctx.fillStyle = accentCol;
    ctx.font = `600 46px ${monoFont}`;
    ctx.fillText(formatPrice(predictedPrice, currency), 174, valBoxY + 112, valInnerW);

    // 7. Subtle Hairline Footer Watermark (safe-zone padded for IG/TikTok Story & WA Status)
    const footerLineY = height - 156;
    ctx.strokeStyle = ruleCol;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(108, footerLineY);
    ctx.lineTo(width - 108, footerLineY);
    ctx.stroke();

    const footerTextY = height - 106;
    ctx.fillStyle = textMuted;
    ctx.font = `500 21px ${monoFont}`;
    ctx.textAlign = "left";
    ctx.fillText("padel-racket-estimator.vercel.app", 108, footerTextY, contentW - 220);

    ctx.fillStyle = textMain;
    ctx.font = `600 21px ${monoFont}`;
    ctx.textAlign = "right";
    ctx.fillText("@razan.rmdhn_", width - 108, footerTextY, 210);
    ctx.textAlign = "left";

    if (!isCancelled?.()) {
      try {
        setImageUrl(canvas.toDataURL("image/png"));
      } catch {
        setImageUrl(null);
      }
    }
  }, [cardTheme, lang, currency, specs, brand, shape, topRacket, predictedPrice, archetype, t.storyModal.archetypeLabel]);

  useEffect(() => {
    if (!isOpen) {
      setImageUrl(null);
      return;
    }
    let cancelled = false;
    const timer = window.setTimeout(() => {
      void generateCanvas(() => cancelled);
    }, 30);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [isOpen, cardTheme, generateCanvas]);

  const handleDownload = () => {
    if (!imageUrl) return;
    const a = document.createElement("a");
    a.href = imageUrl;
    a.download = `padel-spec-sheet-${cardTheme}-${Date.now()}.png`;
    a.click();
    setDownloaded(true);
    if (downloadedTimerRef.current !== null) window.clearTimeout(downloadedTimerRef.current);
    downloadedTimerRef.current = window.setTimeout(() => setDownloaded(false), 2000);
  };

  const handleCopyLink = async () => {
    const targetUrl = shareUrl || "https://padel-racket-estimator.vercel.app";
    const ok = await copyTextToClipboard(targetUrl);
    if (!ok) {
      setCopyError(true);
      if (copiedTimerRef.current !== null) window.clearTimeout(copiedTimerRef.current);
      copiedTimerRef.current = window.setTimeout(() => setCopyError(false), 2500);
      return;
    }
    setCopyError(false);
    setCopied(true);
    if (copiedTimerRef.current !== null) window.clearTimeout(copiedTimerRef.current);
    copiedTimerRef.current = window.setTimeout(() => setCopied(false), 2000);
  };

  return (
    <ModalShell
      isOpen={isOpen}
      onClose={onClose}
      ariaLabel={t.storyModal.title}
      ariaLabelledBy="story-card-modal-title"
      maxWidthClass="max-w-lg"
    >
        {/* Top Bar */}
        <div className="px-2.5 min-[360px]:px-3 py-3 sm:px-6 sm:py-3.5 [@media(max-height:500px)]:py-2 border-b border-rule bg-paper-2/50 flex items-center justify-between gap-1.5 sm:gap-3 shrink-0">
          <h2 id="story-card-modal-title" className="text-sm sm:text-base font-bold text-ink min-w-0 truncate">
            {t.storyModal.title}
          </h2>

          <div className="flex items-center gap-1 min-[360px]:gap-1.5 sm:gap-2 shrink-0">
            {/* Card Theme Switcher Toggle */}
            <div className="flex items-center gap-0.5 rounded-xl bg-paper-3/65 p-0.5 sm:p-1">
              <button
                type="button"
                aria-pressed={cardTheme === "light"}
                onClick={() => setCardTheme("light")}
                title={t.theme.light}
                aria-label={t.theme.light}
                className={`min-w-[44px] min-h-[44px] sm:min-w-0 lg:min-h-[36px] px-2 sm:px-3 py-1.5 rounded-lg flex items-center justify-center gap-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  cardTheme === "light"
                    ? "bg-plate text-ink shadow-sm font-semibold"
                    : "text-ink-2 hover:text-ink"
                }`}
              >
                <Sun aria-hidden="true" className="w-3.5 h-3.5 shrink-0" />
                <span className="hidden sm:inline">{t.theme.light}</span>
              </button>
              <button
                type="button"
                aria-pressed={cardTheme === "dark"}
                onClick={() => setCardTheme("dark")}
                title={t.theme.dark}
                aria-label={t.theme.dark}
                className={`min-w-[44px] min-h-[44px] sm:min-w-0 lg:min-h-[36px] px-2 sm:px-3 py-1.5 rounded-lg flex items-center justify-center gap-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  cardTheme === "dark"
                    ? "bg-ink text-paper shadow-sm font-semibold"
                    : "text-ink-2 hover:text-ink"
                }`}
              >
                <Moon aria-hidden="true" className="w-3.5 h-3.5 shrink-0" />
                <span className="hidden sm:inline">{t.theme.dark}</span>
              </button>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="min-w-[44px] min-h-[44px] rounded-lg border border-control-border bg-plate/80 hover:bg-plate hover:border-ink text-ink flex items-center justify-center transition-colors cursor-pointer shrink-0"
              aria-label={lang === "id" ? "Tutup ringkasan" : "Close summary"}
            >
              <X aria-hidden="true" className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Hidden Canvas */}
        <canvas ref={canvasRef} className="hidden" />

        {/* Live Preview Container that reflects cardTheme */}
        <div
          data-lenis-prevent
          className={`p-4 sm:p-5 flex items-start justify-center overflow-y-auto flex-1 min-h-0 transition-colors ${
            cardTheme === "dark" ? "dark bg-paper" : "theme-light bg-paper-2"
          }`}
        >
          {imageUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={imageUrl}
              alt={lang === "id" ? "Pratinjau kartu ringkasan raket" : "Racket summary card preview"}
              className="w-full max-w-[240px] sm:max-w-[260px] h-auto my-auto shrink-0 rounded-xl border border-rule"
            />
          ) : (
            <div
              role="status"
              aria-live="polite"
              className="w-full max-w-[240px] sm:max-w-[260px] aspect-[9/16] my-auto shrink-0 rounded-xl border border-rule bg-plate p-4 flex flex-col justify-between"
            >
              <div className="space-y-3 animate-pulse motion-reduce:animate-none">
                <div className="h-4 w-24 rounded-full bg-paper-2" />
                <div className="h-7 w-28 rounded-md bg-paper-2" />
                <div className="h-16 w-full rounded-xl bg-paper-2" />
              </div>
              <div className="space-y-2.5 animate-pulse motion-reduce:animate-none">
                <div className="h-2.5 w-full rounded-full bg-paper-2" />
                <div className="h-2.5 w-5/6 rounded-full bg-paper-2" />
                <div className="h-2.5 w-4/6 rounded-full bg-paper-2" />
              </div>
              <div className="space-y-2">
                <div className="h-16 w-full rounded-xl bg-paper-2 animate-pulse motion-reduce:animate-none" />
                <span className="block text-center text-xs font-medium text-muted">
                  {lang === "id" ? "Menyiapkan gambar..." : "Preparing preview..."}
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Action Buttons */}
        <div className="px-4 py-3.5 sm:px-6 border-t border-rule grid grid-cols-1 sm:grid-cols-2 gap-2.5 bg-plate">
          <button
            type="button"
            disabled={!imageUrl}
            onClick={handleDownload}
            className={`flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-xs font-semibold transition-colors cursor-pointer min-h-[44px] disabled:bg-paper-3 disabled:text-muted disabled:hover:bg-paper-3 disabled:hover:text-muted disabled:cursor-not-allowed ${
              downloaded
                ? "bg-success-soft text-success border border-success-border"
                : "bg-ink text-paper hover:bg-rust hover:text-rust-ink"
            }`}
          >
            {downloaded ? (
              <>
                <Check aria-hidden="true" className="w-3.5 h-3.5" />
                <span>{lang === "id" ? "Terunduh" : "Downloaded"}</span>
              </>
            ) : (
              <>
                <Download aria-hidden="true" className="w-3.5 h-3.5" />
                <span>{t.storyModal.downloadBtn}</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleCopyLink}
            className={`flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl border text-xs font-semibold transition-colors cursor-pointer min-h-[44px] ${
              copied
                ? "border-success-border bg-success-soft text-success"
                : copyError
                ? "border-danger-border bg-danger-soft text-danger"
                : "border-control-border bg-plate text-ink hover:border-ink"
            }`}
          >
            {copied ? (
              <>
                <Check aria-hidden="true" className="w-3.5 h-3.5" />
                <span>{t.storyModal.copied}</span>
              </>
            ) : copyError ? (
              <span>{lang === "id" ? "Gagal menyalin tautan" : "Failed to copy link"}</span>
            ) : (
              <>
                <Share2 aria-hidden="true" className="w-3.5 h-3.5" />
                <span>{t.storyModal.copyBtn}</span>
              </>
            )}
          </button>

          <span role="status" aria-live="polite" aria-atomic="true" className="sr-only">
            {copied
              ? t.storyModal.copied
              : copyError
              ? lang === "id"
                ? "Gagal menyalin tautan"
                : "Failed to copy link"
              : downloaded
              ? lang === "id"
                ? "Gambar ringkasan terunduh"
                : "Summary image downloaded"
              : ""}
          </span>
        </div>
    </ModalShell>
  );
}
