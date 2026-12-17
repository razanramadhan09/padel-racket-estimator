"use client";

import React, { useEffect, useState, useMemo, useRef } from "react";
import Link from "next/link";
import { X, ExternalLink, ArrowLeftRight, ChevronDown, Check, Search, Link2 } from "lucide-react";
import { translations, Language, Currency, formatPrice } from "@/app/i18n";
import ModalShell from "@/components/ModalShell";
import racketsData from "@/data/rackets.json";
import RacketImage from "@/components/RacketImage";
import {
  focusFirstOrSelectedOption,
  handleListboxKeyDown,
} from "@/lib/listboxKeyboard";
import { copyTextToClipboard } from "@/lib/clipboard";
import { SITE_ORIGIN, getSafeExternalUrl, slugifyRacketName } from "@/lib/rackets";
import { buildCompareQueryString } from "@/lib/shareUrl";

export interface CompareRacket {
  name: string;
  brand: string;
  shape: string;
  year?: number;
  material?: string;
  price: number;
  power: number;
  control: number;
  handling: number;
  forgiveness: number;
  comfort: number;
  product_url: string;
  similarity_percentage?: number;
  image_url?: string;
}

const catalogRackets = racketsData as CompareRacket[];

interface CompareModalProps {
  isOpen: boolean;
  onClose: () => void;
  lang: Language;
  currency: Currency;
  racketA: CompareRacket | null;
  racketB: CompareRacket | null;
}

export default function CompareModal({
  isOpen,
  onClose,
  lang,
  currency,
  racketA,
  racketB,
}: CompareModalProps) {
  const resolveComparePair = (a: CompareRacket | null, b: CompareRacket | null) => {
    const resolvedA = a || catalogRackets[0] || null;
    const resolvedB =
      b && (!resolvedA || b.name !== resolvedA.name)
        ? b
        : catalogRackets.find((r) => !resolvedA || r.name !== resolvedA.name) || null;
    return [resolvedA, resolvedB] as const;
  };

  const [selectedA, setSelectedA] = useState<CompareRacket | null>(
    () => resolveComparePair(racketA, racketB)[0]
  );
  const [selectedB, setSelectedB] = useState<CompareRacket | null>(
    () => resolveComparePair(racketA, racketB)[1]
  );
  const [openSlot, setOpenSlot] = useState<"A" | "B" | null>(null);
  const [slotSearch, setSlotSearch] = useState<string>("");
  const [copiedLink, setCopiedLink] = useState<boolean>(false);
  const [copyError, setCopyError] = useState<boolean>(false);
  const slotSearchInputRef = useRef<HTMLInputElement | null>(null);
  const slotListboxRef = useRef<HTMLDivElement | null>(null);
  const copiedTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copiedTimerRef.current !== null) window.clearTimeout(copiedTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (isOpen) {
      const [resolvedA, resolvedB] = resolveComparePair(racketA, racketB);
      setSelectedA(resolvedA);
      setSelectedB(resolvedB);
      setOpenSlot(null);
      setSlotSearch("");
    }
  }, [isOpen, racketA, racketB]);

  useEffect(() => {
    if (!isOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (!(e.target instanceof Element) || !e.target.closest("[data-compare-dropdown]")) {
        setOpenSlot(null);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isOpen]);

  const sortedCatalog = useMemo(
    () => [...catalogRackets].sort((a, b) => a.name.localeCompare(b.name)),
    []
  );

  const filteredDropdownCatalog = useMemo(() => {
    const q = slotSearch.trim().toLowerCase();
    if (!q) return sortedCatalog;
    return sortedCatalog.filter(
      (r) => r.name.toLowerCase().includes(q) || r.brand.toLowerCase().includes(q)
    );
  }, [sortedCatalog, slotSearch]);

  if (!selectedA || !selectedB) return null;

  const t = translations[lang];

  const metrics = [
    { key: "power" as const, label: "Power", idTip: "Power smash", enTip: "Smash power" },
    { key: "control" as const, label: "Control", idTip: "Kontrol di net", enTip: "Net control" },
    { key: "handling" as const, label: "Handling", idTip: "Kelincahan ayunan", enTip: "Swing agility" },
    { key: "forgiveness" as const, label: "Forgiveness", idTip: "Luas sweet spot", enTip: "Sweet spot size" },
    { key: "comfort" as const, label: "Comfort", idTip: "Redam getaran siku", enTip: "Elbow comfort" },
  ];

  const getPlainSummary = () => {
    const verdicts: string[] = [];

    if (selectedA.power > selectedB.power + 5) {
      verdicts.push(
        lang === "id"
          ? `${selectedA.name} lebih bertenaga untuk smash (+${selectedA.power - selectedB.power} poin).`
          : `${selectedA.name} hits harder on smashes (+${selectedA.power - selectedB.power} pts).`
      );
    } else if (selectedB.power > selectedA.power + 5) {
      verdicts.push(
        lang === "id"
          ? `${selectedB.name} lebih bertenaga untuk pukulan menyerang (+${selectedB.power - selectedA.power} poin).`
          : `${selectedB.name} packs more power for attacking shots (+${selectedB.power - selectedA.power} pts).`
      );
    }

    if (selectedA.control > selectedB.control + 5) {
      verdicts.push(
        lang === "id"
          ? `${selectedA.name} lebih mudah diarahkan ke sudut lapangan (+${selectedA.control - selectedB.control} poin).`
          : `${selectedA.name} is easier to place accurately into corners (+${selectedA.control - selectedB.control} pts).`
      );
    } else if (selectedB.control > selectedA.control + 5) {
      verdicts.push(
        lang === "id"
          ? `${selectedB.name} lebih unggul dalam akurasi dan permainan bertahan (+${selectedB.control - selectedA.control} poin).`
          : `${selectedB.name} gives better directional accuracy on defense (+${selectedB.control - selectedA.control} pts).`
      );
    }

    if (selectedA.comfort > selectedB.comfort + 5) {
      verdicts.push(
        lang === "id"
          ? `${selectedA.name} terasa lebih empuk dan ramah di lengan/siku.`
          : `${selectedA.name} feels softer and gentler on the elbow.`
      );
    } else if (selectedB.comfort > selectedA.comfort + 5) {
      verdicts.push(
        lang === "id"
          ? `${selectedB.name} meredam getaran lebih baik agar siku tidak cepat pegal.`
          : `${selectedB.name} dampens vibration better to reduce arm fatigue.`
      );
    }

    if (verdicts.length === 0) {
      return lang === "id"
        ? "Skor keduanya hampir setara. Pilih berdasarkan bentuk kepala, brand favorit, atau selisih harga ritel."
        : "Both scores sit very close. Choose based on head shape, preferred brand, or retail price gap.";
    }

    return verdicts.join(" ");
  };

  const priceDiff = Math.abs(selectedA.price - selectedB.price);
  const cheaperName =
    selectedA.price < selectedB.price
      ? selectedA.name
      : selectedB.price < selectedA.price
      ? selectedB.name
      : null;

  const formatMatLabel = (mat?: string) => {
    if (mat === "premium_carbon") return "Carbon 15K–24K";
    if (mat === "fiberglass") return "Fiberglass";
    if (mat === "carbon") return "Carbon 3K–12K";
    return null;
  };

  const renderSlotDropdown = (
    slot: "A" | "B",
    current: CompareRacket,
    onSelect: (r: CompareRacket) => void
  ) => {
    const isSlotOpen = openSlot === slot;
    return (
      <div data-compare-dropdown className="relative">
        <label htmlFor={`compare-slot-${slot}`} className="block text-xs font-semibold text-muted mb-1">
          {slot === "A"
            ? lang === "id"
              ? "Pilihan A"
              : "Option A"
            : lang === "id"
            ? "Pilihan B"
            : "Option B"}
        </label>
        <button
          id={`compare-slot-${slot}`}
          type="button"
          aria-expanded={isSlotOpen}
          aria-haspopup="listbox"
          onClick={() => {
            if (isSlotOpen) {
              setOpenSlot(null);
            } else {
              setOpenSlot(slot);
              setSlotSearch("");
            }
          }}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown" || e.key === "ArrowUp") {
              e.preventDefault();
              setOpenSlot(slot);
              setSlotSearch("");
            }
          }}
          className={`w-full min-h-[44px] px-3 py-2 rounded-xl border text-left flex items-center justify-between gap-2 transition-colors cursor-pointer ${
            isSlotOpen
              ? "border-ink bg-ink text-paper"
              : "border-control-border bg-plate text-ink hover:border-ink"
          }`}
        >
          <div className="min-w-0 flex-1">
            <span className="block text-xs font-bold truncate">{current.name}</span>
            <span
              className={`block font-mono text-xs tabular-nums truncate ${
                isSlotOpen ? "text-paper opacity-80" : "text-muted"
              }`}
            >
              {current.brand} · {formatPrice(current.price, currency)}
            </span>
          </div>
          <ChevronDown
            aria-hidden="true"
            className={`w-4 h-4 shrink-0 transition-transform ${isSlotOpen ? "rotate-180" : ""}`}
          />
        </button>

        {isSlotOpen && (
          <div className="absolute left-0 right-0 top-full mt-1.5 rounded-xl bg-plate border border-rule shadow-popover z-40 overflow-hidden flex flex-col">
            {/* Search input inside dropdown */}
            <div className="p-2 border-b border-rule bg-paper-2">
              <div className="relative flex items-center rounded-lg border border-control-border bg-plate focus-within:border-ink focus-within:ring-2 focus-within:ring-rust focus-within:ring-offset-1 focus-within:ring-offset-plate">
                <Search aria-hidden="true" className="w-3.5 h-3.5 absolute left-2.5 text-muted pointer-events-none" />
                <input
                  ref={slotSearchInputRef}
                  type="text"
                  autoFocus
                  value={slotSearch}
                  onChange={(e) => setSlotSearch(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "ArrowDown") {
                      e.preventDefault();
                      focusFirstOrSelectedOption(slotListboxRef.current);
                    }
                  }}
                  aria-label={lang === "id" ? `Cari model untuk Pilihan ${slot}` : `Search model for Option ${slot}`}
                  placeholder={lang === "id" ? "Cari model atau brand..." : "Search model or brand..."}
                  className="w-full pl-8 pr-10 py-1.5 bg-transparent text-xs text-ink placeholder:text-muted focus:outline-none min-h-[44px] lg:min-h-[36px]"
                />
                {slotSearch && (
                  <button
                    type="button"
                    onClick={() => setSlotSearch("")}
                    aria-label={lang === "id" ? "Hapus pencarian" : "Clear search"}
                    className="absolute right-0 min-w-[44px] min-h-[44px] lg:min-w-[36px] lg:min-h-[36px] flex items-center justify-center text-muted hover:text-ink cursor-pointer"
                  >
                    <X aria-hidden="true" className="w-3 h-3" />
                  </button>
                )}
              </div>
            </div>

            {/* Scrollable Options */}
            <div
              ref={slotListboxRef}
              role="listbox"
              aria-label={lang === "id" ? `Daftar raket Pilihan ${slot}` : `Option ${slot} racket list`}
              onKeyDown={(e) =>
                handleListboxKeyDown(e, slotListboxRef.current, {
                  onArrowUpFromFirst: () => slotSearchInputRef.current?.focus(),
                })
              }
              data-lenis-prevent
              className="max-h-60 overflow-y-auto divide-y divide-rule"
            >
              {filteredDropdownCatalog.length === 0 ? (
                <div className="px-3.5 py-6 text-center text-xs text-muted">
                  {lang === "id" ? "Model tidak ditemukan. Coba kata kunci lain." : "No models found. Try another keyword."}
                </div>
              ) : (
                filteredDropdownCatalog.map((r) => {
                  const isActive = r.name === current.name;
                  return (
                    <button
                      key={r.name}
                      type="button"
                      role="option"
                      aria-selected={isActive}
                      onClick={() => {
                        onSelect(r);
                        setOpenSlot(null);
                      }}
                      className={`w-full px-3 py-2.5 text-left flex items-center justify-between gap-2 cursor-pointer transition-colors min-h-[44px] ${
                        isActive ? "bg-ink text-paper" : "text-ink hover:bg-paper-2"
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <span className="block text-xs font-semibold truncate">{r.name}</span>
                        <span
                          className={`block text-xs truncate ${
                            isActive ? "text-paper opacity-80" : "text-muted"
                          }`}
                        >
                          {r.brand} · {r.shape.charAt(0).toUpperCase() + r.shape.slice(1)}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span
                          className={`font-mono text-xs font-bold tabular-nums ${
                            isActive ? "text-paper" : "text-rust"
                          }`}
                        >
                          {formatPrice(r.price, currency)}
                        </span>
                        {isActive && <Check aria-hidden="true" className="w-3.5 h-3.5 shrink-0" />}
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        )}
      </div>
    );
  };

  const handleCopyCompareLink = async () => {
    const qs = buildCompareQueryString(selectedA.name, selectedB.name);
    const origin =
      typeof window !== "undefined" && window.location.origin
        ? window.location.origin
        : SITE_ORIGIN;
    const url = `${origin}/?${qs}`;

    if (typeof window !== "undefined") {
      window.history.replaceState(null, "", `${window.location.pathname}?${qs}`);
    }

    const ok = await copyTextToClipboard(url);
    if (!ok) {
      setCopyError(true);
      if (copiedTimerRef.current !== null) window.clearTimeout(copiedTimerRef.current);
      copiedTimerRef.current = window.setTimeout(() => setCopyError(false), 2500);
      return;
    }

    setCopyError(false);
    setCopiedLink(true);
    if (copiedTimerRef.current !== null) window.clearTimeout(copiedTimerRef.current);
    copiedTimerRef.current = window.setTimeout(() => setCopiedLink(false), 2000);
  };

  return (
    <ModalShell
      isOpen={isOpen}
      onClose={onClose}
      ariaLabel={t.compare.title}
      ariaLabelledBy="compare-modal-title"
      maxWidthClass="max-w-3xl"
      onEscape={() => {
        if (openSlot) {
          setOpenSlot(null);
          return true;
        }
        return false;
      }}
    >
            {/* Top Bar */}
            <div className="px-4 py-3.5 sm:px-6 border-b border-rule bg-paper-2/50 flex items-center justify-between gap-3">
              <h2 id="compare-modal-title" className="text-sm sm:text-base font-bold text-ink truncate">
                {t.compare.title}
              </h2>
              <div className="flex items-center gap-2 shrink-0">
                <span role="status" aria-live="polite" aria-atomic="true" className="sr-only">
                  {copiedLink
                    ? lang === "id"
                      ? "Tautan perbandingan tersalin"
                      : "Comparison link copied"
                    : copyError
                    ? lang === "id"
                      ? "Gagal menyalin tautan"
                      : "Failed to copy link"
                    : ""}
                </span>
                <button
                  type="button"
                  onClick={handleCopyCompareLink}
                  aria-label={
                    copiedLink
                      ? lang === "id"
                        ? "Tautan tersalin"
                        : "Link copied"
                      : copyError
                      ? lang === "id"
                        ? "Gagal menyalin tautan"
                        : "Failed to copy link"
                      : lang === "id"
                      ? "Salin tautan perbandingan"
                      : "Copy comparison link"
                  }
                  title={
                    copiedLink
                      ? lang === "id"
                        ? "Tersalin"
                        : "Copied"
                      : copyError
                      ? lang === "id"
                        ? "Gagal menyalin"
                        : "Copy failed"
                      : lang === "id"
                      ? "Salin Tautan"
                      : "Copy Link"
                  }
                  className={`min-w-[44px] min-h-[44px] min-[360px]:min-w-0 lg:min-h-[36px] px-2.5 min-[360px]:px-3 rounded-lg border text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                    copiedLink
                      ? "border-success-border bg-success-soft text-success"
                      : copyError
                      ? "border-danger-border bg-danger-soft text-danger"
                      : "border-control-border bg-plate/80 hover:bg-plate hover:border-ink text-ink"
                  }`}
                >
                  {copiedLink ? (
                    <Check aria-hidden="true" className="w-3.5 h-3.5 shrink-0" />
                  ) : (
                    <Link2 aria-hidden="true" className="w-3.5 h-3.5 shrink-0" />
                  )}
                  <span className="hidden min-[360px]:inline">
                    {copiedLink
                      ? lang === "id"
                        ? "Tersalin"
                        : "Copied"
                      : copyError
                      ? lang === "id"
                        ? "Gagal"
                        : "Failed"
                      : lang === "id"
                      ? "Salin Tautan"
                      : "Copy Link"}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="min-w-[44px] min-h-[44px] rounded-lg border border-control-border bg-plate/80 hover:bg-plate hover:border-ink text-ink flex items-center justify-center transition-colors cursor-pointer shrink-0"
                  aria-label={lang === "id" ? "Tutup perbandingan" : "Close comparison"}
                >
                  <X aria-hidden="true" className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div data-lenis-prevent className="overflow-y-auto flex-1 min-h-0 divide-y divide-rule bg-plate">
              {/* Custom Searchable Selector Bar for Racket A vs Racket B */}
              <div className="p-4 sm:px-6 bg-paper-2/60 grid grid-cols-1 md:grid-cols-11 gap-2.5 items-end">
                <div className="md:col-span-5">
                  {renderSlotDropdown("A", selectedA, (nextA) => {
                    if (nextA.name === selectedB.name) {
                      setSelectedB(selectedA);
                    }
                    setSelectedA(nextA);
                  })}
                </div>

                <div className="md:col-span-1 flex justify-center">
                  <button
                    type="button"
                    onClick={() => {
                      const tmp = selectedA;
                      setSelectedA(selectedB);
                      setSelectedB(tmp);
                      setOpenSlot(null);
                    }}
                    title={lang === "id" ? "Tukar posisi" : "Swap rackets"}
                    aria-label={lang === "id" ? "Tukar posisi" : "Swap rackets"}
                    className="w-full md:w-11 min-h-[44px] rounded-xl border border-control-border bg-plate hover:border-ink text-ink flex items-center justify-center gap-1.5 text-xs font-semibold transition-colors cursor-pointer"
                  >
                    <ArrowLeftRight aria-hidden="true" className="w-4 h-4" />
                    <span className="md:hidden">{lang === "id" ? "Tukar Posisi" : "Swap"}</span>
                  </button>
                </div>

                <div className="md:col-span-5">
                  {renderSlotDropdown("B", selectedB, (nextB) => {
                    if (nextB.name === selectedA.name) {
                      setSelectedA(selectedB);
                    }
                    setSelectedB(nextB);
                  })}
                </div>
              </div>

              {/* 2 Models Summary Header — stacks cleanly on small phones, side-by-side on tablet/desktop */}
              <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-rule">
                {[selectedA, selectedB].map((r, idx) => (
                  <div key={idx} className="p-4 sm:p-5 flex items-start gap-3.5">
                    <RacketImage
                      name={r.name}
                      shape={r.shape}
                      material={r.material}
                      size="md"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs text-muted mb-0.5 truncate">
                        {[
                          r.brand,
                          r.shape.charAt(0).toUpperCase() + r.shape.slice(1),
                          formatMatLabel(r.material),
                        ]
                          .filter(Boolean)
                          .join(" · ")}
                      </p>
                      <h3
                        title={r.name}
                        className="text-sm sm:text-base font-bold text-ink leading-snug min-h-[2.5rem] sm:min-h-[2.75rem]"
                      >
                        <Link
                          href={`/rackets/${slugifyRacketName(r.name)}`}
                          onClick={onClose}
                          className="inline-flex items-center min-h-[44px] -my-2 hover:text-rust transition-colors"
                        >
                          <span className="line-clamp-2">{r.name}</span>
                        </Link>
                      </h3>
                      <div className="font-mono text-sm sm:text-base font-bold tabular-nums text-ink mt-1">
                        {formatPrice(r.price, currency)}
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Metrics Comparison Rows */}
              <div className="p-4 sm:p-6 space-y-4">
                {metrics.map((m) => {
                  const valA = selectedA[m.key];
                  const valB = selectedB[m.key];
                  const aWins = valA > valB;
                  const bWins = valB > valA;
                  return (
                    <div key={m.key} className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs gap-2">
                        <span className={`font-mono font-bold tabular-nums shrink-0 inline-flex items-center gap-1.5 ${aWins ? "text-rust" : "text-ink"}`}>
                          <span>{valA}/100</span>
                          {aWins && <span aria-hidden="true" className="w-1.5 h-1.5 rounded-full bg-rust" />}
                        </span>
                        <span className="text-center truncate">
                          <strong className="font-bold text-ink">{m.label}</strong>
                          <span className="hidden sm:inline text-muted ml-1.5">
                            · {lang === "id" ? m.idTip : m.enTip}
                          </span>
                        </span>
                        <span className={`font-mono font-bold tabular-nums shrink-0 inline-flex items-center gap-1.5 ${bWins ? "text-rust" : "text-ink"}`}>
                          {bWins && <span aria-hidden="true" className="w-1.5 h-1.5 rounded-full bg-rust" />}
                          <span>{valB}/100</span>
                        </span>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div className="h-2 rounded-full bg-paper-3 flex justify-end overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all ${aWins ? "bg-rust" : "bg-ink/70"}`}
                            style={{ width: `${valA}%` }}
                          />
                        </div>
                        <div className="h-2 rounded-full bg-paper-3 overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all ${bWins ? "bg-rust" : "bg-ink/70"}`}
                            style={{ width: `${valB}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Plain-language Verdict & Price Diff */}
              <div className="p-4 sm:p-6 bg-paper-2/60 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-bold text-ink">{t.compare.aiVerdictTitle}</span>
                  {priceDiff > 0 && cheaperName && (
                    <span
                      title={`${cheaperName} ${lang === "id" ? "lebih hemat" : "saves"} ${formatPrice(priceDiff, currency)}`}
                      className="font-mono tabular-nums px-3 py-1 rounded-full bg-plate text-ink font-semibold max-w-full truncate"
                    >
                      {cheaperName} {lang === "id" ? "lebih hemat" : "saves"}{" "}
                      {formatPrice(priceDiff, currency)}
                    </span>
                  )}
                </div>
                <p className="text-xs sm:text-sm text-ink-2 max-w-[65ch] leading-relaxed border-l-2 border-rust pl-3">
                  {getPlainSummary()}
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2">
                  {[selectedA, selectedB].map((r, idx) => {
                    const safeUrl = getSafeExternalUrl(r.product_url);
                    if (!safeUrl) return null;
                    return (
                      <a
                        key={idx}
                        href={safeUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl border border-control-border bg-plate hover:border-ink shadow-sm text-ink text-xs font-semibold transition-colors min-h-[44px] truncate"
                      >
                        <span className="truncate">
                          {lang === "id" ? `Lihat Produk (${r.brand})` : `View Product (${r.brand})`}
                        </span>
                        <ExternalLink aria-hidden="true" className="w-3.5 h-3.5 shrink-0" />
                      </a>
                    );
                  })}
                </div>
              </div>
            </div>
    </ModalShell>
  );
}
