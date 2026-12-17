import Link from "next/link";
import { ArrowLeft, Search } from "lucide-react";
import PadelLogo from "@/components/PadelLogo";
import SiteFooter from "@/components/SiteFooter";

export default function NotFound() {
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
        <section className="terrazzo-card w-full p-6 sm:p-10 text-center space-y-5">
          <span className="inline-flex items-center px-3 py-1 rounded-full bg-paper-2 font-mono text-xs font-semibold text-rust tabular-nums">
            404 · HALAMAN TIDAK DITEMUKAN
          </span>
          <h1 className="text-xl min-[375px]:text-2xl sm:text-3xl font-bold tracking-tight text-ink leading-tight">
            Raket atau halaman ini tidak tersedia.
          </h1>
          <p className="text-sm text-ink-2 leading-relaxed max-w-[46ch] mx-auto">
            Tautan mungkin sudah berubah atau model raket tersebut belum terdaftar di katalog kami.
          </p>
          <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-2.5">
            <Link
              href="/"
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-ink text-paper hover:bg-rust hover:text-rust-ink text-sm font-semibold transition-colors min-h-[44px]"
            >
              <ArrowLeft aria-hidden="true" className="w-4 h-4 shrink-0" />
              <span>Kembali ke Beranda</span>
            </Link>
            <Link
              href="/?open=catalog"
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full border border-control-border bg-plate hover:border-ink text-ink text-sm font-semibold transition-colors min-h-[44px]"
            >
              <Search aria-hidden="true" className="w-4 h-4 shrink-0" />
              <span>Buka Katalog</span>
            </Link>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
