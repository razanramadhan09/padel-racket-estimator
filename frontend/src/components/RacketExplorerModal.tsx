"use client";

import React, { useState, useMemo, useEffect, useRef } from "react";
import Link from "next/link";
import {
  X,
  Search,
  SlidersHorizontal,
  ExternalLink,
  ArrowUpRight,
  Bookmark,
  Swords,
  ChevronDown,
  Check,
  RotateCcw,
} from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { MOTION_DURATION } from "@/lib/motion";
import { translations, Language, Currency, formatPrice } from "@/app/i18n";
import ModalShell from "@/components/ModalShell";
import EmptyState from "@/components/EmptyState";
import {
  focusFirstOrSelectedOption,
  handleListboxKeyDown,
} from "@/lib/listboxKeyboard";
import { formatMaterialLabel, getSafeExternalUrl, slugifyRacketName } from "@/lib/rackets";
import { useShortlist } from "@/lib/useShortlist";
import racketsData from "@/data/rackets.json";
import RacketImage from "@/components/RacketImage";

export interface RacketItem {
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
  match_reason?: string;
  brand_match?: boolean;
  shape_match?: boolean;
  specs_sim?: number;
  image_url?: string;
}

const allRackets = racketsData as RacketItem[];

interface RacketExplorerModalProps {
  isOpen: boolean;
  onClose: () => void;
  lang: Language;
  currency: Currency;
  onSelectRacketForTest: (racket: RacketItem) => void;
  onCompareRacket?: (racket: RacketItem) => void;
  initialBrand?: string;
  initialShape?: string;
}

type OpenDropdown = "brand" | "shape" | "material" | "budget" | "sort" | null;
type BudgetBand = "ALL" | "UNDER_120" | "UNDER_200" | "UNDER_300" | "OVER_300";

export default function RacketExplorerModal({
  isOpen,
  onClose,
  lang,
  currency,
  onSelectRacketForTest,
  onCompareRacket,
  initialBrand,
  initialShape,
}: RacketExplorerModalProps) {
  const [searchTerm, setSearchTerm] = useState<string>("");
  const [selectedBrand, setSelectedBrand] = useState<string>("ALL");
  const [selectedShape, setSelectedShape] = useState<string>("ALL");
  const [selectedMaterial, setSelectedMaterial] = useState<string>("ALL");
  const [selectedBudget, setSelectedBudget] = useState<BudgetBand>("ALL");
  const [onlySaved, setOnlySaved] = useState<boolean>(false);
  const [sortBy, setSortBy] = useState<string>("name");
  const [openDropdown, setOpenDropdown] = useState<OpenDropdown>(null);
  const [isFiltersExpanded, setIsFiltersExpanded] = useState<boolean>(false);
  const [page, setPage] = useState<number>(1);
  const itemsPerPage = 12;
  const activeListboxRef = useRef<HTMLDivElement | null>(null);
  const gridScrollRef = useRef<HTMLDivElement | null>(null);
  const prefersReducedMotion = useReducedMotion();
  const { count: savedCount, isSaved, toggle: toggleShortlist } = useShortlist();

  useEffect(() => {
    if (!openDropdown) return;
    const frame = window.requestAnimationFrame(() => {
      focusFirstOrSelectedOption(activeListboxRef.current);
    });
    return () => window.cancelAnimationFrame(frame);
  }, [openDropdown]);

  useEffect(() => {
    if (isOpen) {
      setSearchTerm("");
      setSelectedBrand(initialBrand || "ALL");
      setSelectedShape(initialShape || "ALL");
      setSelectedMaterial("ALL");
      setSelectedBudget("ALL");
      setOnlySaved(false);
      setSortBy("name");
      setOpenDropdown(null);
      setIsFiltersExpanded(false);
      setPage(1);
    }
  }, [isOpen, initialBrand, initialShape]);

  useEffect(() => {
    setPage(1);
  }, [searchTerm, selectedBrand, selectedShape, selectedMaterial, selectedBudget, onlySaved, sortBy]);

  useEffect(() => {
    if (!isOpen) return;
    gridScrollRef.current?.scrollTo({
      top: 0,
      behavior: prefersReducedMotion ? "auto" : "smooth",
    });
  }, [page, isOpen, prefersReducedMotion]);

  useEffect(() => {
    if (savedCount === 0 && onlySaved) {
      setOnlySaved(false);
    }
  }, [savedCount, onlySaved]);

  useEffect(() => {
    if (!isOpen) {
      setOpenDropdown(null);
      return;
    }
    const handleClickOutside = (e: MouseEvent) => {
      if (!(e.target instanceof Element) || !e.target.closest("[data-catalog-dropdown]")) {
        setOpenDropdown(null);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isOpen]);

  const t = translations[lang];
  const brandsList = useMemo(() => Array.from(new Set(allRackets.map((r) => r.brand))).sort(), []);
  const shapesList = ["diamond", "teardrop", "round", "hybrid"];
  const materialOptions = [
    { value: "ALL", label: lang === "id" ? "Semua Material" : "All Materials" },
    { value: "fiberglass", label: "Fiberglass" },
    { value: "carbon", label: "Carbon 3K-12K" },
    { value: "premium_carbon", label: "Carbon 15K-24K" },
  ];
  const budgetOptions: { value: BudgetBand; label: string }[] = [
    { value: "ALL", label: lang === "id" ? "Semua Harga" : "All Budgets" },
    { value: "UNDER_120", label: `<= ${formatPrice(120, currency)}` },
    { value: "UNDER_200", label: `<= ${formatPrice(200, currency)}` },
    { value: "UNDER_300", label: `<= ${formatPrice(300, currency)}` },
    { value: "OVER_300", label: `> ${formatPrice(300, currency)}` },
  ];

  const activeMaterialLabel =
    selectedMaterial === "ALL"
      ? "Material"
      : formatMaterialLabel(selectedMaterial, lang);
  const activeBudgetLabel =
    selectedBudget === "ALL"
      ? lang === "id"
        ? "Budget"
        : "Budget"
      : budgetOptions.find((b) => b.value === selectedBudget)?.label || "Budget";

  const sortOptions = [
    { value: "name", label: t.explorer.sortName },
    { value: "price_asc", label: t.explorer.sortPriceLow },
    { value: "price_desc", label: t.explorer.sortPriceHigh },
    { value: "power", label: t.explorer.sortPower },
    { value: "control", label: t.explorer.sortControl },
  ];

  const activeSortLabel = sortOptions.find((o) => o.value === sortBy)?.label || t.explorer.sortName;

  const activeFilterCount =
    (selectedBrand !== "ALL" ? 1 : 0) +
    (selectedShape !== "ALL" ? 1 : 0) +
    (selectedMaterial !== "ALL" ? 1 : 0) +
    (selectedBudget !== "ALL" ? 1 : 0) +
    (onlySaved ? 1 : 0) +
    (sortBy !== "name" ? 1 : 0);

  const hasActiveFilters = searchTerm.trim().length > 0 || activeFilterCount > 0;

  const resetFilters = () => {
    setSearchTerm("");
    setSelectedBrand("ALL");
    setSelectedShape("ALL");
    setSelectedMaterial("ALL");
    setSelectedBudget("ALL");
    setOnlySaved(false);
    setSortBy("name");
    setOpenDropdown(null);
    setPage(1);
  };

  const filteredRackets = useMemo(() => {
    const list = allRackets.filter((r) => {
      const matchSearch =
        r.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        r.brand.toLowerCase().includes(searchTerm.toLowerCase());
      const matchBrand = selectedBrand === "ALL" || r.brand.toLowerCase() === selectedBrand.toLowerCase();
      const matchShape = selectedShape === "ALL" || r.shape.toLowerCase() === selectedShape.toLowerCase();
      const matchMaterial =
        selectedMaterial === "ALL" || (r.material || "").toLowerCase() === selectedMaterial;
      const matchBudget =
        selectedBudget === "ALL" ||
        (selectedBudget === "UNDER_120" && r.price > 0 && r.price <= 120) ||
        (selectedBudget === "UNDER_200" && r.price > 0 && r.price <= 200) ||
        (selectedBudget === "UNDER_300" && r.price > 0 && r.price <= 300) ||
        (selectedBudget === "OVER_300" && r.price > 300);
      const matchSaved = !onlySaved || isSaved(r.name);
      return matchSearch && matchBrand && matchShape && matchMaterial && matchBudget && matchSaved;
    });

    if (sortBy === "name") list.sort((a, b) => a.name.localeCompare(b.name));
    else if (sortBy === "price_asc") list.sort((a, b) => a.price - b.price);
    else if (sortBy === "price_desc") list.sort((a, b) => b.price - a.price);
    else if (sortBy === "power") list.sort((a, b) => b.power - a.power);
    else if (sortBy === "control") list.sort((a, b) => b.control - a.control);
    return list;
  }, [searchTerm, selectedBrand, selectedShape, selectedMaterial, selectedBudget, onlySaved, isSaved, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filteredRackets.length / itemsPerPage));
  const safePage = Math.min(page, totalPages);
  const displayedRackets = filteredRackets.slice((safePage - 1) * itemsPerPage, safePage * itemsPerPage);
  const gridKey = `${safePage}-${selectedBrand}-${selectedShape}-${selectedMaterial}-${selectedBudget}-${onlySaved}-${sortBy}-${searchTerm}`;

  const handleTest = (racket: RacketItem) => {
    onSelectRacketForTest(racket);
    onClose();
  };

  const filterTriggerLayoutClass =
    "w-full min-h-[44px] px-3 py-2 rounded-xl border text-left flex items-center justify-between gap-1.5 text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer [@media(min-width:768px)_and_(min-height:521px)]:w-auto [@media(min-width:768px)_and_(min-height:521px)]:min-h-0 [@media(min-width:768px)_and_(min-height:521px)]:h-10 [@media(min-width:768px)_and_(min-height:521px)]:px-3.5 [@media(min-width:768px)_and_(min-height:521px)]:justify-start [@media(min-width:768px)_and_(min-height:521px)]:gap-2 [@media(min-width:768px)_and_(min-height:521px)]:text-sm";

  return (
    <ModalShell
      isOpen={isOpen}
      onClose={onClose}
      ariaLabel={t.explorer.title}
      ariaLabelledBy="racket-catalog-title"
      maxWidthClass="max-w-7xl"
      maxHeightClass="max-h-[90dvh]"
      onEscape={() => {
        if (openDropdown) {
          setOpenDropdown(null);
          return true;
        }
        return false;
      }}
    >
            {/* Top Header with Live Count Badge */}
            <div className="px-4 py-3 sm:px-6 sm:py-3.5 [@media(max-height:500px)]:py-1.5 border-b border-rule bg-paper-2/50 flex items-center justify-between gap-3 shrink-0">
              <div className="flex flex-wrap items-center gap-2 min-w-0">
                <h2 id="racket-catalog-title" className="text-sm sm:text-base font-bold text-ink">
                  {lang === "id" ? "Katalog Raket" : "Racket Catalog"}
                </h2>
                <span
                  role="status"
                  aria-live="polite"
                  aria-atomic="true"
                  className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-paper-3/70 text-xs font-semibold text-ink tabular-nums"
                >
                  {filteredRackets.length === allRackets.length
                    ? t.explorer.resultsCount(filteredRackets.length)
                    : lang === "id"
                    ? `${filteredRackets.length} dari ${allRackets.length} raket`
                    : `${filteredRackets.length} of ${allRackets.length} rackets`}
                </span>
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-rust hover:underline cursor-pointer min-h-[44px] lg:min-h-[36px] px-2"
                  >
                    <RotateCcw aria-hidden="true" className="w-3 h-3" />
                    <span>Reset</span>
                  </button>
                )}
              </div>
              <button
                type="button"
                onClick={onClose}
                className="min-w-[44px] min-h-[44px] rounded-lg border border-control-border bg-plate/80 hover:bg-plate hover:border-ink text-ink flex items-center justify-center transition-colors cursor-pointer shrink-0"
                aria-label={lang === "id" ? "Tutup katalog" : "Close catalog"}
              >
                <X aria-hidden="true" className="w-4 h-4" />
              </button>
            </div>

            {/* Responsive Filter Toolbar with Custom Dropdowns */}
            <div className="p-3 sm:px-6 sm:py-3.5 [@media(max-height:500px)]:py-2 border-b border-rule bg-plate flex flex-col items-stretch gap-2.5 shrink-0">
              {/* Row 1: Search Box + Mobile/Landscape Filter Toggle */}
              <div className="flex items-center gap-2 w-full min-w-0">
                <div className="relative flex items-center flex-1 min-w-0 rounded-xl border border-control-border bg-paper-2/40 focus-within:border-ink focus-within:bg-plate focus-within:ring-2 focus-within:ring-rust focus-within:ring-offset-1 focus-within:ring-offset-plate transition-colors">
                  <Search aria-hidden="true" className="w-4 h-4 absolute left-3 text-muted pointer-events-none" />
                  <input
                    type="text"
                    data-autofocus
                    value={searchTerm}
                    onChange={(e) => {
                      setSearchTerm(e.target.value);
                      setPage(1);
                    }}
                    aria-label={t.explorer.searchPlaceholder}
                    placeholder={t.explorer.searchPlaceholder}
                    className="w-full pl-9 pr-11 py-2 bg-transparent text-xs sm:text-sm font-medium text-ink placeholder:text-muted focus:outline-none min-h-[44px] lg:min-h-0 lg:h-10"
                  />
                  {searchTerm && (
                    <button
                      type="button"
                      onClick={() => setSearchTerm("")}
                      aria-label={lang === "id" ? "Hapus pencarian" : "Clear search"}
                      className="absolute right-0 min-w-[44px] min-h-[44px] lg:min-w-[40px] lg:min-h-0 lg:h-10 flex items-center justify-center text-muted hover:text-ink cursor-pointer"
                    >
                      <X aria-hidden="true" className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <button
                  type="button"
                  aria-expanded={isFiltersExpanded}
                  aria-controls="catalog-filter-controls"
                  onClick={() => {
                    setIsFiltersExpanded((prev) => !prev);
                    setOpenDropdown(null);
                  }}
                  className={`inline-flex [@media(min-width:768px)_and_(min-height:521px)]:hidden items-center justify-center gap-1.5 px-3 rounded-xl border text-xs font-semibold transition-colors cursor-pointer min-h-[44px] shrink-0 whitespace-nowrap ${
                    isFiltersExpanded || activeFilterCount > 0
                      ? "border-ink bg-ink text-paper"
                      : "border-control-border bg-paper-2/80 text-ink hover:bg-paper-2 hover:border-ink"
                  }`}
                >
                  <SlidersHorizontal aria-hidden="true" className="w-3.5 h-3.5 shrink-0" />
                  <span className="tabular-nums">
                    {activeFilterCount > 0
                      ? `Filter (${activeFilterCount})`
                      : "Filter"}
                  </span>
                </button>
              </div>

              {/* Active Filter Chips on Mobile when filter drawer is collapsed (1-tap removal) */}
              {!isFiltersExpanded && activeFilterCount > 0 && (
                <div className="flex [@media(min-width:768px)_and_(min-height:521px)]:hidden items-center gap-1.5 overflow-x-auto no-scrollbar -mx-1 px-1">
                  {selectedBrand !== "ALL" && (
                    <button
                      type="button"
                      onClick={() => setSelectedBrand("ALL")}
                      aria-label={lang === "id" ? `Hapus filter brand ${selectedBrand}` : `Remove ${selectedBrand} filter`}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-paper-2 border border-control-border text-2xs font-semibold text-ink shrink-0 cursor-pointer min-h-[36px]"
                    >
                      <span>{selectedBrand}</span>
                      <X aria-hidden="true" className="w-3 h-3 text-muted" />
                    </button>
                  )}
                  {selectedShape !== "ALL" && (
                    <button
                      type="button"
                      onClick={() => setSelectedShape("ALL")}
                      aria-label={lang === "id" ? `Hapus filter bentuk ${selectedShape}` : `Remove ${selectedShape} filter`}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-paper-2 border border-control-border text-2xs font-semibold text-ink capitalize shrink-0 cursor-pointer min-h-[36px]"
                    >
                      <span>{selectedShape}</span>
                      <X aria-hidden="true" className="w-3 h-3 text-muted" />
                    </button>
                  )}
                  {selectedMaterial !== "ALL" && (
                    <button
                      type="button"
                      onClick={() => setSelectedMaterial("ALL")}
                      aria-label={lang === "id" ? `Hapus filter material ${activeMaterialLabel}` : `Remove ${activeMaterialLabel} filter`}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-paper-2 border border-control-border text-2xs font-semibold text-ink shrink-0 cursor-pointer min-h-[36px]"
                    >
                      <span>{activeMaterialLabel}</span>
                      <X aria-hidden="true" className="w-3 h-3 text-muted" />
                    </button>
                  )}
                  {selectedBudget !== "ALL" && (
                    <button
                      type="button"
                      onClick={() => setSelectedBudget("ALL")}
                      aria-label={lang === "id" ? `Hapus filter budget ${activeBudgetLabel}` : `Remove ${activeBudgetLabel} filter`}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-paper-2 border border-control-border text-2xs font-semibold text-ink tabular-nums shrink-0 cursor-pointer min-h-[36px]"
                    >
                      <span>{activeBudgetLabel}</span>
                      <X aria-hidden="true" className="w-3 h-3 text-muted" />
                    </button>
                  )}
                  {onlySaved && (
                    <button
                      type="button"
                      onClick={() => setOnlySaved(false)}
                      aria-label={lang === "id" ? "Tampilkan semua raket" : "Show all rackets"}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-paper-2 border border-control-border text-2xs font-semibold text-ink shrink-0 cursor-pointer min-h-[36px]"
                    >
                      <span>{lang === "id" ? "Tersimpan" : "Saved"}</span>
                      <X aria-hidden="true" className="w-3 h-3 text-muted" />
                    </button>
                  )}
                  {sortBy !== "name" && (
                    <button
                      type="button"
                      onClick={() => setSortBy("name")}
                      aria-label={lang === "id" ? "Reset urutan" : "Reset sort"}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-paper-2 border border-control-border text-2xs font-semibold text-ink shrink-0 cursor-pointer min-h-[36px]"
                    >
                      <span>{activeSortLabel}</span>
                      <X aria-hidden="true" className="w-3 h-3 text-muted" />
                    </button>
                  )}
                </div>
              )}

              {/* Row 2: Single-Row Flex Filter Toolbar on Desktop (lg+), Wrapping Flex on Tablet (md), 2-Col Grid on Mobile */}
              <div
                id="catalog-filter-controls"
                className={
                  isFiltersExpanded
                    ? "grid grid-cols-2 sm:grid-cols-3 [@media(min-width:768px)_and_(min-height:521px)]:flex [@media(min-width:768px)_and_(min-height:521px)]:flex-wrap lg:flex-nowrap [@media(min-width:768px)_and_(min-height:521px)]:items-center [@media(min-width:768px)_and_(min-height:521px)]:justify-between [@media(min-width:768px)_and_(min-height:521px)]:gap-x-3 [@media(min-width:768px)_and_(min-height:521px)]:gap-y-2 lg:gap-4 gap-2 w-full"
                    : "hidden [@media(min-width:768px)_and_(min-height:521px)]:flex [@media(min-width:768px)_and_(min-height:521px)]:flex-wrap lg:flex-nowrap [@media(min-width:768px)_and_(min-height:521px)]:items-center [@media(min-width:768px)_and_(min-height:521px)]:justify-between [@media(min-width:768px)_and_(min-height:521px)]:gap-x-3 [@media(min-width:768px)_and_(min-height:521px)]:gap-y-2 lg:gap-4 w-full"
                }
              >
                {/* Left Group: Filter Controls (Brand, Shape, Material, Budget, Saved) */}
                <div className="contents [@media(min-width:768px)_and_(min-height:521px)]:flex [@media(min-width:768px)_and_(min-height:521px)]:flex-wrap lg:flex-nowrap [@media(min-width:768px)_and_(min-height:521px)]:items-center [@media(min-width:768px)_and_(min-height:521px)]:gap-2 lg:gap-2.5 [@media(min-width:768px)_and_(min-height:521px)]:min-w-0">
                  {/* Brand */}
                  <div data-catalog-dropdown className="relative">
                    <button
                      type="button"
                      aria-expanded={openDropdown === "brand"}
                      aria-haspopup="listbox"
                      onClick={() => setOpenDropdown(openDropdown === "brand" ? null : "brand")}
                      onKeyDown={(e) => {
                        if (e.key === "ArrowDown" || e.key === "ArrowUp") {
                          e.preventDefault();
                          setOpenDropdown("brand");
                        }
                      }}
                      className={`${filterTriggerLayoutClass} ${
                        openDropdown === "brand" || selectedBrand !== "ALL"
                          ? "border-ink bg-ink text-paper"
                          : "border-control-border bg-paper-2/80 text-ink hover:bg-paper-2 hover:border-ink"
                      }`}
                    >
                      <span className="truncate md:max-w-[140px]">
                        {selectedBrand === "ALL" ? "Brand" : selectedBrand}
                      </span>
                      <ChevronDown
                        aria-hidden="true"
                        className={`w-3.5 h-3.5 shrink-0 transition-transform ${
                          openDropdown === "brand" ? "rotate-180" : ""
                        }`}
                      />
                    </button>

                    {openDropdown === "brand" && (
                      <div
                        ref={activeListboxRef}
                        role="listbox"
                        aria-label={t.explorer.allBrands}
                        onKeyDown={(e) => handleListboxKeyDown(e, activeListboxRef.current)}
                        data-lenis-prevent
                        className="absolute left-0 top-full mt-1.5 w-52 sm:w-56 max-w-[calc(100vw-2rem)] rounded-xl bg-plate border border-rule shadow-popover z-40 max-h-64 overflow-y-auto divide-y divide-rule/50"
                      >
                        <button
                          type="button"
                          role="option"
                          aria-selected={selectedBrand === "ALL"}
                          onClick={() => {
                            setSelectedBrand("ALL");
                            setOpenDropdown(null);
                          }}
                          className={`w-full px-3.5 py-2.5 text-left text-xs flex items-center justify-between cursor-pointer min-h-[44px] ${
                            selectedBrand === "ALL"
                              ? "bg-ink text-paper font-bold"
                              : "text-ink hover:bg-paper-2"
                          }`}
                        >
                          <span>{t.explorer.allBrands}</span>
                          {selectedBrand === "ALL" && <Check aria-hidden="true" className="w-3.5 h-3.5 shrink-0" />}
                        </button>
                        {brandsList.map((b) => (
                          <button
                            key={b}
                            type="button"
                            role="option"
                            aria-selected={selectedBrand === b}
                            onClick={() => {
                              setSelectedBrand(b);
                              setOpenDropdown(null);
                            }}
                            className={`w-full px-3.5 py-2.5 text-left text-xs flex items-center justify-between cursor-pointer min-h-[44px] ${
                              selectedBrand === b
                                ? "bg-ink text-paper font-bold"
                                : "text-ink hover:bg-paper-2"
                            }`}
                          >
                            <span className="truncate">{b}</span>
                            {selectedBrand === b && <Check aria-hidden="true" className="w-3.5 h-3.5 shrink-0" />}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Shape */}
                  <div data-catalog-dropdown className="relative">
                    <button
                      type="button"
                      aria-expanded={openDropdown === "shape"}
                      aria-haspopup="listbox"
                      onClick={() => setOpenDropdown(openDropdown === "shape" ? null : "shape")}
                      onKeyDown={(e) => {
                        if (e.key === "ArrowDown" || e.key === "ArrowUp") {
                          e.preventDefault();
                          setOpenDropdown("shape");
                        }
                      }}
                      className={`${filterTriggerLayoutClass} ${
                        openDropdown === "shape" || selectedShape !== "ALL"
                          ? "border-ink bg-ink text-paper"
                          : "border-control-border bg-paper-2/80 text-ink hover:bg-paper-2 hover:border-ink"
                      }`}
                    >
                      <span className="truncate capitalize md:max-w-[120px]">
                        {selectedShape === "ALL"
                          ? lang === "id"
                            ? "Bentuk"
                            : "Shape"
                          : selectedShape}
                      </span>
                      <ChevronDown
                        aria-hidden="true"
                        className={`w-3.5 h-3.5 shrink-0 transition-transform ${
                          openDropdown === "shape" ? "rotate-180" : ""
                        }`}
                      />
                    </button>

                    {openDropdown === "shape" && (
                      <div
                        ref={activeListboxRef}
                        role="listbox"
                        aria-label={t.explorer.allShapes}
                        onKeyDown={(e) => handleListboxKeyDown(e, activeListboxRef.current)}
                        data-lenis-prevent
                        className="absolute right-0 sm:left-0 sm:right-auto top-full mt-1.5 w-44 max-w-[calc(100vw-2rem)] rounded-xl bg-plate border border-rule shadow-popover z-40 overflow-hidden divide-y divide-rule/50"
                      >
                        <button
                          type="button"
                          role="option"
                          aria-selected={selectedShape === "ALL"}
                          onClick={() => {
                            setSelectedShape("ALL");
                            setOpenDropdown(null);
                          }}
                          className={`w-full px-3.5 py-2.5 text-left text-xs flex items-center justify-between cursor-pointer min-h-[44px] ${
                            selectedShape === "ALL"
                              ? "bg-ink text-paper font-bold"
                              : "text-ink hover:bg-paper-2"
                          }`}
                        >
                          <span>{t.explorer.allShapes}</span>
                          {selectedShape === "ALL" && <Check aria-hidden="true" className="w-3.5 h-3.5 shrink-0" />}
                        </button>
                        {shapesList.map((s) => (
                          <button
                            key={s}
                            type="button"
                            role="option"
                            aria-selected={selectedShape === s}
                            onClick={() => {
                              setSelectedShape(s);
                              setOpenDropdown(null);
                            }}
                            className={`w-full px-3.5 py-2.5 text-left text-xs flex items-center justify-between capitalize cursor-pointer min-h-[44px] ${
                              selectedShape === s
                                ? "bg-ink text-paper font-bold"
                                : "text-ink hover:bg-paper-2"
                            }`}
                          >
                            <span>{s}</span>
                            {selectedShape === s && <Check aria-hidden="true" className="w-3.5 h-3.5 shrink-0" />}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Material */}
                  <div data-catalog-dropdown className="relative">
                    <button
                      type="button"
                      aria-expanded={openDropdown === "material"}
                      aria-haspopup="listbox"
                      onClick={() => setOpenDropdown(openDropdown === "material" ? null : "material")}
                      onKeyDown={(e) => {
                        if (e.key === "ArrowDown" || e.key === "ArrowUp") {
                          e.preventDefault();
                          setOpenDropdown("material");
                        }
                      }}
                      className={`${filterTriggerLayoutClass} ${
                        openDropdown === "material" || selectedMaterial !== "ALL"
                          ? "border-ink bg-ink text-paper"
                          : "border-control-border bg-paper-2/80 text-ink hover:bg-paper-2 hover:border-ink"
                      }`}
                    >
                      <span className="truncate md:max-w-[140px]">{activeMaterialLabel}</span>
                      <ChevronDown
                        aria-hidden="true"
                        className={`w-3.5 h-3.5 shrink-0 transition-transform ${
                          openDropdown === "material" ? "rotate-180" : ""
                        }`}
                      />
                    </button>

                    {openDropdown === "material" && (
                      <div
                        ref={activeListboxRef}
                        role="listbox"
                        aria-label={lang === "id" ? "Filter material" : "Filter material"}
                        onKeyDown={(e) => handleListboxKeyDown(e, activeListboxRef.current)}
                        data-lenis-prevent
                        className="absolute left-0 top-full mt-1.5 w-48 max-w-[calc(100vw-2rem)] rounded-xl bg-plate border border-rule shadow-popover z-40 overflow-hidden divide-y divide-rule/50"
                      >
                        {materialOptions.map((opt) => (
                          <button
                            key={opt.value}
                            type="button"
                            role="option"
                            aria-selected={selectedMaterial === opt.value}
                            onClick={() => {
                              setSelectedMaterial(opt.value);
                              setOpenDropdown(null);
                            }}
                            className={`w-full px-3.5 py-2.5 text-left text-xs flex items-center justify-between cursor-pointer min-h-[44px] ${
                              selectedMaterial === opt.value
                                ? "bg-ink text-paper font-bold"
                                : "text-ink hover:bg-paper-2"
                            }`}
                          >
                            <span className="truncate">{opt.label}</span>
                            {selectedMaterial === opt.value && <Check aria-hidden="true" className="w-3.5 h-3.5 shrink-0" />}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Budget */}
                  <div data-catalog-dropdown className="relative">
                    <button
                      type="button"
                      aria-expanded={openDropdown === "budget"}
                      aria-haspopup="listbox"
                      onClick={() => setOpenDropdown(openDropdown === "budget" ? null : "budget")}
                      onKeyDown={(e) => {
                        if (e.key === "ArrowDown" || e.key === "ArrowUp") {
                          e.preventDefault();
                          setOpenDropdown("budget");
                        }
                      }}
                      className={`${filterTriggerLayoutClass} ${
                        openDropdown === "budget" || selectedBudget !== "ALL"
                          ? "border-ink bg-ink text-paper"
                          : "border-control-border bg-paper-2/80 text-ink hover:bg-paper-2 hover:border-ink"
                      }`}
                    >
                      <span className="truncate md:max-w-[140px]">{activeBudgetLabel}</span>
                      <ChevronDown
                        aria-hidden="true"
                        className={`w-3.5 h-3.5 shrink-0 transition-transform ${
                          openDropdown === "budget" ? "rotate-180" : ""
                        }`}
                      />
                    </button>

                    {openDropdown === "budget" && (
                      <div
                        ref={activeListboxRef}
                        role="listbox"
                        aria-label={lang === "id" ? "Filter budget" : "Filter budget"}
                        onKeyDown={(e) => handleListboxKeyDown(e, activeListboxRef.current)}
                        data-lenis-prevent
                        className="absolute right-0 sm:left-0 sm:right-auto top-full mt-1.5 w-48 max-w-[calc(100vw-2rem)] rounded-xl bg-plate border border-rule shadow-popover z-40 overflow-hidden divide-y divide-rule/50"
                      >
                        {budgetOptions.map((opt) => (
                          <button
                            key={opt.value}
                            type="button"
                            role="option"
                            aria-selected={selectedBudget === opt.value}
                            onClick={() => {
                              setSelectedBudget(opt.value);
                              setOpenDropdown(null);
                            }}
                            className={`w-full px-3.5 py-2.5 text-left text-xs flex items-center justify-between cursor-pointer min-h-[44px] ${
                              selectedBudget === opt.value
                                ? "bg-ink text-paper font-bold"
                                : "text-ink hover:bg-paper-2"
                            }`}
                          >
                            <span className="truncate tabular-nums">{opt.label}</span>
                            {selectedBudget === opt.value && <Check aria-hidden="true" className="w-3.5 h-3.5 shrink-0" />}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Saved Toggle */}
                  {savedCount > 0 && (
                    <button
                      type="button"
                      aria-pressed={onlySaved}
                      onClick={() => {
                        setOnlySaved((prev) => !prev);
                        setOpenDropdown(null);
                      }}
                      className={`w-full md:w-auto min-h-[44px] [@media(min-width:768px)_and_(min-height:521px)]:min-h-0 [@media(min-width:768px)_and_(min-height:521px)]:h-10 px-3 md:px-3.5 py-2 rounded-xl border text-xs md:text-sm font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer ${
                        onlySaved
                          ? "border-ink bg-ink text-paper"
                          : "border-control-border bg-paper-2/80 text-ink hover:bg-paper-2 hover:border-ink"
                      }`}
                    >
                      <Bookmark aria-hidden="true" className={`w-3.5 h-3.5 shrink-0 ${onlySaved ? "fill-current" : ""}`} />
                      <span>{lang === "id" ? "Tersimpan" : "Saved"}</span>
                      <span className="font-mono tabular-nums">{savedCount}</span>
                    </button>
                  )}
                </div>

                {/* Right Group: Sort Control (visually separated on desktop via ml-auto) */}
                <div
                  data-catalog-dropdown
                  className={`relative [@media(min-width:768px)_and_(min-height:521px)]:w-auto [@media(min-width:768px)_and_(min-height:521px)]:ml-auto shrink-0 ${savedCount === 0 ? "col-span-2 sm:col-span-1" : ""}`}
                >
                  <button
                    type="button"
                    aria-expanded={openDropdown === "sort"}
                    aria-haspopup="listbox"
                    onClick={() => setOpenDropdown(openDropdown === "sort" ? null : "sort")}
                    onKeyDown={(e) => {
                      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
                        e.preventDefault();
                        setOpenDropdown("sort");
                      }
                    }}
                    className={`${filterTriggerLayoutClass} ${
                      openDropdown === "sort" || sortBy !== "name"
                        ? "border-ink bg-ink text-paper"
                        : "border-control-border bg-paper-2/80 text-ink hover:bg-paper-2 hover:border-ink"
                    }`}
                  >
                    <span className="inline-flex items-center gap-1.5 min-w-0">
                      <SlidersHorizontal aria-hidden="true" className="w-3.5 h-3.5 shrink-0 hidden sm:block" />
                      <span className="truncate md:max-w-[180px]">
                        {sortBy === "name"
                          ? lang === "id"
                            ? "Urutkan"
                            : "Sort"
                          : activeSortLabel}
                      </span>
                    </span>
                    <ChevronDown
                      aria-hidden="true"
                      className={`w-3.5 h-3.5 shrink-0 transition-transform ${
                        openDropdown === "sort" ? "rotate-180" : ""
                      }`}
                    />
                  </button>

                  {openDropdown === "sort" && (
                    <div
                      ref={activeListboxRef}
                      role="listbox"
                      aria-label={lang === "id" ? "Urutkan katalog" : "Sort catalog"}
                      onKeyDown={(e) => handleListboxKeyDown(e, activeListboxRef.current)}
                      data-lenis-prevent
                      className="absolute right-0 top-full mt-1.5 w-48 sm:w-52 rounded-xl bg-plate border border-rule shadow-popover z-40 overflow-hidden divide-y divide-rule/50"
                    >
                      {sortOptions.map((opt) => (
                        <button
                          key={opt.value}
                          type="button"
                          role="option"
                          aria-selected={sortBy === opt.value}
                          onClick={() => {
                            setSortBy(opt.value);
                            setOpenDropdown(null);
                          }}
                          className={`w-full px-3.5 py-2.5 text-left text-xs flex items-center justify-between cursor-pointer min-h-[44px] ${
                            sortBy === opt.value
                              ? "bg-ink text-paper font-bold"
                              : "text-ink hover:bg-paper-2"
                          }`}
                        >
                          <span className="truncate">{opt.label}</span>
                          {sortBy === opt.value && <Check aria-hidden="true" className="w-3.5 h-3.5 shrink-0" />}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Animated Showcase Grid */}
            <div ref={gridScrollRef} data-lenis-prevent className="flex-1 min-h-0 overflow-y-auto p-3.5 sm:p-6 bg-paper">
              {displayedRackets.length === 0 ? (
                <div className="rounded-2xl border border-rule overflow-hidden">
                  <EmptyState
                    icon={<Search className="w-5 h-5" />}
                    title={lang === "id" ? "Tidak ada raket yang cocok" : "No matching rackets"}
                    description={t.explorer.noResults}
                    actionLabel={
                      hasActiveFilters
                        ? lang === "id"
                          ? "Reset Filter"
                          : "Reset Filters"
                        : undefined
                    }
                    onAction={hasActiveFilters ? resetFilters : undefined}
                    actionVariant="secondary"
                  />
                </div>
              ) : (
                <motion.div
                  key={gridKey}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: prefersReducedMotion ? 0 : MOTION_DURATION.fast }}
                  className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4"
                >
                  {displayedRackets.map((racket) => (
                    <article
                      key={racket.name}
                      className="group relative rounded-2xl border border-rule bg-plate overflow-hidden flex flex-col justify-between transition-[border-color,box-shadow] duration-200 hover:border-ink/60 hover:shadow-card-hover"
                    >
                      <div>
                        {/* Studio Product Showcase Stage */}
                        <div className="relative h-40 sm:h-44 px-4 pt-4 pb-3 flex items-center justify-center bg-paper-2/45 border-b border-rule/60 overflow-hidden">
                          {/* Top Meta Bar: Brand/Shape left + Year & Bookmark right */}
                          <div className="absolute top-2.5 inset-x-3 z-10 flex items-center justify-between gap-2">
                            <span
                              title={`${racket.brand} · ${racket.shape.charAt(0).toUpperCase() + racket.shape.slice(1)}`}
                              className="min-w-0 truncate type-eyebrow text-muted"
                            >
                              {racket.brand} · {racket.shape}
                            </span>

                            <div className="flex items-center gap-1.5 shrink-0">
                              {racket.year && (
                                <span className="font-mono text-2xs font-semibold text-muted tabular-nums">
                                  {racket.year}
                                </span>
                              )}
                              <button
                                type="button"
                                aria-pressed={isSaved(racket.name)}
                                onClick={() => toggleShortlist(racket.name)}
                                title={
                                  isSaved(racket.name)
                                    ? lang === "id"
                                      ? "Hapus dari tersimpan"
                                      : "Remove from saved"
                                    : lang === "id"
                                    ? "Simpan raket"
                                    : "Save racket"
                                }
                                aria-label={
                                  isSaved(racket.name)
                                    ? lang === "id"
                                      ? `Hapus ${racket.name} dari tersimpan`
                                      : `Remove ${racket.name} from saved`
                                    : lang === "id"
                                    ? `Simpan ${racket.name}`
                                    : `Save ${racket.name}`
                                }
                                className={`min-w-[44px] min-h-[44px] lg:min-w-[36px] lg:min-h-[36px] rounded-full border flex items-center justify-center transition-colors cursor-pointer ${
                                  isSaved(racket.name)
                                    ? "border-ink bg-ink text-paper"
                                    : "border-control-border bg-plate/90 text-ink hover:border-ink"
                                }`}
                              >
                                <Bookmark
                                  aria-hidden="true"
                                  className={`w-3.5 h-3.5 ${isSaved(racket.name) ? "fill-current" : ""}`}
                                />
                              </button>
                            </div>
                          </div>

                          {/* Racket Photo with Hover Lift & Subtle Tilt */}
                          <div className="relative z-10">
                            <RacketImage
                              name={racket.name}
                              shape={racket.shape}
                              material={racket.material}
                              size="showcase"
                            />
                          </div>
                        </div>

                        {/* Card Details */}
                        <div className="p-4">
                          <div className="flex items-start justify-between gap-2 mb-3">
                            <h3 title={racket.name} className="text-sm sm:text-base font-bold tracking-tight text-ink leading-snug min-h-[2.6rem] min-w-0">
                              <Link
                                href={`/rackets/${slugifyRacketName(racket.name)}`}
                                onClick={onClose}
                                className="inline-flex items-center min-h-[44px] -my-2 hover:text-rust transition-colors"
                              >
                                <span className="line-clamp-2">{racket.name}</span>
                              </Link>
                            </h3>
                            <span className="font-mono text-sm font-semibold tabular-nums text-ink shrink-0">
                              {racket.price > 0 ? formatPrice(racket.price, currency) : "N/A"}
                            </span>
                          </div>

                          {/* Visual Mini Performance Bars */}
                          <div className="space-y-1.5">
                            {[
                              { k: "Power", v: racket.power },
                              { k: "Control", v: racket.control },
                              { k: "Handling", v: racket.handling },
                              { k: "Forgiveness", v: racket.forgiveness },
                              { k: "Comfort", v: racket.comfort },
                            ].map((s) => (
                              <div key={s.k} className="grid grid-cols-12 items-center gap-2 text-2xs">
                                <span className="col-span-4 text-muted truncate">{s.k}</span>
                                <div className="col-span-6 h-1.5 rounded-full bg-paper-2 overflow-hidden">
                                  <div
                                    style={{ width: `${Math.min(100, s.v)}%` }}
                                    className={`h-full rounded-full transition-colors duration-150 ${
                                      s.v >= 80
                                        ? "bg-rust"
                                        : "bg-ink/75 group-hover:bg-ink"
                                    }`}
                                  />
                                </div>
                                <span className="col-span-2 text-right font-mono font-semibold tabular-nums text-ink">
                                  {s.v}
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>

                      {/* Card Footer Actions */}
                      <div className="px-4 pb-4 pt-1 flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleTest(racket)}
                          className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-ink text-paper hover:bg-rust hover:text-rust-ink text-xs font-semibold transition-colors cursor-pointer min-h-[44px]"
                        >
                          <span className="truncate">{t.explorer.testInAi}</span>
                          <ArrowUpRight aria-hidden="true" className="w-3.5 h-3.5 shrink-0" />
                        </button>

                        {onCompareRacket && (
                          <button
                            type="button"
                            onClick={() => {
                              onClose();
                              onCompareRacket(racket);
                            }}
                            className="inline-flex items-center justify-center gap-1 py-2 px-2.5 rounded-xl border border-control-border bg-paper-2/75 hover:border-ink hover:bg-paper-3/80 text-xs font-semibold text-ink transition-colors cursor-pointer min-w-[44px] min-h-[44px]"
                            title={t.results.compareBtn}
                            aria-label={
                              lang === "id"
                                ? `Bandingkan ${racket.name}`
                                : `Compare ${racket.name}`
                            }
                          >
                            <Swords aria-hidden="true" className="w-3.5 h-3.5 shrink-0" />
                            <span className="text-2xs font-bold sm:hidden">VS</span>
                          </button>
                        )}

                        {(() => {
                          const safeUrl = getSafeExternalUrl(racket.product_url);
                          if (!safeUrl) return null;
                          return (
                            <a
                              href={safeUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center justify-center gap-1 py-2 px-2.5 rounded-xl border border-control-border bg-paper-2/75 hover:border-ink hover:bg-paper-3/80 text-xs font-medium text-ink transition-colors min-w-[44px] min-h-[44px]"
                              title={t.results.viewProduct}
                              aria-label={
                                lang === "id"
                                  ? `Lihat ${racket.name}`
                                  : `View ${racket.name}`
                              }
                            >
                              <ExternalLink aria-hidden="true" className="w-3.5 h-3.5" />
                            </a>
                          );
                        })()}
                      </div>
                    </article>
                  ))}
                </motion.div>
              )}
            </div>

            {/* Clean Pagination Footer */}
            {totalPages > 1 && (
              <div className="px-4 py-3 sm:px-6 sm:py-3.5 [@media(max-height:500px)]:py-1.5 border-t border-rule bg-paper-2/50 flex items-center justify-center sm:justify-end gap-2 text-xs shrink-0">
                <button
                  type="button"
                  disabled={safePage === 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="px-3.5 py-2 rounded-xl border border-control-border bg-plate hover:border-ink text-ink disabled:bg-paper-2 disabled:text-muted disabled:border-rule cursor-pointer disabled:cursor-not-allowed disabled:hover:border-rule transition-colors font-semibold min-h-[44px]"
                >
                  {lang === "id" ? "Sebelumnya" : "Prev"}
                </button>
                <span className="font-mono tabular-nums px-2 font-semibold text-ink">
                  {safePage} / {totalPages}
                </span>
                <button
                  type="button"
                  disabled={safePage === totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="px-3.5 py-2 rounded-xl border border-control-border bg-plate hover:border-ink text-ink disabled:bg-paper-2 disabled:text-muted disabled:border-rule cursor-pointer disabled:cursor-not-allowed disabled:hover:border-rule transition-colors font-semibold min-h-[44px]"
                >
                  {lang === "id" ? "Berikutnya" : "Next"}
                </button>
              </div>
            )}
    </ModalShell>
  );
}
