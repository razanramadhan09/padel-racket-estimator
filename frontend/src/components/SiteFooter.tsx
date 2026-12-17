import React from "react";
import PadelLogo from "@/components/PadelLogo";

const INSTAGRAM_URL =
  "https://www.instagram.com/razan.rmdhn_?igsh=MTJ6d2d3NmtvZjJ6cQ%3D%3D&utm_source=qr";

const InstagramIcon = ({ className = "w-3.5 h-3.5" }: { className?: string }) => (
  <svg
    aria-hidden="true"
    className={className}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.25"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
    <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
  </svg>
);

export default function SiteFooter() {
  return (
    <footer id="site-footer" className="relative z-20 mt-auto border-t border-rule bg-paper-2 py-5">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-3 text-xs text-muted">
        <PadelLogo variant="full" size="sm" />

        <a
          href={INSTAGRAM_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 text-ink hover:text-rust font-medium transition-colors min-h-[44px] px-2 -mr-2"
        >
          <InstagramIcon className="w-3.5 h-3.5" />
          <span>@razan.rmdhn_</span>
        </a>
      </div>
    </footer>
  );
}
