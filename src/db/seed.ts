import 'dotenv/config';
import { eq, sql } from 'drizzle-orm';
import { db } from './index.ts';
import {
  analyticsEvents,
  announcements,
  bookings,
  centreCrops,
  centres,
  cropCategories,
  crops,
  marketPrices,
  notifications,
  slots,
  users,
} from './schema.ts';
import {
  CENTRES_SEED,
  CROP_CATEGORIES_SEED,
  CROPS_SEED,
  PRICE_COMPARISONS_SEED,
} from './seed-data.ts';

function dateOffset(days: number): string {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

const TIME_WINDOWS = [
  '07:00 - 09:00',
  '09:00 - 11:00',
  '11:00 - 13:00',
  '14:00 - 16:00',
  '16:00 - 18:00',
];

export async function runSeed() {
  console.log('Seeding farmgain database...');

  // 1. Crop Categories
  for (const cat of CROP_CATEGORIES_SEED) {
    await db
      .insert(cropCategories)
      .values(cat)
      .onConflictDoUpdate({
        target: cropCategories.slug,
        set: {
          nameEn: cat.nameEn,
          nameTe: cat.nameTe,
          nameHi: cat.nameHi,
          procurementType: cat.procurementType,
          imageUrl: cat.imageUrl,
          sortOrder: cat.sortOrder,
        },
      });
  }

  // 2. Crops
  for (const crop of CROPS_SEED) {
    await db
      .insert(crops)
      .values({ ...crop, isDemoData: true })
      .onConflictDoUpdate({
        target: crops.slug,
        set: {
          categorySlug: crop.categorySlug,
          nameEn: crop.nameEn,
          nameTe: crop.nameTe,
          nameHi: crop.nameHi,
          procurementType: crop.procurementType,
          sellingChannels: crop.sellingChannels,
          eligibilityNoteEn: crop.eligibilityNoteEn,
          eligibilityNoteTe: crop.eligibilityNoteTe,
          eligibilityNoteHi: crop.eligibilityNoteHi,
          defaultUnit: crop.defaultUnit,
          season: crop.season,
        },
      });
  }

  // 3. Centres & Verified Crop Acceptance
  const centreIdsByCode: Record<string, number> = {};
  for (const c of CENTRES_SEED) {
    const { accepted, ...centreRow } = c;
    const [inserted] = await db
      .insert(centres)
      .values(centreRow)
      .onConflictDoUpdate({
        target: centres.code,
        set: {
          name: centreRow.name,
          nameTe: centreRow.nameTe,
          type: centreRow.type,
          channelKind: centreRow.channelKind,
          address: centreRow.address,
          village: centreRow.village,
          district: centreRow.district,
          state: centreRow.state,
          pincode: centreRow.pincode,
          lat: centreRow.lat,
          lng: centreRow.lng,
          phone: centreRow.phone,
          openingHours: centreRow.openingHours,
          dailyCapacityQtl: centreRow.dailyCapacityQtl,
          status: centreRow.status,
          minQtyKg: centreRow.minQtyKg,
          verified: centreRow.verified,
          isDemoData: true,
          announcement: centreRow.announcement,
        },
      })
      .returning({ id: centres.id });

    centreIdsByCode[c.code] = inserted.id;

    for (const acc of accepted) {
      await db
        .insert(centreCrops)
        .values({
          centreId: inserted.id,
          cropSlug: acc.cropSlug,
          pricePerQtl: acc.pricePerQtl,
          pricePerKg: Math.round((acc.pricePerQtl / 100) * 100) / 100,
          priceType: acc.priceType,
          sourceLabel: acc.sourceLabel,
          verified: true,
          minQtyKg: c.minQtyKg,
        })
        .onConflictDoUpdate({
          target: [centreCrops.centreId, centreCrops.cropSlug],
          set: {
            pricePerQtl: acc.pricePerQtl,
            pricePerKg: Math.round((acc.pricePerQtl / 100) * 100) / 100,
            priceType: acc.priceType,
            sourceLabel: acc.sourceLabel,
            verified: true,
            minQtyKg: c.minQtyKg,
          },
        });
    }

    // 4. Slots for next 7 days
    for (let d = 0; d < 7; d++) {
      const slotDate = dateOffset(d);
      const slotCap = Math.max(20, Math.round(c.dailyCapacityQtl / 5));
      for (let w = 0; w < TIME_WINDOWS.length; w++) {
        const timeWindow = TIME_WINDOWS[w];
        const sampleBooked =
          d === 0 && w === 0
            ? slotCap
            : d === 0 && w === 1
              ? Math.round(slotCap * 0.65)
              : d === 1 && w === 2
                ? Math.round(slotCap * 0.4)
                : 0;
        const status = sampleBooked >= slotCap ? 'full' : 'open';

        await db
          .insert(slots)
          .values({
            centreId: inserted.id,
            slotDate,
            timeWindow,
            capacityQtl: slotCap,
            bookedQtl: sampleBooked,
            status,
          })
          .onConflictDoNothing();
      }
    }
  }

  // 5. Market Prices (idempotent check)
  const existingPrices = await db.select({ count: sql<number>`count(*)::int` }).from(marketPrices);
  if ((existingPrices[0]?.count ?? 0) === 0) {
    await db.insert(marketPrices).values(
      PRICE_COMPARISONS_SEED.map((p) => ({
        ...p,
        isDemoData: true,
      })),
    );
  }

  // 6. Demo Farmers & Sample Centre Admin
  const demoUsers = [
    {
      uid: 'demo-farmer-01',
      email: 'lakshmi.demo@farmgain.example',
      role: 'farmer',
      fullName: 'Lakshmi Narayana (DEMO)',
      mobile: '+91 98480 00111',
      village: 'Dommeru',
      district: 'East Godavari',
      state: 'Andhra Pradesh',
      preferredLanguage: 'te',
      landAreaAcres: 4.5,
      primaryCrops: ['paddy', 'curry-leaves', 'gongura'],
      savedCentreIds: [centreIdsByCode['RBK-EG-01'], centreIdsByCode['RZB-RJY-06']].filter(Boolean),
      isDemoData: true,
    },
    {
      uid: 'demo-farmer-02',
      email: 'venkat.demo@farmgain.example',
      role: 'farmer',
      fullName: 'Venkata Rao (DEMO)',
      mobile: '+91 98480 00222',
      village: 'Peddapuram',
      district: 'Kakinada',
      state: 'Andhra Pradesh',
      preferredLanguage: 'en',
      landAreaAcres: 6.2,
      primaryCrops: ['paddy', 'mango', 'tomato'],
      savedCentreIds: [centreIdsByCode['GOV-KKD-03']].filter(Boolean),
      isDemoData: true,
    },
    {
      uid: 'demo-farmer-03',
      email: 'padma.demo@farmgain.example',
      role: 'farmer',
      fullName: 'Padmavathi Devi (DEMO)',
      mobile: '+91 98480 00333',
      village: 'Tanuku Rural',
      district: 'West Godavari',
      state: 'Andhra Pradesh',
      preferredLanguage: 'te',
      landAreaAcres: 3.0,
      primaryCrops: ['sugarcane', 'turmeric'],
      savedCentreIds: [centreIdsByCode['FPR-TNK-10']].filter(Boolean),
      isDemoData: true,
    },
    {
      uid: 'demo-centre-admin-01',
      email: 'rbk.admin.demo@farmgain.example',
      role: 'centre_admin',
      fullName: 'Srinivas Rao — RBK Manager (DEMO)',
      mobile: '+91 98480 00444',
      village: 'Kovvur',
      district: 'East Godavari',
      state: 'Andhra Pradesh',
      preferredLanguage: 'en',
      landAreaAcres: 0,
      primaryCrops: [],
      savedCentreIds: [],
      managedCentreId: centreIdsByCode['RBK-EG-01'] ?? null,
      isDemoData: true,
    },
  ];

  const userIdsByUid: Record<string, number> = {};
  for (const u of demoUsers) {
    const [row] = await db
      .insert(users)
      .values(u)
      .onConflictDoUpdate({
        target: users.uid,
        set: { fullName: u.fullName, managedCentreId: u.managedCentreId ?? null },
      })
      .returning({ id: users.id });
    userIdsByUid[u.uid] = row.id;
  }

  // 7. Sample Bookings
  const existingBookings = await db.select({ count: sql<number>`count(*)::int` }).from(bookings);
  if ((existingBookings[0]?.count ?? 0) === 0) {
    const kovvurId = centreIdsByCode['RBK-EG-01'];
    const rythuId = centreIdsByCode['RZB-RJY-06'];
    const tanukuId = centreIdsByCode['FPR-TNK-10'];
    const kakinadaId = centreIdsByCode['GOV-KKD-03'];

    const kovvurSlots = await db.select().from(slots).where(eq(slots.centreId, kovvurId)).limit(10);
    const rythuSlots = await db.select().from(slots).where(eq(slots.centreId, rythuId)).limit(6);
    const tanukuSlots = await db.select().from(slots).where(eq(slots.centreId, tanukuId)).limit(6);
    const kakinadaSlots = await db.select().from(slots).where(eq(slots.centreId, kakinadaId)).limit(6);

    if (kovvurSlots.length >= 6 && rythuSlots.length >= 2 && tanukuSlots.length >= 2 && kakinadaSlots.length >= 2) {
      await db.insert(bookings).values([
        {
          bookingCode: 'FG-DEMO-1001',
          userId: userIdsByUid['demo-farmer-01'],
          centreId: kovvurId,
          slotId: kovvurSlots[6].id,
          cropSlug: 'paddy',
          quantityInput: 25,
          unitInput: 'quintal',
          quantityQtl: 25,
          status: 'confirmed',
          optInEarlier: true,
          proposedSlotId: kovvurSlots[2].id,
          proposedNote: 'Earlier slot opened after a cancellation (DEMO offer)',
          notes: 'Tractor trailer delivery',
          isDemoData: true,
        },
        {
          bookingCode: 'FG-DEMO-1002',
          userId: userIdsByUid['demo-farmer-01'],
          centreId: rythuId,
          slotId: rythuSlots[1].id,
          cropSlug: 'curry-leaves',
          quantityInput: 40,
          unitInput: 'kg',
          quantityQtl: 0.4,
          status: 'completed',
          optInEarlier: false,
          notes: 'Fresh morning bundles',
          isDemoData: true,
        },
        {
          bookingCode: 'FG-DEMO-1003',
          userId: userIdsByUid['demo-farmer-02'],
          centreId: kakinadaId,
          slotId: kakinadaSlots[3].id,
          cropSlug: 'paddy',
          quantityInput: 40,
          unitInput: 'quintal',
          quantityQtl: 40,
          status: 'confirmed',
          optInEarlier: true,
          notes: 'Grade A paddy lot',
          isDemoData: true,
        },
        {
          bookingCode: 'FG-DEMO-1004',
          userId: userIdsByUid['demo-farmer-03'],
          centreId: tanukuId,
          slotId: tanukuSlots[2].id,
          cropSlug: 'sugarcane',
          quantityInput: 12,
          unitInput: 'tonne',
          quantityQtl: 120,
          status: 'pending',
          optInEarlier: true,
          notes: 'FRP mill weighment',
          isDemoData: true,
        },
        {
          bookingCode: 'FG-DEMO-1005',
          userId: userIdsByUid['demo-farmer-02'],
          centreId: kovvurId,
          slotId: kovvurSlots[4].id,
          cropSlug: 'maize',
          quantityInput: 18,
          unitInput: 'quintal',
          quantityQtl: 18,
          status: 'cancelled',
          optInEarlier: false,
          notes: 'Rescheduling for harvest completion',
          isDemoData: true,
        },
      ]);
    }
  }

  // 8. Sample Announcements & Broadcast Notifications
  const existingAnnouncements = await db.select({ count: sql<number>`count(*)::int` }).from(announcements);
  if ((existingAnnouncements[0]?.count ?? 0) === 0) {
    await db.insert(announcements).values([
      {
        centreId: centreIdsByCode['RBK-EG-01'],
        title: 'DEMO: Kharif Paddy Moisture Testing Window',
        body: 'Sample notice — Kovvur RBK conducts moisture checks from 8:00 AM daily. Confirmed slot holders receive priority weighment.',
        severity: 'important',
        createdByUid: 'demo-centre-admin-01',
      },
      {
        centreId: centreIdsByCode['RZB-RJY-06'],
        title: 'DEMO: Leafy Vegetable Morning Intake Open',
        body: 'Sample notice — Curry leaves, gongura, coriander, and spinach stalls open from 5:30 AM at Rajahmundry Rythu Bazaar.',
        severity: 'info',
        createdByUid: 'demo-centre-admin-01',
      },
    ]);
  }

  const existingNotifs = await db.select({ count: sql<number>`count(*)::int` }).from(notifications);
  if ((existingNotifs[0]?.count ?? 0) === 0) {
    await db.insert(notifications).values([
      {
        userId: null,
        title: 'DEMO: Platform Ready for Slot Booking',
        message: 'Sample procurement centres, RBKs, PACS, and Rythu Bazaars across the Godavari region are loaded for demonstration.',
        kind: 'announcement',
        actionStatus: 'none',
        smsChannelStatus: 'sms_unconfigured',
        isRead: false,
      },
      {
        userId: null,
        title: 'DEMO: External SMS Gateway Notice',
        message: 'In-app notifications are active. Configure SMS_PROVIDER_API_KEY on the server to enable real SMS alerts.',
        kind: 'sms_demo',
        actionStatus: 'none',
        smsChannelStatus: 'sms_unconfigured',
        isRead: false,
      },
    ]);
  }

  // 9. Sample Analytics Events
  const existingEvents = await db.select({ count: sql<number>`count(*)::int` }).from(analyticsEvents);
  if ((existingEvents[0]?.count ?? 0) === 0) {
    const sampleEvents = [
      { eventType: 'crop_select', entitySlug: 'paddy', district: 'East Godavari' },
      { eventType: 'crop_select', entitySlug: 'paddy', district: 'West Godavari' },
      { eventType: 'crop_select', entitySlug: 'paddy', district: 'Kakinada' },
      { eventType: 'crop_select', entitySlug: 'curry-leaves', district: 'East Godavari' },
      { eventType: 'crop_select', entitySlug: 'curry-leaves', district: 'East Godavari' },
      { eventType: 'crop_select', entitySlug: 'gongura', district: 'Konaseema' },
      { eventType: 'crop_select', entitySlug: 'tomato', district: 'Kakinada' },
      { eventType: 'crop_select', entitySlug: 'sugarcane', district: 'West Godavari' },
      { eventType: 'crop_select', entitySlug: 'mango', district: 'Konaseema' },
      { eventType: 'centre_view', entitySlug: 'RBK-EG-01', district: 'East Godavari' },
      { eventType: 'centre_view', entitySlug: 'RBK-EG-01', district: 'East Godavari' },
      { eventType: 'centre_view', entitySlug: 'RZB-RJY-06', district: 'East Godavari' },
      { eventType: 'centre_view', entitySlug: 'RZB-RJY-06', district: 'East Godavari' },
      { eventType: 'centre_view', entitySlug: 'PACS-EG-02', district: 'East Godavari' },
      { eventType: 'centre_view', entitySlug: 'FPR-TNK-10', district: 'West Godavari' },
      { eventType: 'booking_created', entitySlug: 'paddy', district: 'East Godavari' },
      { eventType: 'booking_created', entitySlug: 'curry-leaves', district: 'East Godavari' },
      { eventType: 'booking_created', entitySlug: 'sugarcane', district: 'West Godavari' },
    ];
    await db.insert(analyticsEvents).values(sampleEvents);
  }

  console.log('farmgain seed complete.');
}

if (import.meta.url === `file://${process.argv[1]}`) {
  runSeed()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('Seed failed:', err);
      process.exit(1);
    });
}
