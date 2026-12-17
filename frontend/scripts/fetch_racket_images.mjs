import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const FRONTEND_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const RACKETS_PATH = path.join(FRONTEND_DIR, "src/data/rackets.json");
const OUT_PATH = path.join(FRONTEND_DIR, "src/data/racketImages.json");

const CONCURRENCY = 8;
const TIMEOUT_MS = 12000;

function decodeHtml(str) {
  return str
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .trim();
}

function isBadImageUrl(url) {
  if (!url) return true;
  const lower = url.toLowerCase();
  if (lower.startsWith("data:")) return true;
  if (lower.endsWith(".svg") || lower.includes(".svg?")) return true;
  const badPatterns = [
    "favicon",
    "apple-touch-icon",
    "sprite",
    "placeholder",
    "no-image",
    "blank.gif",
    "/logo",
    "logo.",
    "logo-",
    "logo_",
    "brand-logo",
    "default-og",
    "social-share",
    "category_default",
    "fondo_starvie",
    "coming_soon",
    "guia-tallas",
  ];
  return badPatterns.some((p) => lower.includes(p));
}

function pickBestFromSrcset(raw) {
  // Handle srcset-formatted strings like "https://...w_252... 252w, https://...w_576... 576w"
  if (!/\s\d+w\b/.test(raw) && !raw.includes("%20252w")) return raw;
  const decoded = raw.replace(/%20/g, " ");
  const candidates = decoded
    .split(/,\s+(?=https?:\/\/)/)
    .map((part) => {
      const tokens = part.trim().split(/\s+/);
      const url = tokens[0];
      const wMatch = (tokens[1] || "").match(/^(\d+)w$/);
      const width = wMatch ? Number(wMatch[1]) : 0;
      return { url, width };
    })
    .filter((c) => c.url && c.url.startsWith("http"));

  if (candidates.length === 0) return raw;
  // Prefer medium-high crisp studio image (450px–900px) so it loads fast and sharp
  const ideal = candidates.find((c) => c.width >= 480 && c.width <= 900);
  if (ideal) return ideal.url;
  candidates.sort((a, b) => b.width - a.width);
  return candidates[0].url;
}

function normalizeUrl(raw, baseUrl) {
  if (!raw || typeof raw !== "string") return null;
  let cleaned = pickBestFromSrcset(decodeHtml(raw));
  if (cleaned.startsWith("//")) cleaned = "https:" + cleaned;
  try {
    const resolved = new URL(cleaned, baseUrl).href;
    if (!resolved.startsWith("http://") && !resolved.startsWith("https://")) return null;
    if (isBadImageUrl(resolved)) return null;
    return resolved;
  } catch {
    return null;
  }
}

function extractMetaContent(html, attrName, attrVal) {
  const re1 = new RegExp(
    `<meta[^>]+${attrName}=["']${attrVal}["'][^>]+content=["']([^"']+)["']`,
    "i"
  );
  const m1 = html.match(re1);
  if (m1?.[1]) return m1[1];

  const re2 = new RegExp(
    `<meta[^>]+content=["']([^"']+)["'][^>]+${attrName}=["']${attrVal}["']`,
    "i"
  );
  const m2 = html.match(re2);
  if (m2?.[1]) return m2[1];
  return null;
}

function extractJsonLdImages(html) {
  const results = [];
  const regex = /<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  let match;
  while ((match = regex.exec(html)) !== null) {
    try {
      const parsed = JSON.parse(match[1].trim());
      const items = Array.isArray(parsed)
        ? parsed
        : parsed["@graph"] && Array.isArray(parsed["@graph"])
        ? parsed["@graph"]
        : [parsed];
      for (const item of items) {
        if (!item || typeof item !== "object") continue;
        const type = Array.isArray(item["@type"]) ? item["@type"].join(",") : String(item["@type"] || "");
        if (!type.toLowerCase().includes("product")) continue;
        const img = item.image;
        if (typeof img === "string") results.push(img);
        else if (Array.isArray(img)) {
          for (const entry of img) {
            if (typeof entry === "string") results.push(entry);
            else if (entry && typeof entry === "object" && typeof entry.url === "string") results.push(entry.url);
          }
        } else if (img && typeof img === "object" && typeof img.url === "string") {
          results.push(img.url);
        }
      }
    } catch {
      // Ignore malformed JSON-LD blocks
    }
  }
  return results;
}

function extractImageFromHtml(html, baseUrl) {
  // 1. JSON-LD Product image
  const ldImages = extractJsonLdImages(html);
  for (const raw of ldImages) {
    const u = normalizeUrl(raw, baseUrl);
    if (u) return u;
  }

  // 2. OpenGraph / Twitter image metadata
  const metaCandidates = [
    extractMetaContent(html, "property", "og:image:secure_url"),
    extractMetaContent(html, "property", "og:image"),
    extractMetaContent(html, "name", "og:image"),
    extractMetaContent(html, "name", "twitter:image"),
    extractMetaContent(html, "property", "twitter:image"),
  ];
  for (const raw of metaCandidates) {
    const u = normalizeUrl(raw, baseUrl);
    if (u) return u;
  }

  // 3. Domain-specific official product CDN images (Oxdog / Babolat)
  if (baseUrl.includes("oxdog.net")) {
    const m = html.match(/https:\/\/[0-9]+\.cdn37\.se\/z7d\/images\/[^"'\s<>]+\.(?:jpeg|jpg|png|webp)/i);
    if (m?.[0]) {
      const u = normalizeUrl(m[0], baseUrl);
      if (u) return u;
    }
  }
  if (baseUrl.includes("babolat.com")) {
    const m = html.match(/https:\/\/media\.babolat\.com\/image\/upload\/[^"'\s<>]+-Face\.png/i);
    if (m?.[0]) {
      const u = normalizeUrl(m[0].replace(/w_\d+,h_\d+/, "w_576,h_576"), baseUrl);
      if (u) return u;
    }
  }

  return null;
}

async function fetchWithTimeout(url) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      redirect: "follow",
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
        Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        "Accept-Language": "en-US,en;q=0.9",
      },
    });
    if (!res.ok) return { ok: false, status: res.status };
    const html = await res.text();
    return { ok: true, html, finalUrl: res.url || url };
  } catch (err) {
    return { ok: false, error: err?.name || "fetch_error" };
  } finally {
    clearTimeout(timer);
  }
}

async function fetchShopifyProductJson(productUrl) {
  try {
    const u = new URL(productUrl);
    if (!u.pathname.includes("/products/")) return null;
    const jsonUrl = `${u.origin}${u.pathname.replace(/\/$/, "")}.json`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    try {
      const res = await fetch(jsonUrl, {
        signal: controller.signal,
        headers: { Accept: "application/json" },
      });
      if (!res.ok) return null;
      const data = await res.json();
      const src = data?.product?.image?.src || data?.product?.images?.[0]?.src;
      return normalizeUrl(src, productUrl);
    } finally {
      clearTimeout(timer);
    }
  } catch {
    return null;
  }
}

async function main() {
  const rackets = JSON.parse(fs.readFileSync(RACKETS_PATH, "utf8"));
  const imageMap = {};
  const domainStats = {};
  let index = 0;
  let fetchedCount = 0;
  let hitCount = 0;

  async function worker() {
    while (index < rackets.length) {
      const i = index++;
      const r = rackets[i];
      const host = (() => {
        try {
          return new URL(r.product_url).hostname.replace(/^www\./, "");
        } catch {
          return "unknown";
        }
      })();
      domainStats[host] ||= { total: 0, found: 0, fail: 0 };
      domainStats[host].total++;

      let imgUrl = null;
      const res = await fetchWithTimeout(r.product_url);
      fetchedCount++;
      if (res.ok && res.html) {
        imgUrl = extractImageFromHtml(res.html, res.finalUrl);
      }
      if (!imgUrl && r.product_url.includes("/products/")) {
        imgUrl = await fetchShopifyProductJson(r.product_url);
      }

      if (imgUrl) {
        imageMap[r.name] = imgUrl;
        domainStats[host].found++;
        hitCount++;
      } else {
        domainStats[host].fail++;
      }

      if (fetchedCount % 25 === 0) {
        console.log(`Progress: ${fetchedCount}/${rackets.length} fetched, ${hitCount} images found...`);
      }
    }
  }

  await Promise.all(Array.from({ length: CONCURRENCY }, () => worker()));

  const sorted = {};
  for (const key of Object.keys(imageMap).sort()) {
    sorted[key] = imageMap[key];
  }
  fs.writeFileSync(OUT_PATH, JSON.stringify(sorted, null, 2), "utf8");

  console.log(`\nDONE: ${Object.keys(sorted).length}/${rackets.length} rackets have clean official image URLs.`);
  console.log("By domain:");
  for (const [d, s] of Object.entries(domainStats).sort((a, b) => b[1].total - a[1].total)) {
    console.log(`  ${d}: ${s.found}/${s.total} found`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
