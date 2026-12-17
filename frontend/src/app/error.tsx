"use client";

import Link from "next/link";
import { ArrowLeft, RotateCcw } from "lucide-react";
import PadelLogo from "@/components/PadelLogo";
import SiteFooter from "@/components/SiteFooter";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="min-h-screen bg-paper text-ink antialiased flex flex-col">
      <header className="border-b border-rule/80 bg-paper/90">
        <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between">
          <Link
            href="/"
            aria-label="Beranda PADEL.AI"
            className="min-h-[44px] inline-flex items-center"
          >
            <PadelLogo variant="full" size="sm" interactive />
          </Link>
        </div>
      </header>

      <main className="flex-1 w-full max-w-2xl mx-auto px-4 sm:px-6 py-16 sm:py-24 flex items-center justify-center">
        <section
          role="alert"
          className="terrazzo-card w-full p-6 sm:p-10 text-center space-y-5"
        >
          <span className="inline-flex items-center px-3 py-1 rounded-full bg-danger-soft border border-danger-border font-mono text-xs font-semibold text-danger">
            GANGGUAN TAMPILAN
          </span>
          <h1 className="text-xl min-[375px]:text-2xl sm:text-3xl font-bold tracking-tight text-ink leading-tight">
            Terjadi kendala saat memuat halaman.
          </h1>
          <p className="text-sm text-ink-2 leading-relaxed max-w-[46ch] mx-auto">
            Coba muat ulang tampilan ini atau kembali ke beranda untuk melanjutkan pencarian raketmu.
          </p>
          <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={reset}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-ink text-paper hover:bg-rust hover:text-rust-ink text-sm font-semibold transition-colors cursor-pointer min-h-[44px]"
            >
              <RotateCcw aria-hidden="true" className="w-4 h-4 shrink-0" />
              <span>Coba Lagi</span>
            </button>
            <Link
              href="/"
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full border border-control-border bg-plate hover:border-ink text-ink text-sm font-semibold transition-colors min-h-[44px]"
            >
              <ArrowLeft aria-hidden="true" className="w-4 h-4 shrink-0" />
              <span>Kembali ke Beranda</span>
            </Link>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
