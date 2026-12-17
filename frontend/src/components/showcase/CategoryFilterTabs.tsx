"use client";

import React from "react";
import { domMax, LayoutGroup, LazyMotion, useReducedMotion } from "motion/react";
import * as m from "motion/react-m";
import type { ShowcaseTab } from "@/components/showcase/showcaseGeometry";
import { SNAPPY_SPRING } from "@/lib/motion";

interface CategoryFilterTabsProps {
  tabs: { id: ShowcaseTab; label: string }[];
  activeTab: ShowcaseTab;
  onSelectTab: (tab: ShowcaseTab) => void;
}

export default function CategoryFilterTabs({
  tabs,
  activeTab,
  onSelectTab,
}: CategoryFilterTabsProps) {
  const prefersReducedMotion = useReducedMotion();

  return (
    <LazyMotion features={domMax}>
      <LayoutGroup id="sorotan-filter-pills">
        <div className="isolate flex items-center gap-1 min-[375px]:gap-1.5 overflow-x-auto no-scrollbar -mx-4 px-4 sm:mx-0 sm:px-1 py-1">
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                aria-pressed={active}
                onClick={() => onSelectTab(tab.id)}
                className={`relative shrink-0 px-2.5 min-[360px]:px-3.5 sm:px-4 py-2 rounded-full text-xs font-semibold border border-transparent bg-transparent transition-colors duration-200 cursor-pointer min-h-[44px] ${
                  active
                    ? "z-10 text-paper"
                    : "z-0 text-ink-2 hover:text-ink"
                }`}
              >
                {active && (
                  <m.div
                    layoutId="activeFilterPill"
                    initial={false}
                    transition={
                      prefersReducedMotion
                        ? { duration: 0 }
                        : SNAPPY_SPRING
                    }
                    aria-hidden="true"
                    className="absolute inset-0 z-0 rounded-full bg-ink"
                  />
                )}
                <span className="relative z-10">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </LayoutGroup>
    </LazyMotion>
  );
}
