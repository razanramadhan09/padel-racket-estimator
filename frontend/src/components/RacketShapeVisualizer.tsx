"use client";

import React, { useState, useEffect } from "react";
import { Language } from "@/app/i18n";
import { Zap, Target, Shield, Compass, ChevronLeft, ChevronRight } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";

interface RacketShapeVisualizerProps {
  shape: string;
  lang: Language;
}

export default function RacketShapeVisualizer({
  shape,
  lang,
}: RacketShapeVisualizerProps) {
  const [activeSlide, setActiveSlide] = useState(0);
  const [touchStartX, setTouchStartX] = useState<number | null>(null);

  useEffect(() => {
    setActiveSlide(0);
  }, [shape]);

  if (!shape) {
    return (
      <div className="p-5 rounded-xl bg-paper-2/75 text-center">
        <div className="w-9 h-9 mx-auto mb-2 rounded-lg bg-plate text-ink flex items-center justify-center">
          <Compass aria-hidden="true" className="w-4 h-4" />
        </div>
        <div className="text-xs font-bold text-ink">
          {lang === "id" ? "Pilih Bentuk Kepala Raket" : "Select Frame Shape"}
        </div>
        <p className="text-xs text-muted mt-1 max-w-xs mx-auto leading-relaxed">
          {lang === "id"
            ? "Pilih Diamond, Teardrop, Round, atau Hybrid untuk melihat letak sweet spot."
            : "Pick Diamond, Teardrop, Round, or Hybrid to see sweet spot placement."}
        </p>
      </div>
    );
  }

  const currentShape = shape.toLowerCase();

  const shapeData = {
    diamond: {
      name: "Diamond",
      tag: lang === "id" ? "Berat di kepala" : "Head-heavy",
      badgeClass: "bg-rust-soft text-rust",
      balanceText: lang === "id" ? "Titik berat tinggi (265–275mm)" : "High balance (265–275mm)",
      sweetSpotText: lang === "id" ? "Sweet spot kecil di bagian atas" : "Compact upper sweet spot",
      leverage: lang === "id" ? "Tenaga smash maksimal" : "Maximum smash power",
      agility: lang === "id" ? "Butuh teknik ayunan yang mantap" : "More demanding to swing",
      vibration: lang === "id" ? "Redaman standar" : "Standard dampening",
      dotColor: "var(--color-accent)",
      sweetSpotY: 72,
      sweetSpotR: 30,
      balanceArrowY: 65,
    },
    teardrop: {
      name: "Teardrop",
      tag: lang === "id" ? "Seimbang" : "Balanced",
      badgeClass: "bg-rust-soft text-rust",
      balanceText: lang === "id" ? "Titik berat tengah (260–268mm)" : "Even balance (260–268mm)",
      sweetSpotText: lang === "id" ? "Sweet spot menengah–atas" : "Mid-to-upper sweet spot",
      leverage: lang === "id" ? "Seimbang antara serang & bertahan" : "Balanced power and control",
      agility: lang === "id" ? "Cukup lincah di net maupun belakang" : "Comfortable across the court",
      vibration: lang === "id" ? "Redaman stabil & nyaman" : "Smooth impact feel",
      dotColor: "var(--color-accent)",
      sweetSpotY: 88,
      sweetSpotR: 34,
      balanceArrowY: 85,
    },
    round: {
      name: "Round",
      tag: lang === "id" ? "Kontrol maksimal" : "Max control",
      badgeClass: "bg-rust-soft text-rust",
      balanceText: lang === "id" ? "Titik berat rendah (250–260mm)" : "Low balance (250–260mm)",
      sweetSpotText: lang === "id" ? "Sweet spot luas di tengah" : "Wide central sweet spot",
      leverage: lang === "id" ? "Mudah mengarahkan bola" : "Accurate ball placement",
      agility: lang === "id" ? "Ringan & cepat saat refleks" : "Fast, easy handling",
      vibration: lang === "id" ? "Nyaman & ramah di siku" : "Gentle on the arm",
      dotColor: "var(--color-accent)",
      sweetSpotY: 82,
      sweetSpotR: 38,
      balanceArrowY: 98,
    },
    hybrid: {
      name: "Hybrid",
      tag: lang === "id" ? "Serba bisa" : "Versatile",
      badgeClass: "bg-rust-soft text-rust",
      balanceText: lang === "id" ? "Titik berat menengah (262–270mm)" : "Mid balance (262–270mm)",
      sweetSpotText: lang === "id" ? "Sweet spot lebar di tengah–atas" : "Wide mid-upper sweet spot",
      leverage: lang === "id" ? "Gabungan kontrol Round & tenaga Teardrop" : "Blends Round control with Teardrop punch",
      agility: lang === "id" ? "Lincah untuk transisi cepat" : "Easy to maneuver in rallies",
      vibration: lang === "id" ? "Nyaman di berbagai tempo" : "Comfortable across tempos",
      dotColor: "var(--color-accent)",
      sweetSpotY: 82,
      sweetSpotR: 33,
      balanceArrowY: 80,
    },
  }[currentShape] || {
    name: "Hybrid",
    tag: "Balanced",
    badgeClass: "bg-rust-soft text-rust",
    balanceText: "Even balance",
    sweetSpotText: "Central zone",
    leverage: "Balanced",
    agility: "Moderate",
    vibration: "Balanced",
    dotColor: "var(--color-accent)",
    sweetSpotY: 85,
    sweetSpotR: 34,
    balanceArrowY: 85,
  };

  const specsList = [
    {
      id: "balance",
      icon: Compass,
      label: lang === "id" ? "Titik Berat" : "Balance Point",
      value: shapeData.balanceText,
      desc:
        currentShape === "diamond"
          ? (lang === "id" ? "Bobot terkumpul di atas kepala raket sehingga ayunan smash terasa lebih bertenaga." : "Weight sits toward the top of the head for stronger smash momentum.")
          : currentShape === "round"
          ? (lang === "id" ? "Bobot dekat ke gagang sehingga raket terasa ringan dan cepat digerakkan saat bertahan." : "Weight sits closer to the handle for light, quick defensive swings.")
          : currentShape === "teardrop"
          ? (lang === "id" ? "Bobot berada di tengah, enak dipakai bergantian untuk bertahan maupun menyerang di net." : "Weight sits in the middle, making it easy to switch between defense and attack.")
          : (lang === "id" ? "Bobot sedikit di atas tengah, terasa stabil tapi tetap ringan untuk manuver cepat." : "Weight sits slightly above center, staying stable without feeling sluggish."),
    },
    {
      id: "sweetspot",
      icon: Target,
      label: lang === "id" ? "Sweet Spot" : "Sweet Spot",
      value: shapeData.sweetSpotText,
      desc:
        currentShape === "diamond"
          ? (lang === "id" ? "Area pukul terbaik berada di atas, sangat kencang jika pas, tapi kurang toleran saat meleset." : "Best hitting zone sits high, hitting hard when centered and less forgiving off-center.")
          : currentShape === "round"
          ? (lang === "id" ? "Area pukul paling luas di tengah, sehingga bola tetap keluar rapi meski pukulan belum sempurna." : "Widest hitting zone in the center, keeping shots steady even on off-center hits.")
          : currentShape === "teardrop"
          ? (lang === "id" ? "Area pukul cukup lebar dari tengah ke atas, nyaman untuk volley maupun lob." : "Generous mid-to-upper hitting zone, comfortable for both volleys and lobs.")
          : (lang === "id" ? "Area pukul lebih lebar daripada Teardrop biasa, tapi masih punya dorongan untuk menyerang." : "Slightly wider hitting zone than a classic Teardrop while keeping attacking punch."),
    },
    {
      id: "leverage",
      icon: Zap,
      label: lang === "id" ? "Karakter Pukulan" : "Shot Feel",
      value: shapeData.leverage,
      desc:
        currentShape === "diamond"
          ? (lang === "id" ? "Paling mudah menghasilkan smash kencang dan bola pantul keluar lapangan." : "Best suited for flat smashes and finishing high balls at the net.")
          : currentShape === "round"
          ? (lang === "id" ? "Sangat enak untuk menaruh bola ke sudut, lob akurat, dan permainan tenang." : "Makes it easy to place lobs, chiquitas, and controlled shots into tight corners.")
          : currentShape === "teardrop"
          ? (lang === "id" ? "Tenaga keluar cukup kuat tanpa membuat bola sulit dikendalikan." : "Gives solid ball speed without sacrificing control.")
          : (lang === "id" ? "Enak untuk pemain yang ingin kontrol rapi tapi tetap punya tenaga saat ada peluang smash." : "Great if you want reliable control with enough pop to put away short balls."),
    },
    {
      id: "agility",
      icon: Shield,
      label: lang === "id" ? "Kelincahan" : "Handling",
      value: shapeData.agility,
      desc:
        currentShape === "diamond"
          ? (lang === "id" ? "Terasa lebih berat saat ayunan cepat; cocok untuk pemain yang sudah terbiasa." : "Feels heavier in fast exchanges; best once your swing timing is solid.")
          : currentShape === "round"
          ? (lang === "id" ? "Sangat ringan dan cepat bereaksi saat adu volley jarak dekat di depan net." : "Light and quick to react during fast net volleys and glass defense.")
          : currentShape === "teardrop"
          ? (lang === "id" ? "Cukup lincah untuk bertahan dan tetap mantap saat menutup bola di net." : "Handles smoothly in defense while staying solid when blocking at the net.")
          : (lang === "id" ? "Mudah diarahkan di berbagai posisi tanpa terasa berat di pergelangan." : "Easy to whip around in fast rallies without feeling heavy on the wrist."),
    },
  ];

  return (
    <div className="rounded-xl border border-rule bg-paper-2/45 transition-colors min-w-0 overflow-hidden">
      {/* Visualizer Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 sm:px-4 border-b border-rule/70">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-2.5 h-2.5 rounded-full bg-rust shrink-0" />
          <h3 className="text-sm font-bold text-ink">
            {shapeData.name}
          </h3>
        </div>
        <span
          className={`px-2.5 py-0.5 rounded-full text-xs font-semibold shrink-0 ${shapeData.badgeClass}`}
        >
          {shapeData.tag}
        </span>
      </div>

      <div className="flex flex-col sm:flex-row items-stretch divide-y sm:divide-y-0 sm:divide-x divide-rule/70">
        {/* Left: Schematic SVG Racket Silhouette */}
        <div className="w-full sm:w-[164px] h-[190px] bg-plate/60 p-2.5 flex items-center justify-center shrink-0 relative overflow-hidden">
          {/* Top Label */}
          <span className="absolute top-2 left-2.5 text-xs font-medium text-muted">
            {lang === "id" ? "Ilustrasi 2D" : "2D Preview"}
          </span>

            {/* SVG Frame */}
            <svg
              aria-hidden="true"
              viewBox="0 0 160 210"
              className="w-full h-full overflow-visible"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              {/* Grid Reticle background */}
              <line x1="80" y1="15" x2="80" y2="195" stroke="currentColor" strokeWidth="0.5" strokeDasharray="3 3" className="text-rule" />
              <line x1="20" y1="95" x2="140" y2="95" stroke="currentColor" strokeWidth="0.5" strokeDasharray="3 3" className="text-rule" />

              {/* Racket Handle & Grip */}
              <rect x="74" y="145" width="12" height="50" rx="1" fill="var(--color-ink)" stroke="var(--color-ink)" strokeWidth="1" />
              <line x1="74" y1="155" x2="86" y2="155" stroke="var(--color-plate)" strokeWidth="0.75" strokeOpacity="0.4" />
              <line x1="74" y1="165" x2="86" y2="165" stroke="var(--color-plate)" strokeWidth="0.75" strokeOpacity="0.4" />
              <line x1="74" y1="175" x2="86" y2="175" stroke="var(--color-plate)" strokeWidth="0.75" strokeOpacity="0.4" />
              <line x1="74" y1="185" x2="86" y2="185" stroke="var(--color-plate)" strokeWidth="0.75" strokeOpacity="0.4" />
              <rect x="72" y="195" width="16" height="6" rx="1" fill="var(--color-muted)" stroke="var(--color-ink)" strokeWidth="1" />

              {/* Racket Throat (Heart Bridge) */}
              <path
                d="M62 135 L74 146 L86 146 L98 135 Z"
                fill="rgb(var(--rgb-paper-2))"
                stroke="var(--color-rule)"
                strokeWidth="1.2"
              />
              {/* Throat Core Air-Hole */}
              <polygon
                points="73,141 87,141 80,149"
                fill="var(--color-plate)"
                stroke="var(--color-rule)"
                strokeWidth="1"
              />

              {/* Racket Head Silhouette */}
              {currentShape === "diamond" && (
                <path
                  d="M 80 20 C 132 20, 142 55, 134 100 C 128 128, 104 140, 80 140 C 56 140, 32 128, 26 100 C 18 55, 28 20, 80 20 Z"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  className="text-ink"
                />
              )}
              {currentShape === "round" && (
                <circle
                  cx="80"
                  cy="82"
                  r="56"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  className="text-ink"
                />
              )}
              {currentShape === "teardrop" && (
                <path
                  d="M 80 26 C 126 26, 138 68, 126 108 C 118 132, 98 142, 80 142 C 62 142, 42 132, 34 108 C 22 68, 34 26, 80 26 Z"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  className="text-ink"
                />
              )}
              {currentShape === "hybrid" && (
                <path
                  d="M 80 23 C 130 23, 139 60, 130 104 C 122 130, 100 141, 80 141 C 60 141, 38 130, 30 104 C 21 60, 30 23, 80 23 Z"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  className="text-ink"
                />
              )}

              {/* Perforated Drill Hole Pattern Matrix */}
              <g opacity="0.25" fill="currentColor" className="text-ink">
                <circle cx="65" cy="65" r="1.5" />
                <circle cx="80" cy="65" r="1.5" />
                <circle cx="95" cy="65" r="1.5" />
                <circle cx="55" cy="80" r="1.5" />
                <circle cx="70" cy="80" r="1.5" />
                <circle cx="90" cy="80" r="1.5" />
                <circle cx="105" cy="80" r="1.5" />
                <circle cx="55" cy="95" r="1.5" />
                <circle cx="70" cy="95" r="1.5" />
                <circle cx="90" cy="95" r="1.5" />
                <circle cx="105" cy="95" r="1.5" />
                <circle cx="65" cy="110" r="1.5" />
                <circle cx="80" cy="110" r="1.5" />
                <circle cx="95" cy="110" r="1.5" />
              </g>

              {/* Sweet Spot Target Zone */}
              <g>
                <circle
                  cx="80"
                  cy={shapeData.sweetSpotY}
                  r={shapeData.sweetSpotR}
                  fill={shapeData.dotColor}
                  fillOpacity="0.18"
                  stroke={shapeData.dotColor}
                  strokeWidth="1.2"
                  strokeDasharray="3 2"
                />
                <circle
                  cx="80"
                  cy={shapeData.sweetSpotY}
                  r="6"
                  fill={shapeData.dotColor}
                  stroke="var(--color-plate)"
                  strokeWidth="1.2"
                />
                <circle cx="80" cy={shapeData.sweetSpotY} r="2" fill="var(--color-plate)" />
              </g>

              {/* Balance Point Height Marker Line */}
              <g>
                <line
                  x1="12"
                  y1={shapeData.balanceArrowY}
                  x2="28"
                  y2={shapeData.balanceArrowY}
                  stroke="currentColor"
                  strokeWidth="1.2"
                  className="text-muted"
                />
                <polygon
                  points={`26,${shapeData.balanceArrowY - 2.5} 31,${shapeData.balanceArrowY} 26,${shapeData.balanceArrowY + 2.5}`}
                  fill="currentColor"
                  className="text-muted"
                />
                <text
                  x="10"
                  y={shapeData.balanceArrowY - 4}
                  fontSize="7"
                  fontWeight="700"
                  fontFamily="monospace"
                  fill="currentColor"
                  className="text-muted"
                >
                  CG
                </text>
              </g>
            </svg>

            {/* Sweet Spot Badge Tag */}
            <span className="absolute bottom-2 right-2.5 px-2 py-0.5 rounded-md bg-ink text-paper text-xs font-semibold">
              Sweet Spot
            </span>
          </div>

        {/* Right: Interactive Spec Card Slider */}
        <div
          className="flex-1 flex flex-col justify-between bg-plate p-3.5 sm:p-4 min-w-0"
          onKeyDown={(e) => {
            if (e.key === "ArrowLeft") {
              e.preventDefault();
              setActiveSlide((prev) => (prev === 0 ? specsList.length - 1 : prev - 1));
            } else if (e.key === "ArrowRight") {
              e.preventDefault();
              setActiveSlide((prev) => (prev === specsList.length - 1 ? 0 : prev + 1));
            }
          }}
          onTouchStart={(e) => setTouchStartX(e.touches[0].clientX)}
          onTouchEnd={(e) => {
            if (touchStartX === null) return;
            const touchEndX = e.changedTouches[0].clientX;
            const diff = touchStartX - touchEndX;
            if (diff > 40) {
              setActiveSlide((prev) => (prev === specsList.length - 1 ? 0 : prev + 1));
            } else if (diff < -40) {
              setActiveSlide((prev) => (prev === 0 ? specsList.length - 1 : prev - 1));
            }
            setTouchStartX(null);
          }}
        >
          {/* Slider Header: Navigation & Indicator */}
          <div className="flex items-center justify-between gap-2 pb-2.5 mb-2 border-b border-rule/70">
            <div className="flex items-center gap-2 text-xs min-w-0">
              <span className="px-2 py-0.5 rounded-md font-mono tabular-nums font-semibold text-xs bg-paper-2 text-ink shrink-0">
                {activeSlide + 1} / {specsList.length}
              </span>
              <span className="font-semibold text-ink text-xs truncate">
                {specsList[activeSlide].label}
              </span>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => setActiveSlide((prev) => (prev === 0 ? specsList.length - 1 : prev - 1))}
                className="min-w-[44px] min-h-[44px] lg:min-w-[36px] lg:min-h-[36px] rounded-lg border border-transparent bg-paper-2/80 hover:bg-ink hover:text-paper text-ink flex items-center justify-center transition-colors cursor-pointer"
                title={lang === "id" ? "Sebelumnya" : "Previous"}
                aria-label={lang === "id" ? "Sebelumnya" : "Previous"}
              >
                <ChevronLeft aria-hidden="true" className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setActiveSlide((prev) => (prev === specsList.length - 1 ? 0 : prev + 1))}
                className="min-w-[44px] min-h-[44px] lg:min-w-[36px] lg:min-h-[36px] rounded-lg border border-transparent bg-paper-2/80 hover:bg-ink hover:text-paper text-ink flex items-center justify-center transition-colors cursor-pointer"
                title={lang === "id" ? "Selanjutnya" : "Next"}
                aria-label={lang === "id" ? "Selanjutnya" : "Next"}
              >
                <ChevronRight aria-hidden="true" className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Active Slide Body */}
          <div className="flex-1 flex flex-col justify-center py-1.5 min-w-0 overflow-hidden">
            <AnimatePresence mode="wait">
              <motion.div
                key={`${currentShape}-${activeSlide}`}
                initial={{ opacity: 0, x: 12 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -12 }}
                transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              >
                <div className="flex items-start gap-2.5 mb-1.5">
                  {React.createElement(specsList[activeSlide].icon, {
                    "aria-hidden": "true",
                    className: "w-5 h-5 shrink-0 mt-0.5 text-rust",
                  })}
                  <div className="min-w-0">
                    <div className="text-sm sm:text-base font-bold text-ink leading-tight">
                      {specsList[activeSlide].value}
                    </div>
                  </div>
                </div>

                <p className="text-xs text-ink-2 leading-relaxed mt-1">
                  {specsList[activeSlide].desc}
                </p>
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Slider Footer: Interactive Indicators */}
          <div className="flex items-center justify-between pt-1.5 mt-2 border-t border-rule/70">
            <div className="flex items-center gap-0.5 -ml-2">
              {specsList.map((s, idx) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setActiveSlide(idx)}
                  aria-label={s.label}
                  aria-current={activeSlide === idx ? "true" : undefined}
                  title={s.label}
                  className="min-w-[44px] min-h-[44px] lg:min-w-[32px] lg:min-h-[32px] flex items-center justify-center rounded-full cursor-pointer"
                >
                  <span
                    className={`block h-1.5 rounded-full transition-all ${
                      activeSlide === idx
                        ? "w-6 bg-rust"
                        : "w-2 bg-control-border hover:bg-ink"
                    }`}
                  />
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
