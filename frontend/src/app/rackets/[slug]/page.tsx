import type { Metadata } from "next";
import { notFound } from "next/navigation";
import racketImagesData from "@/data/racketImages.json";
import RacketDetailClient from "@/components/RacketDetailClient";
import {
  SITE_ORIGIN,
  formatMaterialLabel,
  getAllRacketSlugs,
  getRacketBySlug,
  getRelatedRackets,
  slugifyRacketName,
} from "@/lib/rackets";

const racketImages = racketImagesData as Record<string, string>;
import {
  MODEL_INFO,
  MODEL_METRICS,
  predictRacketFairValue,
} from "@/lib/valuationEngine";

export const dynamicParams = false;

export function generateStaticParams() {
  return getAllRacketSlugs().map((slug) => ({ slug }));
}

export function generateMetadata({
  params,
}: {
  params: { slug: string };
}): Metadata {
  const racket = getRacketBySlug(params.slug);
  if (!racket) {
    return { title: "Racket Not Found | PADEL.AI" };
  }

  const fair = predictRacketFairValue(racket);
  const shapeCap = racket.shape.charAt(0).toUpperCase() + racket.shape.slice(1);
  const title = `${racket.name} (${racket.brand}) | Spek & Estimasi Harga`;
  const description = `Skor 5 aspek performa ${racket.name} (${shapeCap}, ${formatMaterialLabel(racket.material, "id")}): Power ${racket.power}, Control ${racket.control}, Handling ${racket.handling}. Harga €${racket.price} vs estimasi wajar €${fair.predictedPrice.toFixed(0)}.`;
  const url = `${SITE_ORIGIN}/rackets/${params.slug}`;

  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      type: "website",
      url,
      title,
      description,
      siteName: "PADEL.AI",
      images: [
        {
          url: "/opengraph-image",
          width: 1200,
          height: 630,
          alt: `${racket.name} - PADEL.AI`,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: ["/opengraph-image"],
    },
  };
}

export default function RacketDetailPage({
  params,
}: {
  params: { slug: string };
}) {
  const racket = getRacketBySlug(params.slug);
  if (!racket) {
    notFound();
  }

  const fairValue = predictRacketFairValue(racket);
  const related = getRelatedRackets(racket, 3).map((item) => ({
    racket: item,
    slug: slugifyRacketName(item.name),
    imageUrl: racketImages[item.name],
  }));

  const imageUrl = racketImages[racket.name];
  const pageUrl = `${SITE_ORIGIN}/rackets/${params.slug}`;

  const structuredData = [
    {
      "@context": "https://schema.org",
      "@type": "Product",
      name: racket.name,
      brand: {
        "@type": "Brand",
        name: racket.brand,
      },
      category: `Padel Racket (${racket.shape})`,
      image: imageUrl || `${SITE_ORIGIN}/opengraph-image`,
      url: pageUrl,
      offers: {
        "@type": "Offer",
        priceCurrency: "EUR",
        price: racket.price,
        url: racket.product_url,
        availability: "https://schema.org/InStock",
      },
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        {
          "@type": "ListItem",
          position: 1,
          name: "PADEL.AI",
          item: SITE_ORIGIN,
        },
        {
          "@type": "ListItem",
          position: 2,
          name: racket.name,
          item: pageUrl,
        },
      ],
    },
  ];

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />
      <RacketDetailClient
        racket={racket}
        slug={params.slug}
        imageUrl={imageUrl}
        fairValue={fairValue}
        related={related}
        modelMetrics={MODEL_METRICS}
        trainedSamples={MODEL_INFO.trained_samples}
      />
    </>
  );
}
