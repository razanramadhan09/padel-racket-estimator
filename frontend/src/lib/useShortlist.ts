"use client";

import { useCallback, useEffect, useState } from "react";
import { slugifyRacketName } from "@/lib/slug";

const STORAGE_KEY = "padel_ai_shortlist_v1";
export const SHORTLIST_CHANGE_EVENT = "padel-shortlist-change";
export const MAX_SHORTLIST_ITEMS = 12;

export interface ShortlistChangeDetail {
  action: "added" | "removed" | "cleared";
  slugs: string[];
  count: number;
  replacedOldest?: boolean;
}

let memorySlugs: string[] | null = null;

function readStoredSlugs(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      memorySlugs = [];
      return [];
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      memorySlugs = [];
      return [];
    }
    const valid: string[] = [];
    for (const entry of parsed) {
      if (typeof entry === "string" && entry.trim().length > 0 && !valid.includes(entry)) {
        valid.push(entry);
      }
    }
    const sliced = valid.slice(0, MAX_SHORTLIST_ITEMS);
    memorySlugs = sliced;
    return sliced;
  } catch {
    return memorySlugs ?? [];
  }
}

function getCurrentSlugs(): string[] {
  return memorySlugs ?? readStoredSlugs();
}

function commitSlugs(
  slugs: string[],
  meta: Omit<ShortlistChangeDetail, "slugs" | "count">
) {
  memorySlugs = slugs;
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(slugs));
  } catch {
    // Keep in-memory state working even when storage quota or private mode blocks writes
  }
  const detail: ShortlistChangeDetail = {
    ...meta,
    slugs,
    count: slugs.length,
  };
  window.dispatchEvent(new CustomEvent(SHORTLIST_CHANGE_EVENT, { detail }));
}

function normalizeToSlug(nameOrSlug: string): string {
  return slugifyRacketName(nameOrSlug);
}

export function useShortlist() {
  const [slugs, setSlugs] = useState<string[]>([]);

  useEffect(() => {
    setSlugs(readStoredSlugs());

    const handleStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY) {
        setSlugs(readStoredSlugs());
      }
    };
    const handleCustom = (event: Event) => {
      const detail = (event as CustomEvent<ShortlistChangeDetail | undefined>).detail;
      if (detail && Array.isArray(detail.slugs)) {
        setSlugs(detail.slugs);
      } else {
        setSlugs(readStoredSlugs());
      }
    };

    window.addEventListener("storage", handleStorage);
    window.addEventListener(SHORTLIST_CHANGE_EVENT, handleCustom);
    return () => {
      window.removeEventListener("storage", handleStorage);
      window.removeEventListener(SHORTLIST_CHANGE_EVENT, handleCustom);
    };
  }, []);

  const isSaved = useCallback(
    (nameOrSlug: string) => slugs.includes(normalizeToSlug(nameOrSlug)),
    [slugs]
  );

  const toggle = useCallback((nameOrSlug: string) => {
    const slug = normalizeToSlug(nameOrSlug);
    if (!slug) return;
    const prev = getCurrentSlugs();
    const exists = prev.includes(slug);
    const replacedOldest = !exists && prev.length >= MAX_SHORTLIST_ITEMS;
    const next = exists
      ? prev.filter((item) => item !== slug)
      : [slug, ...prev].slice(0, MAX_SHORTLIST_ITEMS);
    setSlugs(next);
    commitSlugs(next, {
      action: exists ? "removed" : "added",
      replacedOldest,
    });
  }, []);

  const remove = useCallback((nameOrSlug: string) => {
    const slug = normalizeToSlug(nameOrSlug);
    const prev = getCurrentSlugs();
    const next = prev.filter((item) => item !== slug);
    setSlugs(next);
    commitSlugs(next, { action: "removed" });
  }, []);

  const clear = useCallback(() => {
    setSlugs([]);
    commitSlugs([], { action: "cleared" });
  }, []);

  const restore = useCallback((items: string[]) => {
    const valid = items
      .map((item) => normalizeToSlug(item))
      .filter((item, idx, arr) => item.length > 0 && arr.indexOf(item) === idx)
      .slice(0, MAX_SHORTLIST_ITEMS);
    setSlugs(valid);
    commitSlugs(valid, { action: "added" });
  }, []);

  return {
    slugs,
    count: slugs.length,
    isSaved,
    toggle,
    remove,
    clear,
    restore,
  };
}
