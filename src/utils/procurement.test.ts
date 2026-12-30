import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeCropCapacityMetrics,
  generateSlotWindows,
  isSlotExpired,
  calculatePaymentTotal,
  doSlotsOverlap,
  validateFarmerBookingQty,
} from './procurement';

test('computeCropCapacityMetrics separates target from max capacity and booked from received', () => {
  const m = computeCropCapacityMetrics({
    maxDailyCapacityKg: 100000,
    expectedDailyTargetKg: 80000,
    alreadyBookedKg: 15000,
    actualReceivedKg: 35000,
    acceptanceStatus: 'active',
  });
  assert.equal(m.remainingTotalCapacityKg, 65000);
  assert.equal(m.remainingTargetKg, 45000);
  assert.equal(m.remainingBookableKg, 50000);
  assert.equal(m.receivedPercent, 35);
  assert.equal(m.bookedPercent, 50);
  assert.equal(m.status, 'limited_availability');
});

test('computeCropCapacityMetrics detects closed and capacity reached states', () => {
  assert.equal(
    computeCropCapacityMetrics({
      maxDailyCapacityKg: 10000,
      expectedDailyTargetKg: 8000,
      alreadyBookedKg: 0,
      actualReceivedKg: 0,
      acceptanceStatus: 'closed',
    }).status,
    'procurement_closed'
  );
  assert.equal(
    computeCropCapacityMetrics({
      maxDailyCapacityKg: 10000,
      expectedDailyTargetKg: 8000,
      alreadyBookedKg: 6000,
      actualReceivedKg: 4000,
      acceptanceStatus: 'active',
    }).status,
    'capacity_reached'
  );
});

test('generateSlotWindows produces ordered non-overlapping slots respecting breaks', () => {
  const slots = generateSlotWindows({
    openingTime: '09:00',
    closingTime: '17:00',
    slotDurationMinutes: 60,
    breakStartTime: '13:00',
    breakEndTime: '14:00',
    maxFarmersPerSlot: 15,
    maxQuantityKgPerSlot: 10000,
  });
  assert.equal(slots.length, 7);
  assert.equal(slots[0].timeWindow, '09:00 - 10:00');
  assert.equal(slots[3].timeWindow, '12:00 - 13:00');
  assert.equal(slots[4].timeWindow, '14:00 - 15:00');
  assert.equal(slots[6].timeWindow, '16:00 - 17:00');
  for (let i = 1; i < slots.length; i++) {
    assert.equal(doSlotsOverlap(slots[i - 1].timeWindow, slots[i].timeWindow), false);
  }
});

test('isSlotExpired handles past dates, expired windows today, and future dates', () => {
  const now = new Date(2026, 11, 29, 11, 30); // 11:30 AM
  assert.equal(isSlotExpired('2026-12-28', '16:00 - 17:00', now), true);
  assert.equal(isSlotExpired('2026-12-29', '09:00 - 10:00', now), true);
  assert.equal(isSlotExpired('2026-12-29', '10:00 - 11:00', now), true);
  assert.equal(isSlotExpired('2026-12-29', '11:00 - 12:00', now), false);
  assert.equal(isSlotExpired('2026-12-30', '07:00 - 08:00', now), false);
});

test('calculatePaymentTotal multiplies accepted kg by approved price per kg', () => {
  assert.equal(calculatePaymentTotal(500, 23), 11500);
  assert.equal(calculatePaymentTotal(125.5, 74.2), 9312.1);
  assert.equal(calculatePaymentTotal(0, 23), 0);
});

test('validateFarmerBookingQty enforces min, max per farmer, daily and slot caps', () => {
  assert.deepEqual(
    validateFarmerBookingQty({
      quantityKg: 500,
      minFarmerQtyKg: 100,
      maxFarmerQtyKg: 2000,
      remainingBookableKg: 5000,
      remainingSlotKg: 1000,
    }),
    { ok: true }
  );
  assert.deepEqual(
    validateFarmerBookingQty({
      quantityKg: 50,
      minFarmerQtyKg: 100,
      maxFarmerQtyKg: 2000,
      remainingBookableKg: 5000,
      remainingSlotKg: 1000,
    }),
    { ok: false, code: 'BELOW_MIN' }
  );
  assert.deepEqual(
    validateFarmerBookingQty({
      quantityKg: 3000,
      minFarmerQtyKg: 100,
      maxFarmerQtyKg: 2000,
      remainingBookableKg: 5000,
      remainingSlotKg: 4000,
    }),
    { ok: false, code: 'ABOVE_MAX_FARMER' }
  );
  assert.deepEqual(
    validateFarmerBookingQty({
      quantityKg: 1500,
      minFarmerQtyKg: 100,
      maxFarmerQtyKg: 5000,
      remainingBookableKg: 1000,
      remainingSlotKg: 2000,
    }),
    { ok: false, code: 'OVER_DAILY_CAPACITY' }
  );
});
