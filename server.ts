import 'dotenv/config';
import http from 'http';
import path from 'path';
import express, { type Request, type Response } from 'express';
import { createServer as createViteServer } from 'vite';
import { WebSocketServer, type WebSocket } from 'ws';
import { GoogleGenAI, Modality } from '@google/genai';
import { eq, and, desc, asc, or, isNull, sql } from 'drizzle-orm';
import { z } from 'zod';

import { db, pool, initDatabase, isUsingMemoryDb } from './src/db/index.ts';
import {
  users,
  cropCategories,
  crops,
  centres,
  centreCrops,
  centreSlotConfigs,
  slots,
  bookings,
  payments,
  bookingStatusHistory,
  marketPrices,
  notifications,
  announcements,
  analyticsEvents,
  otpChallenges,
  appSessions,
} from './src/db/schema.ts';
import {
  optionalAuth,
  requireAuth,
  requireRole,
  ensureCentreAccess,
} from './src/middleware/auth.ts';
import {
  convertWeight,
  haversineKm,
  buildRecommendations,
  parseSlotStartMinutes,
  type WeightUnit,
} from './src/utils/agro.ts';
import crypto from 'crypto';
import QRCode from 'qrcode';
import {
  normalizeMobile,
  generateDemoOtp,
  generateSessionToken,
  sanitizeUser,
} from './src/utils/auth-helpers.ts';
import {
  maskMobile,
  getSmsDeliveryStatus,
  buildDemoSmsNoticeText,
  type SmsEventType,
} from './src/utils/sms-helpers.ts';
import {
  parseVoiceTurn,
  mergeBookingDraft,
  getNextMissingField,
  getMissingFieldPrompt,
  pickBestSlot,
  type VoiceBookingDraft,
} from './src/utils/voice-booking.ts';
import {
  round2,
  computeCropCapacityMetrics,
  generateSlotWindows,
  isDateClosed,
  isSlotExpired,
  calculatePaymentTotal,
  doSlotsOverlap,
  validateFarmerBookingQty,
} from './src/utils/procurement.ts';

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

// Dedicated Live API client (v1beta required for gemini-4-live)
const liveAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    apiVersion: 'v1beta',
    headers: { 'User-Agent': 'aistudio-build' },
  },
});

const app = express();
app.use(express.json({ limit: '1mb' }));

// Health check
app.get('/api/health', async (_req: Request, res: Response) => {
  let dbConnected = false;
  try {
    await pool.query('SELECT 1');
    dbConnected = true;
  } catch {
    dbConnected = false;
  }
  res.json({
    status: dbConnected ? 'healthy' : 'degraded',
    database: dbConnected ? 'connected' : 'disconnected',
    uptimeSeconds: Math.floor(process.uptime()),
    memoryRssMb: Math.round(process.memoryUsage().rss / (1024 * 1024)),
    smsConfigured: Boolean(process.env.SMS_PROVIDER_API_KEY),
    mapsKeyConfigured: Boolean(process.env.VITE_GOOGLE_MAPS_API_KEY),
    liveVoiceConfigured: Boolean(process.env.GEMINI_API_KEY),
  });
});

const HAS_SMS_PROVIDER = Boolean(process.env.SMS_PROVIDER_API_KEY);
const OTP_EXPIRY_SECONDS = 600; // 10 minutes

function generateVerificationToken(): string {
  return crypto.randomBytes(4).toString('hex').toUpperCase();
}

async function ensureSchemaUpgrades(): Promise<void> {
  if (isUsingMemoryDb()) return;
  try {
    // Backfill missing verification tokens for existing bookings
    const missingTokens = await pool.query(
      `SELECT id, created_at FROM bookings WHERE verification_token IS NULL OR verification_token = ''`
    );
    for (const row of missingTokens.rows) {
      await pool.query(
        `UPDATE bookings SET verification_token = $1, ticket_generated_at = COALESCE(ticket_generated_at, $2) WHERE id = $3`,
        [generateVerificationToken(), row.created_at || new Date(), row.id]
      );
    }
    await pool.query(
      `UPDATE notifications SET delivery_status = 'sent_demo', sms_channel_status = 'sent_demo' WHERE delivery_status IS NULL OR delivery_status = '' OR sms_channel_status = 'sms_unconfigured'`
    );
  } catch (err) {
    console.warn('Skipping startup backfill warning:', err instanceof Error ? err.message : err);
  }
}

interface DemoSmsInput {
  userId: number | null;
  mobile?: string | null;
  eventType: SmsEventType;
  kind?: string;
  title: string;
  message: string;
  relatedBookingId?: number | null;
  proposedSlotId?: number | null;
  actionStatus?: string;
  bookingCode?: string;
}

async function sendDemoSms(
  executor: Pick<typeof db, 'insert'>,
  input: DemoSmsInput
): Promise<{ recipientMobileMasked: string; deliveryStatus: string; notice: string }> {
  const deliveryStatus = getSmsDeliveryStatus(HAS_SMS_PROVIDER);
  const recipientMobileMasked = input.mobile ? maskMobile(input.mobile) : '';
  await executor.insert(notifications).values({
    userId: input.userId,
    title: input.title,
    message: input.message,
    kind: input.kind || 'sms_alert',
    relatedBookingId: input.relatedBookingId ?? null,
    proposedSlotId: input.proposedSlotId ?? null,
    actionStatus: input.actionStatus || 'none',
    smsChannelStatus: deliveryStatus,
    recipientMobileMasked,
    deliveryStatus,
    eventType: input.eventType,
    bookingCode: input.bookingCode || '',
    isRead: false,
  });
  return {
    recipientMobileMasked,
    deliveryStatus,
    notice: buildDemoSmsNoticeText(!HAS_SMS_PROVIDER),
  };
}

function localizedText(lang: string | null | undefined, map: { en: string; te: string; hi: string }): string {
  if (lang === 'te') return map.te;
  if (lang === 'hi') return map.hi;
  return map.en;
}

function localizedCropName(crop: { nameEn: string; nameTe?: string | null; nameHi?: string | null } | undefined, slug: string, lang?: string | null): string {
  if (!crop) return slug;
  if (lang === 'te') return crop.nameTe || crop.nameEn;
  if (lang === 'hi') return crop.nameHi || crop.nameEn;
  return crop.nameEn;
}

function getDemoSmsNoticeLocalized(lang?: string | null): string {
  if (!HAS_SMS_PROVIDER) {
    return localizedText(lang, {
      en: 'Demo SMS sent successfully to your registered mobile number.',
      te: 'మీ నమోదిత మొబైల్ నంబర్‌కు నమూనా ఎస్‌ఎంఎస్ విజయవంతంగా పంపబడింది.',
      hi: 'आपके पंजीकृत मोबाइल नंबर पर डेमो एसएमएस सफलतापूर्वक भेजा गया।',
    });
  }
  return buildDemoSmsNoticeText(false);
}

function todayIsoLocal(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function formatUnitLocalized(unit: string, lang?: string | null): string {
  if (lang === 'te') {
    if (unit === 'kg') return 'కిలోలు';
    if (unit === 'gram') return 'గ్రాములు';
    if (unit === 'quintal') return 'క్వింటాళ్లు';
    if (unit === 'tonne') return 'టన్నులు';
  }
  if (lang === 'hi') {
    if (unit === 'kg') return 'किलो';
    if (unit === 'gram') return 'ग्राम';
    if (unit === 'quintal') return 'क्विंटल';
    if (unit === 'tonne') return 'टन';
  }
  return unit;
}

function formatPaymentMethodLocalized(method: string, lang?: string | null): string {
  if (method === 'cash') return localizedText(lang, { en: 'Cash', te: 'నగదు', hi: 'नकद' });
  if (method === 'upi') return localizedText(lang, { en: 'UPI', te: 'యూపీఐ', hi: 'यूपीआई' });
  if (method === 'bank_transfer') return localizedText(lang, { en: 'Bank Transfer', te: 'బ్యాంక్ బదిలీ', hi: 'बैंक ट्रांसफर' });
  return localizedText(lang, { en: 'Other', te: 'ఇతర', hi: 'अन्य' });
}

function enrichCentreCropWithCapacity(
  cc: typeof centreCrops.$inferSelect,
  centreStatus: string,
  cropRow: typeof crops.$inferSelect | undefined,
  centreSlots: (typeof slots.$inferSelect)[]
) {
  const today = todayIsoLocal();
  const maxDailyCapacityKg = cc.maxDailyCapacityKg > 0 ? cc.maxDailyCapacityKg : 10000;
  const expectedDailyTargetKg = cc.expectedDailyTargetKg > 0 ? cc.expectedDailyTargetKg : Math.round(maxDailyCapacityKg * 0.8);
  const effectiveStatus = centreStatus !== 'active' ? 'closed' : cc.acceptanceStatus || 'active';

  const metrics = computeCropCapacityMetrics({
    maxDailyCapacityKg,
    expectedDailyTargetKg,
    alreadyBookedKg: cc.alreadyBookedKg || 0,
    actualReceivedKg: cc.actualReceivedKg || 0,
    acceptanceStatus: effectiveStatus,
  });

  const openTodaySlots = centreSlots
    .filter((s) => s.slotDate === today && s.status === 'open' && !isSlotExpired(s.slotDate, s.timeWindow))
    .sort((a, b) => parseSlotStartMinutes(a.timeWindow) - parseSlotStartMinutes(b.timeWindow));
  const lastAvailableSlot = openTodaySlots.length > 0 ? openTodaySlots[openTodaySlots.length - 1].timeWindow : null;

  return {
    id: cc.id,
    centreId: cc.centreId,
    cropSlug: cc.cropSlug,
    cropNameEn: cropRow?.nameEn || cc.cropSlug,
    cropNameTe: cropRow?.nameTe || cropRow?.nameEn || cc.cropSlug,
    cropNameHi: cropRow?.nameHi || cropRow?.nameEn || cc.cropSlug,
    pricePerQtl: cc.pricePerQtl,
    pricePerKg: cc.pricePerKg,
    priceType: cc.priceType,
    sourceLabel: cc.sourceLabel,
    verified: cc.verified,
    minQtyKg: cc.minQtyKg,
    maxFarmerQtyKg: cc.maxFarmerQtyKg || 10000,
    maxDailyCapacityKg,
    expectedDailyTargetKg,
    alreadyBookedKg: cc.alreadyBookedKg || 0,
    actualReceivedKg: cc.actualReceivedKg || 0,
    remainingTotalCapacityKg: metrics.remainingTotalCapacityKg,
    remainingTargetKg: metrics.remainingTargetKg,
    remainingBookableKg: metrics.remainingBookableKg,
    receivedPercent: metrics.receivedPercent,
    bookedPercent: metrics.bookedPercent,
    targetPercent: metrics.targetPercent,
    utilizationPercent: metrics.bookedPercent,
    targetProgressPercent: metrics.targetPercent,
    acceptanceStatus: effectiveStatus,
    openingTime: cc.openingTime || '09:00',
    closingTime: cc.closingTime || '17:00',
    dailyOperationalStatus: metrics.status,
    lastAvailableSlot,
  };
}

async function getOrCreateSlotConfig(centre: typeof centres.$inferSelect) {
  const [existing] = await db
    .select()
    .from(centreSlotConfigs)
    .where(eq(centreSlotConfigs.centreId, centre.id))
    .limit(1);
  if (existing) return existing;
  const isProc = centre.channelKind === 'procurement';
  return {
    id: 0,
    centreId: centre.id,
    openingTime: isProc ? '09:00' : '06:00',
    closingTime: isProc ? '17:00' : '14:00',
    slotDurationMinutes: 60,
    breakStartTime: isProc ? '13:00' : null,
    breakEndTime: isProc ? '14:00' : null,
    maxFarmersPerSlot: isProc ? 15 : 25,
    maxQuantityKgPerSlot: Math.max(2000, Math.round((centre.dailyCapacityQtl * 100) / 7)),
    holidays: [] as string[],
    nonWorkingDays: isProc ? [0] : [],
    updatedAt: new Date(),
  };
}

async function buildPaymentReceiptPayload(paymentRow: typeof payments.$inferSelect) {
  const [[centre], [owner], [crop], [bookingRow]] = await Promise.all([
    db.select().from(centres).where(eq(centres.id, paymentRow.centreId)).limit(1),
    db.select().from(users).where(eq(users.id, paymentRow.userId)).limit(1),
    db.select().from(crops).where(eq(crops.slug, paymentRow.cropSlug)).limit(1),
    db.select().from(bookings).where(eq(bookings.id, paymentRow.bookingId)).limit(1),
  ]);

  return {
    id: paymentRow.id,
    paymentCode: paymentRow.paymentCode,
    bookingId: paymentRow.bookingId,
    bookingCode: paymentRow.bookingCode,
    userId: paymentRow.userId,
    farmerName: owner?.fullName || 'Farmer',
    farmerMobileMasked: maskMobile(owner?.mobile || ''),
    centreId: paymentRow.centreId,
    centreName: centre?.name || `Centre #${paymentRow.centreId}`,
    centreNameTe: centre?.nameTe || '',
    centreAddress: centre?.address || '',
    centreDistrict: centre?.district || '',
    cropSlug: paymentRow.cropSlug,
    cropName: crop?.nameEn || paymentRow.cropSlug,
    cropNameTe: crop?.nameTe || crop?.nameEn || paymentRow.cropSlug,
    cropNameHi: crop?.nameHi || crop?.nameEn || paymentRow.cropSlug,
    acceptedWeightKg: paymentRow.acceptedWeightKg,
    approvedPricePerKg: paymentRow.approvedPricePerKg,
    totalAmount: paymentRow.totalAmount,
    paymentMethod: paymentRow.paymentMethod,
    transactionRef: paymentRow.transactionRef || '',
    paymentDate: paymentRow.paymentDate,
    confirmedByUid: paymentRow.confirmedByUid,
    confirmedByName: paymentRow.confirmedByName || 'Depot Manager',
    notes: paymentRow.notes || '',
    status: paymentRow.status,
    inspectionGrade: bookingRow?.cropGrade || '',
    moisturePercent: bookingRow?.moisturePercent ?? null,
    createdAt:
      paymentRow.createdAt instanceof Date
        ? paymentRow.createdAt.toISOString()
        : String(paymentRow.createdAt || new Date().toISOString()),
  };
}

async function buildBookingTicketPayload(bookingRow: typeof bookings.$inferSelect) {
  const [[centre], [slot], [crop], [owner], [paymentRow]] = await Promise.all([
    db.select().from(centres).where(eq(centres.id, bookingRow.centreId)).limit(1),
    db.select().from(slots).where(eq(slots.id, bookingRow.slotId)).limit(1),
    db.select().from(crops).where(eq(crops.slug, bookingRow.cropSlug)).limit(1),
    db.select().from(users).where(eq(users.id, bookingRow.userId)).limit(1),
    db.select().from(payments).where(eq(payments.bookingId, bookingRow.id)).limit(1),
  ]);

  let verificationToken = bookingRow.verificationToken || '';
  if (!verificationToken) {
    verificationToken = generateVerificationToken();
    await db
      .update(bookings)
      .set({
        verificationToken,
        ticketGeneratedAt: bookingRow.ticketGeneratedAt || new Date(),
      })
      .where(eq(bookings.id, bookingRow.id));
  }

  const qrPayload = JSON.stringify({
    app: 'farmgain',
    bookingCode: bookingRow.bookingCode,
    code: verificationToken,
    crop: bookingRow.cropSlug,
    centreId: bookingRow.centreId,
    date: slot?.slotDate || '',
  });
  const qrDataUrl = await QRCode.toDataURL(qrPayload, {
    width: 240,
    margin: 1,
    color: { dark: '#113a20', light: '#ffffff' },
  });

  return {
    bookingCode: bookingRow.bookingCode,
    verificationCode: verificationToken,
    qrDataUrl,
    status: bookingRow.status,
    farmerName: owner?.fullName || 'Farmer',
    maskedMobile: maskMobile(owner?.mobile || ''),
    cropSlug: bookingRow.cropSlug,
    cropName: crop?.nameEn || bookingRow.cropSlug,
    cropNameTe: crop?.nameTe || crop?.nameEn || bookingRow.cropSlug,
    cropNameHi: crop?.nameHi || crop?.nameEn || bookingRow.cropSlug,
    quantityInput: bookingRow.quantityInput,
    unitInput: bookingRow.unitInput,
    quantityQtl: bookingRow.quantityQtl,
    quantityKg: bookingRow.quantityKg || round2(bookingRow.quantityQtl * 100),
    centreId: bookingRow.centreId,
    centreName: centre?.name || `Centre #${bookingRow.centreId}`,
    centreNameTe: centre?.nameTe || '',
    centreAddress: centre?.address || '',
    centreVillage: centre?.village || '',
    centreDistrict: centre?.district || '',
    bookingDate: bookingRow.createdAt.toISOString(),
    reportingDate: slot?.slotDate || '',
    reportingTimeWindow: slot?.timeWindow || '',
    ticketGeneratedAt: (bookingRow.ticketGeneratedAt || bookingRow.createdAt).toISOString(),
    ticketVerifiedAt: bookingRow.ticketVerifiedAt ? bookingRow.ticketVerifiedAt.toISOString() : null,
    arrivedAt: bookingRow.arrivedAt ? bookingRow.arrivedAt.toISOString() : null,
    completedAt: bookingRow.completedAt ? bookingRow.completedAt.toISOString() : null,
    inspectionStatus: bookingRow.inspectionStatus || 'pending_inspection',
    actualCropSlug: bookingRow.actualCropSlug || null,
    measuredWeightKg: bookingRow.measuredWeightKg ?? null,
    acceptedWeightKg: bookingRow.acceptedWeightKg ?? null,
    cropGrade: bookingRow.cropGrade || null,
    moisturePercent: bookingRow.moisturePercent ?? null,
    inspectionRemarks: bookingRow.inspectionRemarks || null,
    rejectionReason: bookingRow.rejectionReason || null,
    paymentStatus: bookingRow.paymentStatus || 'unpaid',
    paymentCode: paymentRow?.paymentCode || null,
    approvedPricePerKg: paymentRow?.approvedPricePerKg ?? null,
    totalAmount: paymentRow?.totalAmount ?? null,
    validityNote: 'Valid only for the assigned reporting date, time slot, and listed crop at this procurement centre.',
  };
}

// Passwordless Mobile Number Auth with On-Screen Demo OTP
const SESSION_DAYS = 7;

async function findUserByNormalizedMobile(norm10: string) {
  const all = await db.select().from(users);
  return all.find((u) => normalizeMobile(u.mobile) === norm10) || null;
}

const requestOtpSchema = z.object({
  mobile: z.string().min(10).max(20),
  purpose: z.enum(['login', 'register']),
});

app.post('/api/auth/request-otp', async (req: Request, res: Response) => {
  const parsed = requestOtpSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please enter a valid 10-digit mobile number.' });
    return;
  }
  const norm = normalizeMobile(parsed.data.mobile);
  if (!norm) {
    res.status(400).json({ error: 'Please enter a valid 10-digit Indian mobile number (starts with 6–9).' });
    return;
  }

  const existing = await findUserByNormalizedMobile(norm);
  if (parsed.data.purpose === 'register' && existing) {
    res.status(409).json({
      error: 'This mobile number is already registered. Please switch to Sign In.',
    });
    return;
  }
  if (parsed.data.purpose === 'login' && !existing) {
    res.status(404).json({
      error: 'No account found with this mobile number. Please switch to Register to create an account.',
    });
    return;
  }

  // Invalidate any previous unused OTPs for this mobile & purpose (safe resend handling)
  await db
    .update(otpChallenges)
    .set({ used: true })
    .where(
      and(
        eq(otpChallenges.mobile, norm),
        eq(otpChallenges.purpose, parsed.data.purpose),
        eq(otpChallenges.used, false)
      )
    );

  const code = generateDemoOtp();
  const expiresAt = new Date(Date.now() + OTP_EXPIRY_SECONDS * 1000);
  await db.insert(otpChallenges).values({
    mobile: norm,
    purpose: parsed.data.purpose,
    code,
    expiresAt,
    used: false,
  });

  // Prototype/demo only: returned directly to show clearly labeled "Demo OTP – For Testing Only"
  res.json({
    demoMode: true,
    demoOtp: code,
    expiresInSeconds: OTP_EXPIRY_SECONDS,
    expiresAt: expiresAt.toISOString(),
    maskedMobile: maskMobile(norm),
    accountName: existing?.fullName || null,
  });
});

// Passwordless mobile-only registration — NO email, NO username, NO password required
const registerSchema = z.object({
  mobile: z.string().min(10).max(20),
  otpCode: z.string().regex(/^\d{6}$/, 'OTP must be 6 digits'),
  preferredLanguage: z.enum(['en', 'te', 'hi']).default('en'),
  fullName: z.string().trim().max(120).optional(),
  village: z.string().trim().max(100).optional(),
  district: z.string().trim().max(100).optional(),
  state: z.string().trim().max(100).optional(),
  landAreaAcres: z.number().min(0).max(10000).optional(),
  role: z.enum(['farmer', 'centre_admin', 'platform_admin']).optional(),
});

app.post('/api/auth/register', async (req: Request, res: Response) => {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Enter a valid mobile number and 6-digit OTP.' });
    return;
  }
  const norm = normalizeMobile(parsed.data.mobile);
  if (!norm) {
    res.status(400).json({ error: 'Please enter a valid 10-digit Indian mobile number.' });
    return;
  }

  const existing = await findUserByNormalizedMobile(norm);
  if (existing) {
    res.status(409).json({ error: 'This mobile number is already registered. Please sign in.' });
    return;
  }

  const now = new Date();
  const [challenge] = await db
    .select()
    .from(otpChallenges)
    .where(
      and(
        eq(otpChallenges.mobile, norm),
        eq(otpChallenges.purpose, 'register'),
        eq(otpChallenges.used, false)
      )
    )
    .orderBy(desc(otpChallenges.createdAt))
    .limit(1);

  if (!challenge || challenge.expiresAt < now || challenge.code !== parsed.data.otpCode) {
    res.status(400).json({ error: 'Invalid or expired Demo OTP. Please request a fresh OTP.' });
    return;
  }

  await db.update(otpChallenges).set({ used: true }).where(eq(otpChallenges.id, challenge.id));

  const role = parsed.data.role || 'farmer';
  let managedCentreId: number | null = null;
  if (role === 'centre_admin') {
    const [firstProc] = await db
      .select({ id: centres.id })
      .from(centres)
      .where(eq(centres.channelKind, 'procurement'))
      .orderBy(asc(centres.id))
      .limit(1);
    managedCentreId = firstProc?.id ?? null;
  }

  const defaultName = `Farmer ${norm.slice(-4)}`;
  const formattedMobile = `+91 ${norm.slice(0, 5)} ${norm.slice(5)}`;
  const [created] = await db
    .insert(users)
    .values({
      uid: `mobile-${norm}-${Date.now()}`,
      email: '',
      role,
      fullName: parsed.data.fullName?.trim() || defaultName,
      mobile: formattedMobile,
      passwordHash: null,
      village: parsed.data.village?.trim() || '',
      district: parsed.data.district?.trim() || 'East Godavari',
      state: parsed.data.state?.trim() || 'Andhra Pradesh',
      preferredLanguage: parsed.data.preferredLanguage,
      landAreaAcres: parsed.data.landAreaAcres ?? 0,
      primaryCrops: [],
      savedCentreIds: [],
      optInEarlierSlots: true,
      managedCentreId,
      isDemoData: false,
    })
    .returning();

  const { token, tokenHash } = generateSessionToken();
  await db.insert(appSessions).values({
    tokenHash,
    userId: created.id,
    expiresAt: new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000),
  });

  await sendDemoSms(db, {
    userId: created.id,
    mobile: formattedMobile,
    eventType: 'announcement',
    kind: 'sms_alert',
    title: 'Welcome to farmgain!',
    message: `Your mobile account (${maskMobile(formattedMobile)}) is now verified. You can check crop prices, book slots, and get digital tickets anytime.`,
  });

  res.status(201).json({ token, user: sanitizeUser(created) });
});

// Passwordless mobile-only login — NO password required
const loginSchema = z.object({
  mobile: z.string().min(10).max(20),
  otpCode: z.string().regex(/^\d{6}$/, 'OTP must be 6 digits'),
});

app.post('/api/auth/login', async (req: Request, res: Response) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Enter valid mobile number and 6-digit OTP.' });
    return;
  }
  const norm = normalizeMobile(parsed.data.mobile);
  if (!norm) {
    res.status(400).json({ error: 'Please enter a valid 10-digit Indian mobile number.' });
    return;
  }

  const user = await findUserByNormalizedMobile(norm);
  if (!user) {
    res.status(404).json({ error: 'No account found with this mobile number. Please register first.' });
    return;
  }

  const now = new Date();
  const [challenge] = await db
    .select()
    .from(otpChallenges)
    .where(
      and(
        eq(otpChallenges.mobile, norm),
        eq(otpChallenges.purpose, 'login'),
        eq(otpChallenges.used, false)
      )
    )
    .orderBy(desc(otpChallenges.createdAt))
    .limit(1);

  if (!challenge || challenge.expiresAt < now || challenge.code !== parsed.data.otpCode) {
    res.status(400).json({ error: 'Invalid or expired Demo OTP. Please request a fresh OTP.' });
    return;
  }

  await db.update(otpChallenges).set({ used: true }).where(eq(otpChallenges.id, challenge.id));

  const { token, tokenHash } = generateSessionToken();
  await db.insert(appSessions).values({
    tokenHash,
    userId: user.id,
    expiresAt: new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000),
  });

  res.json({ token, user: sanitizeUser(user) });
});

app.post('/api/auth/logout', optionalAuth, async (req: Request, res: Response) => {
  if (req.sessionTokenHash) {
    await db.delete(appSessions).where(eq(appSessions.tokenHash, req.sessionTokenHash));
  }
  res.json({ ok: true });
});

// Auth / Profile
app.get('/api/me', requireAuth, (req: Request, res: Response) => {
  res.json({ user: req.authUser });
});

const profileSchema = z.object({
  fullName: z.string().min(1).max(120).optional(),
  mobile: z.string().max(20).optional(),
  village: z.string().max(100).optional(),
  district: z.string().max(100).optional(),
  state: z.string().max(100).optional(),
  preferredLanguage: z.enum(['en', 'te', 'hi']).optional(),
  landAreaAcres: z.number().min(0).max(10000).optional(),
  primaryCrops: z.array(z.string().max(60)).max(30).optional(),
  savedCentreIds: z.array(z.number().int().positive()).max(50).optional(),
  optInEarlierSlots: z.boolean().optional(),
});

app.put('/api/me', requireAuth, async (req: Request, res: Response) => {
  const parsed = profileSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid profile details', details: parsed.error.flatten() });
    return;
  }
  const updates = { ...parsed.data, updatedAt: new Date() };
  const [updated] = await db
    .update(users)
    .set(updates)
    .where(eq(users.id, req.authUser!.id))
    .returning();
  res.json({ user: sanitizeUser(updated) });
});

// Catalogue (gated behind sign-in)
app.get('/api/catalogue', requireAuth, async (_req: Request, res: Response) => {
  const [cats, allCrops] = await Promise.all([
    db.select().from(cropCategories).orderBy(asc(cropCategories.sortOrder)),
    db.select().from(crops).orderBy(asc(crops.categorySlug), asc(crops.nameEn)),
  ]);
  res.json({ categories: cats, crops: allCrops });
});

// Centres & Marketplace (gated behind sign-in)
app.get('/api/centres', requireAuth, async (req: Request, res: Response) => {
  const channel = typeof req.query.channel === 'string' ? req.query.channel : '';
  const type = typeof req.query.type === 'string' ? req.query.type : '';
  const cropSlug = typeof req.query.crop === 'string' ? req.query.crop : '';
  const search = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : '';
  const lat = req.query.lat ? Number(req.query.lat) : NaN;
  const lng = req.query.lng ? Number(req.query.lng) : NaN;

  const [allCentres, allMappings, allCrops, allSlots] = await Promise.all([
    db.select().from(centres).orderBy(asc(centres.id)),
    db.select().from(centreCrops).where(eq(centreCrops.verified, true)),
    db.select().from(crops),
    db.select().from(slots),
  ]);

  const cropMap = new Map(allCrops.map((c) => [c.slug, c]));
  const mapByCentre = new Map<number, typeof allMappings>();
  for (const m of allMappings) {
    const arr = mapByCentre.get(m.centreId) || [];
    arr.push(m);
    mapByCentre.set(m.centreId, arr);
  }
  const slotsByCentre = new Map<number, typeof allSlots>();
  for (const s of allSlots) {
    const arr = slotsByCentre.get(s.centreId) || [];
    arr.push(s);
    slotsByCentre.set(s.centreId, arr);
  }

  let enriched = allCentres.map((c) => {
    const accepted = mapByCentre.get(c.id) || [];
    const cSlots = slotsByCentre.get(c.id) || [];
    const distanceKm =
      Number.isFinite(lat) && Number.isFinite(lng)
        ? haversineKm(lat, lng, c.lat, c.lng)
        : undefined;
    return {
      ...c,
      acceptedCrops: accepted.map((a) =>
        enrichCentreCropWithCapacity(a, c.status, cropMap.get(a.cropSlug), cSlots)
      ),
      distanceKm,
    };
  });

  if (channel === 'procurement' || channel === 'marketplace') {
    enriched = enriched.filter((c) => c.channelKind === channel);
  }
  if (type) {
    enriched = enriched.filter((c) => c.type === type);
  }
  if (cropSlug) {
    enriched = enriched.filter((c) => c.acceptedCrops.some((a) => a.cropSlug === cropSlug));
  }
  if (search) {
    enriched = enriched.filter(
      (c) =>
        c.name.toLowerCase().includes(search) ||
        c.village.toLowerCase().includes(search) ||
        c.district.toLowerCase().includes(search) ||
        c.pincode.toLowerCase().includes(search) ||
        c.address.toLowerCase().includes(search)
    );
  }

  if (Number.isFinite(lat) && Number.isFinite(lng)) {
    enriched.sort((a, b) => (a.distanceKm ?? 9999) - (b.distanceKm ?? 9999));
  }

  res.json({ centres: enriched });
});

app.get('/api/centres/:id/capacity', requireAuth, async (req: Request, res: Response) => {
  const centreId = Number(req.params.id);
  if (!Number.isInteger(centreId) || centreId <= 0) {
    res.status(400).json({ error: 'Invalid centre ID' });
    return;
  }
  const [centre] = await db.select().from(centres).where(eq(centres.id, centreId)).limit(1);
  if (!centre) {
    res.status(404).json({ error: 'Centre not found' });
    return;
  }
  const [mappings, allCrops, centreSlots, config] = await Promise.all([
    db.select().from(centreCrops).where(eq(centreCrops.centreId, centreId)),
    db.select().from(crops),
    db.select().from(slots).where(eq(slots.centreId, centreId)),
    getOrCreateSlotConfig(centre),
  ]);
  const cropMap = new Map(allCrops.map((c) => [c.slug, c]));
  const capacities = mappings.map((m) =>
    enrichCentreCropWithCapacity(m, centre.status, cropMap.get(m.cropSlug), centreSlots)
  );
  res.json({ centre, capacities, slotConfig: config });
});

app.get('/api/centres/:id/slots', requireAuth, async (req: Request, res: Response) => {
  const centreId = Number(req.params.id);
  if (!Number.isInteger(centreId) || centreId <= 0) {
    res.status(400).json({ error: 'Invalid centre ID' });
    return;
  }
  const [centre] = await db.select().from(centres).where(eq(centres.id, centreId)).limit(1);
  if (!centre) {
    res.status(404).json({ error: 'Centre not found' });
    return;
  }
  const [rows, config] = await Promise.all([
    db
      .select()
      .from(slots)
      .where(eq(slots.centreId, centreId))
      .orderBy(asc(slots.slotDate), asc(slots.timeWindow)),
    getOrCreateSlotConfig(centre),
  ]);

  const enriched = rows
    .filter((s) => !isDateClosed(s.slotDate, config.holidays || [], config.nonWorkingDays || []))
    .map((s) => {
      const expired = isSlotExpired(s.slotDate, s.timeWindow);
      const maxFarmers = s.maxFarmers > 0 ? s.maxFarmers : config.maxFarmersPerSlot || 20;
      const bookedFarmers = s.bookedFarmers || 0;
      const farmersFull = bookedFarmers >= maxFarmers;
      const qtyFull = s.bookedQtl >= s.capacityQtl;
      return {
        ...s,
        maxFarmers,
        bookedFarmers,
        expired,
        farmersRemaining: Math.max(0, maxFarmers - bookedFarmers),
        remainingQtl: Math.max(0, round2(s.capacityQtl - s.bookedQtl)),
        effectiveStatus:
          centre.status !== 'active'
            ? 'closed'
            : expired
              ? 'expired'
              : qtyFull || farmersFull || s.status === 'full'
                ? 'full'
                : s.status,
      };
    })
    .sort(
      (a, b) =>
        a.slotDate.localeCompare(b.slotDate) ||
        parseSlotStartMinutes(a.timeWindow) - parseSlotStartMinutes(b.timeWindow)
    );

  res.json({ slots: enriched, slotConfig: config, centreStatus: centre.status });
});

// Prices
app.get('/api/prices', requireAuth, async (req: Request, res: Response) => {
  const cropSlug = typeof req.query.crop === 'string' ? req.query.crop : '';
  const district = typeof req.query.district === 'string' ? req.query.district : '';

  const [priceRows, cropRows] = await Promise.all([
    db.select().from(marketPrices).orderBy(desc(marketPrices.recordedDate), asc(marketPrices.cropSlug)),
    db.select().from(crops),
  ]);
  const cropNameMap = new Map(cropRows.map((c) => [c.slug, c.nameEn]));

  let rows = priceRows.map((p) => ({
    ...p,
    cropNameEn: cropNameMap.get(p.cropSlug) || p.cropSlug,
  }));
  if (cropSlug) rows = rows.filter((r) => r.cropSlug === cropSlug);
  if (district) rows = rows.filter((r) => r.district.toLowerCase() === district.toLowerCase());

  res.json({ prices: rows });
});

// Smart Selling Recommendations
const recSchema = z.object({
  cropSlug: z.string().min(1),
  quantity: z.number().positive().max(100000),
  unit: z.enum(['gram', 'kg', 'quintal', 'tonne']),
  lat: z.number().min(-90).max(90).optional(),
  lng: z.number().min(-180).max(180).optional(),
});

app.post('/api/recommendations', requireAuth, async (req: Request, res: Response) => {
  const parsed = recSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid recommendation input' });
    return;
  }
  const { cropSlug, quantity, unit, lat = 16.99, lng = 81.78 } = parsed.data;
  const [cropRow] = await db.select().from(crops).where(eq(crops.slug, cropSlug)).limit(1);
  if (!cropRow) {
    res.status(404).json({ error: 'Crop not found' });
    return;
  }

  const [allCentres, allMappings] = await Promise.all([
    db.select().from(centres),
    db.select().from(centreCrops).where(eq(centreCrops.verified, true)),
  ]);

  const mapByCentre = new Map<number, typeof allMappings>();
  for (const m of allMappings) {
    const arr = mapByCentre.get(m.centreId) || [];
    arr.push(m);
    mapByCentre.set(m.centreId, arr);
  }

  const candidates = allCentres.map((c) => {
    const accepted = mapByCentre.get(c.id) || [];
    const thisCrop = accepted.find((a) => a.cropSlug === cropSlug);
    return {
      id: c.id,
      name: c.name,
      type: c.type,
      channelKind: c.channelKind,
      status: c.status,
      district: c.district,
      village: c.village,
      pincode: c.pincode,
      lat: c.lat,
      lng: c.lng,
      phone: c.phone,
      openingHours: c.openingHours,
      availableCapacityQtl: c.availableCapacityQtl,
      dailyCapacityQtl: c.dailyCapacityQtl,
      minQtyKg: c.minQtyKg,
      acceptedCropSlugs: accepted.map((a) => a.cropSlug),
      cropPricePerQtl: thisCrop?.pricePerQtl ?? null,
      cropPricePerKg: thisCrop?.pricePerKg ?? null,
      cropPriceType: thisCrop?.priceType || 'indicative',
      cropSourceLabel: thisCrop?.sourceLabel || 'DEMO DATA',
      cropMinQtyKg: thisCrop?.minQtyKg ?? 0,
    };
  });

  const quantityKg = convertWeight(quantity, unit as WeightUnit, 'kg');
  const result = buildRecommendations(
    {
      slug: cropRow.slug,
      nameEn: cropRow.nameEn,
      procurementType: cropRow.procurementType,
      sellingChannels: cropRow.sellingChannels,
    },
    candidates,
    quantityKg,
    lat,
    lng
  );

  // Best-effort analytics log
  db.insert(analyticsEvents)
    .values({
      eventType: 'recommendation_run',
      entitySlug: cropSlug,
      district: req.authUser?.district || 'East Godavari',
      userId: req.authUser?.id ?? null,
    })
    .catch(() => {});

  res.json({
    crop: cropRow,
    ...result,
  });
});

// Analytics event tracking (lightweight)
const eventSchema = z.object({
  eventType: z.enum(['crop_view', 'centre_view', 'price_check', 'recommendation_run']),
  entitySlug: z.string().max(80).default(''),
  district: z.string().max(80).default(''),
});

app.post('/api/events', requireAuth, async (req: Request, res: Response) => {
  const parsed = eventSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid event payload' });
    return;
  }
  await db.insert(analyticsEvents).values({
    eventType: parsed.data.eventType,
    entitySlug: parsed.data.entitySlug,
    district: parsed.data.district || req.authUser?.district || 'East Godavari',
    userId: req.authUser?.id ?? null,
  });
  res.status(201).json({ ok: true });
});

// Bookings
async function executeAtomicBooking(params: {
  userId: number;
  userMobile: string;
  userLang?: string | null;
  centreId: number;
  slotId: number;
  cropSlug: string;
  quantityInput: number;
  unitInput: WeightUnit;
  optInEarlier: boolean;
  notes: string;
}) {
  const quantityKg = round2(convertWeight(params.quantityInput, params.unitInput, 'kg'));
  const quantityQtl = round2(convertWeight(params.quantityInput, params.unitInput, 'quintal'));
  if (quantityQtl <= 0 || quantityKg <= 0) throw new Error('INVALID_QTY');

  return db.transaction(async (tx) => {
    const [centre] = await tx.select().from(centres).where(eq(centres.id, params.centreId)).limit(1);
    if (!centre) throw new Error('CENTRE_NOT_FOUND');
    if (centre.status !== 'active') throw new Error('CENTRE_CLOSED');

    const [accepted] = await tx
      .select()
      .from(centreCrops)
      .where(
        and(
          eq(centreCrops.centreId, params.centreId),
          eq(centreCrops.cropSlug, params.cropSlug),
          eq(centreCrops.verified, true)
        )
      )
      .limit(1);
    if (!accepted) throw new Error('CROP_NOT_ACCEPTED');
    if (accepted.acceptanceStatus && accepted.acceptanceStatus !== 'active') {
      throw new Error('CROP_PAUSED');
    }

    const [slotConfig] = await tx
      .select()
      .from(centreSlotConfigs)
      .where(eq(centreSlotConfigs.centreId, params.centreId))
      .limit(1);

    const [slot] = await tx
      .select()
      .from(slots)
      .where(and(eq(slots.id, params.slotId), eq(slots.centreId, params.centreId)))
      .limit(1);
    if (!slot || slot.status !== 'open') throw new Error('SLOT_UNAVAILABLE');
    if (
      slotConfig &&
      isDateClosed(slot.slotDate, slotConfig.holidays || [], slotConfig.nonWorkingDays || [])
    ) {
      throw new Error('CENTRE_HOLIDAY');
    }
    if (isSlotExpired(slot.slotDate, slot.timeWindow)) {
      throw new Error('SLOT_EXPIRED');
    }

    const maxFarmers = slot.maxFarmers > 0 ? slot.maxFarmers : slotConfig?.maxFarmersPerSlot || 20;
    const bookedFarmers = slot.bookedFarmers || 0;
    if (bookedFarmers >= maxFarmers) {
      throw new Error('SLOT_FARMERS_FULL');
    }

    const capMetrics = computeCropCapacityMetrics({
      maxDailyCapacityKg: accepted.maxDailyCapacityKg > 0 ? accepted.maxDailyCapacityKg : 10000,
      expectedDailyTargetKg: accepted.expectedDailyTargetKg > 0 ? accepted.expectedDailyTargetKg : 8000,
      alreadyBookedKg: accepted.alreadyBookedKg || 0,
      actualReceivedKg: accepted.actualReceivedKg || 0,
      acceptanceStatus: accepted.acceptanceStatus || 'active',
    });

    const slotRemainingKg = Math.max(0, round2((slot.capacityQtl - slot.bookedQtl) * 100));
    const qtyValidation = validateFarmerBookingQty({
      quantityKg,
      minFarmerQtyKg: accepted.minQtyKg || 0,
      maxFarmerQtyKg: accepted.maxFarmerQtyKg || 0,
      remainingBookableKg: capMetrics.remainingBookableKg,
      remainingSlotKg: slotRemainingKg,
    });
    if (!qtyValidation.ok) {
      if (qtyValidation.code === 'BELOW_MIN') throw new Error(`BELOW_MIN_QTY:${accepted.minQtyKg}`);
      if (qtyValidation.code === 'ABOVE_MAX_FARMER') throw new Error(`EXCEEDS_MAX_FARMER_QTY:${accepted.maxFarmerQtyKg}`);
      if (qtyValidation.code === 'OVER_DAILY_CAPACITY') throw new Error(`EXCEEDS_DAILY_CAPACITY:${capMetrics.remainingBookableKg}`);
      if (qtyValidation.code === 'OVER_SLOT_CAPACITY') throw new Error('OVER_CAPACITY');
      throw new Error('INVALID_QTY');
    }

    // Check duplicate booking for same user, slot, and crop
    const duplicate = await tx
      .select()
      .from(bookings)
      .where(
        and(
          eq(bookings.userId, params.userId),
          eq(bookings.slotId, params.slotId),
          eq(bookings.cropSlug, params.cropSlug),
          eq(bookings.status, 'confirmed')
        )
      )
      .limit(1);
    if (duplicate.length > 0) throw new Error('DUPLICATE_BOOKING');

    // Prevent overlapping confirmed bookings on the same date & time for the same farmer
    const myConfirmed = await tx
      .select()
      .from(bookings)
      .where(and(eq(bookings.userId, params.userId), eq(bookings.status, 'confirmed')));
    if (myConfirmed.length > 0) {
      const allSlots = await tx.select().from(slots);
      const slotMap = new Map(allSlots.map((s) => [s.id, s]));
      for (const existingBooking of myConfirmed) {
        const es = slotMap.get(existingBooking.slotId);
        if (es && es.slotDate === slot.slotDate && doSlotsOverlap(es.timeWindow, slot.timeWindow)) {
          throw new Error('OVERLAPPING_BOOKING');
        }
      }
    }

    const [cropRow] = await tx.select().from(crops).where(eq(crops.slug, params.cropSlug)).limit(1);
    const cropLabel = localizedCropName(cropRow, params.cropSlug, params.userLang);
    const unitLabel = formatUnitLocalized(params.unitInput, params.userLang);
    const centreDisplayName = params.userLang === 'te' ? centre.nameTe || centre.name : centre.name;

    const bookingCode = `FG-${Date.now().toString().slice(-6)}-${Math.floor(100 + Math.random() * 900)}`;
    const verificationToken = generateVerificationToken();
    const nowTs = new Date();

    const newBookedQtl = round2(slot.bookedQtl + quantityQtl);
    const newBookedFarmers = bookedFarmers + 1;
    await tx
      .update(slots)
      .set({
        bookedQtl: newBookedQtl,
        bookedFarmers: newBookedFarmers,
        status: newBookedQtl >= slot.capacityQtl || newBookedFarmers >= maxFarmers ? 'full' : 'open',
      })
      .where(eq(slots.id, params.slotId));

    const newAlreadyBookedKg = round2((accepted.alreadyBookedKg || 0) + quantityKg);
    const nextMetrics = computeCropCapacityMetrics({
      maxDailyCapacityKg: accepted.maxDailyCapacityKg > 0 ? accepted.maxDailyCapacityKg : 10000,
      expectedDailyTargetKg: accepted.expectedDailyTargetKg > 0 ? accepted.expectedDailyTargetKg : 8000,
      alreadyBookedKg: newAlreadyBookedKg,
      actualReceivedKg: accepted.actualReceivedKg || 0,
      acceptanceStatus: accepted.acceptanceStatus || 'active',
    });
    await tx
      .update(centreCrops)
      .set({
        alreadyBookedKg: newAlreadyBookedKg,
        dailyOperationalStatus: nextMetrics.status,
        updatedAt: nowTs,
      })
      .where(eq(centreCrops.id, accepted.id));

    const [inserted] = await tx
      .insert(bookings)
      .values({
        bookingCode,
        userId: params.userId,
        centreId: params.centreId,
        slotId: params.slotId,
        cropSlug: params.cropSlug,
        quantityInput: params.quantityInput,
        unitInput: params.unitInput,
        quantityQtl,
        quantityKg,
        status: 'confirmed',
        optInEarlier: params.optInEarlier,
        notes: params.notes,
        verificationToken,
        ticketGeneratedAt: nowTs,
        inspectionStatus: 'pending_inspection',
        paymentStatus: 'unpaid',
        isDemoData: false,
      })
      .returning();

    await tx.insert(bookingStatusHistory).values({
      bookingId: inserted.id,
      bookingCode,
      stage: 'booked',
      note: `Booked ${quantityKg} kg (${quantityQtl} qtl) for ${slot.slotDate} (${slot.timeWindow}).`,
      actorUid: String(params.userId),
    });

    const sms = await sendDemoSms(tx, {
      userId: params.userId,
      mobile: params.userMobile,
      eventType: 'booking_confirmed',
      kind: 'booking',
      relatedBookingId: inserted.id,
      bookingCode,
      title: localizedText(params.userLang, {
        en: `Booking Confirmed: ${bookingCode}`,
        te: `బుకింగ్ నిర్ధారించబడింది: ${bookingCode}`,
        hi: `बुकिंग की पुष्टि हुई: ${bookingCode}`,
      }),
      message: localizedText(params.userLang, {
        en: `Your procurement slot for ${params.quantityInput} ${unitLabel} (${quantityKg} kg) of ${cropLabel} at ${centreDisplayName} on ${slot.slotDate} (${slot.timeWindow}) is confirmed. Show Ticket ID ${bookingCode} at the centre.`,
        te: `${centreDisplayName} వద్ద ${slot.slotDate} (${slot.timeWindow})న ${params.quantityInput} ${unitLabel} (${quantityKg} కిలోలు) ${cropLabel} సేకరణ స్లాట్ నిర్ధారించబడింది. కేంద్రంలో టికెట్ సంఖ్య ${bookingCode} చూపండి.`,
        hi: `${centreDisplayName} पर ${slot.slotDate} (${slot.timeWindow}) को ${params.quantityInput} ${unitLabel} (${quantityKg} किलो) ${cropLabel} का खरीद स्लॉट पक्का हो गया है। केंद्र पर टिकट आईडी ${bookingCode} दिखाएं।`,
      }),
    });

    return {
      inserted,
      centre,
      slot,
      cropLabel,
      smsNotice: getDemoSmsNoticeLocalized(params.userLang),
      recipientMobileMasked: sms.recipientMobileMasked,
    };
  });
}

app.get('/api/bookings', requireAuth, async (req: Request, res: Response) => {
  const [userBookings, allCentres, allSlots, allCrops, allPayments] = await Promise.all([
    db
      .select()
      .from(bookings)
      .where(eq(bookings.userId, req.authUser!.id))
      .orderBy(desc(bookings.createdAt)),
    db.select().from(centres),
    db.select().from(slots),
    db.select().from(crops),
    db.select().from(payments).where(eq(payments.userId, req.authUser!.id)),
  ]);

  const centreMap = new Map(allCentres.map((c) => [c.id, c]));
  const slotMap = new Map(allSlots.map((s) => [s.id, s]));
  const cropMap = new Map(allCrops.map((c) => [c.slug, c]));
  const paymentByBooking = new Map(allPayments.map((p) => [p.bookingId, p]));

  const rows = userBookings.map((b) => {
    const centre = centreMap.get(b.centreId);
    const slot = slotMap.get(b.slotId);
    const crop = cropMap.get(b.cropSlug);
    const pay = paymentByBooking.get(b.id);
    return {
      ...b,
      quantityKg: b.quantityKg || round2(b.quantityQtl * 100),
      centreName: centre?.name || `Centre #${b.centreId}`,
      centreNameTe: centre?.nameTe || '',
      centreType: centre?.type || '',
      centreAddress: centre?.address || '',
      slotDate: slot?.slotDate || '',
      timeWindow: slot?.timeWindow || '',
      cropName: crop?.nameEn || b.cropSlug,
      cropNameTe: crop?.nameTe || crop?.nameEn || b.cropSlug,
      cropNameHi: crop?.nameHi || crop?.nameEn || b.cropSlug,
      farmerMobileMasked: maskMobile(req.authUser?.mobile),
      inspectionStatus: b.inspectionStatus || 'pending_inspection',
      paymentStatus: b.paymentStatus || 'unpaid',
      paymentCode: pay?.paymentCode || null,
      approvedPricePerKg: pay?.approvedPricePerKg ?? null,
      totalAmount: pay?.totalAmount ?? null,
    };
  });

  res.json({ bookings: rows });
});

app.get('/api/bookings/:code/ticket', requireAuth, async (req: Request, res: Response) => {
  const rawCode = String(req.params.code || '').trim().toUpperCase();
  if (!rawCode) {
    res.status(400).json({ error: 'Booking code is required.' });
    return;
  }
  const [row] = await db
    .select()
    .from(bookings)
    .where(eq(bookings.bookingCode, rawCode))
    .limit(1);
  if (!row) {
    res.status(404).json({ error: 'Booking ticket not found.' });
    return;
  }
  const isOwner = row.userId === req.authUser!.id;
  const isPlatform = req.authUser!.role === 'platform_admin';
  const isCentreMgr =
    req.authUser!.role === 'centre_admin' && req.authUser!.managedCentreId === row.centreId;
  if (!isOwner && !isPlatform && !isCentreMgr) {
    res.status(403).json({ error: 'Not authorized to view this ticket.' });
    return;
  }
  const ticket = await buildBookingTicketPayload(row);
  res.json({ ticket });
});

const createBookingSchema = z.object({
  centreId: z.number().int().positive(),
  slotId: z.number().int().positive(),
  cropSlug: z.string().min(1),
  quantityInput: z.number().positive().max(100000),
  unitInput: z.enum(['gram', 'kg', 'quintal', 'tonne']),
  optInEarlier: z.boolean().default(true),
  notes: z.string().max(400).default(''),
});

app.post('/api/bookings', requireAuth, async (req: Request, res: Response) => {
  const parsed = createBookingSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid booking data', details: parsed.error.flatten() });
    return;
  }
  const lang = req.authUser?.preferredLanguage || 'en';
  try {
    const result = await executeAtomicBooking({
      userId: req.authUser!.id,
      userMobile: req.authUser!.mobile,
      userLang: lang,
      centreId: parsed.data.centreId,
      slotId: parsed.data.slotId,
      cropSlug: parsed.data.cropSlug,
      quantityInput: parsed.data.quantityInput,
      unitInput: parsed.data.unitInput as WeightUnit,
      optInEarlier: parsed.data.optInEarlier,
      notes: parsed.data.notes,
    });
    const ticket = await buildBookingTicketPayload(result.inserted);
    res.status(201).json({
      booking: result.inserted,
      ticket,
      smsNotice: result.smsNotice,
      recipientMobileMasked: result.recipientMobileMasked,
    });
  } catch (err: unknown) {
    const raw = err instanceof Error ? err.message : '';
    const [code, param] = raw.split(':');
    const map: Record<string, [number, { en: string; te: string; hi: string }]> = {
      INVALID_QTY: [400, { en: 'Quantity must be greater than zero.', te: 'పరిమాణం సున్నా కంటే ఎక్కువ ఉండాలి.', hi: 'मात्रा शून्य से अधिक होनी चाहिए।' }],
      CENTRE_NOT_FOUND: [404, { en: 'Centre not found.', te: 'సేకరణ కేంద్రం కనుగొనబడలేదు.', hi: 'खरीद केंद्र नहीं मिला।' }],
      CENTRE_CLOSED: [400, { en: 'This procurement centre is currently closed.', te: 'ఈ సేకరణ కేంద్రం ప్రస్తుతం మూసి ఉంది.', hi: 'यह खरीद केंद्र अभी बंद है।' }],
      CENTRE_HOLIDAY: [400, { en: 'Centre is closed on the selected holiday or non-working day.', te: 'ఎంచుకున్న తేదీ సెలవు దినం కావడంతో కేంద్రం మూసి ఉంది.', hi: 'चुनी गई तारीख पर अवकाश होने से केंद्र बंद है।' }],
      CROP_NOT_ACCEPTED: [400, { en: 'Selected centre does not accept this crop.', te: 'ఎంచుకున్న కేంద్రం ఈ పంటను స్వీకరించదు.', hi: 'चुना गया केंद्र यह फसल स्वीकार नहीं करता।' }],
      CROP_PAUSED: [400, { en: 'Acceptance of this crop is paused at the selected centre.', te: 'ఈ కేంద్రంలో ఈ పంట సేకరణ తాత్కాలికంగా నిలిపివేయబడింది.', hi: 'इस केंद्र पर इस फसल की खरीद अभी रुकी हुई है।' }],
      SLOT_UNAVAILABLE: [400, { en: 'Selected slot is no longer open.', te: 'ఎంచుకున్న స్లాట్ అందుబాటులో లేదు.', hi: 'चुना गया स्लॉट अब उपलब्ध नहीं है।' }],
      SLOT_EXPIRED: [400, { en: 'Selected time slot has already passed. Please choose an upcoming slot.', te: 'ఎంచుకున్న సమయం ముగిసింది. దయచేసి రాబోయే స్లాట్ ఎంచుకోండి.', hi: 'चुना गया समय बीत चुका है। कृपया आने वाला स्लॉट चुनें।' }],
      SLOT_FARMERS_FULL: [409, { en: 'Maximum farmer limit reached for this time slot.', te: 'ఈ స్లాట్‌లో రైతుల గరిష్ట పరిమితి పూర్తయింది.', hi: 'इस स्लॉट में किसानों की अधिकतम सीमा पूरी हो चुकी है।' }],
      OVER_CAPACITY: [409, { en: 'Slot capacity exceeded. Choose another slot or smaller load.', te: 'స్లాట్ సామర్థ్యం మించిపోయింది. మరో స్లాట్ లేదా తక్కువ పరిమాణం ఎంచుకోండి.', hi: 'स्लॉट क्षमता पार हो गई। दूसरा स्लॉट या कम मात्रा चुनें।' }],
      BELOW_MIN_QTY: [400, { en: `Minimum quantity required is ${param} kg.`, te: `కనీస పరిమాణం ${param} కిలోలు ఉండాలి.`, hi: `न्यूनतम मात्रा ${param} किलो होनी चाहिए।` }],
      EXCEEDS_MAX_FARMER_QTY: [400, { en: `Maximum allowed per farmer is ${param} kg.`, te: `ఒక్కో రైతుకు గరిష్ట పరిమితి ${param} కిలోలు.`, hi: `प्रति किसान अधिकतम सीमा ${param} किलो है।` }],
      EXCEEDS_DAILY_CAPACITY: [409, { en: `Only ${param} kg of daily crop intake capacity remains.`, te: `ఈ పంట రోజువారీ సామర్థ్యంలో కేవలం ${param} కిలోలు మాత్రమే మిగిలి ఉంది.`, hi: `इस फसल की दैनिक क्षमता में केवल ${param} किलो शेष है।` }],
      DUPLICATE_BOOKING: [409, { en: 'You already have a confirmed booking for this crop in this slot.', te: 'ఈ స్లాట్‌లో ఈ పంట కోసం మీకు ఇప్పటికే బుకింగ్ ఉంది.', hi: 'इस स्लॉट में इस फसल के लिए आपकी बुकिंग पहले से है।' }],
      OVERLAPPING_BOOKING: [409, { en: 'You already have another booking at an overlapping date and time.', te: 'ఇదే తేదీ మరియు సమయంలో మీకు మరో బుకింగ్ ఇప్పటికే ఉంది.', hi: 'इसी तारीख और समय पर आपकी एक अन्य बुकिंग पहले से मौजूद है।' }],
    };
    const entry = map[code];
    if (entry) {
      res.status(entry[0]).json({ error: localizedText(lang, entry[1]) });
    } else {
      res.status(500).json({ error: localizedText(lang, { en: 'Could not complete booking.', te: 'బుకింగ్ పూర్తి కాలేదు.', hi: 'बुकिंग पूरी नहीं हो सकी।' }) });
    }
  }
});

app.post('/api/bookings/:id/cancel', requireAuth, async (req: Request, res: Response) => {
  const bookingId = Number(req.params.id);
  if (!Number.isInteger(bookingId) || bookingId <= 0) {
    res.status(400).json({ error: 'Invalid booking ID' });
    return;
  }

  try {
    const result = await db.transaction(async (tx) => {
      const [existing] = await tx.select().from(bookings).where(eq(bookings.id, bookingId)).limit(1);
      if (!existing) throw new Error('NOT_FOUND');
      if (existing.userId !== req.authUser!.id && req.authUser!.role !== 'platform_admin') {
        throw new Error('FORBIDDEN');
      }
      if (existing.status === 'cancelled') throw new Error('ALREADY_CANCELLED');
      if (existing.status === 'completed' || existing.inspectionStatus === 'accepted' || existing.paymentStatus === 'paid') {
        throw new Error('ALREADY_PROCESSED');
      }

      const [updated] = await tx
        .update(bookings)
        .set({ status: 'cancelled', updatedAt: new Date() })
        .where(eq(bookings.id, bookingId))
        .returning();

      const qtyKg = existing.quantityKg || round2(existing.quantityQtl * 100);
      const [slotRow] = await tx.select().from(slots).where(eq(slots.id, existing.slotId)).limit(1);
      if (slotRow) {
        const nextQtl = Math.max(0, round2(slotRow.bookedQtl - existing.quantityQtl));
        const nextFarmers = Math.max(0, (slotRow.bookedFarmers || 0) - 1);
        await tx
          .update(slots)
          .set({ bookedQtl: nextQtl, bookedFarmers: nextFarmers, status: 'open' })
          .where(eq(slots.id, existing.slotId));
      }

      // Release reserved daily crop intake capacity
      const [cc] = await tx
        .select()
        .from(centreCrops)
        .where(and(eq(centreCrops.centreId, existing.centreId), eq(centreCrops.cropSlug, existing.cropSlug)))
        .limit(1);
      if (cc) {
        const nextBookedKg = Math.max(0, round2((cc.alreadyBookedKg || 0) - qtyKg));
        const m = computeCropCapacityMetrics({
          maxDailyCapacityKg: cc.maxDailyCapacityKg > 0 ? cc.maxDailyCapacityKg : 10000,
          expectedDailyTargetKg: cc.expectedDailyTargetKg > 0 ? cc.expectedDailyTargetKg : 8000,
          alreadyBookedKg: nextBookedKg,
          actualReceivedKg: cc.actualReceivedKg || 0,
          acceptanceStatus: cc.acceptanceStatus || 'active',
        });
        await tx
          .update(centreCrops)
          .set({ alreadyBookedKg: nextBookedKg, dailyOperationalStatus: m.status, updatedAt: new Date() })
          .where(eq(centreCrops.id, cc.id));
      }

      await tx.insert(bookingStatusHistory).values({
        bookingId: existing.id,
        bookingCode: existing.bookingCode,
        stage: 'cancelled',
        note: `Booking cancelled; ${qtyKg} kg released back to daily capacity.`,
        actorUid: req.authUser!.uid,
      });

      const [owner] = await tx.select().from(users).where(eq(users.id, existing.userId)).limit(1);
      const ownerLang = owner?.preferredLanguage || req.authUser?.preferredLanguage || 'en';
      await sendDemoSms(tx, {
        userId: existing.userId,
        mobile: owner?.mobile || req.authUser?.mobile || '',
        eventType: 'booking_cancelled',
        kind: 'booking',
        relatedBookingId: existing.id,
        bookingCode: existing.bookingCode,
        title: localizedText(ownerLang, {
          en: `Booking Cancelled: ${existing.bookingCode}`,
          te: `బుకింగ్ రద్దు చేయబడింది: ${existing.bookingCode}`,
          hi: `बुकिंग रद्द की गई: ${existing.bookingCode}`,
        }),
        message: localizedText(ownerLang, {
          en: `Your delivery slot for booking ${existing.bookingCode} has been cancelled and capacity was released back to the centre.`,
          te: `బుకింగ్ ${existing.bookingCode} కోసం మీ డెలివరీ స్లాట్ రద్దు చేయబడింది మరియు సామర్థ్యం కేంద్రానికి తిరిగి చేర్చబడింది.`,
          hi: `बुकिंग ${existing.bookingCode} का आपका डिलीवरी स्लॉट रद्द कर दिया गया है और क्षमता केंद्र को वापस दे दी गई है।`,
        }),
      });

      // Notify next opted-in farmer with a later booking — NEVER auto-reassign!
      const [freedSlot] = await tx.select().from(slots).where(eq(slots.id, existing.slotId)).limit(1);
      if (freedSlot) {
        const laterCandidates = await tx
          .select()
          .from(bookings)
          .where(
            and(
              eq(bookings.centreId, existing.centreId),
              eq(bookings.status, 'confirmed'),
              eq(bookings.optInEarlier, true),
              sql`${bookings.id} != ${existing.id}`
            )
          )
          .limit(3);

        for (const cand of laterCandidates) {
          if (cand.quantityQtl <= freedSlot.capacityQtl - freedSlot.bookedQtl) {
            await tx
              .update(bookings)
              .set({
                proposedSlotId: freedSlot.id,
                proposedNote: `Earlier slot open on ${freedSlot.slotDate} (${freedSlot.timeWindow}).`,
                updatedAt: new Date(),
              })
              .where(eq(bookings.id, cand.id));

            const [candUser] = await tx.select().from(users).where(eq(users.id, cand.userId)).limit(1);
            const cLang = candUser?.preferredLanguage || 'en';
            await sendDemoSms(tx, {
              userId: cand.userId,
              mobile: candUser?.mobile || '',
              eventType: 'earlier_slot_offer',
              kind: 'earlier_slot_offer',
              relatedBookingId: cand.id,
              proposedSlotId: freedSlot.id,
              actionStatus: 'pending',
              bookingCode: cand.bookingCode,
              title: localizedText(cLang, {
                en: `Earlier Slot Available (${cand.bookingCode})`,
                te: `ముందు స్లాట్ అందుబాటులో ఉంది (${cand.bookingCode})`,
                hi: `पहले का स्लॉट उपलब्ध है (${cand.bookingCode})`,
              }),
              message: localizedText(cLang, {
                en: `An earlier slot on ${freedSlot.slotDate} (${freedSlot.timeWindow}) opened up. Open Alerts or Slot Booking to approve or keep your current time.`,
                te: `${freedSlot.slotDate} (${freedSlot.timeWindow})న ముందు స్లాట్ ఖాళీ అయింది. అంగీకరించడానికి లేదా పాత సమయాన్ని ఉంచుకోవడానికి హెచ్చరికలు తెరవండి.`,
                hi: `${freedSlot.slotDate} (${freedSlot.timeWindow}) को पहले का स्लॉट खाली हुआ है। स्वीकार करने या वर्तमान समय रखने के लिए सूचनाएं खोलें।`,
              }),
            });
            break;
          }
        }
      }

      return { updated, smsNotice: getDemoSmsNoticeLocalized(ownerLang) };
    });

    res.json({ booking: result.updated, smsNotice: result.smsNotice });
  } catch (err: unknown) {
    const code = err instanceof Error ? err.message : '';
    if (code === 'NOT_FOUND') res.status(404).json({ error: 'Booking not found.' });
    else if (code === 'FORBIDDEN') res.status(403).json({ error: 'Not allowed to cancel this booking.' });
    else if (code === 'ALREADY_CANCELLED') res.status(409).json({ error: 'Booking already cancelled.' });
    else if (code === 'ALREADY_PROCESSED') res.status(409).json({ error: 'Accepted or paid bookings cannot be cancelled.' });
    else res.status(500).json({ error: 'Cancellation failed.' });
  }
});

app.post('/api/bookings/:id/reschedule', requireAuth, async (req: Request, res: Response) => {
  const bookingId = Number(req.params.id);
  const newSlotId = Number(req.body?.newSlotId);
  if (!Number.isInteger(bookingId) || !Number.isInteger(newSlotId) || newSlotId <= 0) {
    res.status(400).json({ error: 'Valid booking ID and new slot ID required.' });
    return;
  }

  try {
    const result = await db.transaction(async (tx) => {
      const [existing] = await tx.select().from(bookings).where(eq(bookings.id, bookingId)).limit(1);
      if (!existing) throw new Error('NOT_FOUND');
      if (existing.userId !== req.authUser!.id && req.authUser!.role !== 'platform_admin') {
        throw new Error('FORBIDDEN');
      }
      if (existing.status !== 'confirmed') throw new Error('NOT_CONFIRMED');

      const [targetSlot] = await tx
        .select()
        .from(slots)
        .where(and(eq(slots.id, newSlotId), eq(slots.centreId, existing.centreId)))
        .limit(1);
      if (!targetSlot || targetSlot.status !== 'open') throw new Error('SLOT_UNAVAILABLE');
      if (isSlotExpired(targetSlot.slotDate, targetSlot.timeWindow)) throw new Error('SLOT_EXPIRED');
      if (targetSlot.capacityQtl - targetSlot.bookedQtl < existing.quantityQtl) {
        throw new Error('OVER_CAPACITY');
      }
      const targetMaxFarmers = targetSlot.maxFarmers > 0 ? targetSlot.maxFarmers : 20;
      if ((targetSlot.bookedFarmers || 0) >= targetMaxFarmers) {
        throw new Error('OVER_CAPACITY');
      }

      const [oldSlot] = await tx.select().from(slots).where(eq(slots.id, existing.slotId)).limit(1);
      if (oldSlot) {
        await tx
          .update(slots)
          .set({
            bookedQtl: Math.max(0, round2(oldSlot.bookedQtl - existing.quantityQtl)),
            bookedFarmers: Math.max(0, (oldSlot.bookedFarmers || 0) - 1),
            status: 'open',
          })
          .where(eq(slots.id, existing.slotId));
      }

      const nextTargetQtl = round2(targetSlot.bookedQtl + existing.quantityQtl);
      const nextTargetFarmers = (targetSlot.bookedFarmers || 0) + 1;
      await tx
        .update(slots)
        .set({
          bookedQtl: nextTargetQtl,
          bookedFarmers: nextTargetFarmers,
          status: nextTargetQtl >= targetSlot.capacityQtl || nextTargetFarmers >= targetMaxFarmers ? 'full' : 'open',
        })
        .where(eq(slots.id, newSlotId));

      const [row] = await tx
        .update(bookings)
        .set({
          slotId: newSlotId,
          proposedSlotId: null,
          proposedNote: '',
          updatedAt: new Date(),
        })
        .where(eq(bookings.id, bookingId))
        .returning();

      await tx.insert(bookingStatusHistory).values({
        bookingId,
        bookingCode: existing.bookingCode,
        stage: 'rescheduled',
        note: `Rescheduled to ${targetSlot.slotDate} (${targetSlot.timeWindow}).`,
        actorUid: req.authUser!.uid,
      });

      const [owner] = await tx.select().from(users).where(eq(users.id, existing.userId)).limit(1);
      const ownerLang = owner?.preferredLanguage || req.authUser?.preferredLanguage || 'en';
      await sendDemoSms(tx, {
        userId: existing.userId,
        mobile: owner?.mobile || req.authUser?.mobile || '',
        eventType: 'booking_rescheduled',
        kind: 'booking',
        relatedBookingId: bookingId,
        bookingCode: existing.bookingCode,
        title: localizedText(ownerLang, {
          en: `Booking Rescheduled: ${existing.bookingCode}`,
          te: `బుకింగ్ సమయం మార్చబడింది: ${existing.bookingCode}`,
          hi: `बुकिंग का समय बदला गया: ${existing.bookingCode}`,
        }),
        message: localizedText(ownerLang, {
          en: `Your slot for booking ${existing.bookingCode} has been updated to ${targetSlot.slotDate} (${targetSlot.timeWindow}).`,
          te: `బుకింగ్ ${existing.bookingCode} కోసం మీ స్లాట్ ${targetSlot.slotDate} (${targetSlot.timeWindow})కు మార్చబడింది.`,
          hi: `बुकिंग ${existing.bookingCode} का आपका स्लॉट ${targetSlot.slotDate} (${targetSlot.timeWindow}) पर अपडेट किया गया है।`,
        }),
      });

      return { row, smsNotice: getDemoSmsNoticeLocalized(ownerLang) };
    });

    res.json({ booking: result.row, smsNotice: result.smsNotice });
  } catch (err: unknown) {
    const code = err instanceof Error ? err.message : '';
    const map: Record<string, [number, string]> = {
      NOT_FOUND: [404, 'Booking not found.'],
      FORBIDDEN: [403, 'Forbidden.'],
      NOT_CONFIRMED: [400, 'Only confirmed bookings can be rescheduled.'],
      SLOT_UNAVAILABLE: [400, 'Target slot is not available.'],
      SLOT_EXPIRED: [400, 'Target slot has already passed.'],
      OVER_CAPACITY: [409, 'Not enough capacity in target slot.'],
    };
    const [status, msg] = map[code] || [500, 'Reschedule failed.'];
    res.status(status).json({ error: msg });
  }
});

// Respond to earlier-slot opt-in offer (explicit farmer approval!)
app.post('/api/bookings/:id/respond-offer', requireAuth, async (req: Request, res: Response) => {
  const bookingId = Number(req.params.id);
  const accept = Boolean(req.body?.accept);
  if (!Number.isInteger(bookingId) || bookingId <= 0) {
    res.status(400).json({ error: 'Invalid booking ID.' });
    return;
  }

  const [existing] = await db.select().from(bookings).where(eq(bookings.id, bookingId)).limit(1);
  if (!existing || existing.userId !== req.authUser!.id) {
    res.status(404).json({ error: 'Booking not found.' });
    return;
  }
  const ownerLang = req.authUser?.preferredLanguage || 'en';

  if (!accept || !existing.proposedSlotId) {
    await db
      .update(bookings)
      .set({ proposedSlotId: null, proposedNote: '', updatedAt: new Date() })
      .where(eq(bookings.id, bookingId));
    await db
      .update(notifications)
      .set({ actionStatus: 'declined', isRead: true })
      .where(and(eq(notifications.relatedBookingId, bookingId), eq(notifications.kind, 'earlier_slot_offer')));
    await sendDemoSms(db, {
      userId: existing.userId,
      mobile: req.authUser!.mobile,
      eventType: 'earlier_slot_declined',
      kind: 'booking',
      relatedBookingId: bookingId,
      bookingCode: existing.bookingCode,
      title: localizedText(ownerLang, {
        en: `Original Slot Kept: ${existing.bookingCode}`,
        te: `పాత స్లాట్ అలాగే ఉంచబడింది: ${existing.bookingCode}`,
        hi: `मूल स्लॉट बनाए रखा गया: ${existing.bookingCode}`,
      }),
      message: localizedText(ownerLang, {
        en: `You chose to keep your original delivery time for booking ${existing.bookingCode}.`,
        te: `బుకింగ్ ${existing.bookingCode} కోసం మీరు పాత డెలివరీ సమయాన్ని ఉంచుకోవాలని ఎంచుకున్నారు.`,
        hi: `आपने बुकिंग ${existing.bookingCode} के लिए अपना मूल डिलीवरी समय बनाए रखना चुना।`,
      }),
    });
    res.json({ status: 'declined', smsNotice: getDemoSmsNoticeLocalized(ownerLang) });
    return;
  }

  try {
    const smsNotice = await db.transaction(async (tx) => {
      const targetId = existing.proposedSlotId!;
      const [targetSlot] = await tx.select().from(slots).where(eq(slots.id, targetId)).limit(1);
      if (
        !targetSlot ||
        isSlotExpired(targetSlot.slotDate, targetSlot.timeWindow) ||
        targetSlot.capacityQtl - targetSlot.bookedQtl < existing.quantityQtl
      ) {
        throw new Error('SLOT_TAKEN');
      }
      const [oldSlot] = await tx.select().from(slots).where(eq(slots.id, existing.slotId)).limit(1);
      if (oldSlot) {
        await tx
          .update(slots)
          .set({
            bookedQtl: Math.max(0, round2(oldSlot.bookedQtl - existing.quantityQtl)),
            bookedFarmers: Math.max(0, (oldSlot.bookedFarmers || 0) - 1),
            status: 'open',
          })
          .where(eq(slots.id, existing.slotId));
      }
      const nextQtl = round2(targetSlot.bookedQtl + existing.quantityQtl);
      const nextFarmers = (targetSlot.bookedFarmers || 0) + 1;
      const maxF = targetSlot.maxFarmers > 0 ? targetSlot.maxFarmers : 20;
      await tx
        .update(slots)
        .set({
          bookedQtl: nextQtl,
          bookedFarmers: nextFarmers,
          status: nextQtl >= targetSlot.capacityQtl || nextFarmers >= maxF ? 'full' : 'open',
        })
        .where(eq(slots.id, targetId));
      await tx
        .update(bookings)
        .set({ slotId: targetId, proposedSlotId: null, proposedNote: '', updatedAt: new Date() })
        .where(eq(bookings.id, bookingId));
      await tx
        .update(notifications)
        .set({ actionStatus: 'accepted', isRead: true })
        .where(and(eq(notifications.relatedBookingId, bookingId), eq(notifications.kind, 'earlier_slot_offer')));
      await tx.insert(bookingStatusHistory).values({
        bookingId,
        bookingCode: existing.bookingCode,
        stage: 'preponed',
        note: `Farmer accepted earlier slot ${targetSlot.slotDate} (${targetSlot.timeWindow}).`,
        actorUid: req.authUser!.uid,
      });
      await sendDemoSms(tx, {
        userId: existing.userId,
        mobile: req.authUser!.mobile,
        eventType: 'earlier_slot_accepted',
        kind: 'booking',
        relatedBookingId: bookingId,
        bookingCode: existing.bookingCode,
        title: localizedText(ownerLang, {
          en: `Moved to Earlier Slot: ${existing.bookingCode}`,
          te: `ముందు స్లాట్‌కు మార్చబడింది: ${existing.bookingCode}`,
          hi: `पहले के स्लॉट में स्थानांतरित: ${existing.bookingCode}`,
        }),
        message: localizedText(ownerLang, {
          en: `Your booking ${existing.bookingCode} has been preponed to ${targetSlot.slotDate} (${targetSlot.timeWindow}).`,
          te: `మీ బుకింగ్ ${existing.bookingCode} ${targetSlot.slotDate} (${targetSlot.timeWindow})కు మార్చబడింది.`,
          hi: `आपकी बुकिंग ${existing.bookingCode} को ${targetSlot.slotDate} (${targetSlot.timeWindow}) पर स्थानांतरित किया गया है।`,
        }),
      });
      return getDemoSmsNoticeLocalized(ownerLang);
    });
    res.json({ status: 'accepted', smsNotice });
  } catch {
    res.status(409).json({ error: 'Earlier slot is no longer available.' });
  }
});

// Farmer & Shared Payment Receipts
app.get('/api/payments', requireAuth, async (req: Request, res: Response) => {
  const user = req.authUser!;
  let rows: (typeof payments.$inferSelect)[] = [];
  if (user.role === 'platform_admin') {
    rows = await db.select().from(payments).orderBy(desc(payments.createdAt));
  } else if (user.role === 'centre_admin' && user.managedCentreId) {
    rows = await db
      .select()
      .from(payments)
      .where(eq(payments.centreId, user.managedCentreId))
      .orderBy(desc(payments.createdAt));
  } else {
    rows = await db
      .select()
      .from(payments)
      .where(eq(payments.userId, user.id))
      .orderBy(desc(payments.createdAt));
  }
  const receipts = await Promise.all(rows.map((r) => buildPaymentReceiptPayload(r)));
  res.json({ payments: receipts });
});

app.get('/api/payments/:paymentCode', requireAuth, async (req: Request, res: Response) => {
  const code = String(req.params.paymentCode || '').trim().toUpperCase();
  const [row] = await db.select().from(payments).where(eq(payments.paymentCode, code)).limit(1);
  if (!row) {
    res.status(404).json({ error: 'Payment receipt not found.' });
    return;
  }
  const user = req.authUser!;
  const allowed =
    row.userId === user.id ||
    user.role === 'platform_admin' ||
    (user.role === 'centre_admin' && user.managedCentreId === row.centreId);
  if (!allowed) {
    res.status(403).json({ error: 'Not authorized to view this payment receipt.' });
    return;
  }
  const receipt = await buildPaymentReceiptPayload(row);
  res.json({ receipt });
});

// Notifications, Demo SMS Alerts & Announcements
app.get('/api/notifications', requireAuth, async (req: Request, res: Response) => {
  const [anns, notifs] = await Promise.all([
    db.select().from(announcements).orderBy(desc(announcements.createdAt)).limit(20),
    db
      .select()
      .from(notifications)
      .where(or(eq(notifications.userId, req.authUser!.id), isNull(notifications.userId)))
      .orderBy(desc(notifications.createdAt))
      .limit(50),
  ]);
  const unreadCount = notifs.filter((n) => !n.isRead && n.userId === req.authUser!.id).length;
  const enriched = notifs.map((n) => ({
    ...n,
    recipientMobileMasked:
      n.recipientMobileMasked || (n.userId === req.authUser!.id ? maskMobile(req.authUser!.mobile) : 'All Farmers'),
    deliveryStatus: n.deliveryStatus || getSmsDeliveryStatus(HAS_SMS_PROVIDER),
    eventType: n.eventType || n.kind,
  }));
  res.json({
    notifications: enriched,
    smsHistory: enriched.filter((n) => n.userId === req.authUser!.id),
    unreadCount,
    announcements: anns,
    demoSmsMode: !HAS_SMS_PROVIDER,
    demoSmsNotice: buildDemoSmsNoticeText(!HAS_SMS_PROVIDER),
  });
});

app.post('/api/notifications/read-all', requireAuth, async (req: Request, res: Response) => {
  await db
    .update(notifications)
    .set({ isRead: true })
    .where(and(eq(notifications.userId, req.authUser!.id), eq(notifications.isRead, false)));
  res.json({ ok: true });
});

app.post('/api/notifications/:id/read', requireAuth, async (req: Request, res: Response) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: 'Invalid ID' });
    return;
  }
  await db
    .update(notifications)
    .set({ isRead: true })
    .where(and(eq(notifications.id, id), eq(notifications.userId, req.authUser!.id)));
  res.json({ ok: true });
});

// Admin / Portal Analytics Dashboard
app.get('/api/analytics', requireAuth, async (_req: Request, res: Response) => {
  let dbConnected = false;
  try {
    await pool.query('SELECT 1');
    dbConnected = true;
  } catch {
    dbConnected = false;
  }

  const [allUsers, allCentres, allCrops, allBookings, allNotifs, allEvents] = await Promise.all([
    db.select().from(users),
    db.select().from(centres),
    db.select().from(crops),
    db.select().from(bookings),
    db.select().from(notifications),
    db.select().from(analyticsEvents),
  ]);

  const statusCounts = new Map<string, number>();
  const demandMap = new Map<string, { count: number; totalQtl: number }>();
  const centreBookingMap = new Map<number, number>();
  for (const b of allBookings) {
    statusCounts.set(b.status, (statusCounts.get(b.status) || 0) + 1);
    const d = demandMap.get(b.cropSlug) || { count: 0, totalQtl: 0 };
    d.count += 1;
    d.totalQtl += b.quantityQtl;
    demandMap.set(b.cropSlug, d);
    centreBookingMap.set(b.centreId, (centreBookingMap.get(b.centreId) || 0) + 1);
  }

  const cropSelMap = new Map<string, number>();
  for (const ev of allEvents) {
    if (ev.entitySlug) {
      cropSelMap.set(ev.entitySlug, (cropSelMap.get(ev.entitySlug) || 0) + 1);
    }
  }

  const districtMap = new Map<string, number>();
  for (const c of allCentres) {
    districtMap.set(c.district, (districtMap.get(c.district) || 0) + 1);
  }

  const centreNameMap = new Map(allCentres.map((c) => [c.id, c.name]));

  res.json({
    isDemoLabelled: true,
    totals: {
      users: allUsers.length,
      centres: allCentres.length,
      procurementCentres: allCentres.filter((c) => c.channelKind === 'procurement').length,
      marketplaceBuyers: allCentres.filter((c) => c.channelKind === 'marketplace').length,
      crops: allCrops.length,
      bookings: allBookings.length,
      confirmedBookings: statusCounts.get('confirmed') || 0,
      cancelledBookings: statusCounts.get('cancelled') || 0,
      notifications: allNotifs.length,
    },
    bookingStatusBreakdown: Array.from(statusCounts.entries()).map(([status, count]) => ({ status, count })),
    cropDemand: Array.from(demandMap.entries()).map(([cropSlug, v]) => ({
      cropSlug,
      count: v.count,
      totalQtl: Math.round(v.totalQtl * 100) / 100,
    })),
    cropSelections: Array.from(cropSelMap.entries())
      .map(([slug, count]) => ({ slug, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 8),
    topCentres: Array.from(centreBookingMap.entries())
      .map(([centreId, count]) => ({
        centreId,
        name: centreNameMap.get(centreId) || `Centre ${centreId}`,
        count,
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 6),
    districtDistribution: Array.from(districtMap.entries()).map(([district, count]) => ({ district, count })),
    runtime: {
      nodeVersion: process.version,
      uptimeSeconds: Math.floor(process.uptime()),
      memoryRssMb: Math.round(process.memoryUsage().rss / (1024 * 1024)),
      smsConfigured: Boolean(process.env.SMS_PROVIDER_API_KEY),
      mapsKeyConfigured: Boolean(process.env.VITE_GOOGLE_MAPS_API_KEY),
      liveVoiceConfigured: Boolean(process.env.GEMINI_API_KEY),
      databaseConnected: dbConnected,
    },
  });
});

// Centre Admin Endpoints (ownership-scoped)
app.get('/api/admin/centre/:id/bookings', requireAuth, requireRole('centre_admin', 'platform_admin'), async (req: Request, res: Response) => {
  const centreId = Number(req.params.id);
  const [centre] = await db.select().from(centres).where(eq(centres.id, centreId)).limit(1);
  if (!centre) {
    res.status(404).json({ error: 'Centre not found.' });
    return;
  }
  if (!ensureCentreAccess(req.authUser!, centre.id, centre.ownerUid)) {
    res.status(403).json({ error: 'You do not manage this centre.' });
    return;
  }

  const [rows, allUsers, allSlots, allCrops, mappings, centrePayments, slotConfig] = await Promise.all([
    db.select().from(bookings).where(eq(bookings.centreId, centreId)).orderBy(desc(bookings.createdAt)),
    db.select().from(users),
    db.select().from(slots).where(eq(slots.centreId, centreId)),
    db.select().from(crops),
    db.select().from(centreCrops).where(eq(centreCrops.centreId, centreId)),
    db.select().from(payments).where(eq(payments.centreId, centreId)),
    getOrCreateSlotConfig(centre),
  ]);
  const userMap = new Map(allUsers.map((u) => [u.id, u]));
  const slotMap = new Map(allSlots.map((s) => [s.id, s]));
  const cropMap = new Map(allCrops.map((c) => [c.slug, c]));
  const paymentByBooking = new Map(centrePayments.map((p) => [p.bookingId, p]));

  const capacities = mappings.map((m) =>
    enrichCentreCropWithCapacity(m, centre.status, cropMap.get(m.cropSlug), allSlots)
  );

  const orderedSlots = [...allSlots].sort(
    (a, b) =>
      a.slotDate.localeCompare(b.slotDate) ||
      parseSlotStartMinutes(a.timeWindow) - parseSlotStartMinutes(b.timeWindow)
  );

  res.json({
    centre,
    capacities,
    slotConfig,
    bookings: rows.map((b) => {
      const crop = cropMap.get(b.cropSlug);
      const pay = paymentByBooking.get(b.id);
      return {
        ...b,
        quantityKg: b.quantityKg || round2(b.quantityQtl * 100),
        farmerName: userMap.get(b.userId)?.fullName || 'Farmer',
        farmerMobile: maskMobile(userMap.get(b.userId)?.mobile || ''),
        slotDate: slotMap.get(b.slotId)?.slotDate || '',
        timeWindow: slotMap.get(b.slotId)?.timeWindow || '',
        cropName: crop?.nameEn || b.cropSlug,
        cropNameTe: crop?.nameTe || crop?.nameEn || b.cropSlug,
        cropNameHi: crop?.nameHi || crop?.nameEn || b.cropSlug,
        inspectionStatus: b.inspectionStatus || 'pending_inspection',
        paymentStatus: b.paymentStatus || 'unpaid',
        paymentCode: pay?.paymentCode || null,
        approvedPricePerKg: pay?.approvedPricePerKg ?? null,
        totalAmount: pay?.totalAmount ?? null,
      };
    }),
    slots: orderedSlots,
  });
});

// Crop-wise daily intake capacity management
app.get('/api/admin/centre/:id/capacity', requireAuth, requireRole('centre_admin', 'platform_admin'), async (req: Request, res: Response) => {
  const centreId = Number(req.params.id);
  const [centre] = await db.select().from(centres).where(eq(centres.id, centreId)).limit(1);
  if (!centre) {
    res.status(404).json({ error: 'Centre not found.' });
    return;
  }
  if (!ensureCentreAccess(req.authUser!, centre.id, centre.ownerUid)) {
    res.status(403).json({ error: 'You do not manage this centre.' });
    return;
  }
  const [mappings, allCrops, allSlots] = await Promise.all([
    db.select().from(centreCrops).where(eq(centreCrops.centreId, centreId)),
    db.select().from(crops),
    db.select().from(slots).where(eq(slots.centreId, centreId)),
  ]);
  const cropMap = new Map(allCrops.map((c) => [c.slug, c]));
  res.json({
    centre,
    capacities: mappings.map((m) =>
      enrichCentreCropWithCapacity(m, centre.status, cropMap.get(m.cropSlug), allSlots)
    ),
  });
});

const capacityUpdateSchema = z.object({
  cropSlug: z.string().min(1),
  acceptanceStatus: z.enum(['active', 'paused', 'closed']).optional(),
  maxDailyCapacityKg: z.number().min(0).max(5000000).optional(),
  expectedDailyTargetKg: z.number().min(0).max(5000000).optional(),
  minQtyKg: z.number().min(0).max(100000).optional(),
  maxFarmerQtyKg: z.number().min(0).max(1000000).optional(),
  pricePerKg: z.number().min(0).max(10000).optional(),
  pricePerQtl: z.number().min(0).max(1000000).optional(),
  openingTime: z.string().regex(/^\d{2}:\d{2}$/).optional(),
  closingTime: z.string().regex(/^\d{2}:\d{2}$/).optional(),
});

app.put('/api/admin/centre/:id/capacity', requireAuth, requireRole('centre_admin', 'platform_admin'), async (req: Request, res: Response) => {
  const centreId = Number(req.params.id);
  const [centre] = await db.select().from(centres).where(eq(centres.id, centreId)).limit(1);
  if (!centre) {
    res.status(404).json({ error: 'Centre not found.' });
    return;
  }
  if (!ensureCentreAccess(req.authUser!, centre.id, centre.ownerUid)) {
    res.status(403).json({ error: 'You do not manage this centre.' });
    return;
  }
  const parsed = capacityUpdateSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid capacity configuration.' });
    return;
  }
  const d = parsed.data;
  const [existing] = await db
    .select()
    .from(centreCrops)
    .where(and(eq(centreCrops.centreId, centreId), eq(centreCrops.cropSlug, d.cropSlug)))
    .limit(1);
  if (!existing) {
    res.status(404).json({ error: 'Crop mapping not found for this centre.' });
    return;
  }

  const nextMax = d.maxDailyCapacityKg ?? existing.maxDailyCapacityKg;
  const nextTarget = d.expectedDailyTargetKg ?? existing.expectedDailyTargetKg;
  if (nextTarget > nextMax) {
    res.status(400).json({ error: 'Expected daily target cannot exceed maximum daily intake capacity.' });
    return;
  }

  const nextPricePerKg =
    d.pricePerKg !== undefined
      ? round2(d.pricePerKg)
      : d.pricePerQtl !== undefined
        ? round2(d.pricePerQtl / 100)
        : existing.pricePerKg;
  const nextPricePerQtl =
    d.pricePerQtl !== undefined
      ? round2(d.pricePerQtl)
      : d.pricePerKg !== undefined
        ? round2(d.pricePerKg * 100)
        : existing.pricePerQtl;

  const nextAccept = d.acceptanceStatus ?? existing.acceptanceStatus ?? 'active';
  const metrics = computeCropCapacityMetrics({
    maxDailyCapacityKg: nextMax,
    expectedDailyTargetKg: nextTarget,
    alreadyBookedKg: existing.alreadyBookedKg || 0,
    actualReceivedKg: existing.actualReceivedKg || 0,
    acceptanceStatus: nextAccept,
  });

  const [updated] = await db
    .update(centreCrops)
    .set({
      acceptanceStatus: nextAccept,
      maxDailyCapacityKg: nextMax,
      expectedDailyTargetKg: nextTarget,
      minQtyKg: d.minQtyKg ?? existing.minQtyKg,
      maxFarmerQtyKg: d.maxFarmerQtyKg ?? existing.maxFarmerQtyKg,
      pricePerKg: nextPricePerKg,
      pricePerQtl: nextPricePerQtl,
      openingTime: d.openingTime ?? existing.openingTime,
      closingTime: d.closingTime ?? existing.closingTime,
      dailyOperationalStatus: metrics.status,
      updatedAt: new Date(),
    })
    .where(eq(centreCrops.id, existing.id))
    .returning();

  const [cropRow] = await db.select().from(crops).where(eq(crops.slug, d.cropSlug)).limit(1);
  const cSlots = await db.select().from(slots).where(eq(slots.centreId, centreId));
  res.json({ capacity: enrichCentreCropWithCapacity(updated, centre.status, cropRow, cSlots) });
});

// Centre slot schedule configuration
app.get('/api/admin/centre/:id/slot-config', requireAuth, requireRole('centre_admin', 'platform_admin'), async (req: Request, res: Response) => {
  const centreId = Number(req.params.id);
  const [centre] = await db.select().from(centres).where(eq(centres.id, centreId)).limit(1);
  if (!centre) {
    res.status(404).json({ error: 'Centre not found.' });
    return;
  }
  if (!ensureCentreAccess(req.authUser!, centre.id, centre.ownerUid)) {
    res.status(403).json({ error: 'You do not manage this centre.' });
    return;
  }
  const slotConfig = await getOrCreateSlotConfig(centre);
  res.json({ slotConfig });
});

const slotConfigSchema = z.object({
  openingTime: z.string().regex(/^\d{2}:\d{2}$/),
  closingTime: z.string().regex(/^\d{2}:\d{2}$/),
  slotDurationMinutes: z.number().int().min(15).max(240),
  breakStartTime: z.string().regex(/^\d{2}:\d{2}$/).nullable().optional(),
  breakEndTime: z.string().regex(/^\d{2}:\d{2}$/).nullable().optional(),
  maxFarmersPerSlot: z.number().int().min(1).max(500),
  maxQuantityKgPerSlot: z.number().min(100).max(1000000),
  holidays: z.array(z.string().regex(/^\d{4}-\d{2}-\d{2}$/)).default([]),
  nonWorkingDays: z.array(z.number().int().min(0).max(6)).default([]),
  regenerateSlots: z.boolean().default(true),
});

app.put('/api/admin/centre/:id/slot-config', requireAuth, requireRole('centre_admin', 'platform_admin'), async (req: Request, res: Response) => {
  const centreId = Number(req.params.id);
  const [centre] = await db.select().from(centres).where(eq(centres.id, centreId)).limit(1);
  if (!centre) {
    res.status(404).json({ error: 'Centre not found.' });
    return;
  }
  if (!ensureCentreAccess(req.authUser!, centre.id, centre.ownerUid)) {
    res.status(403).json({ error: 'You do not manage this centre.' });
    return;
  }
  const parsed = slotConfigSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid slot schedule configuration.' });
    return;
  }
  const d = parsed.data;
  const windows = generateSlotWindows({
    openingTime: d.openingTime,
    closingTime: d.closingTime,
    slotDurationMinutes: d.slotDurationMinutes,
    breakStartTime: d.breakStartTime || null,
    breakEndTime: d.breakEndTime || null,
    maxFarmersPerSlot: d.maxFarmersPerSlot,
    maxQuantityKgPerSlot: d.maxQuantityKgPerSlot,
  });
  if (windows.length === 0) {
    res.status(400).json({ error: 'Opening time must be earlier than closing time with at least one valid slot.' });
    return;
  }

  const [existing] = await db
    .select()
    .from(centreSlotConfigs)
    .where(eq(centreSlotConfigs.centreId, centreId))
    .limit(1);

  let savedConfig;
  if (existing) {
    const [u] = await db
      .update(centreSlotConfigs)
      .set({
        openingTime: d.openingTime,
        closingTime: d.closingTime,
        slotDurationMinutes: d.slotDurationMinutes,
        breakStartTime: d.breakStartTime || null,
        breakEndTime: d.breakEndTime || null,
        maxFarmersPerSlot: d.maxFarmersPerSlot,
        maxQuantityKgPerSlot: d.maxQuantityKgPerSlot,
        holidays: d.holidays,
        nonWorkingDays: d.nonWorkingDays,
        updatedAt: new Date(),
      })
      .where(eq(centreSlotConfigs.centreId, centreId))
      .returning();
    savedConfig = u;
  } else {
    const [ins] = await db
      .insert(centreSlotConfigs)
      .values({
        centreId,
        openingTime: d.openingTime,
        closingTime: d.closingTime,
        slotDurationMinutes: d.slotDurationMinutes,
        breakStartTime: d.breakStartTime || null,
        breakEndTime: d.breakEndTime || null,
        maxFarmersPerSlot: d.maxFarmersPerSlot,
        maxQuantityKgPerSlot: d.maxQuantityKgPerSlot,
        holidays: d.holidays,
        nonWorkingDays: d.nonWorkingDays,
        updatedAt: new Date(),
      })
      .returning();
    savedConfig = ins;
  }

  if (d.regenerateSlots) {
    // Delete only unbooked future slots so active bookings never break
    const existingSlots = await db.select().from(slots).where(eq(slots.centreId, centreId));
    const today = todayIsoLocal();
    for (const s of existingSlots) {
      if (s.slotDate >= today && s.bookedQtl <= 0 && (s.bookedFarmers || 0) <= 0) {
        await db.delete(slots).where(eq(slots.id, s.id));
      }
    }
    const remainingSlots = await db.select().from(slots).where(eq(slots.centreId, centreId));
    for (let offset = 0; offset < 7; offset++) {
      const dt = new Date();
      dt.setDate(dt.getDate() + offset);
      const iso = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
      if (isDateClosed(iso, d.holidays, d.nonWorkingDays)) continue;
      for (const w of windows) {
        const collides = remainingSlots.some(
          (rs) => rs.slotDate === iso && doSlotsOverlap(rs.timeWindow, w.timeWindow)
        );
        if (!collides) {
          await db.insert(slots).values({
            centreId,
            cropSlug: null,
            slotDate: iso,
            timeWindow: w.timeWindow,
            capacityQtl: w.capacityQtl,
            bookedQtl: 0,
            maxFarmers: w.maxFarmers,
            bookedFarmers: 0,
            slotDurationMinutes: d.slotDurationMinutes,
            status: 'open',
          });
        }
      }
    }
  }

  res.json({ slotConfig: savedConfig, generatedWindowsPerDay: windows.length });
});

// Centre Daily Procurement Report & Payment History
app.get('/api/admin/centre/:id/reports', requireAuth, requireRole('centre_admin', 'platform_admin'), async (req: Request, res: Response) => {
  const centreId = Number(req.params.id);
  const [centre] = await db.select().from(centres).where(eq(centres.id, centreId)).limit(1);
  if (!centre) {
    res.status(404).json({ error: 'Centre not found.' });
    return;
  }
  if (!ensureCentreAccess(req.authUser!, centre.id, centre.ownerUid)) {
    res.status(403).json({ error: 'You do not manage this centre.' });
    return;
  }
  const [cBookings, cPayments, cMappings, allCrops, cSlots] = await Promise.all([
    db.select().from(bookings).where(eq(bookings.centreId, centreId)),
    db.select().from(payments).where(eq(payments.centreId, centreId)).orderBy(desc(payments.createdAt)),
    db.select().from(centreCrops).where(eq(centreCrops.centreId, centreId)),
    db.select().from(crops),
    db.select().from(slots).where(eq(slots.centreId, centreId)),
  ]);
  const cropMap = new Map(allCrops.map((c) => [c.slug, c]));
  const capacities = cMappings.map((m) =>
    enrichCentreCropWithCapacity(m, centre.status, cropMap.get(m.cropSlug), cSlots)
  );
  const paymentReceipts = await Promise.all(cPayments.map((p) => buildPaymentReceiptPayload(p)));

  const byMethod: Record<string, number> = { cash: 0, upi: 0, bank_transfer: 0, other: 0 };
  let totalPaidAmount = 0;
  for (const p of cPayments) {
    totalPaidAmount += p.totalAmount;
    byMethod[p.paymentMethod] = round2((byMethod[p.paymentMethod] || 0) + p.totalAmount);
  }

  res.json({
    centre,
    overview: {
      totalBookings: cBookings.length,
      confirmedBookings: cBookings.filter((b) => b.status === 'confirmed').length,
      verifiedTickets: cBookings.filter((b) => Boolean(b.ticketVerifiedAt || b.arrivedAt)).length,
      pendingInspections: cBookings.filter((b) => b.status !== 'cancelled' && (b.inspectionStatus || 'pending_inspection') === 'pending_inspection').length,
      acceptedCrops: cBookings.filter((b) => b.inspectionStatus === 'accepted').length,
      rejectedCrops: cBookings.filter((b) => b.inspectionStatus === 'rejected').length,
      paidBookings: cBookings.filter((b) => b.paymentStatus === 'paid').length,
      pendingPayments: cBookings.filter((b) => b.inspectionStatus === 'accepted' && b.paymentStatus !== 'paid').length,
      totalReceivedKg: round2(capacities.reduce((acc, c) => acc + c.actualReceivedKg, 0)),
      totalBookedKg: round2(capacities.reduce((acc, c) => acc + c.alreadyBookedKg, 0)),
      totalMaxCapacityKg: round2(capacities.reduce((acc, c) => acc + c.maxDailyCapacityKg, 0)),
      totalExpectedTargetKg: round2(capacities.reduce((acc, c) => acc + c.expectedDailyTargetKg, 0)),
      totalPaidAmount: round2(totalPaidAmount),
      paymentsByMethod: byMethod,
    },
    capacities,
    payments: paymentReceipts,
  });
});

const centreUpdateSchema = z.object({
  status: z.enum(['active', 'paused', 'closed']).optional(),
  availableCapacityQtl: z.number().min(0).max(50000).optional(),
  openingHours: z.string().max(80).optional(),
  announcement: z.string().max(500).optional(),
});

app.put('/api/admin/centre/:id', requireAuth, requireRole('centre_admin', 'platform_admin'), async (req: Request, res: Response) => {
  const centreId = Number(req.params.id);
  const [centre] = await db.select().from(centres).where(eq(centres.id, centreId)).limit(1);
  if (!centre) {
    res.status(404).json({ error: 'Centre not found.' });
    return;
  }
  if (!ensureCentreAccess(req.authUser!, centre.id, centre.ownerUid)) {
    res.status(403).json({ error: 'You do not manage this centre.' });
    return;
  }
  const parsed = centreUpdateSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid centre update payload.' });
    return;
  }
  const [updated] = await db
    .update(centres)
    .set({ ...parsed.data, updatedAt: new Date() })
    .where(eq(centres.id, centreId))
    .returning();

  // Notify farmers with active bookings at this centre via Demo SMS when important updates happen
  if (parsed.data.announcement || parsed.data.status) {
    const affected = await db
      .select({ userId: bookings.userId, bookingCode: bookings.bookingCode })
      .from(bookings)
      .where(and(eq(bookings.centreId, centreId), eq(bookings.status, 'confirmed')));
    const seen = new Set<number>();
    for (const row of affected) {
      if (seen.has(row.userId)) continue;
      seen.add(row.userId);
      const [u] = await db.select().from(users).where(eq(users.id, row.userId)).limit(1);
      await sendDemoSms(db, {
        userId: row.userId,
        mobile: u?.mobile || '',
        eventType: 'centre_update',
        kind: 'announcement',
        bookingCode: row.bookingCode,
        title: `Centre Update: ${centre.name}`,
        message:
          parsed.data.announcement ||
          `Centre status updated to ${parsed.data.status}. Please review your upcoming booking before travel.`,
      });
    }
  }

  res.json({ centre: updated });
});

// Centre Admin Ticket Verification Desk
app.get(
  '/api/admin/tickets/lookup',
  requireAuth,
  requireRole('centre_admin', 'platform_admin'),
  async (req: Request, res: Response) => {
    let rawCode = String(req.query.code || '').trim();
    if (!rawCode) {
      res.status(400).json({ error: 'Please enter a Booking ID or scan a ticket QR code.' });
      return;
    }
    // Accept scanned JSON QR payload or plain booking ID
    if (rawCode.startsWith('{')) {
      try {
        const parsedQr = JSON.parse(rawCode) as { bookingCode?: string };
        if (parsedQr.bookingCode) rawCode = String(parsedQr.bookingCode).trim();
      } catch {}
    } else if (rawCode.toUpperCase().startsWith('FARMGAIN:')) {
      const parts = rawCode.split(':');
      if (parts[1]) rawCode = parts[1].trim();
    }

    const code = rawCode.toUpperCase();
    const [row] = await db.select().from(bookings).where(eq(bookings.bookingCode, code)).limit(1);
    if (!row) {
      res.status(404).json({ error: `No booking ticket found for ID "${code}".` });
      return;
    }
    const [centre] = await db.select().from(centres).where(eq(centres.id, row.centreId)).limit(1);
    if (!centre) {
      res.status(404).json({ error: 'Associated procurement centre not found.' });
      return;
    }
    if (!ensureCentreAccess(req.authUser!, centre.id, centre.ownerUid)) {
      res.status(403).json({ error: 'This ticket belongs to another procurement centre.' });
      return;
    }
    const ticket = await buildBookingTicketPayload(row);
    res.json({ ticket });
  }
);

app.post(
  '/api/admin/tickets/:bookingCode/verify',
  requireAuth,
  requireRole('centre_admin', 'platform_admin'),
  async (req: Request, res: Response) => {
    const code = String(req.params.bookingCode || '').trim().toUpperCase();
    const action = req.body?.action;
    if (action !== 'verify' && action !== 'arrived' && action !== 'completed') {
      res.status(400).json({ error: 'Invalid verification action. Use "verify", "arrived", or "completed".' });
      return;
    }
    const [row] = await db.select().from(bookings).where(eq(bookings.bookingCode, code)).limit(1);
    if (!row) {
      res.status(404).json({ error: 'Booking ticket not found.' });
      return;
    }
    const [centre] = await db.select().from(centres).where(eq(centres.id, row.centreId)).limit(1);
    if (!centre || !ensureCentreAccess(req.authUser!, centre.id, centre.ownerUid)) {
      res.status(403).json({ error: 'You are not authorized to verify tickets for this centre.' });
      return;
    }
    if (row.status === 'cancelled') {
      res.status(400).json({ error: 'This booking has been cancelled and cannot be verified.' });
      return;
    }
    if (row.status === 'completed') {
      res.status(409).json({ error: 'This ticket has already been completed. Duplicate use is not allowed.' });
      return;
    }
    if (action === 'arrived' && row.status === 'arrived') {
      res.status(409).json({ error: 'Farmer arrival has already been recorded for this ticket.' });
      return;
    }

    const now = new Date();
    const updateData =
      action === 'verify'
        ? { ticketVerifiedAt: row.ticketVerifiedAt || now, verifiedByUid: req.authUser!.uid, updatedAt: now }
        : action === 'arrived'
          ? {
              status: 'arrived',
              ticketVerifiedAt: row.ticketVerifiedAt || now,
              arrivedAt: now,
              verifiedByUid: req.authUser!.uid,
              updatedAt: now,
            }
          : {
              status: 'completed',
              ticketVerifiedAt: row.ticketVerifiedAt || now,
              arrivedAt: row.arrivedAt || now,
              completedAt: now,
              verifiedByUid: req.authUser!.uid,
              updatedAt: now,
            };

    const [updated] = await db
      .update(bookings)
      .set(updateData)
      .where(eq(bookings.id, row.id))
      .returning();

    await txSafeHistory({
      bookingId: row.id,
      bookingCode: row.bookingCode,
      stage: action === 'verify' ? 'ticket_verified' : action,
      note:
        action === 'verify'
          ? 'Digital booking ticket verified. Proceed to physical crop inspection.'
          : action === 'arrived'
            ? 'Farmer arrival confirmed at depot.'
            : 'Booking marked completed.',
      actorUid: req.authUser!.uid,
    });

    const [owner] = await db.select().from(users).where(eq(users.id, row.userId)).limit(1);
    const ownerLang = owner?.preferredLanguage || 'en';
    const eventType: SmsEventType =
      action === 'verify' ? 'ticket_verified' : action === 'arrived' ? 'booking_arrived' : 'booking_completed';
    await sendDemoSms(db, {
      userId: row.userId,
      mobile: owner?.mobile || '',
      eventType,
      kind: 'booking',
      relatedBookingId: row.id,
      bookingCode: row.bookingCode,
      title: localizedText(ownerLang, {
        en:
          action === 'verify'
            ? `Ticket Verified: ${row.bookingCode}`
            : action === 'arrived'
              ? `Checked In at Centre: ${row.bookingCode}`
              : `Procurement Completed: ${row.bookingCode}`,
        te:
          action === 'verify'
            ? `టికెట్ ధృవీకరించబడింది: ${row.bookingCode}`
            : action === 'arrived'
              ? `కేంద్రంలో హాజరు నమోదైంది: ${row.bookingCode}`
              : `సేకరణ పూర్తయింది: ${row.bookingCode}`,
        hi:
          action === 'verify'
            ? `टिकट सत्यापित हुई: ${row.bookingCode}`
            : action === 'arrived'
              ? `केंद्र पर आगमन दर्ज हुआ: ${row.bookingCode}`
              : `खरीद पूर्ण हुई: ${row.bookingCode}`,
      }),
      message: localizedText(ownerLang, {
        en:
          action === 'verify'
            ? `Your booking ticket ${row.bookingCode} at ${centre.name} is verified. Please proceed to physical crop inspection.`
            : action === 'arrived'
              ? `Your arrival for ticket ${row.bookingCode} at ${centre.name} has been recorded. Please proceed to weighing and inspection.`
              : `Your crop delivery under ticket ${row.bookingCode} at ${centre.name} is marked completed.`,
        te:
          action === 'verify'
            ? `${centre.nameTe || centre.name} వద్ద మీ టికెట్ ${row.bookingCode} ధృవీకరించబడింది. దయచేసి పంట తనిఖీకి వెళ్లండి.`
            : action === 'arrived'
              ? `${centre.nameTe || centre.name} వద్ద టికెట్ ${row.bookingCode} కోసం మీ హాజరు నమోదైంది. దయచేసి తూకానికి వెళ్లండి.`
              : `${centre.nameTe || centre.name} వద్ద టికెట్ ${row.bookingCode} సేకరణ పూర్తయింది.`,
        hi:
          action === 'verify'
            ? `${centre.name} पर आपकी टिकट ${row.bookingCode} सत्यापित हो गई है। कृपया भौतिक फसल जांच के लिए आगे बढ़ें।`
            : action === 'arrived'
              ? `${centre.name} पर टिकट ${row.bookingCode} के लिए आपका आगमन दर्ज हो गया है। कृपया तौल और जांच के लिए आगे बढ़ें।`
              : `${centre.name} पर टिकट ${row.bookingCode} की खरीद प्रक्रिया पूरी हो गई है।`,
      }),
    });

    const ticket = await buildBookingTicketPayload(updated);
    res.json({ ticket, smsNotice: getDemoSmsNoticeLocalized(ownerLang) });
  }
);

async function txSafeHistory(entry: {
  bookingId: number;
  bookingCode: string;
  stage: string;
  note: string;
  actorUid: string;
}) {
  try {
    await db.insert(bookingStatusHistory).values(entry);
  } catch {
    // non-fatal history log
  }
}

// Physical Crop Inspection (Depot Manager only)
const inspectSchema = z.object({
  decision: z.enum(['accepted', 'rejected']),
  actualCropSlug: z.string().min(1).optional(),
  measuredWeightKg: z.number().min(0).max(500000).optional(),
  acceptedWeightKg: z.number().min(0).max(500000).optional(),
  cropGrade: z.string().max(40).optional(),
  moisturePercent: z.number().min(0).max(100).nullable().optional(),
  inspectionRemarks: z.string().max(500).optional(),
  rejectionReason: z.string().max(500).optional(),
});

app.post(
  '/api/admin/bookings/:bookingCode/inspect',
  requireAuth,
  requireRole('centre_admin', 'platform_admin'),
  async (req: Request, res: Response) => {
    const code = String(req.params.bookingCode || '').trim().toUpperCase();
    const parsed = inspectSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid inspection data.' });
      return;
    }
    const d = parsed.data;
    if (d.decision === 'rejected' && (!d.rejectionReason || d.rejectionReason.trim().length < 3)) {
      res.status(400).json({ error: 'A rejection reason is required when rejecting a crop.' });
      return;
    }
    if (d.decision === 'accepted' && (!d.acceptedWeightKg || d.acceptedWeightKg <= 0)) {
      res.status(400).json({ error: 'Accepted weight (kg) must be greater than zero.' });
      return;
    }

    try {
      const result = await db.transaction(async (tx) => {
        const [row] = await tx.select().from(bookings).where(eq(bookings.bookingCode, code)).limit(1);
        if (!row) throw new Error('NOT_FOUND');
        const [centre] = await tx.select().from(centres).where(eq(centres.id, row.centreId)).limit(1);
        if (!centre || !ensureCentreAccess(req.authUser!, centre.id, centre.ownerUid)) {
          throw new Error('FORBIDDEN');
        }
        if (row.status === 'cancelled') throw new Error('CANCELLED');
        if (row.paymentStatus === 'paid') throw new Error('ALREADY_PAID');

        const bookedKg = row.quantityKg || round2(row.quantityQtl * 100);
        const now = new Date();
        const acceptedKg = d.decision === 'accepted' ? round2(d.acceptedWeightKg || 0) : 0;
        const measuredKg = round2(d.measuredWeightKg ?? (d.decision === 'accepted' ? acceptedKg : bookedKg));

        const [updated] = await tx
          .update(bookings)
          .set({
            status: d.decision === 'accepted' ? 'arrived' : 'confirmed',
            ticketVerifiedAt: row.ticketVerifiedAt || now,
            arrivedAt: row.arrivedAt || now,
            inspectionStatus: d.decision,
            actualCropSlug: d.actualCropSlug || row.cropSlug,
            measuredWeightKg: measuredKg,
            acceptedWeightKg: acceptedKg,
            cropGrade: d.cropGrade || '',
            moisturePercent: d.moisturePercent ?? null,
            inspectionRemarks: d.inspectionRemarks || '',
            rejectionReason: d.decision === 'rejected' ? (d.rejectionReason || '').trim() : '',
            inspectedAt: now,
            inspectedByUid: req.authUser!.uid,
            paymentStatus: d.decision === 'accepted' ? 'pending' : 'unpaid',
            updatedAt: now,
          })
          .where(eq(bookings.id, row.id))
          .returning();

        // Update crop-wise daily intake capacity ONLY when transitioning from pending/other
        const prevStatus = row.inspectionStatus || 'pending_inspection';
        const [cc] = await tx
          .select()
          .from(centreCrops)
          .where(and(eq(centreCrops.centreId, row.centreId), eq(centreCrops.cropSlug, row.cropSlug)))
          .limit(1);
        if (cc && prevStatus !== d.decision) {
          let nextBookedKg = cc.alreadyBookedKg || 0;
          let nextReceivedKg = cc.actualReceivedKg || 0;
          if (prevStatus === 'pending_inspection') {
            nextBookedKg = Math.max(0, round2(nextBookedKg - bookedKg));
          } else if (prevStatus === 'accepted') {
            nextReceivedKg = Math.max(0, round2(nextReceivedKg - (row.acceptedWeightKg || bookedKg)));
          }
          if (d.decision === 'accepted') {
            nextReceivedKg = round2(nextReceivedKg + acceptedKg);
          }
          const m = computeCropCapacityMetrics({
            maxDailyCapacityKg: cc.maxDailyCapacityKg > 0 ? cc.maxDailyCapacityKg : 10000,
            expectedDailyTargetKg: cc.expectedDailyTargetKg > 0 ? cc.expectedDailyTargetKg : 8000,
            alreadyBookedKg: nextBookedKg,
            actualReceivedKg: nextReceivedKg,
            acceptanceStatus: cc.acceptanceStatus || 'active',
          });
          await tx
            .update(centreCrops)
            .set({
              alreadyBookedKg: nextBookedKg,
              actualReceivedKg: nextReceivedKg,
              dailyOperationalStatus: m.status,
              updatedAt: now,
            })
            .where(eq(centreCrops.id, cc.id));
        }

        await tx.insert(bookingStatusHistory).values({
          bookingId: row.id,
          bookingCode: row.bookingCode,
          stage: d.decision === 'accepted' ? 'crop_accepted' : 'crop_rejected',
          note:
            d.decision === 'accepted'
              ? `Accepted ${acceptedKg} kg (Grade: ${d.cropGrade || 'Standard'}, Moisture: ${d.moisturePercent ?? 'N/A'}%). Ready for payment.`
              : `Rejected during physical inspection. Reason: ${d.rejectionReason}`,
          actorUid: req.authUser!.uid,
        });

        const [owner] = await tx.select().from(users).where(eq(users.id, row.userId)).limit(1);
        const [cropRow] = await tx.select().from(crops).where(eq(crops.slug, row.cropSlug)).limit(1);
        const ownerLang = owner?.preferredLanguage || 'en';
        const cropLabel = localizedCropName(cropRow, row.cropSlug, ownerLang);

        await sendDemoSms(tx, {
          userId: row.userId,
          mobile: owner?.mobile || '',
          eventType: d.decision === 'accepted' ? 'crop_accepted' : 'crop_rejected',
          kind: 'booking',
          relatedBookingId: row.id,
          bookingCode: row.bookingCode,
          title: localizedText(ownerLang, {
            en: d.decision === 'accepted' ? `Crop Accepted: ${row.bookingCode}` : `Crop Rejected: ${row.bookingCode}`,
            te: d.decision === 'accepted' ? `పంట ఆమోదించబడింది: ${row.bookingCode}` : `పంట తిరస్కరించబడింది: ${row.bookingCode}`,
            hi: d.decision === 'accepted' ? `फसल स्वीकृत हुई: ${row.bookingCode}` : `फसल अस्वीकृत हुई: ${row.bookingCode}`,
          }),
          message: localizedText(ownerLang, {
            en:
              d.decision === 'accepted'
                ? `${acceptedKg} kg of ${cropLabel} under ticket ${row.bookingCode} passed physical inspection at ${centre.name}. Payment settlement is now pending.`
                : `Your ${cropLabel} lot under ticket ${row.bookingCode} at ${centre.name} was rejected during inspection. Reason: ${d.rejectionReason}`,
            te:
              d.decision === 'accepted'
                ? `${centre.nameTe || centre.name} వద్ద టికెట్ ${row.bookingCode} కింద ${acceptedKg} కిలోల ${cropLabel} తనిఖీలో ఆమోదించబడింది. చెల్లింపు త్వరలో జరుగుతుంది.`
                : `${centre.nameTe || centre.name} వద్ద టికెట్ ${row.bookingCode} ${cropLabel} తనిఖీలో తిరస్కరించబడింది. కారణం: ${d.rejectionReason}`,
            hi:
              d.decision === 'accepted'
                ? `${centre.name} पर टिकट ${row.bookingCode} के तहत ${acceptedKg} किलो ${cropLabel} भौतिक जांच में स्वीकृत हो गई है। भुगतान अब प्रक्रियाधीन है।`
                : `${centre.name} पर टिकट ${row.bookingCode} की ${cropLabel} जांच में अस्वीकृत हुई। कारण: ${d.rejectionReason}`,
          }),
        });

        return { updated, smsNotice: getDemoSmsNoticeLocalized(ownerLang) };
      });

      const ticket = await buildBookingTicketPayload(result.updated);
      res.json({ ticket, smsNotice: result.smsNotice });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : '';
      if (msg === 'NOT_FOUND') res.status(404).json({ error: 'Booking not found.' });
      else if (msg === 'FORBIDDEN') res.status(403).json({ error: 'Not authorized for this centre.' });
      else if (msg === 'CANCELLED') res.status(400).json({ error: 'Cancelled bookings cannot be inspected.' });
      else if (msg === 'ALREADY_PAID') res.status(409).json({ error: 'Payment already completed; inspection cannot be changed.' });
      else res.status(500).json({ error: 'Inspection update failed.' });
    }
  }
);

// Farmer Payment Settlement (Depot Manager only — NO real payment gateway simulation!)
const settlePaymentSchema = z.object({
  approvedPricePerKg: z.number().positive().max(10000),
  paymentMethod: z.enum(['cash', 'upi', 'bank_transfer', 'other']),
  transactionRef: z.string().max(120).optional(),
  paymentDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  notes: z.string().max(400).optional(),
  confirmed: z.boolean(),
});

app.post(
  '/api/admin/bookings/:bookingCode/payment',
  requireAuth,
  requireRole('centre_admin', 'platform_admin'),
  async (req: Request, res: Response) => {
    const code = String(req.params.bookingCode || '').trim().toUpperCase();
    const parsed = settlePaymentSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Please fill all required payment details accurately.' });
      return;
    }
    const d = parsed.data;
    if (!d.confirmed) {
      res.status(400).json({ error: 'Please confirm that payment details have been verified before saving.' });
      return;
    }

    try {
      const result = await db.transaction(async (tx) => {
        const [row] = await tx.select().from(bookings).where(eq(bookings.bookingCode, code)).limit(1);
        if (!row) throw new Error('NOT_FOUND');
        const [centre] = await tx.select().from(centres).where(eq(centres.id, row.centreId)).limit(1);
        if (!centre || !ensureCentreAccess(req.authUser!, centre.id, centre.ownerUid)) {
          throw new Error('FORBIDDEN');
        }
        if (row.inspectionStatus !== 'accepted') throw new Error('NOT_ACCEPTED');
        if (row.paymentStatus === 'paid' || row.paymentId) throw new Error('DUPLICATE_PAYMENT');

        const existingPayments = await tx.select().from(payments).where(eq(payments.bookingId, row.id));
        if (existingPayments.length > 0) throw new Error('DUPLICATE_PAYMENT');

        const acceptedKg = row.acceptedWeightKg || row.quantityKg || round2(row.quantityQtl * 100);
        const totalAmount = calculatePaymentTotal(acceptedKg, d.approvedPricePerKg);
        const paymentCode = `PAY-${Date.now().toString().slice(-6)}-${Math.floor(100 + Math.random() * 900)}`;
        const now = new Date();

        const [createdPayment] = await tx
          .insert(payments)
          .values({
            paymentCode,
            bookingId: row.id,
            bookingCode: row.bookingCode,
            userId: row.userId,
            centreId: row.centreId,
            cropSlug: row.actualCropSlug || row.cropSlug,
            acceptedWeightKg: acceptedKg,
            approvedPricePerKg: round2(d.approvedPricePerKg),
            totalAmount,
            paymentMethod: d.paymentMethod,
            transactionRef: (d.transactionRef || '').trim(),
            paymentDate: d.paymentDate,
            confirmedByUid: req.authUser!.uid,
            confirmedByName: req.authUser!.fullName,
            notes: (d.notes || '').trim(),
            status: 'completed',
            createdAt: now,
          })
          .returning();

        const [updatedBooking] = await tx
          .update(bookings)
          .set({
            status: 'completed',
            completedAt: now,
            paymentStatus: 'paid',
            paymentId: createdPayment.id,
            updatedAt: now,
          })
          .where(eq(bookings.id, row.id))
          .returning();

        await tx.insert(bookingStatusHistory).values({
          bookingId: row.id,
          bookingCode: row.bookingCode,
          stage: 'payment_completed',
          note: `Payment ${paymentCode} recorded: Rs ${totalAmount} via ${d.paymentMethod}.`,
          actorUid: req.authUser!.uid,
        });

        const [owner] = await tx.select().from(users).where(eq(users.id, row.userId)).limit(1);
        const [cropRow] = await tx.select().from(crops).where(eq(crops.slug, row.cropSlug)).limit(1);
        const ownerLang = owner?.preferredLanguage || 'en';
        const cropLabel = localizedCropName(cropRow, row.cropSlug, ownerLang);
        const methodLabel = formatPaymentMethodLocalized(d.paymentMethod, ownerLang);

        await sendDemoSms(tx, {
          userId: row.userId,
          mobile: owner?.mobile || '',
          eventType: 'payment_completed',
          kind: 'booking',
          relatedBookingId: row.id,
          bookingCode: row.bookingCode,
          title: localizedText(ownerLang, {
            en: `Payment Completed: ${paymentCode}`,
            te: `చెల్లింపు పూర్తయింది: ${paymentCode}`,
            hi: `भुगतान पूर्ण हुआ: ${paymentCode}`,
          }),
          message: localizedText(ownerLang, {
            en: `Rs ${totalAmount.toFixed(2)} for ${acceptedKg} kg of ${cropLabel} (Booking ${row.bookingCode}) has been recorded via ${methodLabel}${d.transactionRef ? ` (Ref: ${d.transactionRef})` : ''}. View your receipt in Payments.`,
            te: `బుకింగ్ ${row.bookingCode} (${acceptedKg} కిలోల ${cropLabel}) కోసం రూ. ${totalAmount.toFixed(2)} ${methodLabel} ద్వారా నమోదైంది. చెల్లింపులలో మీ రసీదును చూడండి.`,
            hi: `बुकिंग ${row.bookingCode} (${acceptedKg} किलो ${cropLabel}) के लिए रु. ${totalAmount.toFixed(2)} ${methodLabel} द्वारा दर्ज हो गए हैं। भुगतान अनुभाग में अपनी रसीद देखें।`,
          }),
        });

        return { createdPayment, updatedBooking, smsNotice: getDemoSmsNoticeLocalized(ownerLang) };
      });

      const [receipt, ticket] = await Promise.all([
        buildPaymentReceiptPayload(result.createdPayment),
        buildBookingTicketPayload(result.updatedBooking),
      ]);
      res.status(201).json({ receipt, ticket, smsNotice: result.smsNotice });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : '';
      if (msg === 'NOT_FOUND') res.status(404).json({ error: 'Booking not found.' });
      else if (msg === 'FORBIDDEN') res.status(403).json({ error: 'Not authorized for this centre.' });
      else if (msg === 'NOT_ACCEPTED') res.status(400).json({ error: 'Payment can only be recorded after physical crop acceptance.' });
      else if (msg === 'DUPLICATE_PAYMENT') res.status(409).json({ error: 'Payment has already been completed for this booking. Duplicate payment is not allowed.' });
      else {
        console.error('PAYMENT_RECORD_ERR', err);
        res.status(500).json({ error: 'Payment recording failed.' });
      }
    }
  }
);

// Conversational Voice Assistant Slot Booking & Ticket Lookup
const assistantTurnSchema = z.object({
  message: z.string().min(1).max(600),
  lang: z.enum(['en', 'te', 'hi']).default('en'),
  state: z.record(z.string(), z.unknown()).optional(),
  lat: z.number().min(-90).max(90).optional(),
  lng: z.number().min(-180).max(180).optional(),
});

app.post('/api/assistant/turn', requireAuth, async (req: Request, res: Response) => {
  const parsedBody = assistantTurnSchema.safeParse(req.body);
  if (!parsedBody.success) {
    res.status(400).json({ error: 'Please speak or type a message.' });
    return;
  }
  const { message, lang, lat = 16.99, lng = 81.78 } = parsedBody.data;
  const prevDraft = (parsedBody.data.state || {}) as VoiceBookingDraft;

  const [allCrops, allCentres, allMappings, allSlots] = await Promise.all([
    db.select().from(crops),
    db.select().from(centres).orderBy(asc(centres.id)),
    db.select().from(centreCrops).where(eq(centreCrops.verified, true)),
    db.select().from(slots),
  ]);

  const cropMap = new Map(allCrops.map((c) => [c.slug, c]));
  const centreMap = new Map(allCentres.map((c) => [c.id, c]));
  const slotMap = new Map(allSlots.map((s) => [s.id, s]));

  const parsed = parseVoiceTurn(message, allCrops, allCentres, prevDraft);

  // Cancel / reset flow
  if (parsed.intent === 'cancel_flow') {
    const replyMap = {
      en: 'Okay, I cancelled that booking draft. How else can I help you today?',
      te: 'సరే, ఆ బుకింగ్ అభ్యర్థనను రద్దు చేశాను. మీకు మరేదైనా సహాయం కావాలా?',
      hi: 'ठीक है, मैंने वह बुकिंग ड्राफ्ट रद्द कर दिया। मैं आपकी और क्या मदद कर सकता हूँ?',
    };
    res.json({ reply: replyMap[lang], action: 'cancelled', state: {} });
    return;
  }

  // Show payment receipt
  if (parsed.intent === 'show_receipt') {
    const myPayments = await db
      .select()
      .from(payments)
      .where(eq(payments.userId, req.authUser!.id))
      .orderBy(desc(payments.createdAt));
    if (myPayments.length === 0) {
      res.json({
        reply: localizedText(lang, {
          en: 'No payment receipts are available yet. Once your delivered crop is accepted and settled by the Depot Manager, your receipt will appear here.',
          te: 'ఇంకా చెల్లింపు రసీదులు ఏవీ లేవు. డిపో మేనేజర్ పంటను ఆమోదించి చెల్లింపు నమోదు చేసిన తర్వాత రసీదు ఇక్కడ కనిపిస్తుంది.',
          hi: 'अभी कोई भुगतान रसीद उपलब्ध नहीं है। डिपो प्रबंधक द्वारा फसल स्वीकृत और भुगतान दर्ज करने के बाद रसीद यहाँ दिखेगी।',
        }),
        action: 'info',
        state: {},
      });
      return;
    }
    const target = parsed.bookingCode
      ? myPayments.find((p) => p.bookingCode === parsed.bookingCode) || myPayments[0]
      : myPayments[0];
    const receipt = await buildPaymentReceiptPayload(target);
    res.json({
      reply: localizedText(lang, {
        en: `Here is your payment receipt ${receipt.paymentCode} for Rs ${receipt.totalAmount.toFixed(2)} (${receipt.bookingCode}).`,
        te: `మీ చెల్లింపు రసీదు ${receipt.paymentCode} (రూ. ${receipt.totalAmount.toFixed(2)}) ఇక్కడ ఉంది.`,
        hi: `आपकी भुगतान रसीद ${receipt.paymentCode} (रु. ${receipt.totalAmount.toFixed(2)}) यहाँ है।`,
      }),
      action: 'show_receipt',
      state: {},
      receipt,
    });
    return;
  }

  // Check payment status
  if (parsed.intent === 'check_payment') {
    const myBookings = await db
      .select()
      .from(bookings)
      .where(eq(bookings.userId, req.authUser!.id))
      .orderBy(desc(bookings.createdAt));
    const myPayments = await db
      .select()
      .from(payments)
      .where(eq(payments.userId, req.authUser!.id))
      .orderBy(desc(payments.createdAt));
    if (myPayments.length > 0) {
      const latest = parsed.bookingCode
        ? myPayments.find((p) => p.bookingCode === parsed.bookingCode) || myPayments[0]
        : myPayments[0];
      const receipt = await buildPaymentReceiptPayload(latest);
      const pendingCount = myBookings.filter((b) => b.inspectionStatus === 'accepted' && b.paymentStatus !== 'paid').length;
      res.json({
        reply: localizedText(lang, {
          en: `Your latest payment ${receipt.paymentCode} (${receipt.bookingCode}) of Rs ${receipt.totalAmount.toFixed(2)} is completed via ${formatPaymentMethodLocalized(receipt.paymentMethod, lang)}.${pendingCount > 0 ? ` You have ${pendingCount} pending settlement(s).` : ''}`,
          te: `మీ తాజా చెల్లింపు ${receipt.paymentCode} (${receipt.bookingCode}) రూ. ${receipt.totalAmount.toFixed(2)} పూర్తయింది.${pendingCount > 0 ? ` ఇంకా ${pendingCount} చెల్లింపులు పెండింగ్‌లో ఉన్నాయి.` : ''}`,
          hi: `आपका नवीनतम भुगतान ${receipt.paymentCode} (${receipt.bookingCode}) रु. ${receipt.totalAmount.toFixed(2)} पूर्ण हो चुका है।${pendingCount > 0 ? ` आपके ${pendingCount} भुगतान लंबित हैं।` : ''}`,
        }),
        action: 'show_receipt',
        state: {},
        receipt,
      });
      return;
    }
    const awaiting = myBookings.filter((b) => b.inspectionStatus === 'accepted' && b.paymentStatus !== 'paid').length;
    res.json({
      reply: localizedText(lang, {
        en: awaiting > 0
          ? `You have ${awaiting} accepted crop lot(s) awaiting payment settlement by the Depot Manager.`
          : 'You have no completed or pending payments yet.',
        te: awaiting > 0
          ? `మీకు ${awaiting} ఆమోదించబడిన పంట లాట్‌లకు చెల్లింపు పెండింగ్‌లో ఉంది.`
          : 'మీకు ఇంకా పూర్తయిన లేదా పెండింగ్ చెల్లింపులు లేవు.',
        hi: awaiting > 0
          ? `आपकी ${awaiting} स्वीकृत फसल खेपों का भुगतान लंबित है।`
          : 'आपका अभी कोई पूर्ण या लंबित भुगतान नहीं है।',
      }),
      action: 'info',
      state: {},
    });
    return;
  }

  // Check available procurement centres
  if (parsed.intent === 'check_centres') {
    const acceptingIds = parsed.cropSlug
      ? new Set(allMappings.filter((m) => m.cropSlug === parsed.cropSlug).map((m) => m.centreId))
      : null;
    const list = allCentres
      .filter((c) => c.channelKind === 'procurement' && c.status === 'active' && (!acceptingIds || acceptingIds.has(c.id)))
      .map((c) => ({
        id: c.id,
        name: lang === 'te' ? c.nameTe || c.name : c.name,
        district: c.district,
        village: c.village,
        openingHours: c.openingHours,
        distanceKm: round2(haversineKm(lat, lng, c.lat, c.lng)),
      }))
      .sort((a, b) => a.distanceKm - b.distanceKm)
      .slice(0, 5);
    res.json({
      reply: localizedText(lang, {
        en: `Found ${list.length} active procurement centre(s) near you. Here are the closest options.`,
        te: `మీ సమీపంలో ${list.length} క్రియాశీల సేకరణ కేంద్రాలు ఉన్నాయి.`,
        hi: `आपके पास ${list.length} सक्रिय खरीद केंद्र उपलब्ध हैं।`,
      }),
      action: 'list_centres',
      state: {},
      centres: list,
    });
    return;
  }

  // Check crop daily intake capacity
  if (parsed.intent === 'check_capacity') {
    const targetCrop = parsed.cropSlug || 'paddy';
    const matchingMaps = allMappings.filter((m) => m.cropSlug === targetCrop).slice(0, 4);
    const cropObj = cropMap.get(targetCrop);
    const cropLabel = localizedCropName(cropObj, targetCrop, lang);
    const caps = matchingMaps.map((m) => {
      const c = centreMap.get(m.centreId);
      const cSlots = allSlots.filter((s) => s.centreId === m.centreId);
      const enriched = enrichCentreCropWithCapacity(m, c?.status || 'active', cropObj, cSlots);
      return {
        ...enriched,
        centreName: lang === 'te' ? c?.nameTe || c?.name || '' : c?.name || '',
        cropName: cropLabel,
      };
    });
    res.json({
      reply: localizedText(lang, {
        en: `Here is today's daily intake capacity for ${cropLabel} across ${caps.length} centre(s).`,
        te: `${caps.length} కేంద్రాలలో ${cropLabel} కోసం ఈరోజు రోజువారీ సేకరణ సామర్థ్యం ఇక్కడ ఉంది.`,
        hi: `${caps.length} केंद्रों पर ${cropLabel} की आज की दैनिक खरीद क्षमता यहाँ है।`,
      }),
      action: 'show_capacity',
      state: {},
      capacities: caps,
    });
    return;
  }

  // Check today's available slots
  if (parsed.intent === 'check_slots') {
    const targetDate = parsed.date || todayIsoLocal();
    const targetCentreId =
      parsed.centreId ||
      allCentres.find((c) => c.channelKind === 'procurement' && c.status === 'active')?.id ||
      0;
    const c = centreMap.get(targetCentreId);
    const openSlots = allSlots
      .filter(
        (s) =>
          s.centreId === targetCentreId &&
          s.slotDate === targetDate &&
          s.status === 'open' &&
          !isSlotExpired(s.slotDate, s.timeWindow)
      )
      .sort((a, b) => parseSlotStartMinutes(a.timeWindow) - parseSlotStartMinutes(b.timeWindow))
      .slice(0, 6)
      .map((s) => ({
        id: s.id,
        slotDate: s.slotDate,
        timeWindow: s.timeWindow,
        remainingQtl: Math.max(0, round2(s.capacityQtl - s.bookedQtl)),
        farmersRemaining: Math.max(0, (s.maxFarmers || 15) - (s.bookedFarmers || 0)),
      }));
    const cName = lang === 'te' ? c?.nameTe || c?.name || '' : c?.name || '';
    res.json({
      reply: localizedText(lang, {
        en: openSlots.length > 0
          ? `Found ${openSlots.length} open slot(s) at ${cName} on ${targetDate}.`
          : `No open slots remain at ${cName} on ${targetDate}. Try asking for tomorrow's slots.`,
        te: openSlots.length > 0
          ? `${cName} వద్ద ${targetDate}న ${openSlots.length} ఖాళీ స్లాట్లు ఉన్నాయి.`
          : `${cName} వద్ద ${targetDate}న ఖాళీ స్లాట్లు లేవు.`,
        hi: openSlots.length > 0
          ? `${cName} पर ${targetDate} को ${openSlots.length} खुले स्लॉट उपलब्ध हैं।`
          : `${cName} पर ${targetDate} को कोई खुला स्लॉट नहीं है।`,
      }),
      action: 'list_slots',
      state: {},
      slots: openSlots,
    });
    return;
  }

  // Show My Ticket / Select Ticket flow
  if (parsed.intent === 'show_ticket' || parsed.intent === 'select_ticket') {
    const myActive = await db
      .select()
      .from(bookings)
      .where(and(eq(bookings.userId, req.authUser!.id), sql`${bookings.status} != 'cancelled'`))
      .orderBy(desc(bookings.createdAt));

    if (myActive.length === 0) {
      const noBookingMsg = {
        en: 'You do not have any confirmed procurement bookings yet. Would you like me to help you book a slot?',
        te: 'మీకు ఇంకా నిర్ధారించిన సేకరణ బుకింగ్‌లు ఏవీ లేవు. స్లాట్ బుక్ చేయడంలో నేను మీకు సహాయం చేయమంటారా?',
        hi: 'आपकी अभी तक कोई पुष्ट खरीद बुकिंग नहीं है। क्या आप स्लॉट बुक करने में मेरी मदद लेना चाहेंगे?',
      };
      res.json({ reply: noBookingMsg[lang], action: 'no_bookings', state: {} });
      return;
    }

    const enrichedBookings = myActive.map((b) => ({
      ...b,
      centreName: centreMap.get(b.centreId)?.name || `Centre #${b.centreId}`,
      centreNameTe: centreMap.get(b.centreId)?.nameTe || '',
      centreAddress: centreMap.get(b.centreId)?.address || '',
      slotDate: slotMap.get(b.slotId)?.slotDate || '',
      timeWindow: slotMap.get(b.slotId)?.timeWindow || '',
      cropName: cropMap.get(b.cropSlug)?.nameEn || b.cropSlug,
      farmerMobileMasked: maskMobile(req.authUser!.mobile),
    }));

    // Specific booking code requested
    if (parsed.bookingCode) {
      const matched = myActive.find((b) => b.bookingCode === parsed.bookingCode);
      if (matched) {
        const ticket = await buildBookingTicketPayload(matched);
        const replyMap = {
          en: `Here is your digital booking ticket for ${ticket.bookingCode}.`,
          te: `మీ బుకింగ్ టికెట్ ${ticket.bookingCode} ఇక్కడ ఉంది.`,
          hi: `आपकी बुकिंग टिकट ${ticket.bookingCode} यहाँ है।`,
        };
        res.json({ reply: replyMap[lang], action: 'show_ticket', state: {}, ticket });
        return;
      }
    }

    // Specific index chosen after prompt
    if (parsed.ticketChoiceIndex && myActive[parsed.ticketChoiceIndex - 1]) {
      const chosen = myActive[parsed.ticketChoiceIndex - 1];
      const ticket = await buildBookingTicketPayload(chosen);
      const replyMap = {
        en: `Here is your booking ticket ${ticket.bookingCode}. You can download, print, or share it.`,
        te: `మీ బుకింగ్ టికెట్ ${ticket.bookingCode} ఇక్కడ ఉంది. మీరు డౌన్‌లోడ్, ప్రింట్ లేదా షేర్ చేయవచ్చు.`,
        hi: `आपकी बुकिंग टिकट ${ticket.bookingCode} यहाँ है। आप इसे डाउनलोड, प्रिंट या शेयर कर सकते हैं।`,
      };
      res.json({ reply: replyMap[lang], action: 'show_ticket', state: {}, ticket });
      return;
    }

    // Single booking OR explicit "latest" keyword → immediately show ticket
    if (myActive.length === 1 || /\blatest\b|\blast\b|తాజా|नवीनतम|अंतिम/i.test(message)) {
      const ticket = await buildBookingTicketPayload(myActive[0]);
      const replyMap = {
        en: `Here is your latest procurement booking ticket (${ticket.bookingCode}) for ${ticket.quantityInput} ${ticket.unitInput} of ${ticket.cropName} on ${ticket.reportingDate} (${ticket.reportingTimeWindow}).`,
        te: `మీ తాజా బుకింగ్ టికెట్ (${ticket.bookingCode}) ఇక్కడ ఉంది — ${ticket.reportingDate} (${ticket.reportingTimeWindow}).`,
        hi: `आपकी नवीनतम बुकिंग टिकट (${ticket.bookingCode}) यहाँ है — ${ticket.reportingDate} (${ticket.reportingTimeWindow}).`,
      };
      res.json({ reply: replyMap[lang], action: 'show_ticket', state: {}, ticket });
      return;
    }

    // Multiple bookings → return latest ticket option + ask which one to open
    const promptMsg = {
      en: `You have ${myActive.length} procurement bookings. Which ticket would you like to view? Tap one below or say the booking ID.`,
      te: `మీకు ${myActive.length} సేకరణ బుకింగ్‌లు ఉన్నాయి. ఏ టికెట్ చూడాలో ఎంచుకోండి లేదా బుకింగ్ సంఖ్య చెప్పండి.`,
      hi: `आपकी ${myActive.length} खरीद बुकिंग हैं। आप कौन सी टिकट देखना चाहते हैं? नीचे चुनें या बुकिंग आईडी बोलें।`,
    };
    res.json({
      reply: promptMsg[lang],
      action: 'choose_ticket',
      state: { awaitingTicketChoice: true },
      tickets: enrichedBookings.slice(0, 5),
    });
    return;
  }

  // Confirmed pending booking summary → execute REAL DB transaction!
  if (
    parsed.intent === 'confirm' &&
    prevDraft.awaitingConfirmation &&
    prevDraft.centreId &&
    prevDraft.selectedSlotId &&
    prevDraft.cropSlug &&
    prevDraft.quantity &&
    prevDraft.unit
  ) {
    try {
      const booked = await executeAtomicBooking({
        userId: req.authUser!.id,
        userMobile: req.authUser!.mobile,
        userLang: lang,
        centreId: prevDraft.centreId,
        slotId: prevDraft.selectedSlotId,
        cropSlug: prevDraft.cropSlug,
        quantityInput: prevDraft.quantity,
        unitInput: prevDraft.unit,
        optInEarlier: true,
        notes: 'Booked via farmgain Voice Assistant',
      });
      const ticket = await buildBookingTicketPayload(booked.inserted);
      const replyMap = {
        en: `Your slot is confirmed! Booking ID: ${ticket.bookingCode}. ${booked.smsNotice} Your digital ticket with QR code is ready below.`,
        te: `మీ స్లాట్ నిర్ధారించబడింది! బుకింగ్ సంఖ్య: ${ticket.bookingCode}. ${booked.smsNotice}`,
        hi: `आपका स्लॉट बुक हो गया है! बुकिंग आईडी: ${ticket.bookingCode}. ${booked.smsNotice}`,
      };
      res.json({
        reply: replyMap[lang],
        action: 'booked',
        state: {},
        booking: booked.inserted,
        ticket,
        smsNotice: booked.smsNotice,
      });
      return;
    } catch (err: unknown) {
      const code = (err instanceof Error ? err.message : '').split(':')[0];
      const errMap: Record<string, { en: string; te: string; hi: string }> = {
        OVER_CAPACITY: {
          en: 'That slot just filled up. Please ask for another date or time slot.',
          te: 'ఆ స్లాట్ ఇప్పుడే నిండిపోయింది. దయచేసి మరో తేదీ లేదా సమయం అడగండి.',
          hi: 'वह स्लॉट अभी भर गया है। कृपया किसी अन्य तारीख या समय के लिए पूछें।',
        },
        DUPLICATE_BOOKING: {
          en: 'You already have a confirmed booking for this crop in that slot.',
          te: 'ఆ స్లాట్‌లో ఈ పంటకు మీకు ఇప్పటికే బుకింగ్ ఉంది.',
          hi: 'उस स्लॉट में इस फसल के लिए आपकी बुकिंग पहले से है।',
        },
        OVERLAPPING_BOOKING: {
          en: 'You already have another confirmed booking at an overlapping time.',
          te: 'అదే సమయంలో మీకు మరో బుకింగ్ ఇప్పటికే ఉంది.',
          hi: 'उसी समय पर आपकी एक अन्य बुकिंग पहले से है।',
        },
        SLOT_EXPIRED: {
          en: 'That time slot has already passed. Please choose an upcoming slot.',
          te: 'ఆ సమయం ముగిసింది. దయచేసి రాబోయే స్లాట్ ఎంచుకోండి.',
          hi: 'वह समय बीत चुका है। कृपया आने वाला स्लॉट चुनें।',
        },
        SLOT_UNAVAILABLE: {
          en: 'That slot is no longer available. Please pick another slot.',
          te: 'ఆ స్లాట్ అందుబాటులో లేదు. దయచేసి మరో స్లాట్ ఎంచుకోండి.',
          hi: 'वह स्लॉट अब उपलब्ध नहीं है। कृपया दूसरा स्लॉट चुनें।',
        },
      };
      res.json({
        reply: localizedText(lang, errMap[code] || {
          en: 'Could not complete your booking right now. Please try again.',
          te: 'ప్రస్తుతం మీ బుకింగ్ పూర్తి కాలేదు. దయచేసి మళ్లీ ప్రయత్నించండి.',
          hi: 'अभी आपकी बुकिंग पूरी नहीं हो सकी। कृपया फिर से प्रयास करें।',
        }),
        action: 'info',
        state: {},
      });
      return;
    }
  }

  // Help / Greeting
  if (parsed.intent === 'help') {
    const helpMap = {
      en: 'Namaste! You can say: "Book 500 kg of paddy tomorrow", "Check available centres", "Check today\'s slots", "Check paddy capacity", "Show my ticket", or "Check my payment status".',
      te: 'నమస్కారం! మీరు "రేపు 500 కిలోల వరి బుక్ చేయి", "సేకరణ కేంద్రాలు చూపించు", "ఈరోజు స్లాట్లు చూపించు", "వరి సామర్థ్యం చెప్పు", "నా టికెట్ చూపించు" లేదా "నా చెల్లింపు స్థితి చెప్పు" అని అడగవచ్చు.',
      hi: 'नमस्ते! आप कह सकते हैं: "कल 500 किलो धान बुक करें", "उपलब्ध केंद्र दिखाओ", "आज के स्लॉट दिखाओ", "धान की क्षमता बताओ", "मेरी टिकट दिखाओ", या "मेरा भुगतान स्टेटस बताओ"।',
    };
    res.json({ reply: helpMap[lang], action: 'info', state: prevDraft });
    return;
  }

  // Booking conversation flow
  if (parsed.intent === 'book') {
    const merged = mergeBookingDraft(prevDraft, parsed);
    const missing = getNextMissingField(merged);
    if (missing) {
      res.json({
        reply: getMissingFieldPrompt(missing, lang),
        action: 'ask_field',
        state: merged,
      });
      return;
    }

    // All required fields present! Verify real DB acceptance & slot availability
    const cropObj = cropMap.get(merged.cropSlug!);
    const cropLabel =
      lang === 'te'
        ? cropObj?.nameTe || cropObj?.nameEn || merged.cropSlug!
        : lang === 'hi'
          ? cropObj?.nameHi || cropObj?.nameEn || merged.cropSlug!
          : cropObj?.nameEn || merged.cropSlug!;
    const requiredQtl = merged.quantityQtl || 0;

    // Candidate centres that accept this crop and are active
    const acceptingCentreIds = new Set(
      allMappings.filter((m) => m.cropSlug === merged.cropSlug).map((m) => m.centreId)
    );
    let candidateCentres = allCentres
      .filter((c) => acceptingCentreIds.has(c.id) && c.status === 'active')
      .map((c) => ({ ...c, distanceKm: haversineKm(lat, lng, c.lat, c.lng) }))
      .sort((a, b) => a.distanceKm - b.distanceKm);

    if (merged.centreMode === 'named' && merged.centreId) {
      const requested = candidateCentres.find((c) => c.id === merged.centreId);
      if (requested) {
        candidateCentres = [requested, ...candidateCentres.filter((c) => c.id !== requested.id)];
      }
    }

    if (candidateCentres.length === 0) {
      const noneMsg = {
        en: `Sorry, no active procurement centres currently accept ${cropLabel}. Please try another crop or check Where to Sell.`,
        te: `క్షమించండి, ప్రస్తుతం ${cropLabel} స్వీకరించే క్రియాశీల కేంద్రాలు లేవు.`,
        hi: `क्षमा करें, अभी कोई सक्रिय केंद्र ${cropLabel} स्वीकार नहीं कर रहा है।`,
      };
      res.json({ reply: noneMsg[lang], action: 'info', state: {} });
      return;
    }

    // Check exact requested date first, then nearest available alternative
    let chosenCentre = candidateCentres[0];
    let chosenSlot = null as (typeof allSlots)[number] | null;
    let isAlternative = false;
    let alternativeReason = '';

    for (const c of candidateCentres) {
      const exactDaySlots = allSlots.filter(
        (s) => s.centreId === c.id && s.slotDate === merged.date && !isSlotExpired(s.slotDate, s.timeWindow)
      );
      const found = pickBestSlot(exactDaySlots, requiredQtl, merged.timePref, merged.preferredStartHour);
      if (found) {
        chosenCentre = c;
        chosenSlot = found;
        if (merged.centreMode === 'named' && merged.centreId && c.id !== merged.centreId) {
          isAlternative = true;
          alternativeReason = `Requested centre had no open slot on ${merged.date} for ${requiredQtl.toFixed(2)} qtl; showing the nearest available alternative.`;
        }
        break;
      }
    }

    if (!chosenSlot) {
      // Suggest nearest upcoming available slot across accepting centres
      for (const c of candidateCentres) {
        const upcomingSlots = allSlots.filter(
          (s) => s.centreId === c.id && s.slotDate >= (merged.date || '') && !isSlotExpired(s.slotDate, s.timeWindow)
        );
        const found = pickBestSlot(upcomingSlots, requiredQtl, merged.timePref, merged.preferredStartHour);
        if (found) {
          chosenCentre = c;
          chosenSlot = found;
          isAlternative = true;
          alternativeReason = `No open slot remained on ${merged.date} for ${requiredQtl.toFixed(2)} qtl. Nearest available alternative is ${found.slotDate} (${found.timeWindow}).`;
          break;
        }
      }
    }

    if (!chosenSlot) {
      const fullMsg = {
        en: `Sorry, there are no open slots with enough capacity for ${requiredQtl.toFixed(2)} qtl of ${cropLabel} right now. Please try a smaller quantity or check back later.`,
        te: `క్షమించండి, ${requiredQtl.toFixed(2)} క్విం. ${cropLabel} కోసం ప్రస్తుతం ఖాళీ స్లాట్లు లేవు.`,
        hi: `क्षमा करें, ${requiredQtl.toFixed(2)} क्विंटल ${cropLabel} के लिए अभी कोई खुला स्लॉट नहीं है।`,
      };
      res.json({ reply: fullMsg[lang], action: 'info', state: {} });
      return;
    }

    const remainingAfterQtl = Math.max(
      0,
      Math.round((chosenSlot.capacityQtl - chosenSlot.bookedQtl - requiredQtl) * 100) / 100
    );

    const nextState: VoiceBookingDraft = {
      ...merged,
      cropLabel,
      centreId: chosenCentre.id,
      centreName: chosenCentre.name,
      date: chosenSlot.slotDate,
      selectedSlotId: chosenSlot.id,
      selectedTimeWindow: chosenSlot.timeWindow,
      awaitingConfirmation: true,
    };

    const summary = {
      cropSlug: merged.cropSlug!,
      cropName: cropLabel,
      quantityInput: merged.quantity!,
      unitInput: merged.unit!,
      quantityQtl: requiredQtl,
      centreId: chosenCentre.id,
      centreName: chosenCentre.name,
      centreNameTe: chosenCentre.nameTe,
      centreAddress: chosenCentre.address,
      slotId: chosenSlot.id,
      slotDate: chosenSlot.slotDate,
      timeWindow: chosenSlot.timeWindow,
      remainingAfterQtl,
      isAlternative,
      alternativeReason,
    };

    const confirmReply = {
      en: `${isAlternative ? alternativeReason + ' ' : ''}I found an available slot! Please confirm: ${merged.quantity} ${merged.unit} of ${cropLabel} at ${chosenCentre.name} on ${chosenSlot.slotDate} (${chosenSlot.timeWindow}). Shall I confirm this booking?`,
      te: `${isAlternative ? 'ప్రత్యామ్నాయ ఖాళీ స్లాట్ దొరికింది! ' : 'అందుబాటులో ఉన్న స్లాట్ దొరికింది! '}దయచేసి నిర్ధారించండి: ${chosenCentre.nameTe || chosenCentre.name}, ${cropLabel} (${merged.quantity} ${merged.unit}), ${chosenSlot.slotDate} (${chosenSlot.timeWindow}). నేను బుక్ చేయమంటారా?`,
      hi: `${isAlternative ? 'वैकल्पिक उपलब्ध स्लॉट मिला है! ' : 'उपलब्ध स्लॉट मिल गया है! '}कृपया पुष्टि करें: ${chosenCentre.name}, ${cropLabel} (${merged.quantity} ${merged.unit}), ${chosenSlot.slotDate} (${chosenSlot.timeWindow})। क्या मैं यह बुकिंग पक्की करूँ?`,
    };

    res.json({
      reply: confirmReply[lang],
      action: 'confirm_summary',
      state: nextState,
      summary,
    });
    return;
  }

  // Fallback for unknown phrasing
  const fallbackReply = {
    en: 'I can help you book a procurement slot or show your booking ticket. Try saying: "Book a slot for 500 kg of paddy at the nearest centre tomorrow" or "Show my ticket".',
    te: 'నేను మీకు స్లాట్ బుక్ చేయడంలో లేదా మీ బుకింగ్ టికెట్ చూపించడంలో సహాయం చేయగలను. ఉదా: "రేపు సమీప కేంద్రంలో 500 కిలోల వరి స్లాట్ బుక్ చేయి" లేదా "నా బుకింగ్ టికెట్ చూపించు".',
    hi: 'मैं स्लॉट बुक करने या आपकी बुकिंग टिकट दिखाने में मदद कर सकता हूँ। जैसे कहें: "कल नज़दीकी केंद्र में 500 किलो धान का स्लॉट बुक करें" या "मेरी बुकिंग टिकट दिखाओ"।',
  };
  res.json({ reply: fallbackReply[lang], action: 'info', state: prevDraft });
});

// Platform Admin Endpoints
app.get('/api/admin/users', requireAuth, requireRole('platform_admin'), async (_req: Request, res: Response) => {
  const rows = await db.select().from(users).orderBy(desc(users.createdAt));
  res.json({ users: rows.map((u) => sanitizeUser(u)) });
});

const roleUpdateSchema = z.object({
  role: z.enum(['farmer', 'centre_admin', 'platform_admin']),
  managedCentreId: z.number().int().positive().nullable().optional(),
});

app.put('/api/admin/users/:id/role', requireAuth, requireRole('platform_admin'), async (req: Request, res: Response) => {
  const id = Number(req.params.id);
  const parsed = roleUpdateSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid role payload.' });
    return;
  }
  const [updated] = await db
    .update(users)
    .set({
      role: parsed.data.role,
      managedCentreId: parsed.data.managedCentreId ?? null,
      updatedAt: new Date(),
    })
    .where(eq(users.id, id))
    .returning();
  res.json({ user: updated });
});

const announcementSchema = z.object({
  title: z.string().min(3).max(160),
  body: z.string().min(5).max(1000),
  severity: z.enum(['info', 'warning', 'urgent']).default('info'),
  centreId: z.number().int().positive().nullable().optional(),
});

app.post('/api/admin/announcements', requireAuth, requireRole('centre_admin', 'platform_admin'), async (req: Request, res: Response) => {
  const parsed = announcementSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid announcement.' });
    return;
  }
  const [created] = await db
    .insert(announcements)
    .values({
      title: parsed.data.title,
      body: parsed.data.body,
      severity: parsed.data.severity,
      centreId: parsed.data.centreId ?? null,
      createdByUid: req.authUser!.uid,
    })
    .returning();
  await sendDemoSms(db, {
    userId: null,
    mobile: '',
    eventType: 'announcement',
    kind: 'announcement',
    title: parsed.data.title,
    message: parsed.data.body,
  });
  res.status(201).json({ announcement: created });
});

// Create HTTP server & attach WebSocket bridge for Gemini Live API
const server = http.createServer(app);
const wss = new WebSocketServer({ server, path: '/live' });

wss.on('connection', async (clientWs: WebSocket) => {
  let session: Awaited<ReturnType<typeof liveAi.live.connect>> | null = null;
  let closed = false;

  const sendJson = (payload: Record<string, unknown>) => {
    if (clientWs.readyState === clientWs.OPEN) {
      clientWs.send(JSON.stringify(payload));
    }
  };

  try {
    if (!process.env.GEMINI_API_KEY) {
      sendJson({ type: 'error', message: 'Live voice is unavailable because GEMINI_API_KEY is not configured.' });
      clientWs.close();
      return;
    }

    session = await liveAi.live.connect({
      model: 'gemini-4-live',
      config: {
        responseModalities: [Modality.AUDIO],
        inputAudioTranscription: {},
        outputAudioTranscription: {},
        systemInstruction:
          'You are the farmgain voice helper for Indian farmers across Andhra Pradesh (respond clearly in English, Telugu, or Hindi matching the user). Help farmers understand where to sell crops: clearly separate Government MSP procurement crops (like paddy, black gram, cotton at RBKs/PACS/govt centres), Sugarcane FRP (sugar mills), and Marketplace-only crops (like curry leaves, gongura, spinach, tomato, mango sold at Rythu Bazaars, wholesale markets, and private buyers). Keep replies concise, warm, and practical.',
      },
      callbacks: {
        onopen: () => {
          sendJson({ type: 'ready' });
        },
        onmessage: (msg) => {
          const content = msg.serverContent;
          if (!content) return;
          if (content.interrupted) {
            sendJson({ type: 'interrupted' });
          }
          if (content.inputTranscription?.text) {
            sendJson({ type: 'user_transcript', text: content.inputTranscription.text });
          }
          if (content.outputTranscription?.text) {
            sendJson({ type: 'model_transcript', text: content.outputTranscription.text });
          }
          const parts = content.modelTurn?.parts || [];
          for (const p of parts) {
            if (p.inlineData?.data) {
              sendJson({
                type: 'audio',
                data: p.inlineData.data,
                mimeType: p.inlineData.mimeType || 'audio/pcm;rate=24000',
              });
            }
          }
          if (content.turnComplete) {
            sendJson({ type: 'turn_complete' });
          }
        },
        onerror: (err) => {
          sendJson({ type: 'error', message: err?.message || 'Voice session error.' });
        },
        onclose: () => {
          if (!closed) {
            sendJson({ type: 'closed' });
            clientWs.close();
          }
        },
      },
    });
  } catch (err: unknown) {
    sendJson({ type: 'error', message: err instanceof Error ? err.message : 'Failed to connect voice session.' });
    clientWs.close();
    return;
  }

  clientWs.on('message', (raw) => {
    if (!session || closed) return;
    try {
      const msg = JSON.parse(raw.toString()) as { type: string; data?: string; text?: string };
      if (msg.type === 'audio' && msg.data) {
        session.sendRealtimeInput({
          audio: { data: msg.data, mimeType: 'audio/pcm;rate=16000' },
        });
      } else if (msg.type === 'text' && msg.text) {
        session.sendRealtimeInput({ text: msg.text });
      } else if (msg.type === 'audio_stream_end') {
        session.sendRealtimeInput({ audioStreamEnd: true });
      }
    } catch {
      // Ignore malformed client frames
    }
  });

  clientWs.on('close', () => {
    closed = true;
    try {
      session?.close();
    } catch {
      // Ignore close error
    }
  });
});

// Mount Vite middleware in dev or serve static dist in production
async function start() {
  await initDatabase();
  await ensureSchemaUpgrades();
  if (!isProduction) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`farmgain server running on http://localhost:${PORT}`);
  });
}

start().catch((err) => {
  console.error('Failed to start farmgain server:', err);
  process.exit(1);
});
