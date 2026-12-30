import type { AppLang } from '../types';
import { convertWeight, parseSlotStartMinutes, type WeightUnit } from './agro.ts';

export interface VoiceCropRef {
  slug: string;
  nameEn: string;
  nameTe?: string;
  nameHi?: string;
}

export interface VoiceCentreRef {
  id: number;
  name: string;
  nameTe?: string;
  village: string;
  district: string;
}

export interface VoiceBookingDraft {
  cropSlug?: string;
  cropLabel?: string;
  quantity?: number;
  unit?: WeightUnit;
  quantityQtl?: number;
  centreMode?: 'nearest' | 'named';
  centreId?: number;
  centreName?: string;
  date?: string; // YYYY-MM-DD
  timePref?: 'morning' | 'afternoon' | 'evening' | 'any';
  preferredStartHour?: number;
  selectedSlotId?: number;
  selectedTimeWindow?: string;
  awaitingConfirmation?: boolean;
  awaitingTicketChoice?: boolean;
}

export type VoiceIntent =
  | 'show_ticket'
  | 'show_receipt'
  | 'check_payment'
  | 'check_centres'
  | 'check_slots'
  | 'check_capacity'
  | 'confirm'
  | 'cancel_flow'
  | 'book'
  | 'select_ticket'
  | 'help'
  | 'unknown';

export interface ParsedVoiceTurn {
  intent: VoiceIntent;
  cropSlug?: string;
  quantity?: number;
  unit?: WeightUnit;
  centreMode?: 'nearest' | 'named';
  centreId?: number;
  centreName?: string;
  date?: string;
  timePref?: 'morning' | 'afternoon' | 'evening' | 'any';
  preferredStartHour?: number;
  bookingCode?: string;
  ticketChoiceIndex?: number; // 1-based
}

const CROP_ALIASES: Record<string, string[]> = {
  paddy: ['paddy', 'rice', 'dhan', 'vari', 'dhanyam', 'వరి', 'ధాన్యం', 'బియ్యం', 'धान', 'चावल'],
  wheat: ['wheat', 'godhuma', 'gehu', 'గోధుమ', 'గేహు', 'गेहूं', 'गेहूँ'],
  maize: ['maize', 'corn', 'makka', 'mokkajonna', 'మొక్కజొన్న', 'मक्का'],
  jowar: ['jowar', 'sorghum', 'jonna', 'జొన్న', 'ज्वार'],
  bajra: ['bajra', 'pearl millet', 'sajja', 'సజ్జ', 'बाजरा'],
  ragi: ['ragi', 'finger millet', 'రాగి', 'रागी'],
  barley: ['barley', 'యవలు', 'जौ'],
  'red-gram': ['red gram', 'tur', 'toor', 'kandi', 'కందులు', 'తూర్', 'अरहर', 'तुअर'],
  'green-gram': ['green gram', 'moong', 'pesalu', 'పెసలు', 'मूंग'],
  'black-gram': ['black gram', 'urad', 'minumulu', 'మినుములు', 'उड़द'],
  'bengal-gram': ['bengal gram', 'chana', 'senagalu', 'శనగలు', 'चना'],
  groundnut: ['groundnut', 'peanut', 'verusenaga', 'వేరుశనగ', 'मूंगफली'],
  cotton: ['cotton', 'patti', 'kapas', 'పత్తి', 'कपास'],
  sugarcane: ['sugarcane', 'cane', 'cheraku', 'ganna', 'చెరకు', 'गन्ना'],
  chilli: ['chilli', 'chili', 'mirchi', 'mirapa', 'మిర్చి', 'మిరప', 'मिर्च'],
  turmeric: ['turmeric', 'pasupu', 'haldi', 'పసుపు', 'हल्दी'],
  onion: ['onion', 'ullipaya', 'pyaz', 'ఉల్లిపాయ', 'ఉల్లి', 'प्याज', 'प्याज़'],
  tomato: ['tomato', 'tamata', 'టమాటా', 'టమాటో', 'टमाटर'],
  potato: ['potato', 'bangaladumpa', 'aloo', 'బంగాళదుంప', 'ఆలూ', 'आलू'],
  brinjal: ['brinjal', 'eggplant', 'vankaya', 'baingan', 'వంకాయ', 'बैंगन'],
  okra: ['okra', 'ladies finger', 'bhindi', 'bendakaya', 'బెండకాయ', 'भिंडी'],
  'curry-leaves': ['curry leaves', 'curry leaf', 'karivepaku', 'కరివేపాకు', 'करी पत्ता', 'कड़ी पत्ता'],
  gongura: ['gongura', 'sorrel', 'గోంగూర', 'गोंगुरा'],
  coriander: ['coriander', 'kothimeera', 'dhaniya', 'కొత్తిమీర', 'धनिया'],
  spinach: ['spinach', 'palak', 'palakura', 'పాలకూర', 'पालक'],
  mango: ['mango', 'mamidi', 'aam', 'మామిడి', 'आम'],
  banana: ['banana', 'arati', 'kela', 'అరటి', 'केला'],
  coconut: ['coconut', 'kobbari', 'nariyal', 'కొబ్బరి', 'नारियल'],
};

const TICKET_PATTERNS = [
  /show\s+(my\s+)?(latest\s+|last\s+|procurement\s+)?(booking\s+)?(ticket|pass|slip)/i,
  /where\s+is\s+(my\s+)?(booking\s+)?(ticket|pass|slip)/i,
  /view\s+(my\s+)?(booking\s+)?(ticket|pass)/i,
  /my\s+(latest\s+|last\s+)?(procurement\s+)?(booking\s+)?(ticket|booking)/i,
  /టికెట్|టిక్కెట్|బుకింగ్\s*టికెట్|నా\s*టికెట్|నా\s*తాజా\s*బుకింగ్|నా\s*బుకింగ్/,
  /टिकट|मेरी\s*बुकिंग\s*टिकट|मेरा\s*टिकट|बुकिंग\s*पर्ची|नवीनतम\s*बुकिंग/,
];

const RECEIPT_PATTERNS = [
  /(show|view|get|open)\s+(my\s+)?(payment\s+)?receipt/i,
  /my\s+payment\s+receipt/i,
  /రసీదు|పేమెంట్\s*రసీదు|చెల్లింపు\s*రసీదు/,
  /रसीद|भुगतान\s*रसीद|पेमेंट\s*रसीद/,
];

const PAYMENT_STATUS_PATTERNS = [
  /(check|show|what\s+is)\s+(my\s+)?payment(\s+status)?/i,
  /payment\s+status/i,
  /did\s+i\s+get\s+paid/i,
  /చెల్లింపు\s*స్థితి|పేమెంట్\s*స్టేటస్|డబ్బులు\s*వచ్చాయా/,
  /भुगतान\s*स्थिति|पेमेंट\s*स्टेटस|पैसा\s*आया/,
];

const CAPACITY_PATTERNS = [
  /\b(daily\s+)?(intake\s+)?capacity\b/i,
  /సామర్థ్యం|రోజువారీ\s*సామర్థ్యం|మిగిలిన\s*సామర్థ్యం/,
  /क्षमता|दैनिक\s*क्षमता|बची\s*क्षमता/,
];

const SLOTS_PATTERNS = [
  /(check|show|list|what\s+are)\s+(today'?s?\s+|tomorrow'?s?\s+)?(available\s+)?slots?/i,
  /available\s+time\s*slots?/i,
  /(today'?s?|tomorrow'?s?)\s+slots?/i,
  /ఈరోజు\s*స్లాట్లు|ఖాళీ\s*స్లాట్లు|అందుబాటులో\s*ఉన్న\s*స్లాట్లు/,
  /आज\s*के\s*स्लॉट|उपलब्ध\s*स्लॉट|खाली\s*स्लॉट/,
];

const CENTRES_PATTERNS = [
  /(check|show|list|find)\s+(available\s+|nearby\s+|nearest\s+)?(procurement\s+)?cent(re|er)s?/i,
  /available\s+(procurement\s+)?cent(re|er)s?/i,
  /సేకరణ\s*కేంద్రాలు|సమీప\s*కేంద్రాలు|అందుబాటులో\s*ఉన్న\s*కేంద్రాలు/,
  /खरीद\s*केंद्र|उपलब्ध\s*केंद्र|नज़दीकी\s*केंद्र/,
];

const CONFIRM_PATTERNS = [
  /^\s*(yes|yep|yeah|ok|okay|sure|confirm|book it|go ahead|proceed|approve|correct|yes please|yes confirm)\s*[.!]?\s*$/i,
  /^(అవును|సరే|నిర్ధారించండి|బుక్\s*చేయండి|ఓకే)[.! ]*$/,
  /^(हाँ|हां|जी\s*हाँ|ठीक\s*है|पुष्टि\s*करें|बुक\s*करें|ओके)[.! ]*$/,
];

const CANCEL_PATTERNS = [
  /^\s*(no|nope|cancel|stop|never mind|nevermind|reset|start over|exit)\s*[.!]?\s*$/i,
  /^(వద్దు|కాదు|రద్దు|ఆపండి)[.! ]*$/,
  /^(नहीं|नही|रद्द|रोकें|बंद)[.! ]*$/,
];

const BOOK_PATTERNS = [
  /\b(book|reserve|schedule|slot|procurement slot|delivery slot|want to sell|need a slot)\b/i,
  /స్లాట్|బుక్\s*చేయ|బుక్|అమ్మాలి|రిజర్వ్/,
  /स्लॉट|बुक|बुकिंग|बेचना\s*है|आरक्षित/,
];

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

export function formatIsoDate(date: Date): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

export function addDaysIso(baseDate: Date, days: number): string {
  const d = new Date(baseDate.getFullYear(), baseDate.getMonth(), baseDate.getDate());
  d.setDate(d.getDate() + days);
  return formatIsoDate(d);
}

/**
 * Resolve a natural-language date expression into YYYY-MM-DD.
 */
export function parseVoiceDate(text: string, now: Date = new Date()): string | undefined {
  const lower = text.toLowerCase();

  const isoMatch = lower.match(/\b(20\d{2}-\d{2}-\d{2})\b/);
  if (isoMatch) return isoMatch[1];

  if (/day after tomorrow|ఎల్లుండి|परसों/.test(lower)) {
    return addDaysIso(now, 2);
  }
  if (/\btomorrow\b|రేపు|రేపటి|कल/.test(lower)) {
    return addDaysIso(now, 1);
  }
  if (/\btoday\b|ఈరోజు|ఇవాళ|నేడు|आज/.test(lower)) {
    return addDaysIso(now, 0);
  }

  // Weekday names
  const weekdays: { names: string[]; dow: number }[] = [
    { names: ['sunday', 'ఆదివారం', 'रविवार'], dow: 0 },
    { names: ['monday', 'సోమవారం', 'सोमवार'], dow: 1 },
    { names: ['tuesday', 'మంగళవారం', 'मंगलवार'], dow: 2 },
    { names: ['wednesday', 'బుధవారం', 'बुधवार'], dow: 3 },
    { names: ['thursday', 'గురువారం', 'गुरुवार'], dow: 4 },
    { names: ['friday', 'శుక్రవారం', 'शुक्रवार'], dow: 5 },
    { names: ['saturday', 'శనివారం', 'शनिवार'], dow: 6 },
  ];
  for (const w of weekdays) {
    if (w.names.some((n) => lower.includes(n))) {
      let diff = (w.dow - now.getDay() + 7) % 7;
      if (diff === 0) diff = 7;
      return addDaysIso(now, diff);
    }
  }

  return undefined;
}

export function parseVoiceQuantity(text: string): { quantity: number; unit: WeightUnit } | undefined {
  const lower = text.toLowerCase().replace(/,/g, '');
  const match = lower.match(
    /(\d+(?:\.\d+)?)\s*(grams?|gm|g|kilograms?|kilos?|kgs?|kg|quintals?|qtls?|qtl|metric\s*tonnes?|tonnes?|tons?|t|కిలోలు|కిలో|గ్రాములు|క్వింటాళ్లు|క్వింటాల్|టన్నులు|టన్ను|किलोग्राम|किलो|किग्रा|ग्राम|क्विंटल|टन)/i
  );
  if (!match) return undefined;
  const qty = Number(match[1]);
  if (!Number.isFinite(qty) || qty <= 0) return undefined;
  const rawUnit = match[2].toLowerCase();

  let unit: WeightUnit = 'kg';
  if (/^(gram|gm|g|గ్రా|ग्राम)/.test(rawUnit)) unit = 'gram';
  else if (/^(quintal|qtl|క్వింట|क्विंट)/.test(rawUnit)) unit = 'quintal';
  else if (/^(metric|tonne|ton|t$|టన్న|टन)/.test(rawUnit)) unit = 'tonne';
  else unit = 'kg';

  return { quantity: qty, unit };
}

export function parseVoiceTimePreference(text: string): {
  timePref?: 'morning' | 'afternoon' | 'evening' | 'any';
  preferredStartHour?: number;
} {
  const lower = text.toLowerCase();
  const explicit = lower.match(/\b(\d{1,2})(?::(\d{2}))?\s*(am|pm)\b/);
  if (explicit) {
    let h = Number(explicit[1]);
    const meridiem = explicit[3];
    if (meridiem === 'pm' && h < 12) h += 12;
    if (meridiem === 'am' && h === 12) h = 0;
    const pref = h < 12 ? 'morning' : h < 16 ? 'afternoon' : 'evening';
    return { timePref: pref, preferredStartHour: h };
  }
  if (/\bmorning\b|ఉదయం|పొద్దున|सुबह/.test(lower)) return { timePref: 'morning', preferredStartHour: 8 };
  if (/\bafternoon\b|మధ్యాహ్నం|दोपहर/.test(lower)) return { timePref: 'afternoon', preferredStartHour: 13 };
  if (/\bevening\b|సాయంత్రం|शाम/.test(lower)) return { timePref: 'evening', preferredStartHour: 16 };
  if (/\bany\s*time\b|\bearliest\b|ఏ\s*సమయమైనా|कभी\s*भी/.test(lower)) return { timePref: 'any' };
  return {};
}

export function matchVoiceCrop(text: string, crops: VoiceCropRef[]): string | undefined {
  const lower = text.toLowerCase();

  // Check alias map first for multi-lingual accuracy
  for (const [slug, aliases] of Object.entries(CROP_ALIASES)) {
    if (aliases.some((alias) => lower.includes(alias.toLowerCase()))) {
      if (crops.length === 0 || crops.some((c) => c.slug === slug)) return slug;
    }
  }

  // Fallback to exact crop names from DB
  for (const c of crops) {
    if (
      (c.nameEn && lower.includes(c.nameEn.toLowerCase())) ||
      (c.nameTe && lower.includes(c.nameTe.toLowerCase())) ||
      (c.nameHi && lower.includes(c.nameHi.toLowerCase()))
    ) {
      return c.slug;
    }
  }
  return undefined;
}

export function matchVoiceCentre(
  text: string,
  centres: VoiceCentreRef[]
): { centreMode?: 'nearest' | 'named'; centreId?: number; centreName?: string } {
  const lower = text.toLowerCase();

  if (/\b(nearest|nearby|closest|any available|near me|any centre)\b|సమీప|దగ్గర|దగ్గరలో|पास|नज़दीकी|नजदीकी|निकटतम/.test(lower)) {
    return { centreMode: 'nearest' };
  }

  for (const c of centres) {
    const nameTokens = c.name.toLowerCase().replace(/\(demo\)/g, '').trim();
    const village = c.village.toLowerCase().trim();
    if (
      (nameTokens && lower.includes(nameTokens)) ||
      (c.nameTe && lower.includes(c.nameTe.toLowerCase().replace(/\(నమూనా\)/g, '').trim())) ||
      (village && village.length >= 3 && lower.includes(village))
    ) {
      return { centreMode: 'named', centreId: c.id, centreName: c.name };
    }
  }

  return {};
}

export function parseVoiceTurn(
  rawText: string,
  crops: VoiceCropRef[],
  centres: VoiceCentreRef[],
  draft: VoiceBookingDraft = {},
  now: Date = new Date()
): ParsedVoiceTurn {
  const text = String(rawText || '').trim();
  const lower = text.toLowerCase();

  // Extract explicit booking code (e.g. FG-DEMO-1001 or FG-123456-789)
  const codeMatch = text.match(/\b(FG-[A-Z0-9-]+)\b/i);
  const bookingCode = codeMatch ? codeMatch[1].toUpperCase() : undefined;

  // Cancel / reset check
  if (CANCEL_PATTERNS.some((re) => re.test(text))) {
    return { intent: 'cancel_flow' };
  }

  // Confirm check when awaiting confirmation
  if (draft.awaitingConfirmation && CONFIRM_PATTERNS.some((re) => re.test(text))) {
    return { intent: 'confirm' };
  }

  // Ticket selection when multiple tickets were shown
  if (draft.awaitingTicketChoice) {
    if (bookingCode) return { intent: 'select_ticket', bookingCode };
    if (/\b(first|1st|latest|newest|one|1)\b|మొదటి|पहला|नया/.test(lower)) {
      return { intent: 'select_ticket', ticketChoiceIndex: 1 };
    }
    if (/\b(second|2nd|two|2)\b|రెండవ|दूसरा/.test(lower)) {
      return { intent: 'select_ticket', ticketChoiceIndex: 2 };
    }
    if (/\b(third|3rd|three|3)\b|మూడవ|तीसरा/.test(lower)) {
      return { intent: 'select_ticket', ticketChoiceIndex: 3 };
    }
  }

  // Receipt & payment status queries
  if (RECEIPT_PATTERNS.some((re) => re.test(text))) {
    return { intent: 'show_receipt', bookingCode };
  }
  if (PAYMENT_STATUS_PATTERNS.some((re) => re.test(text))) {
    return { intent: 'check_payment', bookingCode };
  }

  // Ticket retrieval intent
  if (bookingCode || TICKET_PATTERNS.some((re) => re.test(text))) {
    return { intent: 'show_ticket', bookingCode };
  }

  // Extract booking slots from the utterance
  const cropSlug = matchVoiceCrop(text, crops);
  const qty = parseVoiceQuantity(text);
  const date = parseVoiceDate(text, now);
  const time = parseVoiceTimePreference(text);
  const centre = matchVoiceCentre(text, centres);

  // Informational queries (capacity, slots, centres) when not explicitly booking
  const explicitBook = BOOK_PATTERNS.some((re) => re.test(text)) && Boolean(qty || /book|reserve|బుక్|बुक/i.test(text));
  const inActiveDraft = Boolean(draft.cropSlug || draft.quantity);
  if (!explicitBook) {
    if (CAPACITY_PATTERNS.some((re) => re.test(text))) {
      return { intent: 'check_capacity', cropSlug, centreId: centre.centreId, centreMode: centre.centreMode };
    }
    if (SLOTS_PATTERNS.some((re) => re.test(text))) {
      return { intent: 'check_slots', cropSlug, date, centreId: centre.centreId, centreMode: centre.centreMode };
    }
    if (!inActiveDraft && CENTRES_PATTERNS.some((re) => re.test(text))) {
      return { intent: 'check_centres', cropSlug };
    }
  }

  const hasBookingSignal =
    BOOK_PATTERNS.some((re) => re.test(text)) ||
    Boolean(cropSlug || qty || date || centre.centreMode || time.timePref);

  if (hasBookingSignal || draft.cropSlug || draft.quantity) {
    return {
      intent: 'book',
      cropSlug,
      quantity: qty?.quantity,
      unit: qty?.unit,
      centreMode: centre.centreMode,
      centreId: centre.centreId,
      centreName: centre.centreName,
      date,
      timePref: time.timePref,
      preferredStartHour: time.preferredStartHour,
    };
  }

  if (/\b(help|hi|hello|namaste|namaskaram)\b|సహాయం|నమస్కారం|मदद|नमस्ते/.test(lower)) {
    return { intent: 'help' };
  }

  return { intent: 'unknown' };
}

/**
 * Merge newly parsed entities into the existing conversation draft without wiping known values.
 */
export function mergeBookingDraft(
  prev: VoiceBookingDraft,
  parsed: ParsedVoiceTurn
): VoiceBookingDraft {
  const next: VoiceBookingDraft = { ...prev, awaitingTicketChoice: false };
  if (parsed.cropSlug) {
    next.cropSlug = parsed.cropSlug;
    next.selectedSlotId = undefined;
  }
  if (parsed.quantity && parsed.unit) {
    next.quantity = parsed.quantity;
    next.unit = parsed.unit;
    next.quantityQtl = Math.round(convertWeight(parsed.quantity, parsed.unit, 'quintal') * 100) / 100;
    next.selectedSlotId = undefined;
  }
  if (parsed.centreMode) {
    next.centreMode = parsed.centreMode;
    next.centreId = parsed.centreId;
    next.centreName = parsed.centreName;
    next.selectedSlotId = undefined;
  }
  if (parsed.date) {
    next.date = parsed.date;
    next.selectedSlotId = undefined;
  }
  if (parsed.timePref) {
    next.timePref = parsed.timePref;
    next.preferredStartHour = parsed.preferredStartHour;
    next.selectedSlotId = undefined;
  }
  return next;
}

export type MissingBookingField = 'crop' | 'quantity' | 'centre' | 'date';

export function getNextMissingField(draft: VoiceBookingDraft): MissingBookingField | null {
  if (!draft.cropSlug) return 'crop';
  if (!draft.quantity || !draft.unit || (draft.quantityQtl ?? 0) <= 0) return 'quantity';
  if (!draft.centreMode) return 'centre';
  if (!draft.date) return 'date';
  return null;
}

export function getMissingFieldPrompt(field: MissingBookingField, lang: AppLang): string {
  const prompts: Record<AppLang, Record<MissingBookingField, string>> = {
    en: {
      crop: 'Which crop would you like to book a procurement slot for? (For example: Paddy, Maize, Cotton, or Tomato)',
      quantity: 'How much quantity do you want to sell? (For example: 500 kg or 5 quintals)',
      centre: 'Which procurement centre do you prefer, or should I find the nearest available centre?',
      date: 'Which date would you like to bring your crop? (For example: Today, Tomorrow, or a specific date)',
    },
    te: {
      crop: 'మీరు ఏ పంటకు స్లాట్ బుక్ చేయాలనుకుంటున్నారు? (ఉదా: వరి, మొక్కజొన్న, పత్తి, టమాటా)',
      quantity: 'మీరు ఎంత పరిమాణం విక్రయించాలనుకుంటున్నారు? (ఉదా: 500 కిలోలు లేదా 5 క్వింటాళ్లు)',
      centre: 'మీకు ఏ సేకరణ కేంద్రం కావాలి, లేదా సమీపంలోని అందుబాటులో ఉన్న కేంద్రాన్ని చూడాలా?',
      date: 'మీరు ఏ తేదీన పంటను తీసుకురావాలనుకుంటున్నారు? (ఉదా: ఈరోజు లేదా రేపు)',
    },
    hi: {
      crop: 'आप किस फसल के लिए स्लॉट बुक करना चाहते हैं? (जैसे: धान, मक्का, कपास, टमाटर)',
      quantity: 'आप कितनी मात्रा बेचना चाहते हैं? (जैसे: 500 किलो या 5 क्विंटल)',
      centre: 'आप कौन सा खरीद केंद्र चुनना चाहते हैं, या मैं नज़दीकी उपलब्ध केंद्र खोजूँ?',
      date: 'आप किस तारीख को अपनी फसल लाना चाहते हैं? (जैसे: आज या कल)',
    },
  };
  return prompts[lang][field];
}

/**
 * Pick the best matching slot given desired time preference and required quantity.
 */
export function pickBestSlot<
  T extends { id: number; slotDate: string; timeWindow: string; capacityQtl: number; bookedQtl: number; status: string },
>(
  candidates: T[],
  requiredQtl: number,
  timePref?: 'morning' | 'afternoon' | 'evening' | 'any',
  preferredStartHour?: number
): T | null {
  const usable = candidates.filter(
    (s) => s.status === 'open' && s.capacityQtl - s.bookedQtl >= requiredQtl
  );
  if (usable.length === 0) return null;

  const targetMinutes =
    typeof preferredStartHour === 'number'
      ? preferredStartHour * 60
      : timePref === 'morning'
        ? 8 * 60
        : timePref === 'afternoon'
          ? 13 * 60
          : timePref === 'evening'
            ? 16 * 60
            : null;

  return [...usable].sort((a, b) => {
    const dCmp = a.slotDate.localeCompare(b.slotDate);
    if (dCmp !== 0) return dCmp;
    const am = parseSlotStartMinutes(a.timeWindow);
    const bm = parseSlotStartMinutes(b.timeWindow);
    if (targetMinutes === null) return am - bm;
    return Math.abs(am - targetMinutes) - Math.abs(bm - targetMinutes);
  })[0];
}
