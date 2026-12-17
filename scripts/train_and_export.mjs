import fs from "fs";
import path from "path";

const GBP_TO_EUR = 1.18;

function parseCSV(text) {
  const rows = [];
  let row = [];
  let field = "";
  let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"' && text[i + 1] === '"') {
        field += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        field += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === ",") {
        row.push(field);
        field = "";
      } else if (ch === "\n") {
        row.push(field.replace(/\r$/, ""));
        rows.push(row);
        row = [];
        field = "";
      } else {
        field += ch;
      }
    }
  }
  if (field.length > 0 || row.length > 0) {
    row.push(field.replace(/\r$/, ""));
    rows.push(row);
  }
  const header = rows[0];
  return rows
    .slice(1)
    .filter((r) => r.length >= header.length && r.some((c) => c.trim() !== ""))
    .map((r) => {
      const obj = {};
      header.forEach((h, idx) => (obj[h.trim()] = (r[idx] ?? "").trim()));
      return obj;
    });
}

function inferShape(r) {
  if (r.shape && ["diamond", "hybrid", "round", "teardrop"].includes(r.shape.toLowerCase())) {
    return r.shape.toLowerCase();
  }
  const n = (r.name || "").toLowerCase();
  if (n.includes("ctrl") || n.includes("control") || n.includes("round") || n.includes("comfort")) return "round";
  if (n.includes("hybrid")) return "hybrid";
  if (
    n.includes("attack") ||
    n.includes("diamond") ||
    n.includes("power") ||
    n.includes("hrd") ||
    n.includes("xplo") ||
    n.includes("fury")
  ) {
    return "diamond";
  }
  const p = Number(r.power) || 50;
  const c = Number(r.control) || 50;
  if (p - c >= 15) return "diamond";
  if (c - p >= 15) return "round";
  return "teardrop";
}

function extractMaterialTier(face, name) {
  const f = `${face || ""} ${name || ""}`.toLowerCase();
  if (
    f.includes("24k") ||
    f.includes("18k") ||
    f.includes("16k") ||
    f.includes("15k") ||
    f.includes("aluminized") ||
    f.includes("alum") ||
    f.includes("hes") ||
    f.includes("12k xtreme") ||
    f.includes("cork")
  ) {
    return "premium_carbon";
  }
  if (
    f.includes("fiber") ||
    f.includes("fibreglass") ||
    f.includes("fiberglass") ||
    f.includes("glass") ||
    f.includes("fibrix") ||
    f.includes("polyglass") ||
    f.includes("glaphite") ||
    f.includes("flex")
  ) {
    return "fiberglass";
  }
  if (
    f.includes("carbon") ||
    f.includes("12k") ||
    f.includes("3k") ||
    f.includes("6k") ||
    f.includes("xtend") ||
    f.includes("graphite") ||
    f.includes("tricarbon") ||
    f.includes("kevlar")
  ) {
    return "carbon";
  }
  return "carbon";
}

function mulberry32(seed) {
  return function () {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const SHAPES = ["diamond", "hybrid", "round", "teardrop"];
const materialScore = (m) => (m === "premium_carbon" ? 2 : m === "carbon" ? 1 : 0);

function fitEncoders(trainRows, mSmooth = 4) {
  const globalMean = trainRows.reduce((a, r) => a + r.price, 0) / trainRows.length;
  const brandStats = {};
  for (const r of trainRows) {
    brandStats[r.brand] ||= { sum: 0, count: 0 };
    brandStats[r.brand].sum += r.price;
    brandStats[r.brand].count += 1;
  }
  const brandTarget = {};
  for (const [b, s] of Object.entries(brandStats)) {
    brandTarget[b] = Math.round(((s.sum + mSmooth * globalMean) / (s.count + mSmooth)) * 100) / 100;
  }

  return {
    globalMean: Math.round(globalMean * 100) / 100,
    brandTarget,
    transform(r) {
      const bEnc = !r.brand ? globalMean : (brandTarget[r.brand] ?? globalMean);
      const shp = SHAPES.map((s) => (r.shape === s ? 1 : 0));
      return [
        r.power,
        r.control,
        r.handling,
        r.forgiveness,
        r.comfort,
        bEnc,
        r.year,
        materialScore(r.material),
        ...shp,
      ];
    },
  };
}

function buildTree(X, y, maxDepth = 3, minSamplesLeaf = 4, maxFeatures = null, rng = null) {
  const n = X.length;
  const mean = y.reduce((a, b) => a + b, 0) / n;
  if (maxDepth === 0 || n < minSamplesLeaf * 2) {
    return { v: Math.round(mean * 100) / 100 };
  }

  const d = X[0].length;
  let featIndices = Array.from({ length: d }, (_, i) => i);
  if (maxFeatures && maxFeatures < d && rng) {
    for (let i = d - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [featIndices[i], featIndices[j]] = [featIndices[j], featIndices[i]];
    }
    featIndices = featIndices.slice(0, maxFeatures);
  }

  let bestGain = 0;
  let bestFeat = -1;
  let bestThresh = 0;
  const totalSum = y.reduce((a, b) => a + b, 0);
  const baseScore = (totalSum * totalSum) / n;

  for (const f of featIndices) {
    const pairs = X.map((row, idx) => [row[f], y[idx]]).sort((a, b) => a[0] - b[0]);
    let leftSum = 0;
    for (let i = 0; i < n - 1; i++) {
      leftSum += pairs[i][1];
      const leftN = i + 1;
      const rightN = n - leftN;
      if (leftN < minSamplesLeaf || rightN < minSamplesLeaf) continue;
      if (pairs[i][0] === pairs[i + 1][0]) continue;
      const rightSum = totalSum - leftSum;
      const gain = (leftSum * leftSum) / leftN + (rightSum * rightSum) / rightN - baseScore;
      if (gain > bestGain) {
        bestGain = gain;
        bestFeat = f;
        bestThresh = (pairs[i][0] + pairs[i + 1][0]) / 2;
      }
    }
  }

  if (bestFeat === -1 || bestGain < 1e-6) {
    return { v: Math.round(mean * 100) / 100 };
  }

  const lX = [];
  const ly = [];
  const rX = [];
  const ry = [];
  for (let i = 0; i < n; i++) {
    if (X[i][bestFeat] <= bestThresh) {
      lX.push(X[i]);
      ly.push(y[i]);
    } else {
      rX.push(X[i]);
      ry.push(y[i]);
    }
  }

  return {
    f: bestFeat,
    t: Math.round(bestThresh * 1000) / 1000,
    l: buildTree(lX, ly, maxDepth - 1, minSamplesLeaf, maxFeatures, rng),
    r: buildTree(rX, ry, maxDepth - 1, minSamplesLeaf, maxFeatures, rng),
  };
}

function predictTree(tree, x) {
  let node = tree;
  while (node.v === undefined) {
    node = x[node.f] <= node.t ? node.l : node.r;
  }
  return node.v;
}

function fitGBDT(X, y, nTrees = 85, lr = 0.045, maxDepth = 3, minLeaf = 4, subsample = 0.8, seed = 42) {
  const rng = mulberry32(seed);
  const n = X.length;
  const base = Math.round((y.reduce((a, b) => a + b, 0) / n) * 100) / 100;
  const preds = new Array(n).fill(base);
  const trees = [];
  for (let t = 0; t < nTrees; t++) {
    const subX = [];
    const subRes = [];
    for (let i = 0; i < n; i++) {
      if (rng() < subsample) {
        subX.push(X[i]);
        subRes.push(y[i] - preds[i]);
      }
    }
    if (subX.length < minLeaf * 2) continue;
    const tr = buildTree(subX, subRes, maxDepth, minLeaf, 6, rng);
    trees.push(tr);
    for (let i = 0; i < n; i++) {
      preds[i] += lr * predictTree(tr, X[i]);
    }
  }
  return {
    base,
    lr,
    trees,
    predict(x) {
      let s = this.base;
      for (const tr of this.trees) s += this.lr * predictTree(tr, x);
      return s;
    },
  };
}

function fitRF(X, y, nTrees = 60, maxDepth = 6, minLeaf = 3, seed = 101) {
  const rng = mulberry32(seed);
  const n = X.length;
  const trees = [];
  for (let t = 0; t < nTrees; t++) {
    const bX = [];
    const by = [];
    for (let i = 0; i < n; i++) {
      const idx = Math.floor(rng() * n);
      bX.push(X[idx]);
      by.push(y[idx]);
    }
    trees.push(buildTree(bX, by, maxDepth, minLeaf, 5, rng));
  }
  return {
    trees,
    predictWithStd(x) {
      const vals = this.trees.map((tr) => predictTree(tr, x));
      const mean = vals.reduce((a, b) => a + b, 0) / vals.length;
      const variance = vals.reduce((a, v) => a + (v - mean) ** 2, 0) / vals.length;
      return { mean, std: Math.sqrt(variance) };
    },
  };
}

function main() {
  const rootDir = process.cwd();
  const csvPath = path.join(rootDir, "rackets.csv");
  const raw = parseCSV(fs.readFileSync(csvPath, "utf8"));

  let gbpConverted = 0;
  let shapeImputed = 0;

  const cleanRackets = raw
    .filter((r) => !isNaN(parseFloat(r.price)) && parseFloat(r.price) > 0)
    .map((r) => {
      const rawPrice = parseFloat(r.price);
      const isGbp = (r.currency || "").toUpperCase() === "GBP";
      if (isGbp) gbpConverted++;
      const priceEur = isGbp ? rawPrice * GBP_TO_EUR : rawPrice;
      const hadShape = r.shape && ["diamond", "hybrid", "round", "teardrop"].includes(r.shape.toLowerCase());
      if (!hadShape) shapeImputed++;
      const parsedYear = parseInt(r.year, 10);
      const year = !isNaN(parsedYear) && parsedYear >= 2020 && parsedYear <= 2030 ? parsedYear : 2026;
      return {
        name: r.name || "Unnamed Racket",
        brand: r.brand || "Other",
        shape: inferShape(r),
        year,
        material: extractMaterialTier(r.face, r.name),
        price: Math.round(priceEur * 100) / 100,
        power: Math.round(Number(r.power) || 50),
        control: Math.round(Number(r.control) || 50),
        handling: Math.round(Number(r.handling) || 50),
        forgiveness: Math.round(Number(r.forgiveness) || 50),
        comfort: Math.round(Number(r.comfort) || 50),
        product_url: r.product_url || "#",
      };
    });

  console.log(
    `Loaded ${cleanRackets.length} rackets (${gbpConverted} GBP->EUR converted @ ${GBP_TO_EUR}, ${shapeImputed} missing shapes inferred consistently).`
  );

  // Stratified 5-Fold Cross-Validation (Zero Data Leakage)
  const sortedIdx = cleanRackets.map((_, i) => i).sort((a, b) => cleanRackets[a].price - cleanRackets[b].price);
  const folds = [[], [], [], [], []];
  sortedIdx.forEach((idx, rank) => folds[rank % 5].push(idx));

  const GBDT_WEIGHT = 0.65;
  const RF_WEIGHT = 0.35;
  const meanAll = cleanRackets.reduce((a, r) => a + r.price, 0) / cleanRackets.length;

  let sqErr = 0;
  let absErr = 0;
  let ssTot = 0;
  for (let f = 0; f < 5; f++) {
    const testSet = new Set(folds[f]);
    const trainRows = cleanRackets.filter((_, i) => !testSet.has(i));
    const testRows = cleanRackets.filter((_, i) => testSet.has(i));
    const enc = fitEncoders(trainRows, 4);
    const Xtr = trainRows.map((r) => enc.transform(r));
    const ytr = trainRows.map((r) => r.price);
    const gbdt = fitGBDT(Xtr, ytr, 85, 0.045, 3, 4, 0.8, 42);
    const rf = fitRF(Xtr, ytr, 60, 6, 3, 101);

    for (const r of testRows) {
      const x = enc.transform(r);
      const pred = GBDT_WEIGHT * gbdt.predict(x) + RF_WEIGHT * rf.predictWithStd(x).mean;
      const err = pred - r.price;
      sqErr += err * err;
      absErr += Math.abs(err);
      ssTot += (r.price - meanAll) ** 2;
    }
  }

  const cvRmse = Math.round(Math.sqrt(sqErr / cleanRackets.length) * 100) / 100;
  const cvMae = Math.round((absErr / cleanRackets.length) * 100) / 100;
  const cvR2 = Math.round((1 - sqErr / ssTot) * 10000) / 10000;
  console.log(`Zero-Leakage 5-Fold CV -> RMSE: €${cvRmse} | MAE: €${cvMae} | R²: ${cvR2}`);

  // Train final production ensemble on full clean dataset
  const encFull = fitEncoders(cleanRackets, 4);
  const XFull = cleanRackets.map((r) => encFull.transform(r));
  const yFull = cleanRackets.map((r) => r.price);
  const gbdtFull = fitGBDT(XFull, yFull, 85, 0.045, 3, 4, 0.8, 42);
  const rfFull = fitRF(XFull, yFull, 60, 6, 3, 101);

  const brands = [...new Set(cleanRackets.map((r) => r.brand))].sort();
  const numCols = ["power", "control", "handling", "forgiveness", "comfort"];
  const specMeans = numCols.map(
    (c) => Math.round((cleanRackets.reduce((a, r) => a + r[c], 0) / cleanRackets.length) * 100) / 100
  );
  const specStds = numCols.map((c, i) => {
    const v = cleanRackets.reduce((a, r) => a + (r[c] - specMeans[i]) ** 2, 0) / cleanRackets.length;
    return Math.round(Math.sqrt(v) * 100) / 100;
  });

  const modelArtifact = {
    model_type: "hybrid_gbdt_rf_ensemble_v2",
    version: "2.0.0",
    trained_samples: cleanRackets.length,
    currency: "EUR",
    gbp_to_eur_rate: GBP_TO_EUR,
    brands,
    shapes: SHAPES,
    materials: ["fiberglass", "carbon", "premium_carbon"],
    years: [2024, 2025, 2026, 2027],
    default_year: 2026,
    ensemble_weights: { gbdt: GBDT_WEIGHT, rf: RF_WEIGHT },
    global_mean_price: encFull.globalMean,
    brand_target_means: encFull.brandTarget,
    spec_stats: {
      means: specMeans,
      stds: specStds,
    },
    metrics: {
      cv_folds: 5,
      cv_rmse: cvRmse,
      cv_mae: cvMae,
      cv_r2: cvR2,
    },
    gbdt: {
      base: gbdtFull.base,
      lr: gbdtFull.lr,
      trees: gbdtFull.trees,
    },
    rf: {
      trees: rfFull.trees,
    },
  };

  // Write frontend data files & root model_weights.json
  fs.mkdirSync(path.join(rootDir, "frontend", "src", "data"), { recursive: true });
  fs.writeFileSync(
    path.join(rootDir, "frontend", "src", "data", "rackets.json"),
    JSON.stringify(cleanRackets, null, 2),
    "utf8"
  );
  const compactModelJson = JSON.stringify(modelArtifact);
  fs.writeFileSync(path.join(rootDir, "frontend", "src", "data", "modelWeights.json"), compactModelJson, "utf8");
  fs.writeFileSync(path.join(rootDir, "model_weights.json"), compactModelJson, "utf8");

  console.log(
    `Exported frontend/src/data/rackets.json (${cleanRackets.length} items) & modelWeights.json (${(
      compactModelJson.length / 1024
    ).toFixed(1)} KB)`
  );
}

main();
