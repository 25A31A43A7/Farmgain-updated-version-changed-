export type WeightUnit = 'gram' | 'kg' | 'quintal' | 'tonne';

export type CapacityStatusKey =
  | 'available'
  | 'limited_availability'
  | 'almost_full'
  | 'capacity_reached'
  | 'procurement_closed';

export interface CropCapacityInput {
  maxDailyCapacityKg: number;
  expectedDailyTargetKg: number;
  alreadyBookedKg: number;
  actualReceivedKg: number;
  acceptanceStatus: string; // 'active' | 'paused' | 'closed'
  centreStatus?: string; // 'active' | 'paused' | 'closed' | 'limited'
  minFarmerQtyKg?: number;
  maxFarmerQtyKg?: number | null;
}

export interface CropCapacityMetrics {
  maxDailyCapacityKg: number;
  expectedDailyTargetKg: number;
  alreadyBookedKg: number;
  actualReceivedKg: number;
  remainingTotalCapacityKg: number;
  remainingTargetKg: number;
  remainingBookableKg: number;
  receivedPercent: number;
  bookedPercent: number;
  targetPercent: number;
  status: CapacityStatusKey;
}

export function round2(n: number): number {
  return Math.round((Number.isFinite(n) ? n : 0) * 100) / 100;
}

/**
 * Compute crop-wise daily intake capacity metrics dynamically.
 * Keeps booked quantity strictly distinct from actual received quantity,
 * and differentiates expected daily target from maximum daily intake capacity.
 */
export function computeCropCapacityMetrics(input: CropCapacityInput): CropCapacityMetrics {
  const maxDailyCapacityKg = Math.max(0, round2(input.maxDailyCapacityKg));
  const expectedDailyTargetKg = Math.max(0, round2(input.expectedDailyTargetKg));
  const alreadyBookedKg = Math.max(0, round2(input.alreadyBookedKg));
  const actualReceivedKg = Math.max(0, round2(input.actualReceivedKg));

  // Total physical capacity remaining after actual deliveries received
  const remainingTotalCapacityKg = Math.max(0, round2(maxDailyCapacityKg - actualReceivedKg));
  // Remaining target relative to expected daily target after actual received
  const remainingTargetKg = Math.max(0, round2(expectedDailyTargetKg - actualReceivedKg));
  // Remaining capacity available for NEW bookings (cannot exceed max capacity minus active booked + received)
  const remainingBookableKg = Math.max(0, round2(maxDailyCapacityKg - (actualReceivedKg + alreadyBookedKg)));

  const receivedPercent =
    maxDailyCapacityKg > 0 ? Math.min(100, Math.round((actualReceivedKg / maxDailyCapacityKg) * 100)) : 0;
  const bookedPercent =
    maxDailyCapacityKg > 0 ? Math.min(100, Math.round(((actualReceivedKg + alreadyBookedKg) / maxDailyCapacityKg) * 100)) : 0;
  const targetPercent =
    expectedDailyTargetKg > 0 ? Math.min(100, Math.round((actualReceivedKg / expectedDailyTargetKg) * 100)) : 0;

  let status: CapacityStatusKey = 'available';
  if (
    input.acceptanceStatus === 'closed' ||
    input.acceptanceStatus === 'paused' ||
    input.centreStatus === 'closed' ||
    input.centreStatus === 'paused'
  ) {
    status = 'procurement_closed';
  } else if (remainingTotalCapacityKg <= 0 || remainingBookableKg <= 0) {
    status = 'capacity_reached';
  } else if (bookedPercent >= 85) {
    status = 'almost_full';
  } else if (bookedPercent >= 50 || input.centreStatus === 'limited') {
    status = 'limited_availability';
  }

  return {
    maxDailyCapacityKg,
    expectedDailyTargetKg,
    alreadyBookedKg,
    actualReceivedKg,
    remainingTotalCapacityKg,
    remainingTargetKg,
    remainingBookableKg,
    receivedPercent,
    bookedPercent,
    targetPercent,
    status,
  };
}

export interface SlotGenerationConfig {
  openingTime: string; // "HH:MM"
  closingTime: string; // "HH:MM"
  slotDurationMinutes: number; // e.g., 60, 90, 120
  breakStartTime?: string | null; // "HH:MM"
  breakEndTime?: string | null; // "HH:MM"
  maxFarmersPerSlot: number;
  maxQuantityKgPerSlot: number;
  holidays?: string[]; // YYYY-MM-DD[]
  nonWorkingDays?: number[]; // 0=Sun..6=Sat
}

export interface GeneratedSlotWindow {
  timeWindow: string; // "09:00 - 10:00"
  startMinutes: number;
  endMinutes: number;
  capacityQtl: number;
  maxFarmers: number;
}

export function hhmmToMinutes(hhmm: string): number {
  const m = String(hhmm || '').match(/^(\d{1,2}):(\d{2})$/);
  if (!m) return NaN;
  const h = Number(m[1]);
  const min = Number(m[2]);
  if (h < 0 || h > 23 || min < 0 || min > 59) return NaN;
  return h * 60 + min;
}

export function minutesToHhmm(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

/**
 * Generate non-overlapping, chronologically ordered slot windows
 * strictly respecting opening/closing times, slot duration, and break periods.
 */
export function generateSlotWindows(config: SlotGenerationConfig): GeneratedSlotWindow[] {
  const openMin = hhmmToMinutes(config.openingTime);
  const closeMin = hhmmToMinutes(config.closingTime);
  const dur = Math.max(15, Math.min(240, Math.floor(config.slotDurationMinutes || 60)));

  if (!Number.isFinite(openMin) || !Number.isFinite(closeMin) || closeMin <= openMin) {
    return [];
  }

  const breakStart = config.breakStartTime ? hhmmToMinutes(config.breakStartTime) : NaN;
  const breakEnd = config.breakEndTime ? hhmmToMinutes(config.breakEndTime) : NaN;
  const hasBreak = Number.isFinite(breakStart) && Number.isFinite(breakEnd) && breakEnd > breakStart;

  const capacityQtl = Math.max(1, round2(config.maxQuantityKgPerSlot / 100));
  const maxFarmers = Math.max(1, Math.floor(config.maxFarmersPerSlot || 20));
  const windows: GeneratedSlotWindow[] = [];

  let cursor = openMin;
  while (cursor + dur <= closeMin) {
    const end = cursor + dur;
    // Skip any slot overlapping the configured break window; jump cursor to breakEnd
    if (hasBreak && cursor < breakEnd && end > breakStart) {
      cursor = Math.max(end, breakEnd);
      continue;
    }
    windows.push({
      timeWindow: `${minutesToHhmm(cursor)} - ${minutesToHhmm(end)}`,
      startMinutes: cursor,
      endMinutes: end,
      capacityQtl,
      maxFarmers,
    });
    cursor = end;
  }

  return windows;
}

export function isDateClosed(isoDate: string, holidays: string[] = [], nonWorkingDays: number[] = []): boolean {
  if (holidays.includes(isoDate)) return true;
  const [y, m, d] = isoDate.split('-').map(Number);
  if (!y || !m || !d) return true;
  const dt = new Date(y, m - 1, d);
  return nonWorkingDays.includes(dt.getDay());
}

/**
 * Determine if a slot date + timeWindow has already expired relative to `now`.
 */
export function isSlotExpired(slotDate: string, timeWindow: string, now: Date = new Date()): boolean {
  const todayIso = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  if (slotDate < todayIso) return true;
  if (slotDate > todayIso) return false;
  const matches = String(timeWindow || '').match(/(\d{1,2}):(\d{2})/g);
  const endStr = matches && matches.length >= 2 ? matches[1] : matches?.[0];
  if (!endStr) return false;
  const endMin = hhmmToMinutes(endStr);
  if (!Number.isFinite(endMin)) return false;
  const nowMin = now.getHours() * 60 + now.getMinutes();
  return endMin <= nowMin;
}

export function calculatePaymentTotal(acceptedWeightKg: number, approvedPricePerKg: number): number {
  if (!Number.isFinite(acceptedWeightKg) || !Number.isFinite(approvedPricePerKg)) return 0;
  if (acceptedWeightKg <= 0 || approvedPricePerKg <= 0) return 0;
  return round2(acceptedWeightKg * approvedPricePerKg);
}

export function parseSlotStartAndEnd(timeWindow: string): { startMin: number; endMin: number } {
  const matches = String(timeWindow || '').match(/(\d{1,2}):(\d{2})/g);
  if (!matches || matches.length < 2) {
    const start = matches?.[0] ? hhmmToMinutes(matches[0]) : 0;
    return { startMin: Number.isFinite(start) ? start : 0, endMin: (Number.isFinite(start) ? start : 0) + 60 };
  }
  return {
    startMin: hhmmToMinutes(matches[0]) || 0,
    endMin: hhmmToMinutes(matches[1]) || 0,
  };
}

export function doSlotsOverlap(windowA: string, windowB: string): boolean {
  const a = parseSlotStartAndEnd(windowA);
  const b = parseSlotStartAndEnd(windowB);
  return a.startMin < b.endMin && b.startMin < a.endMin;
}

export function validateFarmerBookingQty(params: {
  quantityKg: number;
  minFarmerQtyKg: number;
  maxFarmerQtyKg?: number | null;
  remainingBookableKg: number;
  remainingSlotKg: number;
}): { ok: true } | { ok: false; code: 'INVALID_QTY' | 'BELOW_MIN' | 'ABOVE_MAX_FARMER' | 'OVER_DAILY_CAPACITY' | 'OVER_SLOT_CAPACITY' } {
  const q = round2(params.quantityKg);
  if (!Number.isFinite(q) || q <= 0) return { ok: false, code: 'INVALID_QTY' };
  if (params.minFarmerQtyKg > 0 && q < params.minFarmerQtyKg) return { ok: false, code: 'BELOW_MIN' };
  if (params.maxFarmerQtyKg != null && params.maxFarmerQtyKg > 0 && q > params.maxFarmerQtyKg) {
    return { ok: false, code: 'ABOVE_MAX_FARMER' };
  }
  if (q > params.remainingBookableKg) return { ok: false, code: 'OVER_DAILY_CAPACITY' };
  if (q > params.remainingSlotKg) return { ok: false, code: 'OVER_SLOT_CAPACITY' };
  return { ok: true };
}
