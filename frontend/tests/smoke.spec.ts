import { expect, test } from "@playwright/test";

test.describe("PADEL.AI Smoke Tests", () => {
  test("1. Landing page, SEO routes, and zero runtime errors", async ({ page, request }) => {
    const pageErrors: string[] = [];
    const consoleErrors: string[] = [];

    page.on("pageerror", (err) => pageErrors.push(err.message));
    page.on("console", (msg) => {
      if (msg.type() === "error") {
        const text = msg.text();
        // Ignore Vercel edge-injected telemetry scripts & external CDN noise during local next start
        if (!text.includes("_vercel") && !text.includes("Failed to load resource")) {
          consoleErrors.push(text);
        }
      }
    });

    const response = await page.goto("/", { waitUntil: "domcontentloaded" });
    expect(response?.status()).toBe(200);

    await expect(page.locator("h1")).toBeVisible();
    await expect(page).toHaveTitle(/PADEL\.AI/i);

    const ogImage = await page
      .locator('meta[property="og:image"]')
      .getAttribute("content");
    expect(ogImage).toContain("/opengraph-image");

    const robotsRes = await request.get("/robots.txt");
    expect(robotsRes.status()).toBe(200);
    expect(await robotsRes.text()).toContain("Sitemap:");

    const sitemapRes = await request.get("/sitemap.xml");
    expect(sitemapRes.status()).toBe(200);
    const sitemapText = await sitemapRes.text();
    expect(sitemapText).toContain("padel-racket-estimator.vercel.app");
    expect(sitemapText).toContain("/rackets/");

    expect(pageErrors).toEqual([]);
    expect(consoleErrors).toEqual([]);
  });

  test("2. Quiz -> Predict API -> ValuationDock, ML Transparency & Deal Score", async ({ page }) => {
    await page.goto("/", { waitUntil: "domcontentloaded" });

    await page.getByRole("button", { name: /Mulai Kuis 5 Soal/i }).click();
    const dialog = page.getByRole("dialog", { name: /Kuis Rekomendasi Raket/i });
    await expect(dialog).toBeVisible();

    // Verify ModalShell body scroll lock while open
    const lockedOverflow = await page.evaluate(() => document.body.style.overflow);
    expect(lockedOverflow).toBe("hidden");

    // Step through 4 steps and finish on step 5
    for (let step = 1; step <= 4; step++) {
      await dialog.getByRole("button", { name: /^Lanjut$/i }).click();
    }
    await dialog.getByRole("button", { name: /Lihat Rekomendasi/i }).click();

    await expect(dialog).toBeHidden();
    await expect(page.locator("#valuation-dock")).toBeVisible();
    await expect(page.locator("#results-section")).toBeVisible();

    // Verify ML Transparency disclosure opens and shows validation metrics
    const mlBtn = page.getByRole("button", { name: /Cara Hitung & Akurasi Model/i });
    await expect(mlBtn).toBeVisible();
    await mlBtn.click();
    await expect(page.locator("#ml-transparency-panel")).toBeVisible();
    await expect(page.locator("#ml-transparency-panel")).toContainText("5-Fold MAE");
    await expect(page.locator("#ml-transparency-panel")).toContainText("R² Score");

    // Verify ML fair value / deal assessment appears in results
    await expect(page.locator("#results-section")).toContainText(/Est\. harga wajar:/i);

    // Verify URL synced with shareable query params
    await expect.poll(() => page.url()).toContain("shape=");
    await expect.poll(() => page.url()).toContain("p=");

    // Verify body scroll lock cleanly released
    const restoredOverflow = await page.evaluate(() => document.body.style.overflow);
    expect(restoredOverflow).toBe("");

    // Verify Quiz result header shows "Ulangi Kuis" & "Tutup" controls and sessionStorage persists across reload
    await expect(page.getByRole("button", { name: /Ulangi kuis/i })).toBeVisible();
    const closeResultsBtn = page.getByRole("button", { name: /Tutup hasil rekomendasi/i });
    await expect(closeResultsBtn).toBeVisible();

    // Reloading without query keeps results via sessionStorage
    await page.evaluate(() => window.history.replaceState(null, "", "/"));
    await page.reload({ waitUntil: "domcontentloaded" });
    await expect(page.locator("#results-section")).toBeVisible();

    // Clicking Tutup cleanly dismisses results & clears sessionStorage
    await page.getByRole("button", { name: /Tutup hasil rekomendasi/i }).click();
    await expect(page.locator("#results-section")).toBeHidden();
    await expect(page.locator("#valuation-dock")).toBeHidden();
    const savedSession = await page.evaluate(() => sessionStorage.getItem("padel_ai_recommendation_session"));
    expect(savedSession).toBeNull();
  });

  test("3. Dark Mode + StoryCard .theme-light isolation + Slider focus", async ({ page }) => {
    await page.goto("/?shape=teardrop&p=70&c=70&h=70&f=65&cm=65", {
      waitUntil: "domcontentloaded",
    });

    await expect(page.locator("#valuation-dock")).toBeVisible();

    // Switch global theme to Dark via Menu
    await page.getByRole("button", { name: /Menu/i }).click();
    await page.getByRole("button", { name: /^Gelap$/i }).click();
    await expect(page.locator("html")).toHaveClass(/dark/);
    await page.keyboard.press("Escape");

    // Open StoryCardModal and switch card preview to Light
    await page.getByRole("button", { name: /Simpan Ringkasan/i }).click();
    const storyDialog = page.getByRole("dialog", { name: /Simpan Gambar Ringkasan/i });
    await expect(storyDialog).toBeVisible();
    await storyDialog.getByRole("button", { name: /^Terang$/i }).click();

    // Preview wrapper must resolve to warm light terrazzo (#EBE6DA = rgb(235, 230, 218))
    await expect(storyDialog.locator(".theme-light")).toHaveCSS(
      "background-color",
      "rgb(235, 230, 218)"
    );

    // Global html remains dark
    await expect(page.locator("html")).toHaveClass(/dark/);

    // Close StoryCard via Escape
    await page.keyboard.press("Escape");
    await expect(storyDialog).toBeHidden();

    // Verify Manual Calculator slider focus-visible style exists & tab navigation works
    await page.getByRole("button", { name: /Ubah parameter/i }).click();
    const calcDialog = page.getByRole("dialog", { name: /Kalkulator Manual/i });
    await expect(calcDialog).toBeVisible();
    await calcDialog.getByRole("tab", { name: /Lanjutan/i }).click();
    await expect(calcDialog.locator("#calc-slider-power")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(calcDialog).toBeHidden();
  });

  test("4. Catalog search, Material/Budget filters, keyboard listbox & Escape layering", async ({
    page,
  }) => {
    await page.goto("/", { waitUntil: "domcontentloaded" });

    // Above the fold: Navbar search icon stays hidden while Hero quick dock is visible
    const navSearchBtn = page.locator('header button[aria-label="Cari katalog raket"]');
    await expect(navSearchBtn).toHaveAttribute("aria-hidden", "true");
    await expect(navSearchBtn).toHaveAttribute("tabindex", "-1");

    // Scrolling past the Hero quick dock reveals the Navbar search icon smoothly
    await page.waitForTimeout(400);
    await page.mouse.wheel(0, 950);
    await expect(navSearchBtn).toHaveAttribute("aria-hidden", "false");
    await expect(navSearchBtn).toHaveAttribute("tabindex", "0");
    // Wait for Navbar pill & Search width/scale transitions (300ms) + smooth scroll to settle
    await page.waitForTimeout(500);

    // Clicking Navbar search icon opens the Catalog modal
    await navSearchBtn.click();
    const dialog = page.getByRole("dialog", { name: /Katalog/i });
    await expect(dialog).toBeVisible();

    // Filter by search text
    const searchInput = dialog.getByPlaceholder(/Cari nama raket/i);
    await searchInput.fill("Bullpadel");
    await expect(dialog.getByText(/Bullpadel/i).first()).toBeVisible();

    // Filter by Material dropdown
    await dialog.getByRole("button", { name: /^Material$/i }).click();
    await dialog.getByRole("option", { name: /Fiberglass/i }).click();

    // Filter by Budget dropdown
    await dialog.getByRole("button", { name: /^Budget$/i }).click();
    await dialog.getByRole("option").nth(2).click();

    // Keyboard ArrowDown opens Brand listbox & navigates options
    const brandBtn = dialog.getByRole("button", { name: /^Brand$/i });
    await brandBtn.focus();
    await page.keyboard.press("ArrowDown");
    const listbox = dialog.getByRole("listbox");
    await expect(listbox).toBeVisible();
    await page.keyboard.press("ArrowDown");

    // 1st Escape closes inner dropdown only, modal stays open
    await page.keyboard.press("Escape");
    await expect(listbox).toBeHidden();
    await expect(dialog).toBeVisible();

    // 2nd Escape closes modal
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
  });

  test("5. Compare 2 rackets, shareable URL hydration & mobile zero overflow", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/", { waitUntil: "domcontentloaded" });

    const hasHorizontalOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth
    );
    expect(hasHorizontalOverflow).toBe(false);

    // Open Compare 2 Rackets modal, swap, and copy link (syncs ?compare=...)
    await page.getByRole("button", { name: /Bandingkan 2 Raket/i }).click();
    const compareDialog = page.getByRole("dialog", { name: /Bandingkan 2 Raket/i });
    await expect(compareDialog).toBeVisible();

    const slotABefore = await compareDialog.locator("#compare-slot-A").innerText();
    await compareDialog.getByRole("button", { name: /Tukar posisi/i }).click();
    const slotAAfter = await compareDialog.locator("#compare-slot-A").innerText();
    expect(slotAAfter).not.toBe(slotABefore);

    await compareDialog.getByRole("button", { name: /Salin Tautan/i }).click();
    await expect.poll(() => page.url()).toContain("compare=");

    // Reloading with the shareable ?compare= URL auto-opens CompareModal
    await page.reload({ waitUntil: "domcontentloaded" });
    await expect(page.getByRole("dialog", { name: /Bandingkan 2 Raket/i })).toBeVisible();
  });

  test("6. Static /rackets/[slug] detail page + persistent Shortlist bookmark", async ({
    page,
  }) => {
    const res = await page.goto("/rackets/adidas-metalbone-2026", {
      waitUntil: "domcontentloaded",
    });
    expect(res?.status()).toBe(200);

    await expect(page.locator("h1")).toContainText(/Adidas Metalbone 2026/i);
    await expect(page.getByText(/Estimasi Harga Wajar/i)).toBeVisible();

    // Save racket to shortlist on detail page
    const saveBtn = page.getByRole("button", { name: /^Simpan$/i });
    await saveBtn.click();
    await expect(page.getByRole("button", { name: /^Tersimpan$/i })).toBeVisible();

    // Navigate back home and verify Navbar Shortlist badge persisted via localStorage
    await page.goto("/", { waitUntil: "domcontentloaded" });
    const shortlistTrigger = page.getByRole("button", { name: /Daftar tersimpan \(1\)/i });
    await expect(shortlistTrigger).toBeVisible();

    await shortlistTrigger.click();
    const shortlistDialog = page.getByRole("dialog", { name: /Daftar Raket Tersimpan/i });
    await expect(shortlistDialog).toBeVisible();
    await expect(shortlistDialog).toContainText(/Adidas Metalbone 2026/i);
  });

  test("7. Multi-breakpoint responsiveness (Mobile 320px/360px, Tablet 768px, Desktop 1440px)", async ({
    page,
  }) => {
    // --- Small Mobile (320x568) ---
    await page.setViewportSize({ width: 320, height: 568 });
    await page.goto("/", { waitUntil: "domcontentloaded" });
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)
    ).toBe(true);

    // Scrolled floating Navbar pill at 320px keeps Menu cleanly inside pill & viewport
    await page.evaluate(() => window.scrollTo(0, 120));
    await page.waitForTimeout(200);
    const smallHdr = await page.locator("header").first().boundingBox();
    const smallMenuBtn = await page.getByRole("button", { name: /Menu/i }).boundingBox();
    expect(smallHdr).not.toBeNull();
    expect(smallMenuBtn).not.toBeNull();
    expect(smallMenuBtn!.x + smallMenuBtn!.width).toBeLessThanOrEqual(smallHdr!.x + smallHdr!.width + 1);
    expect(smallMenuBtn!.x + smallMenuBtn!.width).toBeLessThanOrEqual(320);

    // Quick-bar stays single symmetrical row on 320px
    const railBox = await page.getByRole("navigation", { name: /Akses cepat/i }).boundingBox();
    expect(railBox).not.toBeNull();
    expect(railBox!.height).toBeLessThan(80);

    // --- Mobile (360x740) ---
    await page.setViewportSize({ width: 360, height: 740 });
    await page.goto("/", { waitUntil: "domcontentloaded" });

    // Zero horizontal overflow
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)
    ).toBe(true);

    // Navbar single row (height compact, no wrap)
    const headerBox = await page.locator("header").first().boundingBox();
    expect(headerBox).not.toBeNull();
    expect(headerBox!.height).toBeLessThan(72);

    // Hero headline & CTA appear above-the-fold and above hero image on mobile
    const h1Box = await page.locator("h1").first().boundingBox();
    const ctaBox = await page.getByRole("button", { name: /Mulai Kuis 5 Soal/i }).boundingBox();
    const heroImgBox = await page.getByAltText("Pemain padel memegang raket").boundingBox();
    expect(h1Box).not.toBeNull();
    expect(ctaBox).not.toBeNull();
    expect(heroImgBox).not.toBeNull();
    expect(h1Box!.y).toBeLessThan(heroImgBox!.y);
    expect(ctaBox!.y + ctaBox!.height).toBeLessThan(740);
    expect(ctaBox!.height).toBeGreaterThanOrEqual(44);

    // SweetSpotLab CTA on mobile is full width and >= 44px touch target
    const shapeCta = page.getByRole("button", { name: /Lihat \d+ Raket Round/i });
    await shapeCta.scrollIntoViewIfNeeded();
    const shapeCtaBox = await shapeCta.boundingBox();
    expect(shapeCtaBox).not.toBeNull();
    expect(shapeCtaBox!.height).toBeGreaterThanOrEqual(44);
    expect(shapeCtaBox!.width).toBeGreaterThan(240);

    // Manual Calculator header on mobile keeps Reset & Close locked top-right above tabs
    await page.getByRole("button", { name: /Kalkulator Manual/i }).click();
    const calcModal = page.getByRole("dialog", { name: /Kalkulator Manual/i });
    await expect(calcModal).toBeVisible();
    const calcTitleBox = await calcModal.locator("h2").first().boundingBox();
    const calcCloseBox = await calcModal.getByRole("button", { name: /Tutup kalkulator/i }).boundingBox();
    const calcTablistBox = await calcModal.getByRole("tablist").boundingBox();
    expect(calcTitleBox).not.toBeNull();
    expect(calcCloseBox).not.toBeNull();
    expect(calcTablistBox).not.toBeNull();
    expect(calcCloseBox!.x).toBeGreaterThan(calcTitleBox!.x + 120);
    expect(calcCloseBox!.y).toBeLessThan(calcTablistBox!.y);
    await page.keyboard.press("Escape");
    await expect(calcModal).toBeHidden();

    // Mobile detail page zero overflow
    await page.goto("/rackets/adidas-metalbone-2026", { waitUntil: "domcontentloaded" });
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)
    ).toBe(true);

    // --- Tablet (768x1024) ---
    await page.setViewportSize({ width: 768, height: 1024 });
    await page.goto("/", { waitUntil: "domcontentloaded" });
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)
    ).toBe(true);

    const tabletH1 = await page.locator("h1").first().boundingBox();
    const tabletImg = await page.getByAltText("Pemain padel memegang raket").boundingBox();
    expect(tabletH1).not.toBeNull();
    expect(tabletImg).not.toBeNull();
    // Side-by-side 2-column hero on tablet
    expect(tabletImg!.x).toBeGreaterThan(tabletH1!.x + 200);

    // --- Desktop (1440x900) ---
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/", { waitUntil: "domcontentloaded" });
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)
    ).toBe(true);
  });

  test("8. Business logic guards: draft isolation, distinct compare slots, open=calculator & security headers", async ({
    page,
    request,
  }) => {
    // Verify security headers & payload size guard (BL-13)
    const homeRes = await request.get("/");
    expect(homeRes.headers()["x-content-type-options"]).toBe("nosniff");
    expect(homeRes.headers()["x-frame-options"]).toBe("SAMEORIGIN");

    const hugePayloadRes = await request.post("/api/predict", {
      data: { shape: "round", brand: "A".repeat(5000) },
    });
    expect(hugePayloadRes.status()).toBe(413);

    // Verify /?open=calculator opens ManualCalculatorModal directly (BL-8)
    await page.goto("/?open=calculator", { waitUntil: "domcontentloaded" });
    const calcDialog = page.getByRole("dialog", { name: /Kalkulator Manual/i });
    await expect(calcDialog).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(calcDialog).toBeHidden();

    // Verify cancelling draft budget edit does NOT wipe active recommendations (BL-2)
    await page.goto("/?shape=diamond&p=88&c=60&h=65&f=55&cm=55", {
      waitUntil: "domcontentloaded",
    });
    await expect(page.locator("#results-section")).toBeVisible();
    const initialResultsText = await page.locator("#results-section").innerText();
    await page.getByRole("button", { name: /Ubah parameter/i }).click();
    const editCalc = page.getByRole("dialog", { name: /Kalkulator Manual/i });
    await expect(editCalc).toBeVisible();
    await editCalc.getByRole("button", { name: /≤ Rp/i }).first().click();
    await page.keyboard.press("Escape");
    await expect(editCalc).toBeHidden();
    await expect(page.locator("#results-section")).toContainText(
      initialResultsText.split("\n").find((l) => l.trim().length > 8) || ""
    );

    // Verify CompareModal never pairs a racket with itself when comparing catalog item #2 (BL-3)
    await page.goto("/?compare=adidas-arrow-hit-carbon-2026,adidas-arrow-hit-carbon-2026", {
      waitUntil: "domcontentloaded",
    });
    const compareDialog = page.getByRole("dialog", { name: /Bandingkan 2 Raket/i });
    await expect(compareDialog).toBeVisible();
    const slotAText = await compareDialog.locator("#compare-slot-A").innerText();
    const slotBText = await compareDialog.locator("#compare-slot-B").innerText();
    expect(slotAText).not.toBe(slotBText);
  });
});
