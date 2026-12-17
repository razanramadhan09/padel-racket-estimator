"use client";

import React, { useState, useEffect, useRef } from "react";
import { X, Check, ArrowRight, ArrowLeft } from "lucide-react";
import { translations, Language, Currency, formatPrice } from "@/app/i18n";
import ModalShell from "@/components/ModalShell";

export interface QuizAnswers {
  q1: number;
  q2: number;
  q3: number;
  budgetIdx: number;
  brand: string;
}

interface QuizModalProps {
  isOpen: boolean;
  onClose: () => void;
  lang: Language;
  currency: Currency;
  brands: string[];
  initialAnswers?: QuizAnswers | null;
  onApplyQuiz: (config: {
    brand: string;
    shape: string;
    material: "fiberglass" | "carbon" | "premium_carbon";
    power: number;
    control: number;
    handling: number;
    forgiveness: number;
    comfort: number;
    maxBudget: number;
    answers: QuizAnswers;
  }) => void;
}

const BUDGET_OPTIONS = [
  { id: "any", eur: 0, idLabel: "Semua Harga", enLabel: "Any Budget", idDesc: "Tampilkan pilihan terdekat dari kelas pemula sampai pro.", enDesc: "Show the closest matches across all price tiers." },
  { id: "entry", eur: 120, idLabel: "Hemat / Pemula", enLabel: "Budget / Entry", idDesc: "Fokus raket terjangkau untuk mulai rutin main.", enDesc: "Affordable rackets suited for starting out." },
  { id: "mid", eur: 210, idLabel: "Menengah", enLabel: "Mid-Range", idDesc: "Keseimbangan harga dan material carbon yang awet untuk main rutin.", enDesc: "Balanced carbon builds for regular weekly play." },
  { id: "high", eur: 300, idLabel: "Menengah ke Atas", enLabel: "Upper Performance", idDesc: "Mencakup mayoritas raket carbon performa tinggi.", enDesc: "Covers most high-performance carbon models." },
];

const clampOptionIndex = (val: unknown, length: number): number => {
  if (typeof val !== "number" || !Number.isFinite(val)) return 0;
  const idx = Math.trunc(val);
  return idx >= 0 && idx < length ? idx : 0;
};

export default function QuizModal({
  isOpen,
  onClose,
  lang,
  currency,
  brands,
  initialAnswers,
  onApplyQuiz,
}: QuizModalProps) {
  const t = translations[lang].quiz;
  const [step, setStep] = useState<number>(1);
  const [selectedQ1, setSelectedQ1] = useState<number>(() =>
    clampOptionIndex(initialAnswers?.q1, t.q1.options.length)
  );
  const [selectedQ2, setSelectedQ2] = useState<number>(() =>
    clampOptionIndex(initialAnswers?.q2, t.q2.options.length)
  );
  const [selectedQ3, setSelectedQ3] = useState<number>(() =>
    clampOptionIndex(initialAnswers?.q3, t.q3.options.length)
  );
  const [selectedBudgetIdx, setSelectedBudgetIdx] = useState<number>(() =>
    clampOptionIndex(initialAnswers?.budgetIdx, BUDGET_OPTIONS.length)
  );
  const [selectedBrand, setSelectedBrand] = useState<string>(
    typeof initialAnswers?.brand === "string" && initialAnswers.brand.trim()
      ? initialAnswers.brand
      : "ALL"
  );
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const completedRef = useRef<boolean>(false);

  const TOTAL_STEPS = 5;

  useEffect(() => {
    if (isOpen) {
      setIsSubmitting(false);
      if (completedRef.current) {
        setStep(1);
        completedRef.current = false;
      }
      if (initialAnswers) {
        setSelectedQ1(clampOptionIndex(initialAnswers.q1, t.q1.options.length));
        setSelectedQ2(clampOptionIndex(initialAnswers.q2, t.q2.options.length));
        setSelectedQ3(clampOptionIndex(initialAnswers.q3, t.q3.options.length));
        setSelectedBudgetIdx(clampOptionIndex(initialAnswers.budgetIdx, BUDGET_OPTIONS.length));
        setSelectedBrand(
          typeof initialAnswers.brand === "string" && initialAnswers.brand.trim()
            ? initialAnswers.brand
            : "ALL"
        );
      }
    }
  }, [isOpen, initialAnswers, t.q1.options.length, t.q2.options.length, t.q3.options.length]);

  const handleFinish = () => {
    if (isSubmitting) return;
    setIsSubmitting(true);
    const safeQ1 = clampOptionIndex(selectedQ1, t.q1.options.length);
    const safeQ2 = clampOptionIndex(selectedQ2, t.q2.options.length);
    const safeQ3 = clampOptionIndex(selectedQ3, t.q3.options.length);
    const safeBudgetIdx = clampOptionIndex(selectedBudgetIdx, BUDGET_OPTIONS.length);
    const q1Data = t.q1.options[safeQ1] ?? t.q1.options[0];
    const q2Data = t.q2.options[safeQ2] ?? t.q2.options[0];
    const q3Data = t.q3.options[safeQ3] ?? t.q3.options[0];
    const budgetData = BUDGET_OPTIONS[safeBudgetIdx] ?? BUDGET_OPTIONS[0];

    let power = q1Data.specs.power;
    let control = q1Data.specs.control;
    const handling = q1Data.specs.handling;
    let forgiveness = q1Data.specs.forgiveness;
    let comfort = q1Data.specs.comfort;

    if (q2Data.bonus) {
      if (q2Data.bonus.power) power += q2Data.bonus.power;
      if (q2Data.bonus.control) control += q2Data.bonus.control;
      if (q2Data.bonus.forgiveness) forgiveness += q2Data.bonus.forgiveness;
      if (q2Data.bonus.comfort) comfort += q2Data.bonus.comfort;
    }

    if (q3Data.bonus) {
      if (q3Data.bonus.power) power += q3Data.bonus.power;
      if (q3Data.bonus.forgiveness) forgiveness += q3Data.bonus.forgiveness;
      if (q3Data.bonus.comfort) comfort += q3Data.bonus.comfort;
    }

    const clamp = (val: number) => Math.min(95, Math.max(30, val));

    // Infer sensible material from experience + arm comfort + budget
    let inferredMaterial: "fiberglass" | "carbon" | "premium_carbon" = "carbon";
    if (safeQ2 === 0 || safeQ3 === 0 || (budgetData.eur > 0 && budgetData.eur <= 120)) {
      inferredMaterial = "fiberglass";
    } else if (safeQ2 === 2 && safeQ3 === 1 && (budgetData.eur === 0 || budgetData.eur >= 250)) {
      inferredMaterial = "premium_carbon";
    }

    onApplyQuiz({
      brand: selectedBrand === "ALL" ? "" : selectedBrand,
      shape: q1Data.shape,
      material: inferredMaterial,
      power: clamp(power),
      control: clamp(control),
      handling: clamp(handling),
      forgiveness: clamp(forgiveness),
      comfort: clamp(comfort),
      maxBudget: budgetData.eur,
      answers: {
        q1: safeQ1,
        q2: safeQ2,
        q3: safeQ3,
        budgetIdx: safeBudgetIdx,
        brand: selectedBrand,
      },
    });

    completedRef.current = true;
    onClose();
  };

  const handleOptionKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, isSelected: boolean) => {
    if (e.key === "Enter" && isSelected) {
      e.preventDefault();
      if (step < TOTAL_STEPS) {
        setStep((s) => s + 1);
      } else {
        handleFinish();
      }
    }
  };

  return (
    <ModalShell
      isOpen={isOpen}
      onClose={onClose}
      ariaLabel={t.title}
      ariaLabelledBy="quiz-modal-title"
      maxWidthClass="max-w-2xl"
    >
            {/* Top Header */}
            <div className="px-4 py-3.5 sm:px-6 border-b border-rule bg-paper-2/50 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <h2 id="quiz-modal-title" className="text-sm sm:text-base font-bold text-ink truncate">
                  {t.title}
                </h2>
                <span className="font-mono text-xs font-semibold tabular-nums px-2 py-0.5 rounded-md bg-paper-3/80 text-ink shrink-0">
                  {t.stepOf(step, TOTAL_STEPS)}
                </span>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="min-w-[44px] min-h-[44px] rounded-lg border border-control-border bg-plate/80 hover:bg-plate hover:border-ink text-ink flex items-center justify-center transition-colors cursor-pointer shrink-0"
                aria-label={lang === "id" ? "Tutup kuis" : "Close quiz"}
              >
                <X aria-hidden="true" className="w-4 h-4" />
              </button>
            </div>

            {/* Progress Bar */}
            <div className="w-full bg-paper-3 h-1.5">
              <div
                className="bg-rust h-full transition-[width] duration-200 motion-reduce:transition-none"
                style={{ width: `${(step / TOTAL_STEPS) * 100}%` }}
              />
            </div>

            {/* Questionnaire Body */}
            <div data-lenis-prevent className="p-4 sm:p-6 overflow-y-auto flex-1 min-h-0 bg-plate">
              {step === 1 && (
                <div className="space-y-3">
                  <h3 className="text-sm sm:text-base font-bold text-ink">{t.q1.title}</h3>
                  <div className="space-y-2">
                    {t.q1.options.map((opt, idx) => {
                      const isSelected = selectedQ1 === idx;
                      return (
                        <button
                          key={idx}
                          type="button"
                          aria-pressed={isSelected}
                          onClick={() => setSelectedQ1(idx)}
                          onKeyDown={(e) => handleOptionKeyDown(e, isSelected)}
                          className={`w-full text-left p-3.5 sm:p-4 rounded-xl border transition-colors cursor-pointer min-h-[44px] ${
                            isSelected
                              ? "border-ink bg-ink text-paper"
                              : "border-transparent bg-paper-2/70 text-ink hover:bg-paper-2 hover:border-rule"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs sm:text-sm font-bold">{opt.title}</span>
                            {isSelected && <Check aria-hidden="true" className="w-4 h-4 text-paper shrink-0 stroke-[3]" />}
                          </div>
                          <p className={`text-xs mt-1 max-w-[60ch] leading-relaxed ${isSelected ? "text-paper/80" : "text-ink-2"}`}>
                            {opt.desc}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {step === 2 && (
                <div className="space-y-3">
                  <h3 className="text-sm sm:text-base font-bold text-ink">{t.q2.title}</h3>
                  <div className="space-y-2">
                    {t.q2.options.map((opt, idx) => {
                      const isSelected = selectedQ2 === idx;
                      return (
                        <button
                          key={idx}
                          type="button"
                          aria-pressed={isSelected}
                          onClick={() => setSelectedQ2(idx)}
                          onKeyDown={(e) => handleOptionKeyDown(e, isSelected)}
                          className={`w-full text-left p-3.5 sm:p-4 rounded-xl border transition-colors cursor-pointer min-h-[44px] ${
                            isSelected
                              ? "border-ink bg-ink text-paper"
                              : "border-transparent bg-paper-2/70 text-ink hover:bg-paper-2 hover:border-rule"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs sm:text-sm font-bold">{opt.title}</span>
                            {isSelected && <Check aria-hidden="true" className="w-4 h-4 text-paper shrink-0 stroke-[3]" />}
                          </div>
                          <p className={`text-xs mt-1 max-w-[60ch] leading-relaxed ${isSelected ? "text-paper/80" : "text-ink-2"}`}>
                            {opt.desc}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {step === 3 && (
                <div className="space-y-3">
                  <h3 className="text-sm sm:text-base font-bold text-ink">{t.q3.title}</h3>
                  <div className="space-y-2">
                    {t.q3.options.map((opt, idx) => {
                      const isSelected = selectedQ3 === idx;
                      return (
                        <button
                          key={idx}
                          type="button"
                          aria-pressed={isSelected}
                          onClick={() => setSelectedQ3(idx)}
                          onKeyDown={(e) => handleOptionKeyDown(e, isSelected)}
                          className={`w-full text-left p-3.5 sm:p-4 rounded-xl border transition-colors cursor-pointer min-h-[44px] ${
                            isSelected
                              ? "border-ink bg-ink text-paper"
                              : "border-transparent bg-paper-2/70 text-ink hover:bg-paper-2 hover:border-rule"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs sm:text-sm font-bold">{opt.title}</span>
                            {isSelected && <Check aria-hidden="true" className="w-4 h-4 text-paper shrink-0 stroke-[3]" />}
                          </div>
                          <p className={`text-xs mt-1 max-w-[60ch] leading-relaxed ${isSelected ? "text-paper/80" : "text-ink-2"}`}>
                            {opt.desc}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {step === 4 && (
                <div className="space-y-3">
                  <h3 className="text-sm sm:text-base font-bold text-ink">
                    {lang === "id"
                      ? "Berapa perkiraan budget maksimal untuk raketmu?"
                      : "What is your target maximum budget?"}
                  </h3>
                  <div className="space-y-2">
                    {BUDGET_OPTIONS.map((opt, idx) => {
                      const isSelected = selectedBudgetIdx === idx;
                      const limitText =
                        opt.eur === 0
                          ? lang === "id"
                            ? "Bebas"
                            : "Any"
                          : `≤ ${formatPrice(opt.eur, currency)}`;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          aria-pressed={isSelected}
                          onClick={() => setSelectedBudgetIdx(idx)}
                          onKeyDown={(e) => handleOptionKeyDown(e, isSelected)}
                          className={`w-full text-left p-3.5 sm:p-4 rounded-xl border transition-colors cursor-pointer min-h-[44px] ${
                            isSelected
                              ? "border-ink bg-ink text-paper"
                              : "border-transparent bg-paper-2/70 text-ink hover:bg-paper-2 hover:border-rule"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs sm:text-sm font-bold">
                              {lang === "id" ? opt.idLabel : opt.enLabel}
                            </span>
                            <div className="flex items-center gap-2 shrink-0">
                              <span
                                className={`font-mono text-xs font-bold tabular-nums px-2.5 py-0.5 rounded-full ${
                                  isSelected
                                    ? "bg-rust text-rust-ink"
                                    : "bg-plate/90 text-ink"
                                }`}
                              >
                                {limitText}
                              </span>
                              {isSelected && <Check aria-hidden="true" className="w-4 h-4 text-paper stroke-[3]" />}
                            </div>
                          </div>
                          <p className={`text-xs mt-1 max-w-[60ch] leading-relaxed ${isSelected ? "text-paper/80" : "text-ink-2"}`}>
                            {lang === "id" ? opt.idDesc : opt.enDesc}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {step === 5 && (
                <div className="space-y-3">
                  <h3 className="text-sm sm:text-base font-bold text-ink">
                    {t.q4.title}
                  </h3>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    <button
                      type="button"
                      aria-pressed={selectedBrand === "ALL"}
                      onClick={() => setSelectedBrand("ALL")}
                      className={`col-span-2 sm:col-span-3 p-3 rounded-xl text-left text-xs border transition-colors cursor-pointer flex items-center justify-between min-h-[44px] ${
                        selectedBrand === "ALL"
                          ? "border-ink bg-ink text-paper font-bold"
                          : "border-transparent bg-paper-2/70 text-ink hover:bg-paper-2 hover:border-rule"
                      }`}
                    >
                      <span className="font-bold">{t.q4.anyBrand}</span>
                      {selectedBrand === "ALL" && <Check aria-hidden="true" className="w-4 h-4 shrink-0" />}
                    </button>

                    {brands.map((b) => {
                      const isSelected = selectedBrand === b;
                      return (
                        <button
                          key={b}
                          type="button"
                          aria-pressed={isSelected}
                          onClick={() => setSelectedBrand(b)}
                          className={`p-2.5 sm:p-3 rounded-xl text-left text-xs border transition-colors cursor-pointer flex items-center justify-between min-h-[44px] ${
                            isSelected
                              ? "border-ink bg-ink text-paper font-bold"
                              : "border-transparent bg-paper-2/70 text-ink hover:bg-paper-2 hover:border-rule"
                          }`}
                        >
                          <span className="truncate">{b}</span>
                          {isSelected && <Check aria-hidden="true" className="w-3.5 h-3.5 shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Footer Navigation */}
            <div className="px-4 py-3.5 sm:px-6 border-t border-rule bg-paper-2/50 flex items-center justify-between">
              {step > 1 ? (
                <button
                  type="button"
                  onClick={() => setStep(step - 1)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-control-border bg-plate hover:border-ink text-xs font-semibold text-ink transition-colors cursor-pointer min-h-[44px]"
                >
                  <ArrowLeft aria-hidden="true" className="w-3.5 h-3.5" />
                  <span>{t.prev}</span>
                </button>
              ) : (
                <div />
              )}

              {step < TOTAL_STEPS ? (
                <button
                  type="button"
                  onClick={() => setStep(step + 1)}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-ink text-paper hover:bg-rust hover:text-rust-ink text-xs font-semibold transition-colors cursor-pointer min-h-[44px]"
                >
                  <span>{t.next}</span>
                  <ArrowRight aria-hidden="true" className="w-3.5 h-3.5" />
                </button>
              ) : (
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={handleFinish}
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-rust text-rust-ink hover:bg-ink hover:text-paper text-xs font-semibold transition-colors cursor-pointer min-h-[44px] disabled:bg-paper-3 disabled:text-muted disabled:hover:bg-paper-3 disabled:hover:text-muted disabled:cursor-not-allowed"
                >
                  <span>{t.finish}</span>
                  <ArrowRight aria-hidden="true" className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
    </ModalShell>
  );
}
