import { getTableColumns, getTableName, type SQL } from 'drizzle-orm';
import { PgDialect, type PgTable } from 'drizzle-orm/pg-core';
import {
  CENTRES_SEED,
  CROP_CATEGORIES_SEED,
  CROPS_SEED,
  PRICE_COMPARISONS_SEED,
} from './seed-data.ts';

type Row = Record<string, unknown>;
type TableMeta = {
  tableName: string;
  jsToSql: Record<string, string>;
  sqlToJs: Record<string, string>;
  defaults: Record<string, () => unknown>;
};

const dialect = new PgDialect();

function getTableMeta(table: PgTable): TableMeta {
  const tableName = getTableName(table);
  const cols = getTableColumns(table);
  const jsToSql: Record<string, string> = {};
  const sqlToJs: Record<string, string> = {};
  const defaults: Record<string, () => unknown> = {};

  for (const [jsKey, col] of Object.entries(cols)) {
    jsToSql[jsKey] = col.name;
    sqlToJs[col.name] = jsKey;
    if (col.hasDefault) {
      if (col.default !== undefined) {
        const val = col.default;
        defaults[jsKey] = () => (Array.isArray(val) ? [...val] : val);
      } else if (col.dataType === 'date') {
        defaults[jsKey] = () => new Date();
      }
    }
  }
  return { tableName, jsToSql, sqlToJs, defaults };
}

function isSqlObj(val: unknown): val is SQL {
  return Boolean(val && typeof val === 'object' && 'queryChunks' in val);
}

function toComparable(val: unknown): unknown {
  if (val instanceof Date) return val.getTime();
  if (typeof val === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(val)) {
    const ms = Date.parse(val);
    if (!Number.isNaN(ms)) return ms;
  }
  return val;
}

// Tokenizer & recursive-descent evaluator for Drizzle-compiled PgDialect SQL
type Tok =
  | { type: 'ident'; value: string }
  | { type: 'str'; value: string }
  | { type: 'num'; value: number }
  | { type: 'param'; value: number }
  | { type: 'op'; value: string }
  | { type: 'lp' | 'rp' | 'comma' };

function tokenizeSql(src: string): Tok[] {
  const toks: Tok[] = [];
  let i = 0;
  while (i < src.length) {
    const ch = src[i];
    if (/\s/.test(ch)) {
      i++;
      continue;
    }
    if (ch === '(') {
      toks.push({ type: 'lp' });
      i++;
      continue;
    }
    if (ch === ')') {
      toks.push({ type: 'rp' });
      i++;
      continue;
    }
    if (ch === ',') {
      toks.push({ type: 'comma' });
      i++;
      continue;
    }
    if (ch === '"') {
      let j = i + 1;
      let ident = '';
      while (j < src.length && src[j] !== '"') {
        ident += src[j++];
      }
      if (src[j + 1] === '.' && src[j + 2] === '"') {
        j += 3;
        ident = '';
        while (j < src.length && src[j] !== '"') {
          ident += src[j++];
        }
      }
      toks.push({ type: 'ident', value: ident });
      i = j + 1;
      continue;
    }
    if (ch === "'") {
      let j = i + 1;
      let str = '';
      while (j < src.length) {
        if (src[j] === "'" && src[j + 1] === "'") {
          str += "'";
          j += 2;
        } else if (src[j] === "'") {
          break;
        } else {
          str += src[j++];
        }
      }
      toks.push({ type: 'str', value: str });
      i = j + 1;
      continue;
    }
    if (ch === '$') {
      let j = i + 1;
      while (j < src.length && /\d/.test(src[j])) j++;
      toks.push({ type: 'param', value: Number(src.slice(i + 1, j)) });
      i = j;
      continue;
    }
    if (/\d/.test(ch) || (ch === '-' && /\d/.test(src[i + 1] || ''))) {
      let j = i;
      if (src[j] === '-') j++;
      while (j < src.length && /[\d.]/.test(src[j])) j++;
      toks.push({ type: 'num', value: Number(src.slice(i, j)) });
      i = j;
      continue;
    }
    const two = src.slice(i, i + 2);
    if (two === '!=' || two === '<>' || two === '>=' || two === '<=') {
      toks.push({ type: 'op', value: two });
      i += 2;
      continue;
    }
    if ('=><+-'.includes(ch)) {
      toks.push({ type: 'op', value: ch });
      i++;
      continue;
    }
    if (/[a-zA-Z_]/.test(ch)) {
      let j = i;
      while (j < src.length && /[a-zA-Z0-9_]/.test(src[j])) j++;
      toks.push({ type: 'ident', value: src.slice(i, j) });
      i = j;
      continue;
    }
    i++;
  }
  return toks;
}

function evalCompiledExpr(sqlStr: string, params: unknown[], row: Row, meta: TableMeta): unknown {
  const toks = tokenizeSql(sqlStr);
  let pos = 0;
  const peek = () => toks[pos];
  const next = () => toks[pos++];

  function parseOr(): unknown {
    let left = parseAnd();
    while (peek()?.type === 'ident' && (peek() as { value: string }).value.toLowerCase() === 'or') {
      next();
      const right = parseAnd();
      left = Boolean(left) || Boolean(right);
    }
    return left;
  }

  function parseAnd(): unknown {
    let left = parseCmp();
    while (peek()?.type === 'ident' && (peek() as { value: string }).value.toLowerCase() === 'and') {
      next();
      const right = parseCmp();
      left = Boolean(left) && Boolean(right);
    }
    return left;
  }

  function parseCmp(): unknown {
    const left = parseAdd();
    const t = peek();
    if (t?.type === 'ident' && t.value.toLowerCase() === 'is') {
      next();
      let negated = false;
      if (peek()?.type === 'ident' && (peek() as { value: string }).value.toLowerCase() === 'not') {
        next();
        negated = true;
      }
      if (peek()?.type === 'ident' && (peek() as { value: string }).value.toLowerCase() === 'null') {
        next();
      }
      const isNullVal = left === null || left === undefined;
      return negated ? !isNullVal : isNullVal;
    }
    if (t?.type === 'op' && ['=', '!=', '<>', '>', '<', '>=', '<='].includes(t.value)) {
      next();
      const right = parseAdd();
      const l = toComparable(left);
      const r = toComparable(right);
      switch (t.value) {
        case '=':
          return l === r;
        case '!=':
        case '<>':
          return l !== r;
        case '>':
          return (l as number | string) > (r as number | string);
        case '<':
          return (l as number | string) < (r as number | string);
        case '>=':
          return (l as number | string) >= (r as number | string);
        case '<=':
          return (l as number | string) <= (r as number | string);
      }
    }
    return left;
  }

  function parseAdd(): unknown {
    let left = parsePrimary();
    while (peek()?.type === 'op' && ((peek() as { value: string }).value === '+' || (peek() as { value: string }).value === '-')) {
      const op = (next() as { value: string }).value;
      const right = parsePrimary();
      left = op === '+' ? Number(left ?? 0) + Number(right ?? 0) : Number(left ?? 0) - Number(right ?? 0);
    }
    return left;
  }

  function parsePrimary(): unknown {
    const t = next();
    if (!t) return undefined;
    if (t.type === 'lp') {
      const val = parseOr();
      if (peek()?.type === 'rp') next();
      return val;
    }
    if (t.type === 'param') return params[t.value - 1];
    if (t.type === 'str') return t.value;
    if (t.type === 'num') return t.value;
    if (t.type === 'ident') {
      const lower = t.value.toLowerCase();
      if (lower === 'true') return true;
      if (lower === 'false') return false;
      if (lower === 'null') return null;
      if (lower === 'greatest' && peek()?.type === 'lp') {
        next();
        const args: number[] = [];
        while (peek() && peek()?.type !== 'rp') {
          args.push(Number(parseAdd() ?? 0));
          if (peek()?.type === 'comma') next();
        }
        if (peek()?.type === 'rp') next();
        return Math.max(...args);
      }
      const jsKey = meta.sqlToJs[t.value] ?? t.value;
      return row[jsKey];
    }
    return undefined;
  }

  return parseOr();
}

function projectRow(row: Row, selection?: Record<string, unknown>): Row {
  if (!selection) return { ...row };
  const out: Row = {};
  for (const [alias, col] of Object.entries(selection)) {
    const colName = (col as { name?: string })?.name;
    if (colName) {
      // Find matching property on row by comparing against camelCase / raw key
      if (alias in row) out[alias] = row[alias];
      else {
        const camel = colName.replace(/_([a-z])/g, (_, ch: string) => ch.toUpperCase());
        out[alias] = row[camel];
      }
    } else {
      out[alias] = row[alias];
    }
  }
  return out;
}

class MemoryStore {
  tables = new Map<string, Row[]>();
  seqs = new Map<string, number>();

  getTable(name: string): Row[] {
    let arr = this.tables.get(name);
    if (!arr) {
      arr = [];
      this.tables.set(name, arr);
    }
    return arr;
  }

  nextId(name: string): number {
    const next = (this.seqs.get(name) || 0) + 1;
    this.seqs.set(name, next);
    return next;
  }

  insertRaw(name: string, row: Row): Row {
    const rows = this.getTable(name);
    const id = row.id != null ? Number(row.id) : this.nextId(name);
    if (id > (this.seqs.get(name) || 0)) this.seqs.set(name, id);
    const copy: Row = { ...row, id };
    rows.push(copy);
    return copy;
  }

  snapshot() {
    const tablesCopy = new Map<string, Row[]>();
    for (const [k, v] of this.tables.entries()) {
      tablesCopy.set(k, v.map((r) => ({ ...r })));
    }
    return { tables: tablesCopy, seqs: new Map(this.seqs) };
  }

  restore(snap: { tables: Map<string, Row[]>; seqs: Map<string, number> }) {
    this.tables = snap.tables;
    this.seqs = snap.seqs;
  }
}

import { generateSlotWindows } from '../utils/procurement.ts';

function dateOffset(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function createSeededStore(): MemoryStore {
  const store = new MemoryStore();

  // 1. Crop categories
  for (const cat of CROP_CATEGORIES_SEED) {
    store.insertRaw('crop_categories', { ...cat });
  }

  // 2. Crops
  for (const crop of CROPS_SEED) {
    store.insertRaw('crops', { ...crop, isDemoData: true });
  }

  // 3. Centres, slot configs, crop-wise capacities, and 7 days of ordered non-overlapping slots
  const centreIdsByCode: Record<string, number> = {};
  for (const c of CENTRES_SEED) {
    const { accepted, ...centreRow } = c;
    const inserted = store.insertRaw('centres', {
      ...centreRow,
      ownerUid: null,
      updatedAt: new Date(),
    });
    const centreId = Number(inserted.id);
    centreIdsByCode[c.code] = centreId;

    const isProc = c.channelKind === 'procurement';
    const openingTime = isProc ? '09:00' : '06:00';
    const closingTime = isProc ? '17:00' : '14:00';
    const breakStartTime = isProc ? '13:00' : null;
    const breakEndTime = isProc ? '14:00' : null;
    const slotDurationMinutes = 60;
    const maxFarmersPerSlot = isProc ? 15 : 25;
    const maxQuantityKgPerSlot = Math.max(2000, Math.round((c.dailyCapacityQtl * 100) / 7));

    store.insertRaw('centre_slot_configs', {
      centreId,
      openingTime,
      closingTime,
      slotDurationMinutes,
      breakStartTime,
      breakEndTime,
      maxFarmersPerSlot,
      maxQuantityKgPerSlot,
      holidays: [],
      nonWorkingDays: isProc ? [0] : [],
      updatedAt: new Date(),
    });

    const totalKg = Math.max(10000, Math.round(c.dailyCapacityQtl * 100));
    accepted.forEach((acc, idx) => {
      const shareFactor = idx === 0 ? 0.55 : idx === 1 ? 0.3 : 0.2;
      const maxDailyCapacityKg = Math.max(5000, Math.round((totalKg * shareFactor) / 500) * 500);
      const expectedDailyTargetKg = Math.round((maxDailyCapacityKg * 0.8) / 500) * 500;
      const actualReceivedKg = c.code === 'RBK-EG-01' && acc.cropSlug === 'paddy'
        ? Math.round(maxDailyCapacityKg * 0.35)
        : Math.round(maxDailyCapacityKg * 0.15);
      const alreadyBookedKg = c.code === 'RBK-EG-01' && acc.cropSlug === 'paddy'
        ? 2500
        : Math.round(maxDailyCapacityKg * 0.1);
      const maxFarmerQtyKg = isProc ? 10000 : 5000;

      store.insertRaw('centre_crops', {
        centreId,
        cropSlug: acc.cropSlug,
        pricePerQtl: acc.pricePerQtl,
        pricePerKg: Math.round((acc.pricePerQtl / 100) * 100) / 100,
        priceType: acc.priceType,
        sourceLabel: acc.sourceLabel,
        verified: true,
        minQtyKg: c.minQtyKg,
        maxFarmerQtyKg,
        maxDailyCapacityKg,
        expectedDailyTargetKg,
        alreadyBookedKg,
        actualReceivedKg,
        acceptanceStatus: c.status === 'closed' ? 'closed' : c.status === 'paused' ? 'paused' : 'active',
        openingTime,
        closingTime,
        dailyOperationalStatus: 'available',
        updatedAt: new Date(),
      });
    });

    const windows = generateSlotWindows({
      openingTime,
      closingTime,
      slotDurationMinutes,
      breakStartTime,
      breakEndTime,
      maxFarmersPerSlot,
      maxQuantityKgPerSlot,
    });

    for (let d = 0; d < 7; d++) {
      const slotDate = dateOffset(d);
      const dow = new Date(`${slotDate}T00:00:00`).getDay();
      if (isProc && dow === 0) continue; // Respect Sunday holiday for procurement centres
      for (let w = 0; w < windows.length; w++) {
        const win = windows[w];
        const sampleBooked =
          d === 1 && w === 0
            ? Math.round(win.capacityQtl * 0.65)
            : d === 1 && w === 1
              ? win.capacityQtl
              : d === 2 && w === 2
                ? Math.round(win.capacityQtl * 0.35)
                : 0;
        const sampleFarmers = sampleBooked > 0 ? Math.max(1, Math.round(sampleBooked / 10)) : 0;
        store.insertRaw('slots', {
          centreId,
          cropSlug: null,
          slotDate,
          timeWindow: win.timeWindow,
          capacityQtl: win.capacityQtl,
          bookedQtl: sampleBooked,
          maxFarmers: win.maxFarmers,
          bookedFarmers: sampleFarmers,
          slotDurationMinutes,
          status: sampleBooked >= win.capacityQtl ? 'full' : 'open',
        });
      }
    }
  }

  // 4. Market prices
  for (const p of PRICE_COMPARISONS_SEED) {
    store.insertRaw('market_prices', { ...p, isDemoData: true });
  }

  // 5. Demo users
  const demoUsers = [
    {
      uid: 'demo-farmer-01',
      email: 'lakshmi.demo@farmgain.example',
      role: 'farmer',
      fullName: 'Lakshmi Narayana (DEMO)',
      mobile: '+91 98480 00111',
      passwordHash: null,
      village: 'Dommeru',
      district: 'East Godavari',
      state: 'Andhra Pradesh',
      preferredLanguage: 'en',
      landAreaAcres: 4.5,
      primaryCrops: ['paddy', 'curry-leaves', 'gongura'],
      savedCentreIds: [centreIdsByCode['RBK-EG-01'], centreIdsByCode['RZB-RJY-06']].filter(Boolean),
      optInEarlierSlots: true,
      managedCentreId: null,
      isDemoData: true,
    },
    {
      uid: 'demo-farmer-02',
      email: 'venkat.demo@farmgain.example',
      role: 'farmer',
      fullName: 'Venkata Rao (DEMO)',
      mobile: '+91 98480 00222',
      passwordHash: null,
      village: 'Peddapuram',
      district: 'Kakinada',
      state: 'Andhra Pradesh',
      preferredLanguage: 'en',
      landAreaAcres: 6.2,
      primaryCrops: ['paddy', 'mango', 'tomato'],
      savedCentreIds: [centreIdsByCode['GOV-KKD-03']].filter(Boolean),
      optInEarlierSlots: true,
      managedCentreId: null,
      isDemoData: true,
    },
    {
      uid: 'demo-farmer-03',
      email: 'padma.demo@farmgain.example',
      role: 'farmer',
      fullName: 'Padmavathi Devi (DEMO)',
      mobile: '+91 98480 00333',
      passwordHash: null,
      village: 'Tanuku Rural',
      district: 'West Godavari',
      state: 'Andhra Pradesh',
      preferredLanguage: 'te',
      landAreaAcres: 3.0,
      primaryCrops: ['sugarcane', 'turmeric'],
      savedCentreIds: [centreIdsByCode['FPR-TNK-10']].filter(Boolean),
      optInEarlierSlots: true,
      managedCentreId: null,
      isDemoData: true,
    },
    {
      uid: 'demo-centre-admin-01',
      email: 'rbk.admin.demo@farmgain.example',
      role: 'centre_admin',
      fullName: 'Srinivas Rao — RBK Manager (DEMO)',
      mobile: '+91 98480 00444',
      passwordHash: null,
      village: 'Kovvur',
      district: 'East Godavari',
      state: 'Andhra Pradesh',
      preferredLanguage: 'en',
      landAreaAcres: 0,
      primaryCrops: [],
      savedCentreIds: [],
      optInEarlierSlots: true,
      managedCentreId: centreIdsByCode['RBK-EG-01'] ?? null,
      isDemoData: true,
    },
  ];
  const userIdsByUid: Record<string, number> = {};
  for (const u of demoUsers) {
    const row = store.insertRaw('users', {
      ...u,
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    userIdsByUid[u.uid] = Number(row.id);
  }

  // 6. Demo bookings (including one accepted & paid booking with a real payment receipt)
  const kovvurId = centreIdsByCode['RBK-EG-01'];
  const rythuId = centreIdsByCode['RZB-RJY-06'];
  const tanukuId = centreIdsByCode['FPR-TNK-10'];
  const kakinadaId = centreIdsByCode['GOV-KKD-03'];
  const allSlots = store.getTable('slots');
  const kovvurSlots = allSlots.filter((s) => s.centreId === kovvurId);
  const rythuSlots = allSlots.filter((s) => s.centreId === rythuId);
  const tanukuSlots = allSlots.filter((s) => s.centreId === tanukuId);
  const kakinadaSlots = allSlots.filter((s) => s.centreId === kakinadaId);

  const now = new Date();
  const sampleBookings = [
    {
      bookingCode: 'FG-DEMO-1001',
      userId: userIdsByUid['demo-farmer-01'],
      centreId: kovvurId,
      slotId: kovvurSlots[8]?.id ?? kovvurSlots[0]?.id,
      cropSlug: 'paddy',
      quantityInput: 25,
      unitInput: 'quintal',
      quantityQtl: 25,
      quantityKg: 2500,
      status: 'confirmed',
      optInEarlier: true,
      proposedSlotId: kovvurSlots[2]?.id ?? null,
      proposedNote: 'Earlier slot opened after a cancellation (DEMO offer)',
      notes: 'Tractor trailer delivery',
      verificationToken: 'FG1001AB',
      inspectionStatus: 'pending_inspection',
      paymentStatus: 'unpaid',
      paymentId: null,
    },
    {
      bookingCode: 'FG-DEMO-1002',
      userId: userIdsByUid['demo-farmer-01'],
      centreId: rythuId,
      slotId: rythuSlots[1]?.id ?? rythuSlots[0]?.id,
      cropSlug: 'curry-leaves',
      quantityInput: 40,
      unitInput: 'kg',
      quantityQtl: 0.4,
      quantityKg: 40,
      status: 'completed',
      optInEarlier: false,
      proposedSlotId: null,
      proposedNote: '',
      notes: 'Fresh morning bundles',
      verificationToken: 'FG1002CD',
      inspectionStatus: 'accepted',
      actualCropSlug: 'curry-leaves',
      measuredWeightKg: 40,
      acceptedWeightKg: 40,
      cropGrade: 'Grade A',
      moisturePercent: null,
      inspectionRemarks: 'Fresh morning bundles accepted.',
      inspectedAt: now,
      inspectedByUid: 'demo-centre-admin-01',
      paymentStatus: 'paid',
      paymentId: 1,
    },
    {
      bookingCode: 'FG-DEMO-1003',
      userId: userIdsByUid['demo-farmer-02'],
      centreId: kakinadaId,
      slotId: kakinadaSlots[3]?.id ?? kakinadaSlots[0]?.id,
      cropSlug: 'paddy',
      quantityInput: 40,
      unitInput: 'quintal',
      quantityQtl: 40,
      quantityKg: 4000,
      status: 'confirmed',
      optInEarlier: true,
      proposedSlotId: null,
      proposedNote: '',
      notes: 'Grade A paddy lot',
      verificationToken: 'FG1003EF',
      inspectionStatus: 'pending_inspection',
      paymentStatus: 'unpaid',
      paymentId: null,
    },
    {
      bookingCode: 'FG-DEMO-1004',
      userId: userIdsByUid['demo-farmer-03'],
      centreId: tanukuId,
      slotId: tanukuSlots[2]?.id ?? tanukuSlots[0]?.id,
      cropSlug: 'sugarcane',
      quantityInput: 12,
      unitInput: 'tonne',
      quantityQtl: 120,
      quantityKg: 12000,
      status: 'confirmed',
      optInEarlier: true,
      proposedSlotId: null,
      proposedNote: '',
      notes: 'FRP mill weighment',
      verificationToken: 'FG1004GH',
      inspectionStatus: 'pending_inspection',
      paymentStatus: 'unpaid',
      paymentId: null,
    },
    {
      bookingCode: 'FG-DEMO-1005',
      userId: userIdsByUid['demo-farmer-02'],
      centreId: kovvurId,
      slotId: kovvurSlots[4]?.id ?? kovvurSlots[0]?.id,
      cropSlug: 'maize',
      quantityInput: 18,
      unitInput: 'quintal',
      quantityQtl: 18,
      quantityKg: 1800,
      status: 'cancelled',
      optInEarlier: false,
      proposedSlotId: null,
      proposedNote: '',
      notes: 'Rescheduling for harvest completion',
      verificationToken: 'FG1005JK',
      inspectionStatus: 'pending_inspection',
      paymentStatus: 'unpaid',
      paymentId: null,
    },
  ];
  for (const b of sampleBookings) {
    if (b.slotId != null) {
      const insertedB = store.insertRaw('bookings', {
        actualCropSlug: null,
        measuredWeightKg: null,
        acceptedWeightKg: null,
        cropGrade: null,
        moisturePercent: null,
        inspectionRemarks: null,
        rejectionReason: null,
        inspectedAt: null,
        inspectedByUid: null,
        ticketVerifiedAt: b.status === 'completed' ? now : null,
        arrivedAt: b.status === 'completed' ? now : null,
        completedAt: b.status === 'completed' ? now : null,
        verifiedByUid: b.status === 'completed' ? 'demo-centre-admin-01' : null,
        ticketGeneratedAt: now,
        isDemoData: true,
        createdAt: now,
        updatedAt: now,
        ...b,
      });
      store.insertRaw('booking_status_history', {
        bookingId: Number(insertedB.id),
        bookingCode: b.bookingCode,
        stage: b.status === 'cancelled' ? 'cancelled' : b.status === 'completed' ? 'paid' : 'booked',
        note: 'Initial booking record',
        actorUid: 'system',
        createdAt: now,
      });
    }
  }

  // Seed 1 completed payment receipt matching FG-DEMO-1002
  store.insertRaw('payments', {
    paymentCode: 'PAY-DEMO-1002',
    bookingId: 2,
    bookingCode: 'FG-DEMO-1002',
    userId: userIdsByUid['demo-farmer-01'],
    centreId: rythuId,
    cropSlug: 'curry-leaves',
    acceptedWeightKg: 40,
    approvedPricePerKg: 48,
    totalAmount: 1920,
    paymentMethod: 'upi',
    transactionRef: 'UPI-DEMO-481290',
    paymentDate: dateOffset(0),
    confirmedByUid: 'demo-centre-admin-01',
    confirmedByName: 'Srinivas Rao — RBK Manager (DEMO)',
    notes: 'Sample settled receipt',
    status: 'paid',
    createdAt: now,
  });

  // 7. Announcements & notifications
  store.insertRaw('announcements', {
    centreId: kovvurId,
    title: 'DEMO: Kharif Paddy Moisture Testing Window',
    body: 'Sample notice — Kovvur RBK conducts moisture checks from 9:00 AM daily. Confirmed slot holders receive priority weighment.',
    severity: 'important',
    createdByUid: 'demo-centre-admin-01',
    createdAt: now,
  });
  store.insertRaw('announcements', {
    centreId: rythuId,
    title: 'DEMO: Leafy Vegetable Morning Intake Open',
    body: 'Sample notice — Curry leaves, gongura, coriander, and spinach stalls open from 6:00 AM at Rajahmundry Rythu Bazaar.',
    severity: 'info',
    createdByUid: 'demo-centre-admin-01',
    createdAt: now,
  });

  store.insertRaw('notifications', {
    userId: null,
    title: 'DEMO: Platform Ready for Slot Booking',
    message: 'Sample procurement centres, RBKs, PACS, and Rythu Bazaars across the Godavari region are loaded for demonstration.',
    kind: 'announcement',
    relatedBookingId: null,
    proposedSlotId: null,
    actionStatus: 'none',
    smsChannelStatus: 'sent_demo',
    recipientMobileMasked: 'All Farmers',
    deliveryStatus: 'sent_demo',
    eventType: 'announcement',
    bookingCode: '',
    isRead: false,
    createdAt: now,
  });
  store.insertRaw('notifications', {
    userId: userIdsByUid['demo-farmer-01'],
    title: 'Payment Completed: PAY-DEMO-1002',
    message: 'Payment of Rs 1,920 for 40 kg Curry Leaves (FG-DEMO-1002) has been recorded via UPI (Ref: UPI-DEMO-481290).',
    kind: 'payment',
    relatedBookingId: 2,
    proposedSlotId: null,
    actionStatus: 'none',
    smsChannelStatus: 'sent_demo',
    recipientMobileMasked: '+91 ******0111',
    deliveryStatus: 'sent_demo',
    eventType: 'payment_completed',
    bookingCode: 'FG-DEMO-1002',
    isRead: false,
    createdAt: now,
  });

  // 8. Analytics events
  const sampleEvents = [
    { eventType: 'crop_select', entitySlug: 'paddy', district: 'East Godavari' },
    { eventType: 'crop_select', entitySlug: 'paddy', district: 'West Godavari' },
    { eventType: 'crop_select', entitySlug: 'paddy', district: 'Kakinada' },
    { eventType: 'crop_select', entitySlug: 'curry-leaves', district: 'East Godavari' },
    { eventType: 'crop_select', entitySlug: 'gongura', district: 'Konaseema' },
    { eventType: 'crop_select', entitySlug: 'tomato', district: 'Kakinada' },
    { eventType: 'crop_select', entitySlug: 'sugarcane', district: 'West Godavari' },
    { eventType: 'crop_select', entitySlug: 'mango', district: 'Konaseema' },
    { eventType: 'centre_view', entitySlug: 'RBK-EG-01', district: 'East Godavari' },
    { eventType: 'centre_view', entitySlug: 'RZB-RJY-06', district: 'East Godavari' },
    { eventType: 'centre_view', entitySlug: 'PACS-EG-02', district: 'East Godavari' },
    { eventType: 'centre_view', entitySlug: 'FPR-TNK-10', district: 'West Godavari' },
    { eventType: 'booking_created', entitySlug: 'paddy', district: 'East Godavari' },
    { eventType: 'booking_created', entitySlug: 'curry-leaves', district: 'East Godavari' },
    { eventType: 'booking_created', entitySlug: 'sugarcane', district: 'West Godavari' },
  ];
  for (const ev of sampleEvents) {
    store.insertRaw('analytics_events', { ...ev, userId: null, createdAt: now });
  }

  return store;
}

function makeDbClient(store: MemoryStore) {
  function select(selection?: Record<string, unknown>) {
    return {
      from(table: PgTable) {
        const meta = getTableMeta(table);
        let whereExpr: SQL | undefined;
        let orderExprs: SQL[] = [];
        let limitCount: number | undefined;

        const exec = async () => {
          let rows = [...store.getTable(meta.tableName)];
          if (whereExpr) {
            const compiled = dialect.sqlToQuery(whereExpr);
            rows = rows.filter((r) => Boolean(evalCompiledExpr(compiled.sql, compiled.params, r, meta)));
          }
          if (orderExprs.length > 0) {
            const specs = orderExprs.map((o) => {
              const q = dialect.sqlToQuery(o).sql.trim();
              const isDesc = /\bdesc$/i.test(q);
              const cleaned = q.replace(/\s+(asc|desc)$/i, '');
              const toks = tokenizeSql(cleaned);
              const colIdent = toks.find((t) => t.type === 'ident') as { value: string } | undefined;
              const jsKey = colIdent ? (meta.sqlToJs[colIdent.value] ?? colIdent.value) : '';
              return { jsKey, isDesc };
            });
            rows.sort((a, b) => {
              for (const s of specs) {
                const av = toComparable(a[s.jsKey]);
                const bv = toComparable(b[s.jsKey]);
                if (av === bv) continue;
                if (av == null) return 1;
                if (bv == null) return -1;
                const cmp = (av as number | string) < (bv as number | string) ? -1 : 1;
                return s.isDesc ? -cmp : cmp;
              }
              return 0;
            });
          }
          if (limitCount !== undefined) {
            rows = rows.slice(0, limitCount);
          }
          return rows.map((r) => projectRow(r, selection));
        };

        const builder = {
          where(expr: SQL) {
            whereExpr = expr;
            return builder;
          },
          orderBy(...exprs: SQL[]) {
            orderExprs = exprs;
            return builder;
          },
          limit(n: number) {
            limitCount = n;
            return builder;
          },
          then: (onFulfilled?: (v: Row[]) => unknown, onRejected?: (e: unknown) => unknown) =>
            exec().then(onFulfilled, onRejected),
          catch: (onRejected?: (e: unknown) => unknown) => exec().catch(onRejected),
          finally: (onFinally?: () => void) => exec().finally(onFinally),
        };
        return builder;
      },
    };
  }

  function insert(table: PgTable) {
    const meta = getTableMeta(table);
    return {
      values(input: Row | Row[]) {
        const list = Array.isArray(input) ? input : [input];
        let returnSel: Record<string, unknown> | undefined;
        let hasReturning = false;

        const exec = async () => {
          const inserted = list.map((item) => {
            const row: Row = {};
            for (const [k, defFn] of Object.entries(meta.defaults)) {
              row[k] = defFn();
            }
            for (const [k, v] of Object.entries(item)) {
              if (v !== undefined) row[k] = v;
            }
            return store.insertRaw(meta.tableName, row);
          });
          if (!hasReturning) return inserted;
          return inserted.map((r) => projectRow(r, returnSel));
        };

        const builder = {
          returning(sel?: Record<string, unknown>) {
            hasReturning = true;
            returnSel = sel;
            return builder;
          },
          onConflictDoNothing() {
            return builder;
          },
          then: (onFulfilled?: (v: Row[]) => unknown, onRejected?: (e: unknown) => unknown) =>
            exec().then(onFulfilled, onRejected),
          catch: (onRejected?: (e: unknown) => unknown) => exec().catch(onRejected),
          finally: (onFinally?: () => void) => exec().finally(onFinally),
        };
        return builder;
      },
    };
  }

  function update(table: PgTable) {
    const meta = getTableMeta(table);
    return {
      set(patch: Row) {
        let whereExpr: SQL | undefined;
        let returnSel: Record<string, unknown> | undefined;
        let hasReturning = false;

        const exec = async () => {
          const rows = store.getTable(meta.tableName);
          const compiled = whereExpr ? dialect.sqlToQuery(whereExpr) : null;
          const updated: Row[] = [];
          for (const row of rows) {
            if (compiled && !evalCompiledExpr(compiled.sql, compiled.params, row, meta)) continue;
            for (const [k, v] of Object.entries(patch)) {
              if (v === undefined) continue;
              if (isSqlObj(v)) {
                const c = dialect.sqlToQuery(v);
                row[k] = evalCompiledExpr(c.sql, c.params, row, meta);
              } else {
                row[k] = v;
              }
            }
            updated.push(row);
          }
          if (!hasReturning) return updated;
          return updated.map((r) => projectRow(r, returnSel));
        };

        const builder = {
          where(expr: SQL) {
            whereExpr = expr;
            return builder;
          },
          returning(sel?: Record<string, unknown>) {
            hasReturning = true;
            returnSel = sel;
            return builder;
          },
          then: (onFulfilled?: (v: Row[]) => unknown, onRejected?: (e: unknown) => unknown) =>
            exec().then(onFulfilled, onRejected),
          catch: (onRejected?: (e: unknown) => unknown) => exec().catch(onRejected),
          finally: (onFinally?: () => void) => exec().finally(onFinally),
        };
        return builder;
      },
    };
  }

  function del(table: PgTable) {
    const meta = getTableMeta(table);
    return {
      where(expr: SQL) {
        const exec = async () => {
          const rows = store.getTable(meta.tableName);
          const compiled = dialect.sqlToQuery(expr);
          const kept = rows.filter((r) => !evalCompiledExpr(compiled.sql, compiled.params, r, meta));
          store.tables.set(meta.tableName, kept);
          return [];
        };
        return {
          then: (onFulfilled?: (v: Row[]) => unknown, onRejected?: (e: unknown) => unknown) =>
            exec().then(onFulfilled, onRejected),
          catch: (onRejected?: (e: unknown) => unknown) => exec().catch(onRejected),
          finally: (onFinally?: () => void) => exec().finally(onFinally),
        };
      },
    };
  }

  async function transaction<T>(cb: (tx: ReturnType<typeof makeDbClient>) => Promise<T>): Promise<T> {
    const snap = store.snapshot();
    try {
      return await cb(client);
    } catch (err) {
      store.restore(snap);
      throw err;
    }
  }

  const client = { select, insert, update, delete: del, transaction };
  return client;
}

export function createMockDb() {
  const store = createSeededStore();
  return makeDbClient(store);
}
