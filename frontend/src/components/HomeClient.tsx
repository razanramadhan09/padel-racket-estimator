"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Currency, Language, translations } from "@/app/i18n";
import type { CompareRacket } from "@/components/CompareModal";
import type { PlaystylePreset } from "@/components/ManualCalculatorModal";
import type { QuizAnswers } from "@/components/QuizModal";
import type { RecommendationItem } from "@/components/RecommendationResults";
import type { PredictionResult } from "@/components/ValuationDock";
import Navbar from "@/components/Navbar";
import HeroSection from "@/components/HeroSection";
import FloatingTelemetryRail from "@/components/FloatingTelemetryRail";
import ValuationDock from "@/components/ValuationDock";
import LandingShowcase from "@/components/LandingShowcase";
import PadelBackToTop from "@/components/PadelBackToTop";
import ShortlistToast from "@/components/ShortlistToast";
import SiteFooter from "@/components/SiteFooter";
import { scrollToElementSmooth, scrollToTopSmooth } from "@/lib/scrollSync";
import {
  buildPredictionQueryString,
  MaterialOption,
  parseCompareQueryString,
  parseOpenModalQuery,
  parsePredictionQueryString,
  stripPredictionQueryParams,
} from "@/lib/shareUrl";
import {
  safeLocalStorageGet,
  safeLocalStorageSet,
  safeSessionStorageGet,
  safeSessionStorageRemove,
  safeSessionStorageSet,
} from "@/lib/storage";
import { useShortlist } from "@/lib/useShortlist";

const QuizModal = dynamic(() => import("@/components/QuizModal"), { ssr: false });
const StoryCardModal = dynamic(() => import("@/components/StoryCardModal"), { ssr: false });
const CompareModal = dynamic(() => import("@/components/CompareModal"), { ssr: false });
const RacketExplorerModal = dynamic(() => import("@/components/RacketExplorerModal"), { ssr: false });
const ManualCalculatorModal = dynamic(() => import("@/components/ManualCalculatorModal"), { ssr: false });
const ShortlistModal = dynamic(() => import("@/components/ShortlistModal"), { ssr: false });
const RecommendationResults = dynamic(() => import("@/components/RecommendationResults"), { ssr: false });

const DEFAULT_BRANDS = [
  "Adidas", "Babolat", "Black Crown", "Bullpadel", "Cork Padel", "Drop Shot",
  "Dunlop", "Head", "Joma", "Kuikma", "Nox", "Oxdog", "Padelsmith",
  "Royal Padel", "Shooter", "Siux", "StarVie", "Tecnifibre", "Vairo", "Varlion", "Wilson",
];

const SITE_ORIGIN = "https://padel-racket-estimator.vercel.app";
const RECOMMENDATION_SESSION_KEY = "padel_ai_recommendation_session";

type ResultSource = "quiz" | "calculator";
type ActiveModal = null | "calculator" | "quiz" | "story" | "compare" | "explorer" | "shortlist";

interface AppliedPredictionParams {
  brand: string;
  shape: string;
  material: MaterialOption;
  year: number;
  power: number;
  control: number;
  handling: number;
  forgiveness: number;
  comfort: number;
  maxBudget: number;
}

interface PersistedRecommendationSession {
  result: PredictionResult;
  source: ResultSource;
  lang?: Language;
  quizAnswers?: QuizAnswers | null;
  params: AppliedPredictionParams;
}

interface PredictQuery {
  brand: string;
  shape: string;
  power: number;
  control: number;
  handling: number;
  forgiveness: number;
  comfort: number;
  year?: number;
  material?: string;
  maxBudget?: number;
}

const VALID_MATERIALS: ReadonlySet<string> = new Set<MaterialOption>([
  "auto",
  "fiberglass",
  "carbon",
  "premium_carbon",
]);

function isFiniteNum(v: unknown): v is number {
  return typeof v === "number" && Number.isFinite(v);
}

function isValidPersistedSession(raw: unknown): raw is PersistedRecommendationSession {
  if (!raw || typeof raw !== "object") return false;
  const session = raw as Record<string, unknown>;
  const res = session.result as Record<string, unknown> | undefined;
  const params = session.params as Record<string, unknown> | undefined;
  if (!res || typeof res !== "object" || !params || typeof params !== "object") return false;
  if (!isFiniteNum(res.predicted_price) || !Array.isArray(res.recommendations)) return false;

  if (res.price_range !== undefined) {
    const pr = res.price_range as Record<string, unknown>;
    if (!pr || !isFiniteNum(pr.low) || !isFiniteNum(pr.high) || !isFiniteNum(pr.margin)) {
      return false;
    }
  }
  if (res.model_metrics !== undefined) {
    const mm = res.model_metrics as Record<string, unknown>;
    if (
      !mm ||
      !isFiniteNum(mm.cv_folds) ||
      !isFiniteNum(mm.cv_mae) ||
      !isFiniteNum(mm.cv_rmse) ||
      !isFiniteNum(mm.cv_r2)
    ) {
      return false;
    }
  }

  for (const item of res.recommendations) {
    if (!item || typeof item !== "object") return false;
    const r = item as Record<string, unknown>;
    if (
      typeof r.name !== "string" ||
      typeof r.brand !== "string" ||
      typeof r.shape !== "string" ||
      !isFiniteNum(r.price) ||
      !isFiniteNum(r.power) ||
      !isFiniteNum(r.control) ||
      !isFiniteNum(r.handling) ||
      !isFiniteNum(r.forgiveness) ||
      !isFiniteNum(r.comfort)
    ) {
      return false;
    }
  }

  if (
    typeof params.brand !== "string" ||
    typeof params.shape !== "string" ||
    typeof params.material !== "string" ||
    !VALID_MATERIALS.has(params.material) ||
    !isFiniteNum(params.year) ||
    !isFiniteNum(params.power) ||
    !isFiniteNum(params.control) ||
    !isFiniteNum(params.handling) ||
    !isFiniteNum(params.forgiveness) ||
    !isFiniteNum(params.comfort) ||
    !isFiniteNum(params.maxBudget)
  ) {
    return false;
  }

  return true;
}

export default function HomeClient() {
  const [lang, setLang] = useState<Language>("id");
  const [currency, setCurrency] = useState<Currency>("IDR");
  const [isDark, setIsDark] = useState<boolean>(false);

  const [brands, setBrands] = useState<string[]>(DEFAULT_BRANDS);
  const [brand, setBrand] = useState<string>("");
  const [shape, setShape] = useState<string>("");
  const [material, setMaterial] = useState<MaterialOption>("auto");
  const [releaseYear, setReleaseYear] = useState<number>(2026);
  const [power, setPower] = useState<number>(70);
  const [control, setControl] = useState<number>(70);
  const [handling, setHandling] = useState<number>(70);
  const [forgiveness, setForgiveness] = useState<number>(65);
  const [comfort, setComfort] = useState<number>(65);
  const [maxBudget, setMaxBudget] = useState<number | null>(null);
  const [selectedPreset, setSelectedPreset] = useState<PlaystylePreset | null>(null);

  const [activeModal, setActiveModal] = useState<ActiveModal>(null);
  const [mountedModals, setMountedModals] = useState<
    Partial<Record<Exclude<ActiveModal, null>, boolean>>
  >({});

  useEffect(() => {
    if (!activeModal) return;
    setMountedModals((prev) => (prev[activeModal] ? prev : { ...prev, [activeModal]: true }));
  }, [activeModal]);
  const { count: shortlistCount } = useShortlist();
  const [explorerInitialBrand, setExplorerInitialBrand] = useState<string | undefined>(undefined);
  const [explorerInitialShape, setExplorerInitialShape] = useState<string | undefined>(undefined);
  const [isMenuOpen, setIsMenuOpen] = useState<boolean>(false);
  const [isNavbarScrolled, setIsNavbarScrolled] = useState<boolean>(false);

  const [compareRacketA, setCompareRacketA] = useState<CompareRacket | null>(null);
  const [compareRacketB, setCompareRacketB] = useState<CompareRacket | null>(null);
  const [selectedRadarRacket, setSelectedRadarRacket] = useState<RecommendationItem | null>(null);

  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<PredictionResult | null>(null);
  const [appliedParams, setAppliedParams] = useState<AppliedPredictionParams | null>(null);
  const [resultSource, setResultSource] = useState<ResultSource>("calculator");
  const [quizAnswers, setQuizAnswers] = useState<QuizAnswers | null>(null);

  const prefersReducedMotion = useReducedMotion();
  const lastQueryRef = useRef<PredictQuery | null>(null);
  const predictAbortRef = useRef<AbortController | null>(null);
  const scrollTimerRef = useRef<number | null>(null);

  const apiUrl = process.env.NEXT_PUBLIC_API_URL || "/api";

  const syncShareableUrl = useCallback(
    (params: {
      brand: string;
      shape: string;
      material: MaterialOption;
      year: number;
      power: number;
      control: number;
      handling: number;
      forgiveness: number;
      comfort: number;
      maxBudget: number;
    }) => {
      if (typeof window === "undefined") return;
      const qs = buildPredictionQueryString(params);
      const nextPath = qs ? `${window.location.pathname}?${qs}` : window.location.pathname;
      window.history.replaceState(null, "", nextPath);
    },
    []
  );

  const executePrediction = useCallback(
    async (
      params: PredictQuery,
      options?: {
        langOverride?: Language;
        scrollToResults?: boolean;
        syncUrl?: boolean;
        source?: ResultSource;
        quizAnswersOverride?: QuizAnswers | null;
      }
    ) => {
      const effectiveLang = options?.langOverride ?? lang;
      const shouldScroll = options?.scrollToResults ?? true;
      const shouldSyncUrl = options?.syncUrl ?? true;
      const resolvedSource = options?.source ?? resultSource;
      const resolvedQuizAnswers =
        options?.quizAnswersOverride !== undefined ? options.quizAnswersOverride : quizAnswers;

      setLoading(true);
      setError(null);
      lastQueryRef.current = { ...params };

      const resolvedYear = params.year !== undefined ? params.year : releaseYear;
      const resolvedMaterial = (
        params.material !== undefined ? params.material : material
      ) as MaterialOption;
      const resolvedBudget =
        params.maxBudget !== undefined ? params.maxBudget : maxBudget ?? 0;

      if (shouldSyncUrl) {
        syncShareableUrl({
          brand: params.brand,
          shape: params.shape || "teardrop",
          material: resolvedMaterial,
          year: resolvedYear,
          power: params.power,
          control: params.control,
          handling: params.handling,
          forgiveness: params.forgiveness,
          comfort: params.comfort,
          maxBudget: resolvedBudget,
        });
      }

      const payload = {
        ...params,
        year: resolvedYear,
        material: resolvedMaterial,
        max_budget: resolvedBudget,
        lang: effectiveLang,
      };

      predictAbortRef.current?.abort();
      const controller = new AbortController();
      predictAbortRef.current = controller;
      let timedOut = false;
      const timeoutId = window.setTimeout(() => {
        timedOut = true;
        controller.abort();
      }, 10000);

      try {
        const response = await fetch(`${apiUrl}/predict`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: controller.signal,
          body: JSON.stringify(payload),
        });

        if (!response.ok) {
          const errData = await response.json().catch(() => null);
          throw new Error(errData?.detail || translations[effectiveLang].form.connectionError);
        }

        const data: PredictionResult = await response.json();
        if (predictAbortRef.current !== controller) return;
        const committedParams: AppliedPredictionParams = {
          brand: params.brand,
          shape: params.shape || "teardrop",
          material: resolvedMaterial,
          year: resolvedYear,
          power: params.power,
          control: params.control,
          handling: params.handling,
          forgiveness: params.forgiveness,
          comfort: params.comfort,
          maxBudget: resolvedBudget,
        };
        setResult(data);
        setAppliedParams(committedParams);
        setResultSource(resolvedSource);
        setSelectedRadarRacket(null);

        const sessionPayload: PersistedRecommendationSession = {
          result: data,
          source: resolvedSource,
          lang: effectiveLang,
          quizAnswers: resolvedSource === "quiz" ? resolvedQuizAnswers : null,
          params: committedParams,
        };
        safeSessionStorageSet(RECOMMENDATION_SESSION_KEY, JSON.stringify(sessionPayload));

        if (shouldScroll) {
          if (scrollTimerRef.current !== null) window.clearTimeout(scrollTimerRef.current);
          scrollTimerRef.current = window.setTimeout(() => {
            scrollTimerRef.current = null;
            if (typeof window !== "undefined") {
              scrollToElementSmooth(
                document.getElementById("valuation-dock"),
                Boolean(prefersReducedMotion)
              );
            }
          }, 120);
        }
      } catch (err: unknown) {
        if (err instanceof DOMException && err.name === "AbortError") {
          if (timedOut) {
            setError(
              effectiveLang === "id"
                ? "Koneksi terlalu lama merespons. Coba ulangi sebentar lagi."
                : "The request took too long. Please try again."
            );
          }
          return;
        }
        setError(
          err instanceof Error ? err.message : translations[effectiveLang].form.connectionError
        );
      } finally {
        window.clearTimeout(timeoutId);
        if (predictAbortRef.current === controller) {
          setLoading(false);
        }
      }
    },
    [
      apiUrl,
      lang,
      material,
      maxBudget,
      prefersReducedMotion,
      quizAnswers,
      releaseYear,
      resultSource,
      syncShareableUrl,
    ]
  );

  // Hydrate persisted user preferences & optional shareable URL query state
  useEffect(() => {
    let cancelled = false;

    const savedTheme = safeLocalStorageGet("padel_ai_theme");
    if (savedTheme === "dark") {
      setIsDark(true);
      document.documentElement.classList.add("dark");
    } else {
      setIsDark(false);
      document.documentElement.classList.remove("dark");
    }

    let initialLang: Language = "id";
    const savedLang = safeLocalStorageGet("padel_ai_lang") as Language | null;
    if (savedLang === "id" || savedLang === "en") {
      initialLang = savedLang;
      setLang(savedLang);
      document.documentElement.lang = savedLang;
    }

    const savedCurrency = safeLocalStorageGet("padel_ai_currency") as Currency | null;
    if (savedCurrency === "EUR" || savedCurrency === "IDR" || savedCurrency === "USD") {
      setCurrency(savedCurrency);
    }

    let hasCompareQuery = false;
    let hasPredictionQuery = false;

    if (window.location.search) {
      const comparePair = parseCompareQueryString(window.location.search);
      if (comparePair) {
        hasCompareQuery = true;
        void import("@/lib/rackets").then(({ getRacketBySlug }) => {
          if (cancelled) return;
          const foundA = getRacketBySlug(comparePair[0]);
          const foundB = getRacketBySlug(comparePair[1]);
          if (foundA && foundB) {
            setCompareRacketA(foundA);
            setCompareRacketB(foundB);
            setActiveModal("compare");
          }
        });
      }

      const openTarget = parseOpenModalQuery(window.location.search);
      if (openTarget && !hasCompareQuery) {
        const sp = new URLSearchParams(window.location.search);
        const requestedBrand = sp.get("brand")?.trim() || undefined;
        const requestedShape = sp.get("shape")?.trim() || undefined;
        sp.delete("open");
        if (openTarget === "catalog") {
          sp.delete("brand");
          sp.delete("shape");
        }
        const cleanSearch = sp.toString();
        window.history.replaceState(
          null,
          "",
          cleanSearch ? `${window.location.pathname}?${cleanSearch}` : window.location.pathname
        );
        if (openTarget === "catalog") {
          setExplorerInitialBrand(requestedBrand);
          setExplorerInitialShape(requestedShape);
          setActiveModal("explorer");
        } else {
          setActiveModal(openTarget);
        }
      }

      const parsed = parsePredictionQueryString(window.location.search);
      if (parsed) {
        hasPredictionQuery = true;
        setBrand(parsed.brand);
        setShape(parsed.shape);
        setMaterial(parsed.material);
        setReleaseYear(parsed.year);
        setPower(parsed.power);
        setControl(parsed.control);
        setHandling(parsed.handling);
        setForgiveness(parsed.forgiveness);
        setComfort(parsed.comfort);
        setMaxBudget(parsed.maxBudget > 0 ? parsed.maxBudget : null);
        void executePrediction(parsed, {
          langOverride: initialLang,
          scrollToResults: true,
          syncUrl: false,
          source: "calculator",
        });
      }
    }

    // Restore active recommendations from sessionStorage (skip when opening direct ?compare= or prediction share links)
    if (!hasCompareQuery && !hasPredictionQuery) {
      const rawSession = safeSessionStorageGet(RECOMMENDATION_SESSION_KEY);
      if (rawSession) {
        try {
          const parsedSession: unknown = JSON.parse(rawSession);
          if (isValidPersistedSession(parsedSession)) {
            const p = parsedSession.params;
            const restoredSource: ResultSource = parsedSession.source === "quiz" ? "quiz" : "calculator";
            const restoredQuizAnswers = parsedSession.quizAnswers ?? null;
            setBrand(p.brand);
            setShape(p.shape);
            setMaterial(p.material);
            setReleaseYear(p.year);
            setPower(p.power);
            setControl(p.control);
            setHandling(p.handling);
            setForgiveness(p.forgiveness);
            setComfort(p.comfort);
            setMaxBudget(p.maxBudget > 0 ? p.maxBudget : null);
            setResultSource(restoredSource);
            setQuizAnswers(restoredQuizAnswers);
            setAppliedParams(p);
            lastQueryRef.current = {
              brand: p.brand,
              shape: p.shape,
              material: p.material,
              year: p.year,
              power: p.power,
              control: p.control,
              handling: p.handling,
              forgiveness: p.forgiveness,
              comfort: p.comfort,
              maxBudget: p.maxBudget,
            };
            setResult(parsedSession.result);

            // Re-sync localized ML explanations silently if language changed on another page (e.g. /rackets/[slug])
            if (parsedSession.lang && parsedSession.lang !== initialLang) {
              void executePrediction(p, {
                langOverride: initialLang,
                scrollToResults: false,
                syncUrl: false,
                source: restoredSource,
                quizAnswersOverride: restoredQuizAnswers,
              });
            }
          } else {
            safeSessionStorageRemove(RECOMMENDATION_SESSION_KEY);
          }
        } catch {
          safeSessionStorageRemove(RECOMMENDATION_SESSION_KEY);
        }
      }
    }

    // Sync cross-tab theme/language/currency changes
    const handleStorageSync = (e: StorageEvent) => {
      if (e.key === "padel_ai_theme") {
        const dark = e.newValue === "dark";
        setIsDark(dark);
        document.documentElement.classList.toggle("dark", dark);
      } else if (e.key === "padel_ai_lang" && (e.newValue === "id" || e.newValue === "en")) {
        setLang(e.newValue);
        document.documentElement.lang = e.newValue;
      } else if (
        e.key === "padel_ai_currency" &&
        (e.newValue === "IDR" || e.newValue === "EUR" || e.newValue === "USD")
      ) {
        setCurrency(e.newValue);
      }
    };
    window.addEventListener("storage", handleStorageSync);
    return () => {
      cancelled = true;
      window.removeEventListener("storage", handleStorageSync);
    };
    // Run once on initial client mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    let rafId: number | null = null;
    const syncNavbarScroll = () => {
      rafId = null;
      const scrolled = window.scrollY > 36;
      setIsNavbarScrolled((prev) => (prev === scrolled ? prev : scrolled));
    };
    const onScroll = () => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(syncNavbarScroll);
    };
    syncNavbarScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }, []);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (!(e.target instanceof Element) || !e.target.closest("#header-menu-container")) {
        setIsMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    const fetchMetadata = async () => {
      try {
        const res = await fetch(`${apiUrl}/metadata`);
        if (res.ok && !cancelled) {
          const data = await res.json();
          if (data.brands && data.brands.length > 0) setBrands(data.brands);
        }
      } catch {
        // Fallback to default brand list
      }
    };
    const timer = window.setTimeout(fetchMetadata, 3000);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [apiUrl]);

  useEffect(() => {
    return () => {
      predictAbortRef.current?.abort();
      if (scrollTimerRef.current !== null) window.clearTimeout(scrollTimerRef.current);
    };
  }, []);

  const setThemeMode = (nextDark: boolean) => {
    if (nextDark === isDark) return;
    setIsDark(nextDark);
    document.documentElement.classList.toggle("dark", nextDark);
    safeLocalStorageSet("padel_ai_theme", nextDark ? "dark" : "light");
  };

  const toggleLanguage = (targetLang: Language) => {
    setLang(targetLang);
    document.documentElement.lang = targetLang;
    safeLocalStorageSet("padel_ai_lang", targetLang);

    if (result && lastQueryRef.current) {
      void executePrediction(lastQueryRef.current, {
        langOverride: targetLang,
        scrollToResults: false,
        syncUrl: false,
      });
    }
  };

  const toggleCurrency = (targetCurrency: Currency) => {
    setCurrency(targetCurrency);
    safeLocalStorageSet("padel_ai_currency", targetCurrency);
  };

  const handleSelectPreset = (preset: PlaystylePreset) => {
    setSelectedPreset(preset);
    if (preset === "beginner") {
      setShape("round");
      setMaterial("fiberglass");
      setPower(45);
      setControl(85);
      setHandling(80);
      setForgiveness(85);
      setComfort(85);
    } else if (preset === "allround") {
      setShape("teardrop");
      setMaterial("carbon");
      setPower(70);
      setControl(70);
      setHandling(70);
      setForgiveness(65);
      setComfort(65);
    } else if (preset === "control") {
      setShape("round");
      setMaterial("carbon");
      setPower(55);
      setControl(88);
      setHandling(82);
      setForgiveness(80);
      setComfort(78);
    } else if (preset === "power") {
      setShape("diamond");
      setMaterial("premium_carbon");
      setPower(90);
      setControl(52);
      setHandling(55);
      setForgiveness(42);
      setComfort(50);
    }
  };

  const handleCloseRecommendations = () => {
    predictAbortRef.current?.abort();
    if (scrollTimerRef.current !== null) {
      window.clearTimeout(scrollTimerRef.current);
      scrollTimerRef.current = null;
    }
    setLoading(false);
    setResult(null);
    setAppliedParams(null);
    setSelectedRadarRacket(null);
    setError(null);
    safeSessionStorageRemove(RECOMMENDATION_SESSION_KEY);
    if (typeof window !== "undefined" && window.location.search) {
      const remaining = stripPredictionQueryParams(window.location.search);
      const nextUrl = remaining
        ? `${window.location.pathname}?${remaining}`
        : window.location.pathname;
      window.history.replaceState(null, "", nextUrl);
    }
  };

  const handleResetCalculator = () => {
    setBrand("");
    setShape("");
    setMaterial("auto");
    setReleaseYear(2026);
    setPower(70);
    setControl(70);
    setHandling(70);
    setForgiveness(65);
    setComfort(65);
    setMaxBudget(null);
    setSelectedPreset(null);
  };

  const handlePredict = async (e: React.FormEvent) => {
    e.preventDefault();
    await executePrediction(
      {
        brand,
        shape: shape || "teardrop",
        power,
        control,
        handling,
        forgiveness,
        comfort,
        year: releaseYear,
        material,
        maxBudget: maxBudget ?? 0,
      },
      { source: "calculator", quizAnswersOverride: null }
    );
  };

  const handleQuizFinish = (quizConfig: {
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
  }) => {
    setSelectedPreset(null);
    setBrand(quizConfig.brand);
    setShape(quizConfig.shape);
    setMaterial(quizConfig.material);
    setPower(quizConfig.power);
    setControl(quizConfig.control);
    setHandling(quizConfig.handling);
    setForgiveness(quizConfig.forgiveness);
    setComfort(quizConfig.comfort);
    setMaxBudget(quizConfig.maxBudget);
    setQuizAnswers(quizConfig.answers);

    void executePrediction(quizConfig, {
      source: "quiz",
      quizAnswersOverride: quizConfig.answers,
    });
  };

  const handleLoadRacketIntoSimulator = (racket: {
    brand: string;
    shape: string;
    year?: number;
    material?: string;
    power: number;
    control: number;
    handling: number;
    forgiveness: number;
    comfort: number;
  }) => {
    const validMat: MaterialOption =
      racket.material === "fiberglass" ||
      racket.material === "carbon" ||
      racket.material === "premium_carbon"
        ? racket.material
        : "auto";
    const validYr = racket.year && racket.year >= 2023 && racket.year <= 2027 ? racket.year : 2026;
    setSelectedPreset(null);
    setBrand(racket.brand);
    setShape(racket.shape);
    setMaterial(validMat);
    setReleaseYear(validYr);
    setPower(racket.power);
    setControl(racket.control);
    setHandling(racket.handling);
    setForgiveness(racket.forgiveness);
    setComfort(racket.comfort);
    setMaxBudget(null);

    void executePrediction(
      { ...racket, year: validYr, material: validMat, maxBudget: 0 },
      { source: "calculator", quizAnswersOverride: null }
    );
  };

  const handleOpenCompare = (racketA: CompareRacket, racketB?: CompareRacket) => {
    setCompareRacketA(racketA);
    setCompareRacketB(racketB || null);
    setActiveModal("compare");
  };

  const handleOpenCatalog = (filter?: { brand?: string; shape?: string }) => {
    setExplorerInitialBrand(filter?.brand);
    setExplorerInitialShape(filter?.shape);
    setActiveModal("explorer");
  };

  // Isolate displayed results from unsubmitted draft edits inside ManualCalculatorModal
  const displayParams: AppliedPredictionParams = appliedParams ?? {
    brand,
    shape: shape || "teardrop",
    material,
    year: releaseYear,
    power,
    control,
    handling,
    forgiveness,
    comfort,
    maxBudget: maxBudget ?? 0,
  };

  const filteredRecommendations = result?.recommendations
    ? displayParams.maxBudget > 0
      ? result.recommendations.filter((r) => r.price <= displayParams.maxBudget || r.price === 0)
      : result.recommendations
    : [];

  const activeRadarRacket =
    selectedRadarRacket && filteredRecommendations.some((r) => r.name === selectedRadarRacket.name)
      ? selectedRadarRacket
      : filteredRecommendations[0] || result?.recommendations[0] || null;

  const currentShareQuery = buildPredictionQueryString(displayParams);
  const shareUrl = currentShareQuery ? `${SITE_ORIGIN}/?${currentShareQuery}` : SITE_ORIGIN;

  return (
    <div className="min-h-screen bg-paper text-ink antialiased selection:bg-ink selection:text-paper transition-colors duration-150 flex flex-col overflow-x-clip">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2.5 focus:rounded-full focus:bg-ink focus:text-paper focus:text-xs focus:font-semibold focus:shadow-lg"
      >
        {lang === "id" ? "Langsung ke konten utama" : "Skip to main content"}
      </a>

      <Navbar
        lang={lang}
        currency={currency}
        isDark={isDark}
        isScrolled={isNavbarScrolled}
        hasHeroDock
        isMenuOpen={isMenuOpen}
        setIsMenuOpen={setIsMenuOpen}
        onLogoClick={() => {
          setIsMenuOpen(false);
          scrollToTopSmooth(Boolean(prefersReducedMotion));
        }}
        onOpenSearch={() => handleOpenCatalog()}
        onSelectCurrency={toggleCurrency}
        onSelectLanguage={toggleLanguage}
        onSetDark={setThemeMode}
        shortlistCount={shortlistCount}
        onOpenShortlist={() => setActiveModal("shortlist")}
      />

      <main id="main-content" tabIndex={-1} className="flex-1 w-full focus:outline-none">
        <HeroSection lang={lang} onStartQuiz={() => setActiveModal("quiz")} />

        {/* Rising Editorial Sheet: slides cleanly up over the sticky Hero for tactile curtain parallax */}
        <div className="relative z-10 bg-paper border-t border-rule/80 pb-20 sm:pb-24">
          <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <FloatingTelemetryRail
            lang={lang}
            onOpenCatalog={() => handleOpenCatalog()}
            onOpenCompare={() => setActiveModal("compare")}
            onOpenCalculator={() => setActiveModal("calculator")}
          />

          {/* Loading Skeleton & Error State (outside collapsible active-results AnimatePresence) */}
          {!result && (loading || error) && (
            <ValuationDock
              lang={lang}
              currency={currency}
              loading={loading}
              error={error}
              canRetry={Boolean(lastQueryRef.current)}
              onRetry={() => {
                if (lastQueryRef.current) {
                  void executePrediction(lastQueryRef.current);
                }
              }}
              result={null}
              activeRadarRacket={null}
              userSpecs={{
                power: displayParams.power,
                control: displayParams.control,
                handling: displayParams.handling,
                forgiveness: displayParams.forgiveness,
                comfort: displayParams.comfort,
              }}
              onOpenStoryCard={() => setActiveModal("story")}
            />
          )}

          {/* Active Valuation + Recommendation Results with Smooth Collapse on Close */}
          <AnimatePresence initial={false}>
            {result && (
              <motion.div
                key="active-recommendation-bundle"
                initial={prefersReducedMotion ? false : { opacity: 0, height: 0, overflow: "hidden" }}
                animate={{ opacity: 1, height: "auto", transitionEnd: { overflow: "visible" } }}
                exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, height: 0, overflow: "hidden" }}
                transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              >
                <ValuationDock
                  lang={lang}
                  currency={currency}
                  loading={loading}
                  error={error}
                  canRetry={Boolean(lastQueryRef.current)}
                  onRetry={() => {
                    if (lastQueryRef.current) {
                      void executePrediction(lastQueryRef.current);
                    }
                  }}
                  result={result}
                  activeRadarRacket={activeRadarRacket}
                  userSpecs={{
                    power: displayParams.power,
                    control: displayParams.control,
                    handling: displayParams.handling,
                    forgiveness: displayParams.forgiveness,
                    comfort: displayParams.comfort,
                  }}
                  onOpenStoryCard={() => setActiveModal("story")}
                />

                <RecommendationResults
                  recommendations={filteredRecommendations}
                  activeRadarRacket={activeRadarRacket}
                  lang={lang}
                  currency={currency}
                  resultSource={resultSource}
                  onEditSource={() => {
                    if (resultSource === "quiz") {
                      setActiveModal("quiz");
                    } else {
                      setActiveModal("calculator");
                    }
                  }}
                  onCloseResults={handleCloseRecommendations}
                  onSelectRadar={setSelectedRadarRacket}
                  onOpenCompare={handleOpenCompare}
                  onResetBudget={() => {
                    setMaxBudget(0);
                    void executePrediction({
                      brand: displayParams.brand,
                      shape: displayParams.shape || "teardrop",
                      power: displayParams.power,
                      control: displayParams.control,
                      handling: displayParams.handling,
                      forgiveness: displayParams.forgiveness,
                      comfort: displayParams.comfort,
                      year: displayParams.year,
                      material: displayParams.material,
                      maxBudget: 0,
                    });
                  }}
                />
              </motion.div>
            )}
          </AnimatePresence>

          {/* Editorial Landing Showcase: Featured Rackets · Sweet-Spot Lab · 21 Brands */}
          <div className={result ? "mt-12 sm:mt-14 pt-10 sm:pt-12 border-t border-rule" : "mt-2 sm:mt-4"}>
            <LandingShowcase
              lang={lang}
              currency={currency}
              brands={brands}
              onOpenCatalog={handleOpenCatalog}
              onSelectRacketForTest={handleLoadRacketIntoSimulator}
              onCompareRacket={(r) => handleOpenCompare(r)}
            />
          </div>
          </div>
        </div>
      </main>

      {/* Lazy-Loaded Modals (mounted on first open so ModalShell AnimatePresence exit transitions play cleanly) */}
      {mountedModals.calculator && (
        <ManualCalculatorModal
          isOpen={activeModal === "calculator"}
          onClose={() => setActiveModal(null)}
          lang={lang}
          currency={currency}
          brands={brands}
          brand={brand}
          setBrand={setBrand}
          shape={shape}
          setShape={setShape}
          material={material}
          setMaterial={setMaterial}
          releaseYear={releaseYear}
          setReleaseYear={setReleaseYear}
          power={power}
          setPower={setPower}
          control={control}
          setControl={setControl}
          handling={handling}
          setHandling={setHandling}
          forgiveness={forgiveness}
          setForgiveness={setForgiveness}
          comfort={comfort}
          setComfort={setComfort}
          maxBudget={maxBudget}
          setMaxBudget={setMaxBudget}
          selectedPreset={selectedPreset}
          setSelectedPreset={setSelectedPreset}
          onSelectPreset={handleSelectPreset}
          onReset={handleResetCalculator}
          onSubmit={handlePredict}
          loading={loading}
        />
      )}

      {mountedModals.quiz && (
        <QuizModal
          isOpen={activeModal === "quiz"}
          onClose={() => setActiveModal(null)}
          lang={lang}
          currency={currency}
          brands={brands}
          initialAnswers={quizAnswers}
          onApplyQuiz={handleQuizFinish}
        />
      )}

      {result && mountedModals.story && (
        <StoryCardModal
          isOpen={activeModal === "story"}
          onClose={() => setActiveModal(null)}
          lang={lang}
          currency={currency}
          isDark={isDark}
          specs={{
            power: displayParams.power,
            control: displayParams.control,
            handling: displayParams.handling,
            forgiveness: displayParams.forgiveness,
            comfort: displayParams.comfort,
          }}
          brand={displayParams.brand}
          shape={displayParams.shape}
          topRacket={activeRadarRacket || filteredRecommendations[0] || result.recommendations[0]}
          predictedPrice={result.predicted_price}
          shareUrl={shareUrl}
        />
      )}

      {mountedModals.compare && (
        <CompareModal
          isOpen={activeModal === "compare"}
          onClose={() => setActiveModal(null)}
          lang={lang}
          currency={currency}
          racketA={compareRacketA}
          racketB={compareRacketB}
        />
      )}

      {mountedModals.explorer && (
        <RacketExplorerModal
          isOpen={activeModal === "explorer"}
          onClose={() => setActiveModal(null)}
          lang={lang}
          currency={currency}
          initialBrand={explorerInitialBrand}
          initialShape={explorerInitialShape}
          onSelectRacketForTest={handleLoadRacketIntoSimulator}
          onCompareRacket={(r) => handleOpenCompare(r)}
        />
      )}

      {mountedModals.shortlist && (
        <ShortlistModal
          isOpen={activeModal === "shortlist"}
          onClose={() => setActiveModal(null)}
          lang={lang}
          currency={currency}
          onOpenCatalog={() => handleOpenCatalog()}
          onSelectRacketForTest={handleLoadRacketIntoSimulator}
          onComparePair={(a, b) => handleOpenCompare(a, b)}
        />
      )}

      <ShortlistToast lang={lang} />

      <PadelBackToTop lang={lang} />

      <SiteFooter />
    </div>
  );
}
