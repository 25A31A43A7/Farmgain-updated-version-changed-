import test from 'node:test';
import assert from 'node:assert/strict';
import {
  convertWeight,
  convertAllUnits,
  haversineKm,
  buildRecommendations,
  parseSlotStartMinutes,
  computeIntakeForecast,
  groupSlotsByDate,
  type RecommendCentreCandidate,
} from './agro.ts';

const sampleCentres: RecommendCentreCandidate[] = [
  {
    id: 1,
    name: 'Kovvur RBK',
    type: 'rbk',
    channelKind: 'procurement',
    status: 'active',
    district: 'East Godavari',
    village: 'Kovvur',
    pincode: '534350',
    lat: 17.01,
    lng: 81.73,
    phone: '08813-0001',
    openingHours: '08:00 - 17:00',
    availableCapacityQtl: 120,
    dailyCapacityQtl: 200,
    minQtyKg: 0,
    acceptedCropSlugs: ['paddy', 'black-gram'],
    cropPricePerQtl: 2300,
    cropPricePerKg: 23,
    cropPriceType: 'msp',
    cropSourceLabel: 'DEMO',
    cropMinQtyKg: 50,
  },
  {
    id: 2,
    name: 'Rajahmundry Rythu Bazaar',
    type: 'rythu_bazaar',
    channelKind: 'marketplace',
    status: 'active',
    district: 'East Godavari',
    village: 'Rajahmundry',
    pincode: '533101',
    lat: 17.00,
    lng: 81.79,
    phone: '0883-0002',
    openingHours: '05:30 - 19:00',
    availableCapacityQtl: 50,
    dailyCapacityQtl: 80,
    minQtyKg: 5,
    acceptedCropSlugs: ['curry-leaves', 'gongura', 'tomato'],
    cropPricePerQtl: 6500,
    cropPricePerKg: 65,
    cropPriceType: 'indicative',
    cropSourceLabel: 'DEMO',
    cropMinQtyKg: 5,
  },
  {
    id: 3,
    name: 'Godavari Sugar Mills',
    type: 'food_processor',
    channelKind: 'marketplace',
    status: 'active',
    district: 'West Godavari',
    village: 'Tanuku',
    pincode: '534211',
    lat: 16.75,
    lng: 81.68,
    phone: '08819-0003',
    openingHours: '06:00 - 20:00',
    availableCapacityQtl: 500,
    dailyCapacityQtl: 1000,
    minQtyKg: 1000,
    acceptedCropSlugs: ['sugarcane'],
    cropPricePerQtl: 340,
    cropPricePerKg: 3.4,
    cropPriceType: 'frp',
    cropSourceLabel: 'DEMO',
    cropMinQtyKg: 1000,
  },
];

test('unit conversions match exact agricultural standards', () => {
  assert.equal(convertWeight(1, 'quintal', 'kg'), 100);
  assert.equal(convertWeight(1, 'tonne', 'quintal'), 10);
  assert.equal(convertWeight(500, 'gram', 'kg'), 0.5);
  const all = convertAllUnits(2.5, 'quintal');
  assert.equal(all.kg, 250);
  assert.equal(all.gram, 250000);
  assert.equal(all.tonne, 0.25);
});

test('haversineKm computes sensible Godavari region distance', () => {
  const dist = haversineKm(17.0, 81.79, 16.75, 81.68);
  assert.ok(dist > 20 && dist < 40, `Expected ~30km, got ${dist}`);
});

test('curry leaves never recommends a government procurement centre', () => {
  const res = buildRecommendations(
    { slug: 'curry-leaves', nameEn: 'Curry Leaves', procurementType: 'marketplace', sellingChannels: ['rythu_bazaar'] },
    sampleCentres,
    25
  );
  assert.equal(res.primary.length, 1);
  assert.equal(res.primary[0].type, 'rythu_bazaar');
  assert.equal(res.alternatives.length, 0);
  assert.ok(!res.primary.some((c) => c.channelKind === 'procurement'));
});

test('paddy prioritizes active verified paddy procurement centres', () => {
  const res = buildRecommendations(
    { slug: 'paddy', nameEn: 'Paddy', procurementType: 'msp', sellingChannels: ['rbk', 'pacs'] },
    sampleCentres,
    500
  );
  assert.equal(res.primary.length, 1);
  assert.equal(res.primary[0].type, 'rbk');
  assert.match(res.summaryNote, /MSP/i);
});

test('sugarcane notes separate FRP system and warns if below min lot', () => {
  const res = buildRecommendations(
    { slug: 'sugarcane', nameEn: 'Sugarcane', procurementType: 'frp', sellingChannels: ['food_processor'] },
    sampleCentres,
    500
  );
  assert.equal(res.primary.length, 1);
  assert.match(res.summaryNote, /FRP/i);
  assert.equal(res.primary[0].meetsMinQty, false);
  assert.ok(res.primary[0].warnings.some((w) => w.includes('1000 kg')));
});

test('parseSlotStartMinutes orders morning slots strictly before afternoon slots', () => {
  assert.ok(parseSlotStartMinutes('07:00 - 09:00') < parseSlotStartMinutes('09:00 - 11:00'));
  assert.ok(parseSlotStartMinutes('11:00 - 13:00') < parseSlotStartMinutes('14:00 - 16:00'));
  assert.equal(parseSlotStartMinutes('16:00 - 18:00'), 960);
});

test('groupSlotsByDate groups chronologically and sorts each day time windows', () => {
  const raw = [
    { slotDate: '2026-12-30', timeWindow: '14:00 - 16:00' },
    { slotDate: '2026-12-29', timeWindow: '16:00 - 18:00' },
    { slotDate: '2026-12-29', timeWindow: '07:00 - 09:00' },
    { slotDate: '2026-12-30', timeWindow: '09:00 - 11:00' },
  ];
  const grouped = groupSlotsByDate(raw);
  assert.equal(grouped.length, 2);
  assert.equal(grouped[0].date, '2026-12-29');
  assert.equal(grouped[0].slots[0].timeWindow, '07:00 - 09:00');
  assert.equal(grouped[0].slots[1].timeWindow, '16:00 - 18:00');
  assert.equal(grouped[1].slots[0].timeWindow, '09:00 - 11:00');
});

test('computeIntakeForecast computes remaining, fillPercent, expected fill time, and per-crop cap', () => {
  const fc = computeIntakeForecast(500, 120, '08:30 - 17:00 (Mon–Fri)', 3, 0);
  assert.equal(fc.dailyLimitQtl, 500);
  assert.equal(fc.takenTodayQtl, 380);
  assert.equal(fc.remainingQtl, 120);
  assert.equal(fc.fillPercent, 76);
  assert.equal(fc.paceStatus, 'almost_full');
  assert.ok(fc.cropDailyLimitQtl > 0);
  assert.ok(fc.cropRemainingQtl <= fc.cropDailyLimitQtl);
  assert.match(fc.expectedFillTime24, /^\d{2}:\d{2}$/);
});

