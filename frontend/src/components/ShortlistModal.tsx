"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Bookmark, RotateCcw, Search, Swords, Trash2, X } from "lucide-react";
import { Currency, Language, formatPrice } from "@/app/i18n";
import EmptyState from "@/components/EmptyState";
import ModalShell from "@/components/ModalShell";
import RacketImage from "@/components/RacketImage";
import {
  type CatalogRacket,
  formatMaterialLabel,
  getRacketBySlug,
  slugifyRacketName,
} from "@/lib/rackets";
import { MAX_SHORTLIST_ITEMS, useShortlist } from "@/lib/useShortlist";

interface ShortlistModalProps {
  isOpen: boolean;
  onClose: () => void;
  lang: Language;
  currency: Currency;
  onOpenCatalog: () => void;
  onSelectRacketForTest: (racket: CatalogRacket) => void;
  onComparePair: (racketA: CatalogRacket, racketB?: CatalogRacket) => void;
}

export default function ShortlistModal({
  isOpen,
  onClose,
  lang,
  currency,
  onOpenCatalog,
  onSelectRacketForTest,
  onComparePair,
}: ShortlistModalProps) {
  const { slugs, remove, clear, restore } = useShortlist();
  const [confirmClear, setConfirmClear] = useState(false);
  const [undoState, setUndoState] = useState<{ prevSlugs: string[]; label: string } | null>(null);
  const undoTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (!isOpen) {
      setConfirmClear(false);
      setUndoState(null);
    }
  }, [isOpen]);

  useEffect(() => {
    return () => {
      if (undoTimerRef.current !== null) window.clearTimeout(undoTimerRef.current);
    };
  }, []);

  const scheduleUndo = (prevSlugs: string[], label: string) => {
    setUndoState({ prevSlugs, label });
    if (undoTimerRef.current !== null) window.clearTimeout(undoTimerRef.current);
    undoTimerRef.current = window.setTimeout(() => setUndoState(null), 5000);
  };

  const handleConfirmClearAll = () => {
    const snapshot = [...slugs];
    clear();
    setConfirmClear(false);
    scheduleUndo(
      snapshot,
      lang === "id" ? "Semua raket tersimpan dihapus." : "All saved rackets cleared."
    );
  };

  const handleRemoveOne = (slug: string, name: string) => {
    const snapshot = [...slugs];
    remove(slug);
    scheduleUndo(
      snapshot,
      lang === "id" ? `${name} dihapus.` : `${name} removed.`
    );
  };

  const handleUndo = () => {
    if (!undoState) return;
    restore(undoState.prevSlugs);
    setUndoState(null);
    if (undoTimerRef.current !== null) window.clearTimeout(undoTimerRef.current);
  };
  const items = useMemo<CatalogRacket[]>(
    () =>
      slugs
        .map((s) => getRacketBySlug(s))
        .filter((r): r is CatalogRacket => r !== null),
    [slugs]
  );

  const title = lang === "id" ? "Daftar Raket Tersimpan" : "Saved Rackets Shortlist";

  return (
    <ModalShell
      isOpen={isOpen}
      onClose={onClose}
      ariaLabel={title}
      ariaLabelledBy="shortlist-modal-title"
      maxWidthClass="max-w-3xl"
    >
      {/* Header */}
      <div className="px-4 py-3.5 sm:px-6 border-b border-rule bg-paper-2/50 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 min-w-0">
          <h2 id="shortlist-modal-title" className="text-sm sm:text-base font-bold text-ink truncate">{title}</h2>
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-paper-3/70 font-mono text-xs font-semibold text-ink tabular-nums shrink-0">
            {items.length}/{MAX_SHORTLIST_ITEMS}
          </span>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          {items.length > 0 && (
            confirmClear ? (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleConfirmClearAll}
                  className="min-h-[44px] lg:min-h-[36px] px-3 rounded-lg bg-danger-soft border border-danger-border text-xs font-semibold text-danger hover:border-danger transition-colors cursor-pointer whitespace-nowrap"
                >
                  {lang === "id" ? "Ya, hapus" : "Yes, clear"}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  className="min-h-[44px] lg:min-h-[36px] px-2.5 rounded-lg border border-control-border bg-plate text-xs font-semibold text-ink hover:border-ink transition-colors cursor-pointer"
                >
                  {lang === "id" ? "Batal" : "Cancel"}
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                className="min-h-[44px] lg:min-h-[36px] px-3 rounded-lg text-xs font-semibold text-muted hover:text-rust transition-colors cursor-pointer whitespace-nowrap"
              >
                {lang === "id" ? "Hapus semua" : "Clear all"}
              </button>
            )
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label={lang === "id" ? "Tutup daftar tersimpan" : "Close saved list"}
            className="min-w-[44px] min-h-[44px] rounded-lg border border-control-border bg-plate/80 hover:bg-plate hover:border-ink text-ink flex items-center justify-center transition-colors cursor-pointer"
          >
            <X aria-hidden="true" className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Body */}
      <div data-lenis-prevent className="flex-1 min-h-0 overflow-y-auto bg-paper p-4 sm:p-6">
        {undoState && (
          <div
            role="status"
            aria-live="polite"
            className="mb-4 px-3.5 py-2.5 rounded-xl border border-rule bg-plate flex items-center justify-between gap-3 text-xs"
          >
            <span className="text-ink-2 truncate">{undoState.label}</span>
            <button
              type="button"
              onClick={handleUndo}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-ink text-paper hover:bg-rust hover:text-rust-ink font-semibold transition-colors cursor-pointer min-h-[36px] shrink-0"
            >
              <RotateCcw aria-hidden="true" className="w-3.5 h-3.5" />
              <span>{lang === "id" ? "Urungkan" : "Undo"}</span>
            </button>
          </div>
        )}
        {items.length === 0 ? (
          <div className="rounded-2xl border border-rule overflow-hidden">
            <EmptyState
              icon={<Bookmark className="w-5 h-5" />}
              title={lang === "id" ? "Belum ada raket tersimpan" : "No saved rackets yet"}
              description={
                lang === "id"
                  ? "Simpan raket favoritmu dari katalog, sorotan, atau hasil rekomendasi untuk dibandingkan nanti."
                  : "Save favorite rackets from the catalog, showcase, or recommendations to compare later."
              }
              actionLabel={lang === "id" ? "Buka Katalog" : "Open Catalog"}
              actionIcon={<Search aria-hidden="true" className="w-3.5 h-3.5 shrink-0" />}
              onAction={() => {
                onClose();
                onOpenCatalog();
              }}
              actionVariant="primary"
            />
          </div>
        ) : (
          <div className="space-y-4">
            {items.length >= MAX_SHORTLIST_ITEMS && (
              <p className="text-xs text-muted px-1 max-w-[65ch] leading-relaxed">
                {lang === "id"
                  ? `Batas daftar tersimpan penuh (${MAX_SHORTLIST_ITEMS}/${MAX_SHORTLIST_ITEMS}). Menyimpan raket baru akan menggantikan item terlama.`
                  : `Saved list is full (${MAX_SHORTLIST_ITEMS}/${MAX_SHORTLIST_ITEMS}). Saving a new racket replaces the oldest entry.`}
              </p>
            )}
            {items.length >= 2 && (
              <div className="p-3.5 rounded-xl border border-rule bg-plate flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <p className="text-xs text-ink-2 leading-relaxed">
                  {lang === "id"
                    ? `Bandingkan langsung ${items[0].name} vs ${items[1].name}.`
                    : `Compare ${items[0].name} vs ${items[1].name} head-to-head.`}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onComparePair(items[0], items[1]);
                  }}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-ink text-paper hover:bg-rust hover:text-rust-ink text-xs font-semibold transition-colors cursor-pointer min-h-[44px] shrink-0"
                >
                  <Swords aria-hidden="true" className="w-3.5 h-3.5" />
                  <span>{lang === "id" ? "Bandingkan 2 Teratas" : "Compare Top 2"}</span>
                </button>
              </div>
            )}

            <div className="divide-y divide-rule rounded-2xl border border-rule bg-plate overflow-hidden">
              {items.map((racket) => {
                const slug = slugifyRacketName(racket.name);
                return (
                  <div
                    key={slug}
                    className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="flex items-center gap-3.5 min-w-0 flex-1">
                      <RacketImage
                        name={racket.name}
                        shape={racket.shape}
                        material={racket.material}
                        size="md"
                      />
                      <div className="min-w-0 flex-1">
                        <span className="block text-2xs font-medium text-muted truncate">
                          {racket.brand} · {racket.shape.charAt(0).toUpperCase() + racket.shape.slice(1)} ·{" "}
                          {formatMaterialLabel(racket.material, lang)}
                        </span>
                        <h3 title={racket.name} className="text-sm font-bold text-ink leading-snug mt-0.5">
                          <Link
                            href={`/rackets/${slug}`}
                            onClick={onClose}
                            className="inline-flex items-center min-h-[44px] -my-2 hover:text-rust transition-colors"
                          >
                            <span className="line-clamp-2">{racket.name}</span>
                          </Link>
                        </h3>
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 mt-1 text-xs">
                          <span className="font-mono font-bold tabular-nums text-ink">
                            {formatPrice(racket.price, currency)}
                          </span>
                          <span className="font-mono tabular-nums text-2xs text-muted">
                            PWR {racket.power} · CTL {racket.control} · CMF {racket.comfort}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          onSelectRacketForTest(racket);
                          onClose();
                        }}
                        className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1 px-3 py-2 rounded-xl border border-control-border bg-paper-2/70 hover:border-ink text-ink text-xs font-semibold transition-colors cursor-pointer min-h-[44px]"
                      >
                        <span>{lang === "id" ? "Coba di Kalkulator" : "Test in Calculator"}</span>
                        <ArrowUpRight aria-hidden="true" className="w-3.5 h-3.5" />
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onComparePair(racket, items.find((other) => other.name !== racket.name));
                        }}
                        aria-label={
                          lang === "id" ? `Bandingkan ${racket.name}` : `Compare ${racket.name}`
                        }
                        title={lang === "id" ? "Bandingkan" : "Compare"}
                        className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] rounded-xl border border-control-border bg-plate hover:border-ink text-ink transition-colors cursor-pointer"
                      >
                        <Swords aria-hidden="true" className="w-3.5 h-3.5" />
                      </button>

                      <button
                        type="button"
                        onClick={() => handleRemoveOne(slug, racket.name)}
                        aria-label={
                          lang === "id"
                            ? `Hapus ${racket.name} dari tersimpan`
                            : `Remove ${racket.name} from saved`
                        }
                        title={lang === "id" ? "Hapus" : "Remove"}
                        className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] rounded-xl border border-control-border bg-plate hover:border-danger hover:text-danger text-muted transition-colors cursor-pointer"
                      >
                        <Trash2 aria-hidden="true" className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </ModalShell>
  );
}
