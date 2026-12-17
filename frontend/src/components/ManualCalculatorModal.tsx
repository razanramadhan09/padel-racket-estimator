"use client";

import React, { useState, useEffect, useMemo, useRef } from "react";
import {
  X,
  RotateCcw,
  ChevronDown,
  AlertTriangle,
  ArrowRight,
  Check,
  Search,
} from "lucide-react";
import { translations, Language, Currency, formatPrice } from "@/app/i18n";
import ModalShell from "@/components/ModalShell";
import RacketShapeVisualizer from "@/components/RacketShapeVisualizer";
import PlayerArchetypeBadge from "@/components/PlayerArchetypeBadge";
import {
  focusFirstOrSelectedOption,
  handleListboxKeyDown,
} from "@/lib/listboxKeyboard";

export type PlaystylePreset = "beginner" | "allround" | "control" | "power";

const BUDGET_CHIPS = [
  { eur: 0, idLabel: "Semua Harga", enLabel: "Any Budget" },
  { eur: 120, idLabel: "≤ Rp 2 Juta", enLabel: "≤ €120" },
  { eur: 210, idLabel: "≤ Rp 3,6 Juta", enLabel: "≤ €210" },
  { eur: 290, idLabel: "≤ Rp 5 Juta", enLabel: "≤ €290" },
];

interface ManualCalculatorModalProps {
  isOpen: boolean;
  onClose: () => void;
  lang: Language;
  currency: Currency;
  brands: string[];
  brand: string;
  setBrand: (v: string) => void;
  shape: string;
  setShape: (v: string) => void;
  material: "auto" | "fiberglass" | "carbon" | "premium_carbon";
  setMaterial: (v: "auto" | "fiberglass" | "carbon" | "premium_carbon") => void;
  releaseYear: number;
  setReleaseYear: (v: number) => void;
  power: number;
  setPower: (v: number) => void;
  control: number;
  setControl: (v: number) => void;
  handling: number;
  setHandling: (v: number) => void;
  forgiveness: number;
  setForgiveness: (v: number) => void;
  comfort: number;
  setComfort: (v: number) => void;
  maxBudget: number | null;
  setMaxBudget: (v: number | null) => void;
  selectedPreset: PlaystylePreset | null;
  setSelectedPreset: (v: PlaystylePreset | null) => void;
  onSelectPreset: (preset: PlaystylePreset) => void;
  onReset: () => void;
  onSubmit: (e: React.FormEvent) => Promise<void> | void;
  loading: boolean;
}

export default function ManualCalculatorModal({
  isOpen,
  onClose,
  lang,
  currency,
  brands,
  brand,
  setBrand,
  shape,
  setShape,
  material,
  setMaterial,
  releaseYear,
  setReleaseYear,
  power,
  setPower,
  control,
  setControl,
  handling,
  setHandling,
  forgiveness,
  setForgiveness,
  comfort,
  setComfort,
  maxBudget,
  setMaxBudget,
  selectedPreset,
  setSelectedPreset,
  onSelectPreset,
  onReset,
  onSubmit,
  loading,
}: ManualCalculatorModalProps) {
  const [activeTab, setActiveTab] = useState<"quick" | "advanced">("quick");
  const [showShapeGuide, setShowShapeGuide] = useState<boolean>(false);
  const [isBrandDropdownOpen, setIsBrandDropdownOpen] = useState<boolean>(false);
  const [brandSearch, setBrandSearch] = useState<string>("");
  const [slidersTouched, setSlidersTouched] = useState<boolean>(false);
  const [resetUndoSnapshot, setResetUndoSnapshot] = useState<{
    brand: string;
    shape: string;
    material: "auto" | "fiberglass" | "carbon" | "premium_carbon";
    releaseYear: number;
    power: number;
    control: number;
    handling: number;
    forgiveness: number;
    comfort: number;
    maxBudget: number | null;
    selectedPreset: PlaystylePreset | null;
    slidersTouched: boolean;
  } | null>(null);
  const resetUndoTimerRef = useRef<number | null>(null);
  const brandSearchInputRef = useRef<HTMLInputElement | null>(null);
  const brandListboxRef = useRef<HTMLDivElement | null>(null);
  const quickTabRef = useRef<HTMLButtonElement | null>(null);
  const advancedTabRef = useRef<HTMLButtonElement | null>(null);

  const handleTabKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      e.preventDefault();
      const nextTab = activeTab === "quick" ? "advanced" : "quick";
      setActiveTab(nextTab);
      (nextTab === "quick" ? quickTabRef.current : advancedTabRef.current)?.focus();
    } else if (e.key === "Home") {
      e.preventDefault();
      setActiveTab("quick");
      quickTabRef.current?.focus();
    } else if (e.key === "End") {
      e.preventDefault();
      setActiveTab("advanced");
      advancedTabRef.current?.focus();
    }
  };

  const t = translations[lang];

  useEffect(() => {
    if (!isOpen) {
      setIsBrandDropdownOpen(false);
      setBrandSearch("");
      setResetUndoSnapshot(null);
      return;
    }
    const handleClickOutside = (e: MouseEvent) => {
      if (!(e.target instanceof Element) || !e.target.closest("#modal-brand-dropdown")) {
        setIsBrandDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isOpen]);

  useEffect(() => {
    return () => {
      if (resetUndoTimerRef.current !== null) window.clearTimeout(resetUndoTimerRef.current);
    };
  }, []);

  const filteredBrands = useMemo(() => {
    const q = brandSearch.trim().toLowerCase();
    if (!q) return brands;
    return brands.filter((b) => b.toLowerCase().includes(q));
  }, [brands, brandSearch]);

  const presets: { id: PlaystylePreset; label: string; sub: string }[] = [
    {
      id: "beginner",
      label: lang === "id" ? "Pemula" : "Beginner",
      sub: lang === "id" ? "Sweet spot luas" : "Wide sweet spot",
    },
    {
      id: "allround",
      label: "All-Round",
      sub: lang === "id" ? "Serang & bertahan" : "Attack & defense",
    },
    {
      id: "control",
      label: lang === "id" ? "Kontrol" : "Control",
      sub: lang === "id" ? "Kontrol di net" : "Net control",
    },
    {
      id: "power",
      label: "Power",
      sub: lang === "id" ? "Power smash tinggi" : "High smash power",
    },
  ];

  const shapesList = [
    { id: "round", label: t.form.shapes.round.label, tag: t.form.shapes.round.tag, desc: t.form.shapes.round.desc },
    { id: "teardrop", label: t.form.shapes.teardrop.label, tag: t.form.shapes.teardrop.tag, desc: t.form.shapes.teardrop.desc },
    { id: "hybrid", label: t.form.shapes.hybrid.label, tag: t.form.shapes.hybrid.tag, desc: t.form.shapes.hybrid.desc },
    { id: "diamond", label: t.form.shapes.diamond.label, tag: t.form.shapes.diamond.tag, desc: t.form.shapes.diamond.desc },
  ];

  const activeShapeInfo = shapesList.find((s) => s.id === shape) || null;

  const metricRows = [
    { key: "power", title: t.form.metrics.power.title, desc: t.form.metrics.power.desc, low: t.form.metrics.power.low, high: t.form.metrics.power.high, value: power, setter: setPower },
    { key: "control", title: t.form.metrics.control.title, desc: t.form.metrics.control.desc, low: t.form.metrics.control.low, high: t.form.metrics.control.high, value: control, setter: setControl },
    { key: "handling", title: t.form.metrics.handling.title, desc: t.form.metrics.handling.desc, low: t.form.metrics.handling.low, high: t.form.metrics.handling.high, value: handling, setter: setHandling },
    { key: "forgiveness", title: t.form.metrics.forgiveness.title, desc: t.form.metrics.forgiveness.desc, low: t.form.metrics.forgiveness.low, high: t.form.metrics.forgiveness.high, value: forgiveness, setter: setForgiveness },
    { key: "comfort", title: t.form.metrics.comfort.title, desc: t.form.metrics.comfort.desc, low: t.form.metrics.comfort.low, high: t.form.metrics.comfort.high, value: comfort, setter: setComfort },
  ];

  const isExtremeSpecs =
    (power + control + handling + forgiveness + comfort) / 5 >= 82 ||
    (power >= 80 && forgiveness >= 80 && comfort >= 80) ||
    (power + control + handling + forgiveness + comfort) / 5 <= 20;

  const hasCustomAdvanced = material !== "auto" || releaseYear !== 2026 || slidersTouched;

  const hasAnySelection =
    activeTab === "advanced" ||
    selectedPreset !== null ||
    shape !== "" ||
    brand !== "" ||
    maxBudget !== null ||
    hasCustomAdvanced;

  const summaryParts = [
    activeShapeInfo ? activeShapeInfo.label : null,
    brand || null,
    maxBudget !== null
      ? maxBudget === 0
        ? t.form.budgetNoLimit
        : `≤ ${formatPrice(maxBudget, currency)}`
      : null,
  ].filter(Boolean);

  const footerSummary = hasAnySelection
    ? summaryParts.length > 0
      ? summaryParts.join(" · ")
      : lang === "id"
      ? "Pengaturan lanjutan aktif"
      : "Custom advanced specs"
    : lang === "id"
    ? "Pilih minimal satu parameter di atas"
    : "Select at least one parameter above";

  const handleResetAll = () => {
    const hadChanges =
      selectedPreset !== null ||
      shape !== "" ||
      brand !== "" ||
      maxBudget !== null ||
      hasCustomAdvanced;
    if (hadChanges) {
      setResetUndoSnapshot({
        brand,
        shape,
        material,
        releaseYear,
        power,
        control,
        handling,
        forgiveness,
        comfort,
        maxBudget,
        selectedPreset,
        slidersTouched,
      });
      if (resetUndoTimerRef.current !== null) window.clearTimeout(resetUndoTimerRef.current);
      resetUndoTimerRef.current = window.setTimeout(() => setResetUndoSnapshot(null), 5000);
    }
    setSlidersTouched(false);
    setBrandSearch("");
    setIsBrandDropdownOpen(false);
    onReset();
  };

  const handleUndoReset = () => {
    if (!resetUndoSnapshot) return;
    setBrand(resetUndoSnapshot.brand);
    setShape(resetUndoSnapshot.shape);
    setMaterial(resetUndoSnapshot.material);
    setReleaseYear(resetUndoSnapshot.releaseYear);
    setPower(resetUndoSnapshot.power);
    setControl(resetUndoSnapshot.control);
    setHandling(resetUndoSnapshot.handling);
    setForgiveness(resetUndoSnapshot.forgiveness);
    setComfort(resetUndoSnapshot.comfort);
    setMaxBudget(resetUndoSnapshot.maxBudget);
    setSelectedPreset(resetUndoSnapshot.selectedPreset);
    setSlidersTouched(resetUndoSnapshot.slidersTouched);
    setResetUndoSnapshot(null);
    if (resetUndoTimerRef.current !== null) window.clearTimeout(resetUndoTimerRef.current);
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    onClose();
    await onSubmit(e);
  };

  return (
    <ModalShell
      isOpen={isOpen}
      onClose={onClose}
      ariaLabel={t.form.title}
      ariaLabelledBy="manual-calculator-title"
      maxWidthClass="max-w-2xl"
      onEscape={() => {
        if (isBrandDropdownOpen) {
          setIsBrandDropdownOpen(false);
          return true;
        }
        return false;
      }}
    >
            {/* Top Header: Title left + Reset/Close locked top-right on mobile; Tabs full-width below on mobile & inline on sm+ */}
            <div className="px-4 py-3.5 sm:px-6 border-b border-rule bg-paper-2/50 flex flex-wrap sm:flex-nowrap items-center justify-between gap-x-3 gap-y-2.5">
              <h2 id="manual-calculator-title" className="order-1 text-sm sm:text-base font-bold text-ink truncate">
                {t.form.title}
              </h2>

              {/* 2-Tab Mode Switcher (Cepat | Lanjutan) */}
              <div
                role="tablist"
                aria-label={lang === "id" ? "Mode kalkulator" : "Calculator mode"}
                className="order-3 sm:order-2 w-full sm:w-auto sm:mr-auto grid grid-cols-2 sm:inline-flex items-center gap-0.5 p-1 rounded-xl bg-paper-3/65 shrink-0"
              >
                <button
                  ref={quickTabRef}
                  id="calc-tab-quick"
                  type="button"
                  role="tab"
                  tabIndex={activeTab === "quick" ? 0 : -1}
                  aria-selected={activeTab === "quick"}
                  aria-controls="calc-panel-quick"
                  onClick={() => setActiveTab("quick")}
                  onKeyDown={handleTabKeyDown}
                  className={`px-3 py-1.5 min-h-[44px] lg:min-h-[36px] rounded-lg text-xs font-semibold transition-colors cursor-pointer flex items-center justify-center ${
                    activeTab === "quick"
                      ? "bg-ink text-paper shadow-sm"
                      : "text-ink-2 hover:text-ink"
                  }`}
                >
                  {lang === "id" ? "Cepat" : "Quick"}
                </button>
                <button
                  ref={advancedTabRef}
                  id="calc-tab-advanced"
                  type="button"
                  role="tab"
                  tabIndex={activeTab === "advanced" ? 0 : -1}
                  aria-selected={activeTab === "advanced"}
                  aria-controls="calc-panel-advanced"
                  onClick={() => setActiveTab("advanced")}
                  onKeyDown={handleTabKeyDown}
                  className={`px-3 py-1.5 min-h-[44px] lg:min-h-[36px] rounded-lg text-xs font-semibold transition-colors cursor-pointer flex items-center justify-center gap-1.5 ${
                    activeTab === "advanced"
                      ? "bg-ink text-paper shadow-sm"
                      : "text-ink-2 hover:text-ink"
                  }`}
                >
                  <span>{lang === "id" ? "Lanjutan" : "Advanced"}</span>
                  {hasCustomAdvanced && activeTab !== "advanced" && (
                    <span className="w-1.5 h-1.5 rounded-full bg-rust" />
                  )}
                </button>
              </div>

              <div className="order-2 sm:order-3 flex items-center gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={handleResetAll}
                  title={t.form.reset}
                  aria-label={t.form.reset}
                  className="inline-flex items-center justify-center gap-1 text-xs font-medium min-w-[44px] sm:min-w-0 px-2.5 py-2 rounded-lg border border-control-border bg-plate/80 text-ink hover:bg-plate hover:border-ink transition-colors cursor-pointer min-h-[44px]"
                >
                  <RotateCcw aria-hidden="true" className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">{t.form.reset}</span>
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label={lang === "id" ? "Tutup kalkulator" : "Close calculator"}
                  className="min-w-[44px] min-h-[44px] rounded-lg border border-control-border bg-plate/80 text-ink hover:bg-plate hover:border-ink flex items-center justify-center transition-colors cursor-pointer shrink-0"
                >
                  <X aria-hidden="true" className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Form Wrapper with Scrollable Body + Sticky Footer */}
            <form onSubmit={handleFormSubmit} className="flex flex-col flex-1 min-h-0">
              <div
                data-lenis-prevent
                role="tabpanel"
                id={activeTab === "quick" ? "calc-panel-quick" : "calc-panel-advanced"}
                aria-labelledby={activeTab === "quick" ? "calc-tab-quick" : "calc-tab-advanced"}
                className="flex-1 min-h-0 overflow-y-auto bg-plate"
              >
                {resetUndoSnapshot && (
                  <div
                    role="status"
                    aria-live="polite"
                    className="mx-4 sm:mx-5 mt-3.5 px-3.5 py-2 rounded-xl border border-rule bg-paper-2/80 flex items-center justify-between gap-3 text-xs"
                  >
                    <span className="text-ink-2">
                      {lang === "id" ? "Parameter kalkulator direset." : "Calculator parameters reset."}
                    </span>
                    <button
                      type="button"
                      onClick={handleUndoReset}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-ink text-paper hover:bg-rust hover:text-rust-ink font-semibold transition-colors cursor-pointer min-h-[36px] shrink-0"
                    >
                      <RotateCcw aria-hidden="true" className="w-3 h-3" />
                      <span>{lang === "id" ? "Urungkan" : "Undo"}</span>
                    </button>
                  </div>
                )}
                {activeTab === "quick" ? (
                  <div className="divide-y divide-rule/70">
                    {/* 1. Gaya Main (Quick Presets) */}
                    <div className="p-4 sm:p-5">
                      <span className="block text-xs font-bold text-ink mb-2.5">
                        {lang === "id" ? "Gaya Main" : "Playing Style"}
                      </span>

                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        {presets.map((p) => {
                          const isSelected = selectedPreset === p.id;
                          return (
                            <button
                              key={p.id}
                              type="button"
                              aria-pressed={isSelected}
                              onClick={() => onSelectPreset(p.id)}
                              className={`h-full flex flex-col justify-start text-left p-2.5 sm:p-3 rounded-xl border transition-all cursor-pointer min-h-[44px] ${
                                isSelected
                                  ? "border-ink bg-ink text-paper shadow-sm"
                                  : "border-transparent bg-paper-2/75 text-ink hover:bg-paper-2 hover:border-rule/80"
                              }`}
                            >
                              <div className="w-full flex items-center justify-between gap-1">
                                <span className="text-xs sm:text-sm font-bold">{p.label}</span>
                                {isSelected && <Check aria-hidden="true" className="w-3.5 h-3.5 text-paper shrink-0 stroke-[3]" />}
                              </div>
                              <span
                                className={`block text-xs mt-0.5 leading-snug ${
                                  isSelected ? "text-paper opacity-80" : "text-muted"
                                }`}
                              >
                                {p.sub}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* 2. Bentuk Kepala */}
                    <div className="p-4 sm:p-5 space-y-2.5">
                      <div className="flex items-center justify-between">
                        <span id="calc-shape-label" className="text-xs font-bold text-ink">
                          {lang === "id" ? "Bentuk Kepala" : "Frame Shape"}
                        </span>
                        <button
                          type="button"
                          onClick={() => setShowShapeGuide(!showShapeGuide)}
                          className="inline-flex items-center min-h-[44px] lg:min-h-[36px] px-1.5 -mr-1.5 text-xs font-semibold text-rust hover:underline cursor-pointer"
                        >
                          {showShapeGuide
                            ? lang === "id"
                              ? "Tutup ilustrasi"
                              : "Hide guide"
                            : lang === "id"
                            ? "Lihat beda bentuk"
                            : "Compare shapes"}
                        </button>
                      </div>

                      <div role="group" aria-labelledby="calc-shape-label" className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        {shapesList.map((s) => {
                          const isSelected = shape === s.id;
                          return (
                            <button
                              key={s.id}
                              type="button"
                              aria-pressed={isSelected}
                              onClick={() => {
                                setShape(s.id);
                                setSelectedPreset(null);
                              }}
                              className={`h-full flex flex-col justify-start text-left p-2.5 sm:p-3 rounded-xl border transition-all cursor-pointer min-h-[44px] ${
                                isSelected
                                  ? "border-ink bg-ink text-paper shadow-sm"
                                  : "border-transparent bg-paper-2/75 text-ink hover:bg-paper-2 hover:border-rule/80"
                              }`}
                            >
                              <div className="w-full flex items-center justify-between gap-1">
                                <span className="text-xs sm:text-sm font-bold">{s.label}</span>
                                {isSelected && <Check aria-hidden="true" className="w-3.5 h-3.5 text-paper shrink-0 stroke-[3]" />}
                              </div>
                              <span
                                className={`block text-xs mt-0.5 leading-snug ${
                                  isSelected ? "text-paper opacity-80" : "text-muted"
                                }`}
                              >
                                {s.tag}
                              </span>
                            </button>
                          );
                        })}
                      </div>

                      {showShapeGuide && (
                        <div className="pt-1">
                          <RacketShapeVisualizer shape={shape} lang={lang} />
                        </div>
                      )}
                    </div>

                    {/* 3. Brand (Opsional) — Clean Searchable Dropdown Only */}
                    <div className="p-4 sm:p-5 space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <label htmlFor="calc-brand-trigger" className="text-xs font-bold text-ink">
                          {lang === "id" ? "Brand (Opsional)" : "Brand (Optional)"}
                        </label>
                        {brand && (
                          <button
                            type="button"
                            onClick={() => setBrand("")}
                            className="inline-flex items-center min-h-[44px] lg:min-h-[36px] px-1.5 -mr-1.5 text-xs font-semibold text-rust hover:underline cursor-pointer"
                          >
                            {lang === "id" ? "Reset" : "Clear"}
                          </button>
                        )}
                      </div>

                      {/* Searchable Brand Dropdown */}
                      <div id="modal-brand-dropdown" className="relative">
                        <button
                          id="calc-brand-trigger"
                          type="button"
                          aria-expanded={isBrandDropdownOpen}
                          aria-haspopup="listbox"
                          onClick={() => {
                            if (isBrandDropdownOpen) {
                              setIsBrandDropdownOpen(false);
                            } else {
                              setIsBrandDropdownOpen(true);
                              setBrandSearch("");
                            }
                          }}
                          onKeyDown={(e) => {
                            if (e.key === "ArrowDown" || e.key === "ArrowUp") {
                              e.preventDefault();
                              setIsBrandDropdownOpen(true);
                              setBrandSearch("");
                            }
                          }}
                          className={`w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border text-left flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                            isBrandDropdownOpen || brand
                              ? "border-ink bg-ink text-paper"
                              : "border-control-border bg-paper-2/50 text-ink hover:border-ink"
                          }`}
                        >
                          <span className="text-xs sm:text-sm font-semibold truncate">
                            {brand || (lang === "id" ? "Semua Brand (Bebas)" : "All Brands (Any)")}
                          </span>
                          <ChevronDown
                            aria-hidden="true"
                            className={`w-4 h-4 shrink-0 transition-transform ${
                              isBrandDropdownOpen ? "rotate-180" : ""
                            }`}
                          />
                        </button>

                        {isBrandDropdownOpen && (
                          <div className="absolute left-0 right-0 top-full mt-1.5 rounded-xl bg-plate border border-rule shadow-popover z-40 overflow-hidden flex flex-col">
                            {/* Embedded Search Input */}
                            <div className="p-2 border-b border-rule/70 bg-paper-2/50">
                              <div className="relative flex items-center rounded-lg border border-control-border bg-plate focus-within:border-ink focus-within:ring-2 focus-within:ring-rust focus-within:ring-offset-1 focus-within:ring-offset-plate">
                                <Search aria-hidden="true" className="w-3.5 h-3.5 absolute left-2.5 text-muted pointer-events-none" />
                                <input
                                  ref={brandSearchInputRef}
                                  type="text"
                                  autoFocus
                                  value={brandSearch}
                                  onChange={(e) => setBrandSearch(e.target.value)}
                                  onKeyDown={(e) => {
                                    if (e.key === "ArrowDown") {
                                      e.preventDefault();
                                      focusFirstOrSelectedOption(brandListboxRef.current);
                                    }
                                  }}
                                  aria-label={lang === "id" ? "Cari brand" : "Search brand"}
                                  placeholder={lang === "id" ? "Cari brand..." : "Search brand..."}
                                  className="w-full pl-8 pr-10 py-1.5 bg-transparent text-xs text-ink placeholder:text-muted focus:outline-none min-h-[44px] lg:min-h-[36px]"
                                />
                                {brandSearch && (
                                  <button
                                    type="button"
                                    onClick={() => setBrandSearch("")}
                                    aria-label={lang === "id" ? "Hapus pencarian brand" : "Clear brand search"}
                                    className="absolute right-0 min-w-[44px] min-h-[44px] lg:min-w-[36px] lg:min-h-[36px] flex items-center justify-center text-muted hover:text-ink cursor-pointer"
                                  >
                                    <X aria-hidden="true" className="w-3 h-3" />
                                  </button>
                                )}
                              </div>
                            </div>

                            <div
                              ref={brandListboxRef}
                              role="listbox"
                              aria-label={lang === "id" ? "Pilih brand" : "Select brand"}
                              onKeyDown={(e) =>
                                handleListboxKeyDown(e, brandListboxRef.current, {
                                  onArrowUpFromFirst: () => brandSearchInputRef.current?.focus(),
                                })
                              }
                              data-lenis-prevent
                              className="max-h-52 overflow-y-auto divide-y divide-rule/50"
                            >
                              {!brandSearch.trim() && (
                                <button
                                  type="button"
                                  role="option"
                                  aria-selected={brand === ""}
                                  onClick={() => {
                                    setBrand("");
                                    setIsBrandDropdownOpen(false);
                                  }}
                                  className={`w-full px-3.5 py-2.5 text-left text-xs flex items-center justify-between cursor-pointer min-h-[44px] ${
                                    brand === "" ? "bg-ink text-paper font-bold" : "text-ink hover:bg-paper-2"
                                  }`}
                                >
                                  <span>{lang === "id" ? "Semua Brand (Bebas)" : "All Brands (Any)"}</span>
                                  {brand === "" && <Check aria-hidden="true" className="w-3.5 h-3.5 shrink-0" />}
                                </button>
                              )}
                              {filteredBrands.length === 0 ? (
                                <div className="px-3.5 py-5 text-center text-xs text-muted">
                                  {lang === "id" ? "Brand belum tersedia di daftar 21 brand kami." : "Not found in our 21 listed brands."}
                                </div>
                              ) : (
                                filteredBrands.map((b) => (
                                  <button
                                    key={b}
                                    type="button"
                                    role="option"
                                    aria-selected={brand === b}
                                    onClick={() => {
                                      setBrand(b);
                                      setIsBrandDropdownOpen(false);
                                    }}
                                    className={`w-full px-3.5 py-2.5 text-left text-xs flex items-center justify-between cursor-pointer min-h-[44px] ${
                                      brand === b ? "bg-ink text-paper font-bold" : "text-ink hover:bg-paper-2"
                                    }`}
                                  >
                                    <span>{b}</span>
                                    {brand === b && <Check aria-hidden="true" className="w-3.5 h-3.5 shrink-0" />}
                                  </button>
                                ))
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* 4. Batas Budget (Single Clean Place — starts unselected) */}
                    <div className="p-4 sm:p-5 space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-ink">
                          {lang === "id" ? "Batas Budget" : "Max Budget"}
                        </span>
                        {maxBudget !== null && (
                          <span className="font-mono text-xs font-bold tabular-nums text-rust">
                            {maxBudget === 0 ? t.form.budgetNoLimit : `≤ ${formatPrice(maxBudget, currency)}`}
                          </span>
                        )}
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        {BUDGET_CHIPS.map((chip) => {
                          const isSelected = maxBudget === chip.eur;
                          const chipLabel =
                            chip.eur === 0
                              ? lang === "id"
                                ? chip.idLabel
                                : chip.enLabel
                              : `≤ ${formatPrice(chip.eur, currency)}`;
                          return (
                            <button
                              key={chip.eur}
                              type="button"
                              aria-pressed={isSelected}
                              onClick={() => setMaxBudget(isSelected ? null : chip.eur)}
                              className={`px-3 py-2.5 rounded-xl border text-xs font-semibold tabular-nums transition-all cursor-pointer min-h-[44px] ${
                                isSelected
                                  ? "border-ink bg-ink text-paper shadow-sm"
                                  : "border-transparent bg-paper-2/75 text-ink hover:bg-paper-2 hover:border-rule/80"
                              }`}
                            >
                              {chipLabel}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                ) : (
                  /* TAB LANJUTAN: Material, Year, and 5 Performance Sliders */
                  <div className="divide-y divide-rule/70">
                    {/* Material & Release Year */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-rule/70">
                      <div className="p-4 sm:p-5">
                        <span id="calc-material-label" className="block text-xs font-bold text-ink mb-2">
                          {lang === "id" ? "Material Permukaan" : "Face Material"}
                        </span>
                        <div role="group" aria-labelledby="calc-material-label" className="grid grid-cols-2 gap-1.5">
                          {(
                            [
                              { id: "auto", label: "Auto", sub: lang === "id" ? "Sesuai spek" : "Match specs" },
                              { id: "fiberglass", label: "Fiberglass", sub: lang === "id" ? "Empuk" : "Soft feel" },
                              { id: "carbon", label: "Carbon 3K–12K", sub: lang === "id" ? "Seimbang" : "Balanced" },
                              { id: "premium_carbon", label: "Carbon 15K–24K", sub: lang === "id" ? "Kaku & smash" : "Stiff smash" },
                            ] as const
                          ).map((mOpt) => {
                            const isSelected = material === mOpt.id;
                            return (
                              <button
                                key={mOpt.id}
                                type="button"
                                aria-pressed={isSelected}
                                onClick={() => {
                                  setMaterial(mOpt.id);
                                  setSelectedPreset(null);
                                }}
                                className={`h-full flex flex-col justify-start text-left px-2.5 py-2 rounded-xl border transition-colors cursor-pointer min-h-[44px] ${
                                  isSelected
                                    ? "border-ink bg-ink text-paper"
                                    : "border-transparent bg-paper-2/75 text-ink hover:bg-paper-2 hover:border-rule/80"
                                }`}
                              >
                                <span className="block text-xs font-bold leading-tight">{mOpt.label}</span>
                                <span
                                  className={`block text-xs leading-snug mt-0.5 ${
                                    isSelected ? "text-paper opacity-80" : "text-muted"
                                  }`}
                                >
                                  {mOpt.sub}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div className="p-4 sm:p-5 flex flex-col justify-between">
                        <div>
                          <div className="flex items-center justify-between mb-2">
                            <span id="calc-year-label" className="block text-xs font-bold text-ink">
                              {lang === "id" ? "Tahun Rilis" : "Release Year"}
                            </span>
                            <span className="font-mono tabular-nums text-xs font-bold text-ink">{releaseYear}</span>
                          </div>
                          <div role="group" aria-labelledby="calc-year-label" className="grid grid-cols-5 gap-1.5">
                            {[2023, 2024, 2025, 2026, 2027].map((yr) => (
                              <button
                                key={yr}
                                type="button"
                                aria-pressed={releaseYear === yr}
                                onClick={() => setReleaseYear(yr)}
                                className={`py-2 px-1 rounded-xl border font-mono tabular-nums text-xs font-bold transition-colors cursor-pointer min-h-[44px] ${
                                  releaseYear === yr
                                    ? "border-ink bg-ink text-paper"
                                    : "border-transparent bg-paper-2/75 text-ink hover:bg-paper-2 hover:border-rule/80"
                                }`}
                              >
                                {yr}
                              </button>
                            ))}
                          </div>
                        </div>
                        <span className="block mt-2.5 text-xs text-muted leading-relaxed">
                          {lang === "id"
                            ? "Seri 2023-2025 umumnya lebih hemat karena diskon stok."
                            : "2023-2025 models usually trade at a discount."}
                        </span>
                      </div>
                    </div>

                    {/* 5 Performance Sliders */}
                    <div className="p-4 sm:p-5">
                      <PlayerArchetypeBadge
                        power={power}
                        control={control}
                        handling={handling}
                        forgiveness={forgiveness}
                        comfort={comfort}
                        lang={lang}
                      />

                      {isExtremeSpecs && (
                        <div className="mb-3 p-3 rounded-xl border border-warning-border bg-warning-soft text-warning flex items-start gap-2 text-xs">
                          <AlertTriangle aria-hidden="true" className="w-4 h-4 text-warning shrink-0 mt-0.5" />
                          <p className="max-w-[60ch] leading-relaxed">
                            {lang === "id"
                              ? "Kombinasi spek ini cukup jarang di dunia nyata, sehingga rentang estimasi harga akan sedikit lebih lebar."
                              : "This spec combination is rare in real rackets, so the estimated price range will be wider."}
                          </p>
                        </div>
                      )}

                      <div className="divide-y divide-rule/60">
                        {metricRows.map((m) => (
                          <div key={m.key} className="py-3 first:pt-1 last:pb-1">
                            <div className="flex items-start justify-between gap-2 mb-1.5">
                              <div>
                                <label htmlFor={`calc-slider-${m.key}`} className="text-xs sm:text-sm font-bold text-ink block cursor-pointer">
                                  {m.title}
                                </label>
                                <span className="block text-xs text-muted mt-0.5 leading-snug">
                                  {m.desc}
                                </span>
                              </div>
                              <div className="font-mono text-xs font-bold tabular-nums px-2 py-0.5 rounded-lg bg-paper-2 text-ink shrink-0">
                                {m.value}
                                <span className="text-xs text-muted font-normal ml-0.5">/100</span>
                              </div>
                            </div>

                            <input
                              id={`calc-slider-${m.key}`}
                              type="range"
                              min="0"
                              max="100"
                              step="1"
                              value={m.value}
                              onChange={(e) => {
                                setSelectedPreset(null);
                                setSlidersTouched(true);
                                m.setter(parseInt(e.target.value));
                              }}
                              className="w-full precision-slider cursor-pointer"
                            />

                            <div className="flex justify-between text-xs text-muted mt-1">
                              <span>{m.low}</span>
                              <span>{m.high}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Sticky Footer with Live 1-Line Summary + Submit */}
              <div className="px-4 py-3.5 sm:px-6 border-t border-rule bg-paper-2/60 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
                <span className="text-xs text-muted truncate text-center sm:text-left">
                  {footerSummary}
                </span>

                <button
                  type="submit"
                  disabled={loading || !hasAnySelection}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-rust text-rust-ink hover:bg-ink hover:text-paper text-sm font-bold shadow-sm transition-colors cursor-pointer min-h-[44px] disabled:bg-paper-3 disabled:text-muted disabled:hover:bg-paper-3 disabled:hover:text-muted disabled:shadow-none disabled:cursor-not-allowed shrink-0"
                >
                  {loading ? (
                    <span>{t.form.loadingBtn}</span>
                  ) : (
                    <>
                      <span>{t.form.predictBtn}</span>
                      <ArrowRight aria-hidden="true" className="w-4 h-4" />
                    </>
                  )}
                </button>
              </div>
            </form>
    </ModalShell>
  );
}
