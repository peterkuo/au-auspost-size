'use strict';

// Australia Post Domestic Letter & Parcel Size / Rate Calculator Engine (2025-2026 Retail Rates, AUD)
const SMALL_LETTER = Object.freeze({
  type: 'small-letter',
  maxThicknessMm: 5,
  maxWidthMm: 130,
  maxLengthMm: 240,
  maxWeightG: 250,
  parcelRate: 1.85,
  priorityAddon: 1.30,
  stamps: 1
});

const LARGE_LETTER = Object.freeze({
  type: 'large-letter',
  maxThicknessMm: 20,
  maxWidthMm: 260,
  maxLengthMm: 360,
  maxWeightG: 500,
  priorityAddon: 1.30,
  tiers: Object.freeze([
    { maxG: 125, rate: 3.70, stamps: 2, label: 'Up to 125g' },
    { maxG: 250, rate: 5.55, stamps: 3, label: '125g – 250g' },
    { maxG: 500, rate: 9.00, stamps: 5, label: '250g – 500g' }
  ])
});

const CUBIC_FACTOR = 250; // kg per m3
const PARCEL_MAX = Object.freeze({
  maxWeightKg: 22,
  maxLengthMm: 1050,
  maxVolumeM3: 0.25,
  flatRateMaxKg: 5
});

const SATCHELS = Object.freeze([
  { id: 'XS', shortMm: 215, longMm: 280, parcel: 10.55, express: 13.55 },
  { id: 'S',  shortMm: 225, longMm: 355, parcel: 12.05, express: 15.55 },
  { id: 'M',  shortMm: 270, longMm: 390, parcel: 16.40, express: 20.40 },
  { id: 'L',  shortMm: 315, longMm: 405, parcel: 20.70, express: 25.20 },
  { id: 'XL', shortMm: 440, longMm: 510, parcel: 24.95, express: 33.45 }
]);

// Flat-rate mailing boxes (internal usable space mm, sorted ascending [h, w, l]; postage-only tier)
const BOXES = Object.freeze([
  { id: 'S',  variants: [[70, 160, 220]], parcelPostage: 11.70, expressPostage: 15.20, dimText: '220 × 160 × 70 mm' },
  { id: 'M',  variants: [[120, 190, 240]], parcelPostage: 16.00, expressPostage: 20.00, dimText: '240 × 190 × 120 mm' },
  { id: 'L',  variants: [[140, 280, 390], [80, 300, 410]], parcelPostage: 20.25, expressPostage: 24.75, dimText: '390 × 280 × 140 / 410 × 300 × 80 mm' },
  { id: 'XL', variants: [[168, 277, 440]], parcelPostage: 24.45, expressPostage: 32.95, dimText: '440 × 277 × 168 mm' }
]);

const OWN_TIERS = Object.freeze([
  { maxKg: 0.25, label: 'Up to 250g', parcel: 10.20, express: 13.20 },
  { maxKg: 0.50, label: '250g – 500g', parcel: 11.70, express: 15.20 },
  { maxKg: 1.00, label: '500g – 1kg', parcel: 16.00, express: 20.00 },
  { maxKg: 3.00, label: '1kg – 3kg', parcel: 20.25, express: 24.75 },
  { maxKg: 5.00, label: '3kg – 5kg', parcel: 24.45, express: 32.95 }
]);

const PRESETS = Object.freeze({
  dl:      { lengthMm: 220, widthMm: 110, heightMm: 3,   weightG: 40 },
  a4:      { lengthMm: 320, widthMm: 230, heightMm: 14,  weightG: 220 },
  book:    { lengthMm: 240, widthMm: 165, heightMm: 32,  weightG: 480 },
  shoebox: { lengthMm: 330, widthMm: 210, heightMm: 120, weightG: 950 },
  plush:   { lengthMm: 275, widthMm: 175, heightMm: 95,  weightG: 450 }
});

function clamp(n, min, max, fallback) {
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

function normalizeInput(raw = {}) {
  const dimUnit = raw.dimUnit === 'cm' ? 'cm' : 'mm';
  const weightUnit = raw.weightUnit === 'kg' ? 'kg' : 'g';
  const service = raw.service === 'express' ? 'express' : 'parcel';
  return {
    lengthMm: Math.round(clamp(Number(raw.lengthMm), 1, 2000, 240)),
    widthMm: Math.round(clamp(Number(raw.widthMm), 1, 2000, 165)),
    heightMm: Math.round(clamp(Number(raw.heightMm), 1, 2000, 32)),
    weightG: Math.round(clamp(Number(raw.weightG), 1, 50000, 480)),
    dimUnit,
    weightUnit,
    service
  };
}

function evaluateLetter(sortedMm, weightG) {
  const [t, w, l] = sortedMm;
  if (
    t <= SMALL_LETTER.maxThicknessMm &&
    w <= SMALL_LETTER.maxWidthMm &&
    l <= SMALL_LETTER.maxLengthMm &&
    weightG <= SMALL_LETTER.maxWeightG
  ) {
    return {
      eligible: true,
      type: 'small-letter',
      label: 'Small Letter',
      parcelRate: SMALL_LETTER.parcelRate,
      priorityRate: +(SMALL_LETTER.parcelRate + SMALL_LETTER.priorityAddon).toFixed(2),
      stamps: SMALL_LETTER.stamps,
      tierLabel: 'Up to 250g',
      maxDims: '240 × 130 × 5 mm'
    };
  }
  if (
    t <= LARGE_LETTER.maxThicknessMm &&
    w <= LARGE_LETTER.maxWidthMm &&
    l <= LARGE_LETTER.maxLengthMm &&
    weightG <= LARGE_LETTER.maxWeightG
  ) {
    const tier = LARGE_LETTER.tiers.find(item => weightG <= item.maxG);
    return {
      eligible: true,
      type: 'large-letter',
      label: 'Large Letter',
      parcelRate: tier.rate,
      priorityRate: +(tier.rate + LARGE_LETTER.priorityAddon).toFixed(2),
      stamps: tier.stamps,
      tierLabel: tier.label,
      maxDims: '360 × 260 × 20 mm'
    };
  }
  return { eligible: false, type: null, label: null };
}

function evaluateSatchels(sortedMm, actualKg) {
  const [h, w, l] = sortedMm;
  // Folding a flat satchel around a 3D item consumes ~height on both width and length axes.
  const reqShortMm = w + h;
  const reqLongMm = l + h;
  return SATCHELS.map(s => {
    const weightOk = actualKg <= PARCEL_MAX.flatRateMaxKg;
    const dimsOk = reqShortMm <= s.shortMm && reqLongMm <= s.longMm;
    const fits = weightOk && dimsOk;
    let reason = fits ? 'fits' : !weightOk ? 'over-5kg' : 'too-large';
    return {
      ...s,
      reqShortMm,
      reqLongMm,
      shortMarginMm: s.shortMm - reqShortMm,
      longMarginMm: s.longMm - reqLongMm,
      fits,
      reason
    };
  });
}

function evaluateBoxes(sortedMm, actualKg) {
  const [h, w, l] = sortedMm;
  return BOXES.map(b => {
    const weightOk = actualKg <= PARCEL_MAX.flatRateMaxKg;
    const dimsOk = b.variants.some(([bh, bw, bl]) => h <= bh && w <= bw && l <= bl);
    const fits = weightOk && dimsOk;
    return {
      ...b,
      fits,
      reason: fits ? 'fits' : !weightOk ? 'over-5kg' : 'too-large'
    };
  });
}

function evaluateOwnPackaging(chargeableKg, withinParcelMax) {
  if (!withinParcelMax) {
    return { status: 'over-limit', tier: null, parcel: null, express: null };
  }
  if (chargeableKg <= PARCEL_MAX.flatRateMaxKg) {
    const tier = OWN_TIERS.find(t => chargeableKg <= t.maxKg + 1e-9);
    return {
      status: 'flat-tier',
      tier: tier.label,
      parcel: tier.parcel,
      express: tier.express
    };
  }
  return {
    status: 'zone-rated',
    tier: '5kg – 22kg (Zone)',
    parcel: null,
    express: null,
    baseParcel: 24.45,
    baseExpress: 32.95
  };
}

function evaluatePackage(raw) {
  const cfg = normalizeInput(raw);
  const sortedMm = [cfg.lengthMm, cfg.widthMm, cfg.heightMm].sort((a, b) => a - b);
  const [tMm, wMm, lMm] = sortedMm;

  const volumeM3 = (cfg.lengthMm * cfg.widthMm * cfg.heightMm) / 1e9;
  const cubicKg = volumeM3 * CUBIC_FACTOR;
  const actualKg = cfg.weightG / 1000;
  const chargeableKg = Math.max(actualKg, cubicKg);
  const isCubicHigher = cubicKg > actualKg + 0.001;

  const weightOk = actualKg <= PARCEL_MAX.maxWeightKg;
  const lengthOk = lMm <= PARCEL_MAX.maxLengthMm;
  const volumeOk = volumeM3 <= PARCEL_MAX.maxVolumeM3 + 1e-9;
  const withinParcelMax = weightOk && lengthOk && volumeOk;

  const letter = evaluateLetter(sortedMm, cfg.weightG);
  const satchels = evaluateSatchels(sortedMm, actualKg);
  const boxes = evaluateBoxes(sortedMm, actualKg);
  const own = evaluateOwnPackaging(chargeableKg, withinParcelMax);

  const bestSatchel = satchels.find(s => s.fits) || null;
  const bestBox = boxes.find(b => b.fits) || null;

  // Determine cheapest valid parcel rate (Own Packaging vs Prepaid Satchel)
  const svc = cfg.service;
  let bestParcelMode = null;
  let bestParcelRate = null;
  let bestParcelLabel = '';

  const satchelRate = bestSatchel ? bestSatchel[svc] : Infinity;
  const ownRate = own.status === 'flat-tier' ? own[svc] : Infinity;

  if (bestSatchel && satchelRate < ownRate) {
    bestParcelMode = 'satchel';
    bestParcelRate = satchelRate;
    bestParcelLabel = `Prepaid Satchel (${bestSatchel.id})`;
  } else if (own.status === 'flat-tier') {
    bestParcelMode = 'own';
    bestParcelRate = ownRate;
    bestParcelLabel = `Own Packaging (${own.tier})`;
  } else if (bestSatchel) {
    bestParcelMode = 'satchel';
    bestParcelRate = satchelRate;
    bestParcelLabel = `Prepaid Satchel (${bestSatchel.id})`;
  } else if (own.status === 'zone-rated') {
    bestParcelMode = 'zone';
    bestParcelRate = null;
    bestParcelLabel = 'Own Packaging (Zone-rated > 5 kg)';
  } else {
    bestParcelMode = 'over-limit';
    bestParcelRate = null;
    bestParcelLabel = 'Exceeds Domestic Parcel Limits';
  }

  // Overall best recommendation
  let recommendation;
  if (letter.eligible && svc === 'parcel') {
    recommendation = {
      kind: letter.type,
      title: letter.label,
      parcelCost: letter.parcelRate,
      expressCost: bestParcelMode === 'satchel' ? bestSatchel.express : (own.express ?? null),
      primaryCost: letter.parcelRate,
      status: 'letter'
    };
  } else if (bestParcelMode === 'satchel') {
    recommendation = {
      kind: 'satchel',
      satchelId: bestSatchel.id,
      title: `Prepaid Satchel ${bestSatchel.id}`,
      parcelCost: bestSatchel.parcel,
      expressCost: bestSatchel.express,
      primaryCost: bestParcelRate,
      status: isCubicHigher ? 'satchel-save' : 'ok'
    };
  } else if (bestParcelMode === 'own') {
    recommendation = {
      kind: 'own',
      title: `Own Packaging (${own.tier})`,
      parcelCost: own.parcel,
      expressCost: own.express,
      primaryCost: bestParcelRate,
      status: isCubicHigher ? 'cubic-bump' : 'ok'
    };
  } else if (bestParcelMode === 'zone') {
    recommendation = {
      kind: 'zone',
      title: 'Own Packaging (> 5 kg Zone)',
      parcelCost: null,
      expressCost: null,
      primaryCost: null,
      status: 'zone'
    };
  } else {
    recommendation = {
      kind: 'over-limit',
      title: 'Exceeds AusPost Max Limits',
      parcelCost: null,
      expressCost: null,
      primaryCost: null,
      status: 'over'
    };
  }

  // Cubic Trap savings calculation: how much a flat-rate satchel saves vs Own Packaging
  let cubicSavings = null;
  if (bestSatchel && isCubicHigher) {
    if (own.status === 'flat-tier' && own[svc] > bestSatchel[svc]) {
      cubicSavings = {
        mode: 'amount',
        amount: +(own[svc] - bestSatchel[svc]).toFixed(2),
        satchelId: bestSatchel.id
      };
    } else if (own.status === 'zone-rated' || own.status === 'over-limit') {
      cubicSavings = {
        mode: 'avoids-zone',
        amount: null,
        satchelId: bestSatchel.id
      };
    }
  }

  return {
    config: cfg,
    sortedMm: { tMm, wMm, lMm },
    volumeM3,
    actualKg,
    cubicKg,
    chargeableKg,
    isCubicHigher,
    limits: { weightOk, lengthOk, volumeOk, withinParcelMax },
    letter,
    satchels,
    boxes,
    own,
    bestSatchel,
    bestBox,
    bestParcelMode,
    bestParcelRate,
    bestParcelLabel,
    recommendation,
    cubicSavings
  };
}

if (typeof module !== 'undefined') {
  module.exports = {
    SMALL_LETTER,
    LARGE_LETTER,
    CUBIC_FACTOR,
    PARCEL_MAX,
    SATCHELS,
    BOXES,
    OWN_TIERS,
    PRESETS,
    normalizeInput,
    evaluatePackage
  };
}
