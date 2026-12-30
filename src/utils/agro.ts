export type WeightUnit = 'gram' | 'kg' | 'quintal' | 'tonne';

const TO_KG: Record<WeightUnit, number> = {
  gram: 0.001,
  kg: 1,
  quintal: 100,
  tonne: 1000,
};

export function toKg(value: number, unit: WeightUnit): number {
  if (!Number.isFinite(value) || value < 0) return 0;
  return value * TO_KG[unit];
}

export function fromKg(kg: number, unit: WeightUnit): number {
  if (!Number.isFinite(kg) || kg < 0) return 0;
  return kg / TO_KG[unit];
}

export function convertWeight(value: number, from: WeightUnit, to: WeightUnit): number {
  return fromKg(toKg(value, from), to);
}

export function convertAllUnits(value: number, unit: WeightUnit): Record<WeightUnit, number> {
  const kg = toKg(value, unit);
  return {
    gram: kg * 1000,
    kg,
    quintal: kg / 100,
    tonne: kg / 1000,
  };
}

export function pricePerKgFromQtl(pricePerQtl: number | null | undefined): number | null {
  if (pricePerQtl == null || !Number.isFinite(pricePerQtl)) return null;
  return Math.round((pricePerQtl / 100) * 100) / 100;
}

export function pricePerQtlFromKg(pricePerKg: number | null | undefined): number | null {
  if (pricePerKg == null || !Number.isFinite(pricePerKg)) return null;
  return Math.round(pricePerKg * 100 * 100) / 100;
}

export function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 10) / 10;
}

export interface RecommendCropInput {
  slug: string;
  nameEn: string;
  procurementType: string; // 'msp' | 'frp' | 'marketplace'
  sellingChannels: string[];
}

export interface RecommendCentreCandidate {
  id: number;
  name: string;
  type: string; // 'govt_centre' | 'rbk' | 'pacs' | 'rythu_bazaar' | 'wholesale_market' | 'private_buyer' | 'food_processor' | 'designated_centre'
  channelKind: string; // 'procurement' | 'marketplace'
  status: string;
  district: string;
  village: string;
  pincode: string;
  lat: number;
  lng: number;
  phone: string;
  openingHours: string;
  availableCapacityQtl: number;
  dailyCapacityQtl: number;
  minQtyKg: number;
  acceptedCropSlugs: string[];
  cropPricePerQtl: number | null;
  cropPricePerKg: number | null;
  cropPriceType: string;
  cropSourceLabel: string;
  cropMinQtyKg: number;
}

export interface RecommendedOption extends RecommendCentreCandidate {
  distanceKm: number;
  meetsMinQty: boolean;
  warnings: string[];
  matchReason: string;
  score: number;
}

export interface RecommendationResult {
  quantityKg: number;
  primary: RecommendedOption[];
  alternatives: RecommendedOption[];
  summaryNote: string;
}

const MSP_PROCUREMENT_TYPES = new Set(['rbk', 'pacs', 'govt_centre', 'designated_centre']);
const MARKETPLACE_TYPES = new Set(['rythu_bazaar', 'wholesale_market', 'private_buyer', 'food_processor']);

export function buildRecommendations(
  crop: RecommendCropInput,
  candidates: RecommendCentreCandidate[],
  quantityKg: number,
  userLat = 16.99,
  userLng = 81.78
): RecommendationResult {
  const accepting = candidates.filter((c) => c.acceptedCropSlugs.includes(crop.slug));
  const quantityQtl = quantityKg / 100;

  const scored: RecommendedOption[] = accepting.map((c) => {
    const distanceKm = haversineKm(userLat, userLng, c.lat, c.lng);
    const effectiveMinKg = Math.max(c.minQtyKg || 0, c.cropMinQtyKg || 0);
    const meetsMinQty = quantityKg <= 0 || quantityKg >= effectiveMinKg;
    const warnings: string[] = [];

    if (c.status !== 'active') {
      warnings.push(`Centre currently ${c.status}. Confirm before travel.`);
    }
    if (!meetsMinQty) {
      warnings.push(`Minimum lot is ${effectiveMinKg} kg (${(effectiveMinKg / 100).toFixed(2)} qtl).`);
    }
    if (c.channelKind === 'procurement' && c.availableCapacityQtl < quantityQtl && c.dailyCapacityQtl > 0) {
      warnings.push('Remaining daily capacity may be lower than your load. Book an upcoming slot.');
    }

    let score = 100 - Math.min(distanceKm, 80) * 0.7;
    if (c.status === 'active') score += 25;
    if (meetsMinQty) score += 15;
    if (c.cropPricePerQtl != null && c.cropPricePerQtl > 0) {
      score += Math.min(c.cropPricePerQtl / 500, 12);
    }

    let matchReason = 'Verified acceptance for this crop.';
    if (crop.procurementType === 'msp' && MSP_PROCUREMENT_TYPES.has(c.type)) {
      score += 30;
      matchReason = 'Active MSP procurement channel accepting this crop.';
    } else if (crop.procurementType === 'frp' && (c.type === 'food_processor' || c.type === 'designated_centre')) {
      score += 30;
      matchReason = 'FRP mill / designated intake channel for sugarcane.';
    } else if (crop.procurementType === 'marketplace' && MARKETPLACE_TYPES.has(c.type)) {
      score += 25;
      matchReason = 'Direct marketplace channel for fresh / non-MSP produce.';
    }

    return {
      ...c,
      distanceKm,
      meetsMinQty,
      warnings,
      matchReason,
      score: Math.round(score * 10) / 10,
    };
  });

  scored.sort((a, b) => b.score - a.score || a.distanceKm - b.distanceKm);

  let primary: RecommendedOption[] = [];
  let alternatives: RecommendedOption[] = [];
  let summaryNote = '';

  if (crop.procurementType === 'msp') {
    primary = scored.filter((s) => MSP_PROCUREMENT_TYPES.has(s.type) && s.channelKind === 'procurement');
    alternatives = scored.filter((s) => !primary.includes(s));
    summaryNote = `${crop.nameEn} is eligible for Government MSP procurement where active procurement centres operate. Marketplace buyers are also shown as alternatives.`;
  } else if (crop.procurementType === 'frp') {
    primary = scored.filter((s) => s.type === 'food_processor' || s.type === 'designated_centre');
    alternatives = scored.filter((s) => !primary.includes(s));
    summaryNote = `${crop.nameEn} follows the separate Fair and Remunerative Price (FRP) system rather than regular MSP procurement.`;
  } else {
    // STRICT: Marketplace-only crops (e.g., Curry Leaves, Spinach, Gongura) MUST NEVER recommend government MSP procurement centres
    primary = scored.filter((s) => s.channelKind === 'marketplace' && MARKETPLACE_TYPES.has(s.type));
    alternatives = [];
    summaryNote = `${crop.nameEn} is a marketplace produce item and is not procured at MSP grain centres. Showing verified Rythu Bazaars, wholesale markets, and buyers.`;
  }

  return {
    quantityKg,
    primary,
    alternatives,
    summaryNote,
  };
}

export interface IntakeForecast {
  dailyLimitQtl: number;
  takenTodayQtl: number;
  remainingQtl: number;
  fillPercent: number;
  expectedFillHour: number;
  expectedFillMinute: number;
  expectedFillTime24: string;
  paceStatus: 'open' | 'filling_fast' | 'almost_full' | 'full';
  cropDailyLimitQtl: number;
  cropTakenQtl: number;
  cropRemainingQtl: number;
  maxPerFarmerQtl: number;
}

/** Parse starting time of a window like "07:00 - 09:00" into minutes since midnight. */
export function parseSlotStartMinutes(timeWindow: string): number {
  const match = String(timeWindow || '').match(/(\d{1,2}):(\d{2})/);
  if (!match) return 0;
  const h = Number(match[1]);
  const m = Number(match[2]);
  return (Number.isFinite(h) ? h : 0) * 60 + (Number.isFinite(m) ? m : 0);
}

/** Parse opening & closing minutes from strings like "08:00 - 17:30 (Mon–Sat)". */
export function parseOpeningWindow(openingHours: string): { startMin: number; endMin: number } {
  const matches = String(openingHours || '').match(/(\d{1,2}):(\d{2})/g);
  if (!matches || matches.length < 2) {
    return { startMin: 8 * 60, endMin: 17 * 60 + 30 };
  }
  const toMin = (s: string) => {
    const [h, m] = s.split(':').map(Number);
    return (Number.isFinite(h) ? h : 8) * 60 + (Number.isFinite(m) ? m : 0);
  };
  const startMin = toMin(matches[0]);
  const endMin = toMin(matches[1]);
  return endMin > startMin ? { startMin, endMin } : { startMin: 8 * 60, endMin: 18 * 60 };
}

/** Compute centre and per-crop daily intake limits, remaining qtl, and expected fill-by time. */
export function computeIntakeForecast(
  dailyCapacityQtl: number,
  availableCapacityQtl: number,
  openingHours: string,
  cropCount: number,
  cropIndex = 0
): IntakeForecast {
  const dailyLimitQtl = Math.max(0, Math.round(dailyCapacityQtl * 10) / 10);
  const remainingQtl = Math.max(0, Math.min(dailyLimitQtl, Math.round(availableCapacityQtl * 10) / 10));
  const takenTodayQtl = Math.max(0, Math.round((dailyLimitQtl - remainingQtl) * 10) / 10);
  const fillPercent = dailyLimitQtl > 0 ? Math.min(100, Math.round((takenTodayQtl / dailyLimitQtl) * 100)) : 0;

  const { startMin, endMin } = parseOpeningWindow(openingHours);
  const spanMin = Math.max(60, endMin - startMin);
  // Higher fill percentage -> expected to fill earlier in the operating window
  const ratio =
    fillPercent >= 100
      ? 0.25
      : fillPercent >= 75
        ? 0.45
        : fillPercent >= 50
          ? 0.7
          : fillPercent >= 30
            ? 0.85
            : 0.96;
  const estMinRaw = startMin + Math.round((spanMin * ratio) / 30) * 30;
  const estMin = Math.min(endMin, Math.max(startMin, estMinRaw));
  const expectedFillHour = Math.floor(estMin / 60);
  const expectedFillMinute = estMin % 60;
  const expectedFillTime24 = `${String(expectedFillHour).padStart(2, '0')}:${String(expectedFillMinute).padStart(2, '0')}`;

  const paceStatus: IntakeForecast['paceStatus'] =
    remainingQtl <= 0
      ? 'full'
      : fillPercent >= 75
        ? 'almost_full'
        : fillPercent >= 45
          ? 'filling_fast'
          : 'open';

  const safeCount = Math.max(1, cropCount);
  const baseShare = dailyLimitQtl / safeCount;
  // Deterministic slight weight variation per crop index while summing accurately around centre limit
  const weight = safeCount === 1 ? 1 : cropIndex === 0 ? 1.15 : Math.max(0.65, 1 - (0.15 / Math.max(1, safeCount - 1)));
  const cropDailyLimitQtl = Math.max(10, Math.round(baseShare * weight));
  const cropRatio = dailyLimitQtl > 0 ? takenTodayQtl / dailyLimitQtl : 0;
  const cropTakenQtl = Math.min(cropDailyLimitQtl, Math.round(cropDailyLimitQtl * cropRatio));
  const cropRemainingQtl = Math.max(0, Math.round((cropDailyLimitQtl - cropTakenQtl) * 10) / 10);
  const maxPerFarmerQtl =
    cropDailyLimitQtl >= 500 ? 100 : cropDailyLimitQtl >= 150 ? 40 : cropDailyLimitQtl >= 60 ? 20 : 8;

  return {
    dailyLimitQtl,
    takenTodayQtl,
    remainingQtl,
    fillPercent,
    expectedFillHour,
    expectedFillMinute,
    expectedFillTime24,
    paceStatus,
    cropDailyLimitQtl,
    cropTakenQtl,
    cropRemainingQtl,
    maxPerFarmerQtl,
  };
}

export function groupSlotsByDate<T extends { slotDate: string; timeWindow: string }>(
  slotList: T[]
): { date: string; slots: T[] }[] {
  const sorted = [...slotList].sort((a, b) => {
    const dCmp = a.slotDate.localeCompare(b.slotDate);
    if (dCmp !== 0) return dCmp;
    return parseSlotStartMinutes(a.timeWindow) - parseSlotStartMinutes(b.timeWindow);
  });
  const map = new Map<string, T[]>();
  for (const s of sorted) {
    const arr = map.get(s.slotDate) || [];
    arr.push(s);
    map.set(s.slotDate, arr);
  }
  return Array.from(map.entries()).map(([date, list]) => ({ date, slots: list }));
}

