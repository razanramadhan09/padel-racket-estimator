export type Language = "id" | "en";
export type Currency = "EUR" | "IDR" | "USD";

interface MatchDetails {
  brand: string;
  shape: string;
  brandMatch: boolean;
  shapeMatch: boolean;
  specsSim: number;
}

export function formatMatchReason(details: MatchDetails, lang: Language): string {
  const reasons: string[] = [];
  if (details.brandMatch) {
    reasons.push(lang === "id" ? `Brand sama (${details.brand})` : `Same brand (${details.brand})`);
  }
  if (details.shapeMatch) {
    const shapeDisplay = details.shape.charAt(0).toUpperCase() + details.shape.slice(1);
    reasons.push(lang === "id" ? `Bentuk raket sama (${shapeDisplay})` : `Same frame shape (${shapeDisplay})`);
  }
  if (details.specsSim >= 0.85) {
    reasons.push(lang === "id" ? "Skor power dan kontrol sangat dekat" : "Close power and control match");
  } else if (details.specsSim >= 0.70) {
    reasons.push(lang === "id" ? "Ayunan dan pantulan bola seimbang" : "Balanced swing feel and ball rebound");
  }

  if (reasons.length === 0) {
    return lang === "id" ? "Karakter paling mendekati profil pilihanmu" : "Closest match to your playstyle profile";
  }

  return reasons.join(" · ");
}

export function formatPrice(amountEur: number, currency: Currency): string {
  const safeAmount = typeof amountEur === "number" && Number.isFinite(amountEur) ? amountEur : 0;
  if (currency === "IDR") {
    const idrVal = Math.round(safeAmount * 17200);
    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      maximumFractionDigits: 0,
    }).format(idrVal);
  } else if (currency === "USD") {
    const usdVal = safeAmount * 1.08;
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(usdVal);
  }
  return `€${safeAmount.toFixed(2)}`;
}

export const translations = {
  id: {
    hero: {
      titleMain: "Raket Padel Sesuai Gaya Mainmu.",
      titleHighlight: "Tanpa Tebak Spek.",
      quizCta: "Mulai Kuis 5 Soal",
    },
    quiz: {
      title: "Kuis Rekomendasi Raket",
      stepOf: (current: number, total: number) => `${current} / ${total}`,
      next: "Lanjut",
      prev: "Kembali",
      finish: "Lihat Rekomendasi",
      q1: {
        title: "Di mana posisi lapangan dan pukulan favoritmu?",
        options: [
          {
            title: "Sisi Kiri / Penyerang (Smash & Overhead)",
            desc: "Butuh raket berat di kepala supaya pukulan smash lebih kencang.",
            shape: "diamond",
            specs: { power: 85, control: 50, handling: 60, forgiveness: 45, comfort: 55 },
          },
          {
            title: "Sisi Kanan / Bertahan (Lob & Penempatan Bola)",
            desc: "Butuh raket yang lincah, mudah diarahkan ke sudut sulit, dan stabil saat bertahan.",
            shape: "round",
            specs: { power: 50, control: 85, handling: 75, forgiveness: 75, comfort: 70 },
          },
          {
            title: "Fleksibel / Pemain Serba Bisa (All-Court)",
            desc: "Kombinasi seimbang antara ketenangan saat bertahan dan daya dorong saat maju ke net.",
            shape: "teardrop",
            specs: { power: 70, control: 70, handling: 65, forgiveness: 65, comfort: 65 },
          },
          {
            title: "Main Santai / Rekreasional",
            desc: "Titik pukul (sweet spot) luas di tengah agar bola tetap meluncur meski pukulan tidak sempurna.",
            shape: "round",
            specs: { power: 40, control: 65, handling: 70, forgiveness: 85, comfort: 85 },
          },
        ],
      },
      q2: {
        title: "Sudah berapa lama kamu main padel?",
        options: [
          {
            title: "Baru Mulai (< 6 Bulan)",
            desc: "Butuh permukaan raket yang lentur agar bola mudah dipantulkan tanpa tenaga berlebih.",
            bonus: { forgiveness: +15, comfort: +10, power: -10 },
          },
          {
            title: "Menengah / Rutin (6 Bulan – 2 Tahun)",
            desc: "Pukulan sudah mulai konsisten, siap untuk raket yang lebih bertenaga dan solid.",
            bonus: { power: +10, control: +10 },
          },
          {
            title: "Lanjutan / Kompetitif (> 2 Tahun)",
            desc: "Ayunan cepat dan kuat, butuh rangka kaku agar energi pukulan tersalurkan maksimal.",
            bonus: { power: +15, control: +15, forgiveness: -10 },
          },
        ],
      },
      q3: {
        title: "Apakah lengan atau siku sering terasa pegal?",
        options: [
          {
            title: "Mudah Pegal / Butuh Peredam Getaran",
            desc: "Prioritaskan busa raket lembut (Soft EVA) yang empuk dan nyaman di lengan.",
            bonus: { comfort: +20, forgiveness: +10 },
          },
          {
            title: "Aman / Tidak Ada Keluhan",
            desc: "Bisa menggunakan raket berkarakter lebih kaku untuk pantulan bola yang lebih tajam.",
            bonus: { power: +10 },
          },
        ],
      },
      q4: {
        title: "Ada preferensi brand tertentu?",
        anyBrand: "Semua Brand (Cari yang Paling Cocok)",
      },
    },
    form: {
      title: "Kalkulator Manual",
      reset: "Atur Ulang",
      shapes: {
        diamond: { label: "Diamond", tag: "Power smash", desc: "Titik berat di ujung kepala untuk power smash keras" },
        teardrop: { label: "Teardrop", tag: "All-round", desc: "Kombinasi seimbang antara tenaga dan kontrol" },
        round: { label: "Round", tag: "Kontrol & pemula", desc: "Sweet spot luas di tengah, mudah dikendalikan" },
        hybrid: { label: "Hybrid", tag: "Kontrol & serang", desc: "Bentuk transisi antara teardrop dan round" },
      },
      metrics: {
        power: {
          title: "Power",
          desc: "Kecepatan pantulan bola saat smash dan pukulan serang",
          low: "Ringan",
          high: "Maksimal",
        },
        control: {
          title: "Control",
          desc: "Kemudahan mengarahkan bola tepat ke sudut lapangan",
          low: "Bebas",
          high: "Sangat Presisi",
        },
        handling: {
          title: "Handling",
          desc: "Kelincahan mengayun saat adu cepat di depan net",
          low: "Berat",
          high: "Sangat Lincah",
        },
        forgiveness: {
          title: "Forgiveness",
          desc: "Toleransi pukulan saat bola tidak kena tepat di tengah",
          low: "Kecil",
          high: "Sangat Luas",
        },
        comfort: {
          title: "Comfort",
          desc: "Kemampuan meredam getaran agar siku tidak cepat pegal",
          low: "Kaku",
          high: "Sangat Lembut",
        },
      },
      budgetNoLimit: "Semua Harga",
      predictBtn: "Lihat Rekomendasi",
      loadingBtn: "Menghitung estimasi...",
      errorTitle: "Gagal Menghitung",
      connectionError:
        "Terjadi kendala saat menghitung rekomendasi. Silakan periksa koneksi dan coba lagi.",
    },
    results: {
      categoryLabel: "Kategori",
      categories: {
        pro: "Seri Pro / Tour Flagship",
        advanced: "Seri Menengah / Performance",
        entry: "Seri Pemula / Rekreasi",
      },
      radarTitle: "Perbandingan Karakter",
      radarSubtitle: "Kebutuhanmu dibanding rekomendasi utama",
      userSpecLegend: "Kebutuhanmu",
      racketSpecLegend: "Rekomendasi #1",
      recommendationsTitle: "Rekomendasi Raket",
      topMatches: "3 Terdekat",
      matchReasonLabel: "Alasan Rekomendasi",
      viewProduct: "Lihat Produk",
      storyCardBtn: "Simpan Ringkasan",
      compareBtn: "Bandingkan",
    },
    compare: {
      title: "Bandingkan 2 Raket",
      priceDiff: "Selisih Harga",
      aiVerdictTitle: "Ringkasan Spek",
    },
    explorer: {
      title: "Katalog 227 Raket Padel",
      searchPlaceholder: "Cari nama raket atau brand...",
      allBrands: "Semua Brand",
      allShapes: "Semua Bentuk",
      sortName: "Nama (A–Z)",
      sortPriceLow: "Harga: Termurah",
      sortPriceHigh: "Harga: Termahal",
      sortPower: "Power Tertinggi",
      sortControl: "Control Tertinggi",
      testInAi: "Coba di Kalkulator",
      resultsCount: (count: number) => `${count} raket ditemukan`,
      noResults: "Tidak ada raket yang cocok dengan filter ini. Coba reset untuk lihat semua.",
    },
    storyModal: {
      title: "Simpan Gambar Ringkasan",
      downloadBtn: "Unduh PNG",
      copyBtn: "Salin Tautan",
      copied: "Tautan Tersalin",
      archetypeLabel: "TIPE PEMAIN",
    },
    theme: {
      light: "Terang",
      dark: "Gelap",
    },
  },
  en: {
    hero: {
      titleMain: "Padel Rackets Built for Your Game.",
      titleHighlight: "No Spec Guesswork.",
      quizCta: "Start 5-Question Quiz",
    },
    quiz: {
      title: "Racket Finder Quiz",
      stepOf: (current: number, total: number) => `${current} / ${total}`,
      next: "Next",
      prev: "Back",
      finish: "See Recommendations",
      q1: {
        title: "Where is your preferred court position & shot?",
        options: [
          {
            title: "Left Side / Attacker (Overheads & Smashes)",
            desc: "Needs a head-heavy racket for maximum leverage and smash speed at the net.",
            shape: "diamond",
            specs: { power: 85, control: 50, handling: 60, forgiveness: 45, comfort: 55 },
          },
          {
            title: "Right Side / Defender (Lobs & Placement)",
            desc: "Needs an agile racket that makes it easy to defend and direct balls into tight corners.",
            shape: "round",
            specs: { power: 50, control: 85, handling: 75, forgiveness: 75, comfort: 70 },
          },
          {
            title: "Versatile / All-Court Player",
            desc: "A balanced feel with solid net blocking stability and controllable baseline power.",
            shape: "teardrop",
            specs: { power: 70, control: 70, handling: 65, forgiveness: 65, comfort: 65 },
          },
          {
            title: "Casual / Recreational",
            desc: "Large central sweet spot so the ball rebounds well even on off-center hits.",
            shape: "round",
            specs: { power: 40, control: 65, handling: 70, forgiveness: 85, comfort: 85 },
          },
        ],
      },
      q2: {
        title: "How long have you been playing padel?",
        options: [
          {
            title: "Just Starting (< 6 Months)",
            desc: "Needs a forgiving, elastic racket face for easy ball rebound without heavy effort.",
            bonus: { forgiveness: +15, comfort: +10, power: -10 },
          },
          {
            title: "Regular Intermediate (6 Months – 2 Years)",
            desc: "Solid swing fundamentals, ready for a firmer, more powerful racket response.",
            bonus: { power: +10, control: +10 },
          },
          {
            title: "Advanced / Competitive (> 2 Years)",
            desc: "Fast, confident swing speed requiring a stiff frame for direct power transfer.",
            bonus: { power: +15, control: +15, forgiveness: -10 },
          },
        ],
      },
      q3: {
        title: "Do you ever experience elbow or wrist soreness?",
        options: [
          {
            title: "Prone to Soreness / Needs Shock Absorption",
            desc: "Prioritize soft foam cores (Soft EVA) that absorb impact and protect joints.",
            bonus: { comfort: +20, forgiveness: +10 },
          },
          {
            title: "No Issues / Feels Fine",
            desc: "Can handle stiffer carbon faces for crisper, sharper ball response.",
            bonus: { power: +10 },
          },
        ],
      },
      q4: {
        title: "Any specific brand preference?",
        anyBrand: "All Brands (Find Closest Match)",
      },
    },
    form: {
      title: "Manual Calculator",
      reset: "Reset",
      shapes: {
        diamond: { label: "Diamond", tag: "Smash power", desc: "Head-heavy balance built for hard overheads" },
        teardrop: { label: "Teardrop", tag: "All-round", desc: "Balanced power and control across the court" },
        round: { label: "Round", tag: "Control & beginner", desc: "Wide central sweet spot, easy to place" },
        hybrid: { label: "Hybrid", tag: "Control & attack", desc: "Transitional profile between teardrop and round" },
      },
      metrics: {
        power: {
          title: "Power",
          desc: "Ball acceleration on smashes and attacking shots",
          low: "Light",
          high: "Maximum",
        },
        control: {
          title: "Control",
          desc: "Ease of placing the ball accurately into court corners",
          low: "Loose",
          high: "Pinpoint",
        },
        handling: {
          title: "Handling",
          desc: "Quickness and maneuverability during fast net exchanges",
          low: "Heavy",
          high: "Very Agile",
        },
        forgiveness: {
          title: "Forgiveness",
          desc: "Sweet spot tolerance on off-center hits",
          low: "Compact",
          high: "Very Generous",
        },
        comfort: {
          title: "Comfort",
          desc: "Vibration dampening to reduce wrist and elbow fatigue",
          low: "Stiff",
          high: "Cushioned",
        },
      },
      budgetNoLimit: "Any Budget",
      predictBtn: "See Recommendations",
      loadingBtn: "Estimating price...",
      errorTitle: "Calculation Error",
      connectionError:
        "Unable to complete estimation. Please check your connection and retry.",
    },
    results: {
      categoryLabel: "Category",
      categories: {
        pro: "Pro / Tour Flagship",
        advanced: "Intermediate / Performance",
        entry: "Beginner / Club",
      },
      radarTitle: "Profile Comparison",
      radarSubtitle: "Your target specs vs. top match",
      userSpecLegend: "Your Target",
      racketSpecLegend: "Top Match (#1)",
      recommendationsTitle: "Recommended Rackets",
      topMatches: "Closest 3",
      matchReasonLabel: "Why This Matches",
      viewProduct: "View Product",
      storyCardBtn: "Save Summary",
      compareBtn: "Compare",
    },
    compare: {
      title: "Compare 2 Rackets",
      priceDiff: "Price Difference",
      aiVerdictTitle: "Spec Summary",
    },
    explorer: {
      title: "227 Padel Rackets Catalog",
      searchPlaceholder: "Search racket name or brand...",
      allBrands: "All Brands",
      allShapes: "All Shapes",
      sortName: "Name (A–Z)",
      sortPriceLow: "Price: Lowest",
      sortPriceHigh: "Price: Highest",
      sortPower: "Highest Power",
      sortControl: "Highest Control",
      testInAi: "Test in Calculator",
      resultsCount: (count: number) => `${count} rackets found`,
      noResults: "No models match your filters. Try resetting filters.",
    },
    storyModal: {
      title: "Save Summary Image",
      downloadBtn: "Download PNG",
      copyBtn: "Copy Link",
      copied: "Link Copied",
      archetypeLabel: "PLAYER TYPE",
    },
    theme: {
      light: "Light",
      dark: "Dark",
    },
  },
};
