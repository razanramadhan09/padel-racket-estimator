"use client";

import React, { useEffect, useRef, useState } from "react";
import { Bookmark, Menu, Moon, Search, Sun, X } from "lucide-react";
import { Currency, Language, translations } from "@/app/i18n";
import PadelLogo from "@/components/PadelLogo";

interface NavbarProps {
  lang: Language;
  currency: Currency;
  isDark: boolean;
  isScrolled: boolean;
  hasHeroDock?: boolean;
  isMenuOpen: boolean;
  setIsMenuOpen: React.Dispatch<React.SetStateAction<boolean>>;
  onLogoClick: () => void;
  onOpenSearch: () => void;
  onSelectCurrency: (code: Currency) => void;
  onSelectLanguage: (code: Language) => void;
  onSetDark: (nextDark: boolean) => void;
  shortlistCount: number;
  onOpenShortlist: () => void;
}

export default function Navbar({
  lang,
  currency,
  isDark,
  isScrolled,
  hasHeroDock = false,
  isMenuOpen,
  setIsMenuOpen,
  onLogoClick,
  onOpenSearch,
  onSelectCurrency,
  onSelectLanguage,
  onSetDark,
  shortlistCount,
  onOpenShortlist,
}: NavbarProps) {
  const t = translations[lang];
  const menuTriggerRef = useRef<HTMLButtonElement | null>(null);
  // Default to hidden on pages with Hero dock (prevents hydration flash/CLS), visible on non-hero pages
  const [showSearch, setShowSearch] = useState<boolean>(!hasHeroDock);

  useEffect(() => {
    const dockEl = document.getElementById("hero-quick-dock");
    if (!dockEl) {
      setShowSearch(true);
      return;
    }

    // Sync immediately in case the page loaded/refreshed already scrolled past the dock
    const initialRect = dockEl.getBoundingClientRect();
    setShowSearch(initialRect.bottom <= 0 && initialRect.top < 0);

    if (typeof IntersectionObserver === "undefined") {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        const passedAboveViewport =
          !entry.isIntersecting && entry.boundingClientRect.top < 0;
        setShowSearch(passedAboveViewport);
      },
      { threshold: 0 }
    );

    observer.observe(dockEl);
    return () => observer.disconnect();
  }, [hasHeroDock]);

  useEffect(() => {
    if (!isMenuOpen) return;
    const openScrollY = window.scrollY;
    const handleMenuEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        setIsMenuOpen(false);
        menuTriggerRef.current?.focus();
      }
    };
    const handleMenuScroll = () => {
      if (Math.abs(window.scrollY - openScrollY) > 40) {
        setIsMenuOpen(false);
      }
    };
    window.addEventListener("keydown", handleMenuEscape);
    window.addEventListener("scroll", handleMenuScroll, { passive: true });
    return () => {
      window.removeEventListener("keydown", handleMenuEscape);
      window.removeEventListener("scroll", handleMenuScroll);
    };
  }, [isMenuOpen, setIsMenuOpen]);

  return (
    <div
      className={`sticky top-0 z-40 pt-2.5 sm:pt-3.5 pb-1.5 px-3 min-[380px]:px-4 sm:px-6 lg:px-8 pointer-events-none transition-colors duration-200 motion-reduce:transition-none ${
        isScrolled
          ? "bg-gradient-to-b from-paper/85 via-paper/35 to-paper/0"
          : "bg-transparent"
      }`}
    >
      <header
        className={`pointer-events-auto mx-auto min-h-[3rem] py-1.5 rounded-full flex flex-nowrap items-center justify-between gap-1.5 min-[380px]:gap-2 transition-[max-width,padding,background-color,border-color] duration-200 ease-out motion-reduce:transition-none ${
          isScrolled
            ? "max-w-3xl px-2 min-[380px]:px-3 sm:px-4 bg-plate/90 backdrop-blur-md border border-rule/80"
            : "max-w-7xl px-0 bg-transparent border border-transparent"
        }`}
      >
        <div className="flex items-center min-w-0 shrink-0">
          <button
            type="button"
            onClick={onLogoClick}
            aria-label={lang === "id" ? "padel.ai, kembali ke atas" : "padel.ai, back to top"}
            className={`padel-logo-trigger min-h-[44px] py-1.5 px-1 min-[380px]:px-1.5 sm:px-2 rounded-full inline-flex items-center active:scale-[0.98] transition-transform motion-reduce:transition-none motion-reduce:transform-none cursor-pointer ${
              isScrolled ? "" : "-ml-1 min-[380px]:-ml-1.5 sm:-ml-2"
            }`}
          >
            <PadelLogo variant="full" size="sm" interactive />
          </button>
        </div>

        <div
          className={`flex items-center shrink-0 text-xs ${
            isScrolled ? "" : "-mr-1 min-[380px]:-mr-1.5 sm:-mr-2"
          }`}
        >
          {/* Contextual Catalog Search Icon: smoothly appears only after scrolling past Hero Quick Dock */}
          <div
            aria-hidden={!showSearch}
            className={`flex items-center shrink-0 transition-[width,margin,opacity,transform] duration-300 ease-out motion-reduce:transition-none ${
              showSearch
                ? "w-11 lg:w-9 mr-0.5 min-[380px]:mr-1.5 sm:mr-2.5 opacity-100 scale-100 overflow-visible"
                : "w-0 mr-0 opacity-0 scale-75 overflow-hidden pointer-events-none"
            }`}
          >
            <button
              type="button"
              tabIndex={showSearch ? 0 : -1}
              aria-hidden={!showSearch}
              onClick={() => {
                setIsMenuOpen(false);
                onOpenSearch();
              }}
              aria-label={lang === "id" ? "Cari katalog raket" : "Search racket catalog"}
              title={lang === "id" ? "Cari katalog raket" : "Search racket catalog"}
              className="w-11 h-11 lg:w-9 lg:h-9 rounded-full inline-flex items-center justify-center text-ink hover:bg-ink/[0.06] hover:text-rust active:bg-ink/[0.10] transition-colors cursor-pointer shrink-0"
            >
              <Search aria-hidden="true" className="w-4 h-4 shrink-0" />
            </button>
          </div>

          <div className="flex items-center gap-0.5 min-[380px]:gap-1.5 sm:gap-2.5 shrink-0">
            {/* Shortlist Trigger (fixed box dimensions so localStorage hydration causes zero CLS) */}
            <button
              type="button"
              onClick={() => {
                setIsMenuOpen(false);
                onOpenShortlist();
              }}
              aria-label={
                lang === "id"
                  ? `Daftar tersimpan (${shortlistCount})`
                  : `Saved rackets (${shortlistCount})`
              }
              title={lang === "id" ? "Raket tersimpan" : "Saved rackets"}
              className="relative w-11 h-11 lg:w-9 lg:h-9 rounded-full inline-flex items-center justify-center text-xs font-semibold leading-none text-ink hover:bg-ink/[0.06] hover:text-rust active:bg-ink/[0.10] transition-colors cursor-pointer shrink-0"
            >
              <Bookmark
                aria-hidden="true"
                className={`w-4 h-4 shrink-0 ${shortlistCount > 0 ? "fill-rust text-rust" : ""}`}
              />
              {shortlistCount > 0 && (
                <span className="pointer-events-none absolute top-1 right-0.5 sm:top-0 sm:-right-0.5 min-w-[16px] h-[16px] px-1 rounded-full bg-rust text-rust-ink font-mono tabular-nums text-2xs font-bold leading-none flex items-center justify-center">
                  {shortlistCount}
                </span>
              )}
            </button>

            {/* Menu (Currency, Language, Theme) */}
            <div id="header-menu-container" className="relative shrink-0">
            <button
              ref={menuTriggerRef}
              type="button"
              aria-expanded={isMenuOpen}
              aria-haspopup="true"
              aria-controls="header-menu-panel"
              onClick={() => {
                setIsMenuOpen((prev) => !prev);
              }}
              className={`min-w-[58px] min-[380px]:min-w-[68px] min-h-[44px] lg:min-h-[36px] px-1.5 min-[380px]:px-2.5 py-1.5 rounded-full flex items-center justify-center gap-1 min-[380px]:gap-1.5 text-xs font-semibold leading-none transition-colors cursor-pointer whitespace-nowrap ${
                isMenuOpen
                  ? "bg-ink/[0.09] text-ink"
                  : "bg-transparent text-ink hover:bg-ink/[0.06] hover:text-rust active:bg-ink/[0.10]"
              }`}
            >
              {isMenuOpen ? (
                <X aria-hidden="true" className="w-3.5 h-3.5" />
              ) : (
                <Menu aria-hidden="true" className="w-3.5 h-3.5" />
              )}
              <span>Menu</span>
            </button>

            {isMenuOpen && (
              <div
                id="header-menu-panel"
                className="absolute top-full right-0 mt-2 w-64 max-w-[calc(100vw-1.5rem)] rounded-xl bg-plate border border-rule/90 shadow-popover z-50 overflow-hidden divide-y divide-rule"
              >
                <div className="p-3.5">
                  <span className="block type-eyebrow text-muted mb-2">
                    {lang === "id" ? "Mata Uang" : "Currency"}
                  </span>
                  <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-paper-2">
                    {(["IDR", "EUR", "USD"] as Currency[]).map((code) => (
                      <button
                        key={code}
                        type="button"
                        aria-pressed={currency === code}
                        onClick={() => onSelectCurrency(code)}
                        className={`px-2 py-2 rounded-lg font-mono tabular-nums text-xs font-semibold transition-colors cursor-pointer min-h-[44px] flex items-center justify-center gap-1 ${
                          currency === code
                            ? "bg-ink text-paper shadow-sm"
                            : "text-ink-2 hover:text-ink hover:bg-paper-3/60"
                        }`}
                      >
                        <span>{code}</span>
                        <span className={`text-2xs ${currency === code ? "text-paper/85" : "text-muted"}`}>
                          {code === "IDR" ? "Rp" : code === "EUR" ? "€" : "$"}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="p-3.5">
                  <span className="block type-eyebrow text-muted mb-2">
                    {lang === "id" ? "Bahasa" : "Language"}
                  </span>
                  <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-paper-2">
                    {[
                      { code: "id" as Language, label: "ID · Bahasa" },
                      { code: "en" as Language, label: "EN · English" },
                    ].map((l) => (
                      <button
                        key={l.code}
                        type="button"
                        aria-pressed={lang === l.code}
                        onClick={() => onSelectLanguage(l.code)}
                        className={`px-2.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer min-h-[44px] ${
                          lang === l.code
                            ? "bg-ink text-paper shadow-sm"
                            : "text-ink-2 hover:text-ink hover:bg-paper-3/60"
                        }`}
                      >
                        {l.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="p-3.5">
                  <span className="block type-eyebrow text-muted mb-2">
                    {lang === "id" ? "Tema Tampilan" : "Appearance"}
                  </span>
                  <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-paper-2">
                    <button
                      type="button"
                      aria-pressed={!isDark}
                      onClick={() => onSetDark(false)}
                      className={`px-2.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer flex items-center justify-center gap-1.5 min-h-[44px] ${
                        !isDark
                          ? "bg-ink text-paper shadow-sm"
                          : "text-ink-2 hover:text-ink hover:bg-paper-3/60"
                      }`}
                    >
                      <Sun aria-hidden="true" className="w-3.5 h-3.5" />
                      <span>{t.theme.light}</span>
                    </button>
                    <button
                      type="button"
                      aria-pressed={isDark}
                      onClick={() => onSetDark(true)}
                      className={`px-2.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer flex items-center justify-center gap-1.5 min-h-[44px] ${
                        isDark
                          ? "bg-ink text-paper shadow-sm"
                          : "text-ink-2 hover:text-ink hover:bg-paper-3/60"
                      }`}
                    >
                      <Moon aria-hidden="true" className="w-3.5 h-3.5" />
                      <span>{t.theme.dark}</span>
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
          </div>
        </div>
      </header>
    </div>
  );
}
