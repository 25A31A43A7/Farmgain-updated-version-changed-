import {
  pgTable,
  serial,
  text,
  integer,
  doublePrecision,
  boolean,
  timestamp,
  jsonb,
} from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  role: text('role').notNull().default('farmer'),
  fullName: text('full_name').notNull().default(''),
  mobile: text('mobile').notNull().default(''),
  passwordHash: text('password_hash'),
  village: text('village').notNull().default(''),
  district: text('district').notNull().default('East Godavari'),
  state: text('state').notNull().default('Andhra Pradesh'),
  preferredLanguage: text('preferred_language').notNull().default('en'),
  landAreaAcres: doublePrecision('land_area_acres').notNull().default(0),
  primaryCrops: jsonb('primary_crops').$type<string[]>().notNull().default([]),
  savedCentreIds: jsonb('saved_centre_ids').$type<number[]>().notNull().default([]),
  optInEarlierSlots: boolean('opt_in_earlier_slots').notNull().default(true),
  managedCentreId: integer('managed_centre_id'),
  isDemoData: boolean('is_demo_data').notNull().default(false),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
});

export const cropCategories = pgTable('crop_categories', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  nameEn: text('name_en').notNull(),
  nameTe: text('name_te').notNull(),
  nameHi: text('name_hi').notNull(),
  procurementType: text('procurement_type').notNull(),
  imageUrl: text('image_url').notNull(),
  sortOrder: integer('sort_order').notNull().default(0),
});

export const crops = pgTable('crops', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  categorySlug: text('category_slug').notNull(),
  nameEn: text('name_en').notNull(),
  nameTe: text('name_te').notNull(),
  nameHi: text('name_hi').notNull(),
  procurementType: text('procurement_type').notNull(),
  sellingChannels: jsonb('selling_channels').$type<string[]>().notNull().default([]),
  eligibilityNoteEn: text('eligibility_note_en').notNull(),
  eligibilityNoteTe: text('eligibility_note_te').notNull(),
  eligibilityNoteHi: text('eligibility_note_hi').notNull(),
  defaultUnit: text('default_unit').notNull().default('quintal'),
  season: text('season').notNull().default('Kharif & Rabi'),
  isDemoData: boolean('is_demo_data').notNull().default(true),
});

export const centres = pgTable('centres', {
  id: serial('id').primaryKey(),
  code: text('code').notNull().unique(),
  name: text('name').notNull(),
  nameTe: text('name_te').notNull().default(''),
  type: text('type').notNull(),
  channelKind: text('channel_kind').notNull(),
  address: text('address').notNull(),
  village: text('village').notNull(),
  district: text('district').notNull(),
  state: text('state').notNull().default('Andhra Pradesh'),
  pincode: text('pincode').notNull(),
  lat: doublePrecision('lat').notNull(),
  lng: doublePrecision('lng').notNull(),
  phone: text('phone').notNull(),
  openingHours: text('opening_hours').notNull().default('08:00 - 18:00'),
  dailyCapacityQtl: doublePrecision('daily_capacity_qtl').notNull().default(0),
  availableCapacityQtl: doublePrecision('available_capacity_qtl').notNull().default(0),
  status: text('status').notNull().default('active'),
  minQtyKg: doublePrecision('min_qty_kg').notNull().default(0),
  verified: boolean('verified').notNull().default(true),
  isDemoData: boolean('is_demo_data').notNull().default(true),
  ownerUid: text('owner_uid'),
  announcement: text('announcement').notNull().default(''),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
});

export const centreCrops = pgTable('centre_crops', {
  id: serial('id').primaryKey(),
  centreId: integer('centre_id').notNull(),
  cropSlug: text('crop_slug').notNull(),
  pricePerQtl: doublePrecision('price_per_qtl'),
  pricePerKg: doublePrecision('price_per_kg'),
  priceType: text('price_type').notNull().default('indicative'),
  sourceLabel: text('source_label').notNull().default('DEMO DATA — sample entry'),
  verified: boolean('verified').notNull().default(true),
  minQtyKg: doublePrecision('min_qty_kg').notNull().default(0),
  maxFarmerQtyKg: doublePrecision('max_farmer_qty_kg'),
  maxDailyCapacityKg: doublePrecision('max_daily_capacity_kg').notNull().default(20000),
  expectedDailyTargetKg: doublePrecision('expected_daily_target_kg').notNull().default(16000),
  alreadyBookedKg: doublePrecision('already_booked_kg').notNull().default(0),
  actualReceivedKg: doublePrecision('actual_received_kg').notNull().default(0),
  acceptanceStatus: text('acceptance_status').notNull().default('active'), // 'active' | 'paused' | 'closed'
  openingTime: text('opening_time').notNull().default('09:00'),
  closingTime: text('closing_time').notNull().default('17:00'),
  dailyOperationalStatus: text('daily_operational_status').notNull().default('available'),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
});

export const centreSlotConfigs = pgTable('centre_slot_configs', {
  id: serial('id').primaryKey(),
  centreId: integer('centre_id').notNull().unique(),
  openingTime: text('opening_time').notNull().default('09:00'),
  closingTime: text('closing_time').notNull().default('17:00'),
  slotDurationMinutes: integer('slot_duration_minutes').notNull().default(60),
  breakStartTime: text('break_start_time'),
  breakEndTime: text('break_end_time'),
  maxFarmersPerSlot: integer('max_farmers_per_slot').notNull().default(15),
  maxQuantityKgPerSlot: doublePrecision('max_quantity_kg_per_slot').notNull().default(10000),
  holidays: jsonb('holidays').$type<string[]>().notNull().default([]),
  nonWorkingDays: jsonb('non_working_days').$type<number[]>().notNull().default([0]),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
});

export const slots = pgTable('slots', {
  id: serial('id').primaryKey(),
  centreId: integer('centre_id').notNull(),
  cropSlug: text('crop_slug'),
  slotDate: text('slot_date').notNull(),
  timeWindow: text('time_window').notNull(),
  capacityQtl: doublePrecision('capacity_qtl').notNull(),
  bookedQtl: doublePrecision('booked_qtl').notNull().default(0),
  maxFarmers: integer('max_farmers').notNull().default(15),
  bookedFarmers: integer('booked_farmers').notNull().default(0),
  slotDurationMinutes: integer('slot_duration_minutes').notNull().default(60),
  status: text('status').notNull().default('open'),
});

export const bookings = pgTable('bookings', {
  id: serial('id').primaryKey(),
  bookingCode: text('booking_code').notNull().unique(),
  userId: integer('user_id').notNull(),
  centreId: integer('centre_id').notNull(),
  slotId: integer('slot_id').notNull(),
  cropSlug: text('crop_slug').notNull(),
  quantityInput: doublePrecision('quantity_input').notNull(),
  unitInput: text('unit_input').notNull(),
  quantityQtl: doublePrecision('quantity_qtl').notNull(),
  quantityKg: doublePrecision('quantity_kg').notNull().default(0),
  status: text('status').notNull().default('confirmed'),
  optInEarlier: boolean('opt_in_earlier').notNull().default(true),
  proposedSlotId: integer('proposed_slot_id'),
  proposedNote: text('proposed_note').notNull().default(''),
  notes: text('notes').notNull().default(''),
  verificationToken: text('verification_token'),
  ticketVerifiedAt: timestamp('ticket_verified_at'),
  arrivedAt: timestamp('arrived_at'),
  completedAt: timestamp('completed_at'),
  verifiedByUid: text('verified_by_uid'),
  ticketGeneratedAt: timestamp('ticket_generated_at'),
  inspectionStatus: text('inspection_status').notNull().default('pending_inspection'), // 'pending_inspection' | 'accepted' | 'rejected'
  actualCropSlug: text('actual_crop_slug'),
  measuredWeightKg: doublePrecision('measured_weight_kg'),
  acceptedWeightKg: doublePrecision('accepted_weight_kg'),
  cropGrade: text('crop_grade'),
  moisturePercent: doublePrecision('moisture_percent'),
  inspectionRemarks: text('inspection_remarks'),
  rejectionReason: text('rejection_reason'),
  inspectedAt: timestamp('inspected_at'),
  inspectedByUid: text('inspected_by_uid'),
  paymentStatus: text('payment_status').notNull().default('unpaid'), // 'unpaid' | 'pending' | 'paid'
  paymentId: integer('payment_id'),
  isDemoData: boolean('is_demo_data').notNull().default(false),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
});

export const payments = pgTable('payments', {
  id: serial('id').primaryKey(),
  paymentCode: text('payment_code').notNull().unique(),
  bookingId: integer('booking_id').notNull().unique(),
  bookingCode: text('booking_code').notNull(),
  userId: integer('user_id').notNull(),
  centreId: integer('centre_id').notNull(),
  cropSlug: text('crop_slug').notNull(),
  acceptedWeightKg: doublePrecision('accepted_weight_kg').notNull(),
  approvedPricePerKg: doublePrecision('approved_price_per_kg').notNull(),
  totalAmount: doublePrecision('total_amount').notNull(),
  paymentMethod: text('payment_method').notNull(), // 'cash' | 'upi' | 'bank_transfer' | 'other'
  transactionRef: text('transaction_ref').notNull().default(''),
  paymentDate: text('payment_date').notNull(),
  confirmedByUid: text('confirmed_by_uid').notNull(),
  confirmedByName: text('confirmed_by_name').notNull(),
  notes: text('notes').notNull().default(''),
  status: text('status').notNull().default('paid'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
});

export const bookingStatusHistory = pgTable('booking_status_history', {
  id: serial('id').primaryKey(),
  bookingId: integer('booking_id').notNull(),
  bookingCode: text('booking_code').notNull(),
  stage: text('stage').notNull(),
  note: text('note').notNull().default(''),
  actorUid: text('actor_uid').notNull().default('system'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
});

export const marketPrices = pgTable('market_prices', {
  id: serial('id').primaryKey(),
  cropSlug: text('crop_slug').notNull(),
  district: text('district').notNull(),
  marketName: text('market_name').notNull(),
  mspPerQtl: doublePrecision('msp_per_qtl'),
  procurementPerQtl: doublePrecision('procurement_per_qtl'),
  wholesalePerQtl: doublePrecision('wholesale_per_qtl'),
  privateBuyerPerQtl: doublePrecision('private_buyer_per_qtl'),
  priceType: text('price_type').notNull().default('indicative'),
  sourceLabel: text('source_label').notNull(),
  recordedDate: text('recorded_date').notNull(),
  isDemoData: boolean('is_demo_data').notNull().default(true),
});

export const notifications = pgTable('notifications', {
  id: serial('id').primaryKey(),
  userId: integer('user_id'),
  title: text('title').notNull(),
  message: text('message').notNull(),
  kind: text('kind').notNull().default('booking'),
  relatedBookingId: integer('related_booking_id'),
  proposedSlotId: integer('proposed_slot_id'),
  actionStatus: text('action_status').notNull().default('none'),
  smsChannelStatus: text('sms_channel_status').notNull().default('sent_demo'),
  recipientMobileMasked: text('recipient_mobile_masked').notNull().default(''),
  deliveryStatus: text('delivery_status').notNull().default('sent_demo'),
  eventType: text('event_type').notNull().default('booking'),
  bookingCode: text('booking_code').notNull().default(''),
  isRead: boolean('is_read').notNull().default(false),
  createdAt: timestamp('created_at').notNull().defaultNow(),
});

export const announcements = pgTable('announcements', {
  id: serial('id').primaryKey(),
  centreId: integer('centre_id'),
  title: text('title').notNull(),
  body: text('body').notNull(),
  severity: text('severity').notNull().default('info'),
  createdByUid: text('created_by_uid').notNull(),
  createdAt: timestamp('created_at').notNull().defaultNow(),
});

export const analyticsEvents = pgTable('analytics_events', {
  id: serial('id').primaryKey(),
  eventType: text('event_type').notNull(),
  entitySlug: text('entity_slug').notNull().default(''),
  district: text('district').notNull().default(''),
  userId: integer('user_id'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
});

export const otpChallenges = pgTable('otp_challenges', {
  id: serial('id').primaryKey(),
  mobile: text('mobile').notNull(),
  purpose: text('purpose').notNull(), // 'login' | 'register'
  code: text('code').notNull(),
  expiresAt: timestamp('expires_at').notNull(),
  used: boolean('used').notNull().default(false),
  createdAt: timestamp('created_at').notNull().defaultNow(),
});

export const appSessions = pgTable('app_sessions', {
  id: serial('id').primaryKey(),
  tokenHash: text('token_hash').notNull().unique('app_sessions_token_hash_key'),
  userId: integer('user_id').notNull(),
  expiresAt: timestamp('expires_at').notNull(),
  createdAt: timestamp('created_at').notNull().defaultNow(),
});

