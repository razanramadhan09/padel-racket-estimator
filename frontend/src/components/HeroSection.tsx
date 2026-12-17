"use client";

import React from "react";
import Image from "next/image";
import { ArrowRight } from "lucide-react";
import {
  domAnimation,
  LazyMotion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from "motion/react";
import * as m from "motion/react-m";
import { Language, translations } from "@/app/i18n";

interface HeroSectionProps {
  lang: Language;
  onStartQuiz: () => void;
}

export default function HeroSection({ lang, onStartQuiz }: HeroSectionProps) {
  const prefersReducedMotion = useReducedMotion();

  // Clamp scrollY to [0, 1] BEFORE spring so scrolling back up from deep in the page has zero dead-zone lag
  const { scrollY } = useScroll();
  const clampedProgress = useTransform(scrollY, [0, 520], [0, 1], { clamp: true });
  const smoothProgress = useSpring(clampedProgress, {
    stiffness: 300,
    damping: 36,
    mass: 0.12,
  });

  const heroScrimOpacity = useTransform(smoothProgress, [0, 1], [0, 0.18]);
  const headlineBlockY = useTransform(smoothProgress, [0, 1], [0, -46]);
  const copyOpacity = useTransform(smoothProgress, [0, 1], [1, 0.42]);
  const ctaRowY = useTransform(smoothProgress, [0, 1], [0, -24]);
  const playerStageY = useTransform(smoothProgress, [0, 1], [0, 48]);
  const playerStageScale = useTransform(smoothProgress, [0, 1], [1, 1.07]);

  const t = translations[lang];

  const useParallax = !prefersReducedMotion;
  const headlineLine1 = lang === "id" ? "Raket Padel Sesuai" : "Padel Rackets Built";
  const headlineLine2 = lang === "id" ? "Gaya Mainmu." : "for Your Game.";

  return (
    <LazyMotion features={domAnimation}>
      <section
        className={`relative ${
          useParallax ? "[@media(min-height:600px)]:sticky [@media(min-height:600px)]:top-0" : ""
        } z-0 -mt-[64px] sm:-mt-[68px] w-full overflow-x-clip bg-studio pt-20 sm:pt-24 md:pt-20 lg:pt-20 [@media(max-height:500px)]:pt-16 pb-0`}
      >
        <div className="relative z-10 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-12 items-center md:items-end gap-4 md:gap-6 lg:gap-8">
            {/* Left Copy Column (5 cols on tablet/desktop): Instant FCP/LCP, 2-speed upward parallax */}
            <div className="md:col-span-5 lg:col-span-5 text-left pb-3 sm:pb-4 md:py-12 lg:py-16 xl:py-20 [@media(max-height:500px)]:py-4 md:self-center">
              <m.div
                style={useParallax ? { y: headlineBlockY, opacity: copyOpacity } : undefined}
                className="will-change-transform"
              >
                <h1 className="font-sans text-display-sm min-[375px]:text-display-md lg:text-display-lg xl:text-display-xl font-bold text-ink">
                  <span className="hero-line-1 block whitespace-nowrap">{headlineLine1}</span>
                  <span className="hero-line-2 block">{headlineLine2}</span>
                  <span className="hero-line-3 block mt-1.5 text-rust">{t.hero.titleHighlight}</span>
                </h1>

                <p className="hero-enter-copy text-sm sm:text-base text-ink-2 max-w-[42ch] leading-relaxed mt-3.5 sm:mt-4 [@media(max-height:500px)]:mt-2 [text-wrap:pretty]">
                  {lang === "id"
                    ? "Cek skor power smash, kontrol di net, bentuk kepala, dan estimasi harga sesuai budgetmu."
                    : "Check smash power, net control, head shape, and estimated prices matched to your budget."}
                </p>
              </m.div>

              <m.div
                style={useParallax ? { y: ctaRowY, opacity: copyOpacity } : undefined}
                className="will-change-transform"
              >
                <div className="hero-enter-cta mt-5 sm:mt-6 lg:mt-7 [@media(max-height:500px)]:mt-3.5 flex items-center">
                  <button
                    type="button"
                    onClick={onStartQuiz}
                    className="group w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-6 sm:px-7 py-3 sm:py-3.5 rounded-full bg-ink text-paper hover:bg-rust hover:text-rust-ink active:scale-[0.98] motion-reduce:transform-none text-sm font-bold shadow-cta transition-[background-color,color,transform] duration-150 cursor-pointer min-h-[44px]"
                  >
                    <span>{t.hero.quizCta}</span>
                    <ArrowRight
                      aria-hidden="true"
                      className="w-4 h-4 shrink-0 transition-transform duration-150 group-hover:translate-x-0.5 motion-reduce:transform-none"
                    />
                  </button>
                </div>
              </m.div>
            </div>

            {/* Right Player Stage (7 cols): Strong opposing downward glide + depth zoom with eased alpha mask (0px edge bleed) */}
            <div className="md:col-span-7 lg:col-span-7 relative -mx-4 sm:mx-0 md:-mr-4 lg:-mr-6 isolate overflow-hidden">
              <div className="hero-player-mask relative w-full overflow-hidden">
                <m.div
                  style={useParallax ? { y: playerStageY, scale: playerStageScale } : undefined}
                  className="relative z-[1] w-full aspect-[4/3] sm:aspect-[16/10] md:aspect-[4/3] lg:aspect-[16/10] xl:aspect-[16/9.6] overflow-hidden origin-bottom will-change-transform"
                >
                  <Image
                    src="/hero-editorial-padel.jpg"
                    alt={lang === "id" ? "Pemain padel memegang raket" : "Padel player holding a racket"}
                    width={1344}
                    height={756}
                    priority
                    fetchPriority="high"
                    decoding="async"
                    quality={78}
                    sizes="(max-width: 767px) 100vw, (max-width: 1023px) 58vw, 60vw"
                    className="hero-enter-player w-full h-full object-cover object-[86%_12%] sm:object-[82%_10%] md:object-[80%_8%] lg:object-[78%_8%] mix-blend-multiply dark:mix-blend-normal dark:brightness-[0.84] dark:contrast-[1.08] dark:saturate-[0.94] select-none"
                  />
                </m.div>
              </div>

              {/* Bleed-proof -inset-px edge seal + clean directional Dark Mode transition (zero muddy corners) */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute z-[2] -inset-px"
                style={{
                  boxShadow: "inset 0 0 0 2px var(--color-studio)",
                }}
              />
              <div
                aria-hidden="true"
                className="pointer-events-none hidden dark:block absolute z-[2] -inset-px"
                style={{
                  background:
                    "linear-gradient(to right, rgb(var(--rgb-studio) / 1) 0%, rgb(var(--rgb-studio) / 0.82) 10%, rgb(var(--rgb-studio) / 0.36) 24%, rgb(var(--rgb-studio) / 0.08) 38%, rgb(var(--rgb-studio) / 0) 50%)",
                }}
              />
            </div>
          </div>
        </div>

        {/* Scroll-linked depth dimming scrim as the lower curtain sheet rises over Hero */}
        {useParallax && (
          <m.div
            aria-hidden="true"
            style={{ opacity: heroScrimOpacity }}
            className="pointer-events-none absolute inset-0 z-20 bg-ink dark:bg-scrim"
          />
        )}
      </section>
    </LazyMotion>
  );
}
