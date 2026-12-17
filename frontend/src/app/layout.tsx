import type { Metadata } from "next";
import { Instrument_Sans, IBM_Plex_Mono } from "next/font/google";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { Analytics } from "@vercel/analytics/next";
import SmoothScroll from "@/components/SmoothScroll";
import MotionProvider from "@/components/MotionProvider";
import "./globals.css";

const instrumentSans = Instrument_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-sans",
  display: "swap",
  adjustFontFallback: true,
});

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["500", "600"],
  variable: "--font-mono",
  display: "swap",
  adjustFontFallback: true,
});

const SITE_URL = "https://padel-racket-estimator.vercel.app";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: "PADEL.AI: Panduan & Estimasi Harga Raket Padel",
  description:
    "Cari raket padel yang pas dengan gaya mainmu dari 227 model dan 21 brand, lalu cek estimasi harga wajarnya.",
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    locale: "id_ID",
    alternateLocale: ["en_US"],
    url: "/",
    siteName: "PADEL.AI",
    title: "PADEL.AI: Panduan & Estimasi Harga Raket Padel",
    description:
      "Cek skor power smash, kontrol di net, bentuk kepala, dan estimasi harga raket padel sesuai budgetmu.",
    images: [
      {
        url: "/opengraph-image",
        width: 1200,
        height: 630,
        alt: "PADEL.AI: Panduan & Estimasi Harga Raket Padel",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "PADEL.AI: Panduan & Estimasi Harga Raket Padel",
    description:
      "Cek skor power smash, kontrol di net, bentuk kepala, dan estimasi harga raket padel sesuai budgetmu.",
    images: ["/opengraph-image"],
  },
  robots: {
    index: true,
    follow: true,
  },
};

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "WebApplication",
  name: "PADEL.AI",
  url: SITE_URL,
  applicationCategory: "SportsApplication",
  operatingSystem: "Any",
  description:
    "Panduan rekomendasi raket padel dan estimasi harga pasar wajar dari 227 model dan 21 brand.",
  inLanguage: ["id", "en"],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" suppressHydrationWarning className={`${instrumentSans.variable} ${ibmPlexMono.variable}`}>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=localStorage.getItem('padel_ai_theme');if(t==='dark'){document.documentElement.classList.add('dark');}else{document.documentElement.classList.remove('dark');}}catch(e){}})();`,
          }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      </head>
      <body className="min-h-screen font-sans transition-colors duration-150">
        <MotionProvider>
          <SmoothScroll />
          {children}
        </MotionProvider>
        <SpeedInsights />
        <Analytics />
      </body>
    </html>
  );
}
