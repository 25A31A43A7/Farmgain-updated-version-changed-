import test from 'node:test';
import assert from 'node:assert/strict';
import { maskMobile, getSmsDeliveryStatus } from './sms-helpers.ts';
import {
  parseVoiceTurn,
  mergeBookingDraft,
  getNextMissingField,
  pickBestSlot,
  addDaysIso,
} from './voice-booking.ts';

const SAMPLE_CROPS = [
  { slug: 'paddy', nameEn: 'Paddy', nameTe: 'వరి', nameHi: 'धान' },
  { slug: 'maize', nameEn: 'Maize', nameTe: 'మొక్కజొన్న', nameHi: 'मक्का' },
  { slug: 'tomato', nameEn: 'Tomato', nameTe: 'టమాటా', nameHi: 'टमाटर' },
  { slug: 'curry-leaves', nameEn: 'Curry Leaves', nameTe: 'కరివేపాకు', nameHi: 'करी पत्ता' },
];

const SAMPLE_CENTRES = [
  { id: 1, name: 'Kovvur RBK Procurement Centre (DEMO)', village: 'Kovvur', district: 'East Godavari' },
  { id: 2, name: 'Rajanagaram PACS Grain Depot (DEMO)', village: 'Rajanagaram', district: 'East Godavari' },
];

test('maskMobile masks middle digits cleanly', () => {
  assert.equal(maskMobile('+91 98480 00111'), '+91 98****0111');
  assert.equal(maskMobile('9848000444'), '+91 98****0444');
  assert.equal(getSmsDeliveryStatus(false), 'sent_demo');
  assert.equal(getSmsDeliveryStatus(true), 'sent');
});

test('parseVoiceTurn handles full English booking command', () => {
  const base = new Date(2026, 11, 29);
  const parsed = parseVoiceTurn(
    'Book a procurement slot for 500 kg of paddy at the nearest available procurement centre tomorrow.',
    SAMPLE_CROPS,
    SAMPLE_CENTRES,
    {},
    base
  );
  assert.equal(parsed.intent, 'book');
  assert.equal(parsed.cropSlug, 'paddy');
  assert.equal(parsed.quantity, 500);
  assert.equal(parsed.unit, 'kg');
  assert.equal(parsed.centreMode, 'nearest');
  assert.equal(parsed.date, addDaysIso(base, 1));
});

test('parseVoiceTurn handles multi-turn follow-up without losing known values', () => {
  const base = new Date(2026, 11, 29);
  const turn1 = parseVoiceTurn('Book a slot for 500 kg of paddy', SAMPLE_CROPS, SAMPLE_CENTRES, {}, base);
  let draft = mergeBookingDraft({}, turn1);
  assert.equal(getNextMissingField(draft), 'centre');

  const turn2 = parseVoiceTurn('Nearest available centre', SAMPLE_CROPS, SAMPLE_CENTRES, draft, base);
  draft = mergeBookingDraft(draft, turn2);
  assert.equal(getNextMissingField(draft), 'date');

  const turn3 = parseVoiceTurn('Tomorrow', SAMPLE_CROPS, SAMPLE_CENTRES, draft, base);
  draft = mergeBookingDraft(draft, turn3);
  assert.equal(getNextMissingField(draft), null);
  assert.equal(draft.quantityQtl, 5);
  assert.equal(draft.cropSlug, 'paddy');
});

test('parseVoiceTurn recognizes ticket intents in English, Telugu, and Hindi', () => {
  assert.equal(parseVoiceTurn('Show my ticket', SAMPLE_CROPS, SAMPLE_CENTRES).intent, 'show_ticket');
  assert.equal(parseVoiceTurn('Where is my booking ticket?', SAMPLE_CROPS, SAMPLE_CENTRES).intent, 'show_ticket');
  assert.equal(parseVoiceTurn('నా బుకింగ్ టికెట్ చూపించు', SAMPLE_CROPS, SAMPLE_CENTRES).intent, 'show_ticket');
  assert.equal(parseVoiceTurn('मेरी बुकिंग टिकट दिखाओ', SAMPLE_CROPS, SAMPLE_CENTRES).intent, 'show_ticket');
});

test('parseVoiceTurn recognizes Telugu and Hindi booking inputs', () => {
  const base = new Date(2026, 11, 29);
  const te = parseVoiceTurn('రేపు 5 క్వింటాళ్లు వరి సమీప కేంద్రం', SAMPLE_CROPS, SAMPLE_CENTRES, {}, base);
  assert.equal(te.cropSlug, 'paddy');
  assert.equal(te.quantity, 5);
  assert.equal(te.unit, 'quintal');
  assert.equal(te.centreMode, 'nearest');
  assert.equal(te.date, addDaysIso(base, 1));

  const hi = parseVoiceTurn('कल 500 किलो धान पास केंद्र', SAMPLE_CROPS, SAMPLE_CENTRES, {}, base);
  assert.equal(hi.cropSlug, 'paddy');
  assert.equal(hi.quantity, 500);
  assert.equal(hi.unit, 'kg');
  assert.equal(hi.centreMode, 'nearest');
  assert.equal(hi.date, addDaysIso(base, 1));
});

test('parseVoiceTurn recognizes confirmation and cancellation when awaiting confirmation', () => {
  assert.equal(parseVoiceTurn('Yes', SAMPLE_CROPS, SAMPLE_CENTRES, { awaitingConfirmation: true }).intent, 'confirm');
  assert.equal(parseVoiceTurn('అవును', SAMPLE_CROPS, SAMPLE_CENTRES, { awaitingConfirmation: true }).intent, 'confirm');
  assert.equal(parseVoiceTurn('हाँ', SAMPLE_CROPS, SAMPLE_CENTRES, { awaitingConfirmation: true }).intent, 'confirm');
  assert.equal(parseVoiceTurn('Cancel', SAMPLE_CROPS, SAMPLE_CENTRES, { awaitingConfirmation: true }).intent, 'cancel_flow');
});

test('pickBestSlot respects capacity and time preference', () => {
  const list = [
    { id: 1, slotDate: '2026-12-30', timeWindow: '08:00 - 10:00', capacityQtl: 10, bookedQtl: 9, status: 'open' },
    { id: 2, slotDate: '2026-12-30', timeWindow: '10:00 - 12:00', capacityQtl: 20, bookedQtl: 2, status: 'open' },
    { id: 3, slotDate: '2026-12-30', timeWindow: '14:00 - 16:00', capacityQtl: 20, bookedQtl: 2, status: 'open' },
  ];
  assert.equal(pickBestSlot(list, 5, 'morning')?.id, 2);
  assert.equal(pickBestSlot(list, 5, 'afternoon')?.id, 3);
  assert.equal(pickBestSlot(list, 50, 'morning'), null);
});
