"use client";

import React from "react";
import { motion } from "motion/react";
import type { Language } from "@/app/i18n";
import { FLUID_SPRING } from "@/lib/motion";

interface RadarChartProps {
  lang?: Language;
  userSpecs: {
    power: number;
    control: number;
    handling: number;
    forgiveness: number;
    comfort: number;
  };
  racketSpecs?: {
    power: number;
    control: number;
    handling: number;
    forgiveness: number;
    comfort: number;
    name?: string;
  };
  labels: {
    power: string;
    control: string;
    handling: string;
    forgiveness: string;
    comfort: string;
  };
  userLegend: string;
  racketLegend: string;
}

export default function RadarChart({
  lang = "id",
  userSpecs,
  racketSpecs,
  labels,
  userLegend,
  racketLegend,
}: RadarChartProps) {
  const size = 320;
  const center = size / 2;
  const radius = center - 52;

  const numAxes = 5;
  const metrics = ["power", "control", "handling", "forgiveness", "comfort"] as const;

  const getCoordinates = (index: number, value: number) => {
    const angle = -Math.PI / 2 + (index * 2 * Math.PI) / numAxes;
    const r = (value / 100) * radius;
    const x = center + r * Math.cos(angle);
    const y = center + r * Math.sin(angle);
    return { x, y };
  };

  const rings = [0.25, 0.5, 0.75, 1.0];

  const getPolygonPath = (specs: {
    power: number;
    control: number;
    handling: number;
    forgiveness: number;
    comfort: number;
  }) => {
    return metrics
      .map((m, i) => {
        const { x, y } = getCoordinates(i, specs[m]);
        return `${x},${y}`;
      })
      .join(" ");
  };

  const userPath = getPolygonPath(userSpecs);
  const racketPath = racketSpecs ? getPolygonPath(racketSpecs) : null;

  const fullMetricNames: Record<(typeof metrics)[number], string> = {
    power: "Power",
    control: lang === "id" ? "Kontrol" : "Control",
    handling: "Handling",
    forgiveness: "Forgiveness",
    comfort: lang === "id" ? "Kenyamanan" : "Comfort",
  };

  return (
    <div className="w-full flex flex-col items-center justify-center">
      <div className="sr-only">
        <p>
          {lang === "id"
            ? `Ringkasan grafik radar 5 sumbu (${userLegend}${
                racketSpecs ? ` dibanding ${racketSpecs.name || racketLegend}` : ""
              }):`
            : `5-axis radar chart summary (${userLegend}${
                racketSpecs ? ` vs ${racketSpecs.name || racketLegend}` : ""
              }):`}
        </p>
        <ul>
          {metrics.map((m) => (
            <li key={m}>
              {fullMetricNames[m]}: {userLegend} {userSpecs[m]}/100
              {racketSpecs ? `, ${racketSpecs.name || racketLegend} ${racketSpecs[m]}/100` : ""}
            </li>
          ))}
        </ul>
      </div>

      <div className="relative w-full max-w-[340px] sm:max-w-[380px] lg:max-w-[420px] aspect-square flex items-center justify-center">
        <svg
          aria-hidden="true"
          viewBox={`-46 -26 ${size + 92} ${size + 52}`}
          className="w-full h-full max-w-full select-none"
        >
          {/* Concentric Grid Rings */}
          {rings.map((ring, idx) => {
            const ringPath = metrics
              .map((_, i) => {
                const angle = -Math.PI / 2 + (i * 2 * Math.PI) / numAxes;
                const r = ring * radius;
                return `${center + r * Math.cos(angle)},${center + r * Math.sin(angle)}`;
              })
              .join(" ");
            return (
              <g key={idx}>
                <polygon
                  points={ringPath}
                  className={
                    idx === rings.length - 1
                      ? "fill-ink/[0.03] stroke-rule"
                      : "fill-none stroke-rule/60"
                  }
                  strokeWidth={idx === rings.length - 1 ? "1.25" : "0.75"}
                  strokeDasharray={idx === rings.length - 1 ? undefined : "3 2"}
                />
                {/* Ring Scale Level Markers */}
                <text
                  x={center + 3}
                  y={center - ring * radius + 9}
                  className="font-mono tabular-nums text-2xs font-medium fill-muted select-none"
                >
                  {Math.round(ring * 100)}
                </text>
              </g>
            );
          })}

          {/* Spokes (Axes lines) */}
          {metrics.map((_, i) => {
            const { x, y } = getCoordinates(i, 100);
            return (
              <line
                key={i}
                x1={center}
                y1={center}
                x2={x}
                y2={y}
                className="stroke-rule/60"
                strokeWidth="0.75"
              />
            );
          })}

          {/* Candidate #01 Racket Polygon */}
          {racketPath && (
            <motion.polygon
              initial={{ points: racketPath, opacity: 0 }}
              animate={{ points: racketPath, opacity: 1 }}
              transition={FLUID_SPRING}
              style={{
                fill: "var(--color-accent)",
                fillOpacity: 0.2,
                stroke: "var(--color-accent)",
              }}
              strokeWidth="2"
              strokeDasharray="4 2"
            />
          )}

          {/* User Target Polygon */}
          <motion.polygon
            animate={{ points: userPath }}
            transition={FLUID_SPRING}
            style={{
              fill: "var(--color-ink)",
              fillOpacity: 0.08,
              stroke: "var(--color-ink)",
            }}
            strokeWidth="1.75"
          />

          {/* Racket Circular Nodes */}
          {racketSpecs &&
            metrics.map((m, i) => {
              const { x, y } = getCoordinates(i, racketSpecs[m]);
              return (
                <motion.circle
                  key={`racket-${i}`}
                  animate={{ cx: x, cy: y }}
                  transition={FLUID_SPRING}
                  r="3.5"
                  style={{ fill: "var(--color-accent)", stroke: "var(--color-plate)" }}
                  strokeWidth="1.2"
                />
              );
            })}

          {/* User Circular Nodes */}
          {metrics.map((m, i) => {
            const { x, y } = getCoordinates(i, userSpecs[m]);
            return (
              <motion.circle
                key={`user-${i}`}
                animate={{ cx: x, cy: y }}
                transition={FLUID_SPRING}
                r="3.5"
                style={{ fill: "var(--color-ink)", stroke: "var(--color-plate)" }}
                strokeWidth="1.2"
              />
            );
          })}

          {/* Axis Labels with Tabular Numeric Readout */}
          {metrics.map((m, i) => {
            const angle = -Math.PI / 2 + (i * 2 * Math.PI) / numAxes;
            const labelRadius = radius + 25;
            const x = center + labelRadius * Math.cos(angle);
            const y = center + labelRadius * Math.sin(angle);

            let textAnchor: "middle" | "start" | "end" = "middle";
            if (Math.cos(angle) > 0.3) textAnchor = "start";
            if (Math.cos(angle) < -0.3) textAnchor = "end";

            return (
              <g key={`label-${m}`}>
                <text
                  x={x}
                  y={y}
                  textAnchor={textAnchor}
                  className="font-mono type-eyebrow fill-ink-2 select-none"
                >
                  {labels[m]}
                </text>
                <text
                  x={x}
                  y={y + 14}
                  textAnchor={textAnchor}
                  className="font-mono text-xs font-bold tabular-nums fill-ink select-none"
                >
                  {userSpecs[m]}
                  {racketSpecs ? ` / ${racketSpecs[m]}` : ""}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Clean Legend Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 mt-3 pt-3 border-t border-rule/70 w-full text-xs font-medium">
        <div className="flex items-center gap-2">
          <span aria-hidden="true" className="w-2.5 h-2.5 rounded-full bg-ink inline-block shrink-0" />
          <span className="text-ink">{userLegend}</span>
        </div>
        {racketSpecs && (
          <div className="flex items-center gap-2 px-2.5 py-1 rounded-full bg-paper-2/85 max-w-full">
            <span aria-hidden="true" className="w-2.5 h-2.5 rounded-full bg-rust inline-block shrink-0" />
            <span className="font-semibold text-ink truncate max-w-[190px] sm:max-w-[240px]">
              {racketSpecs.name || racketLegend}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
