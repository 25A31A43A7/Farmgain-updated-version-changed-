import type { AppLang } from '../types';

export const CENTRE_TYPE_I18N: Record<AppLang, Record<string, string>> = {
  en: {
    govt_centre: 'Govt Procurement Centre',
    rbk: 'Rythu Bharosa Kendra (RBK)',
    pacs: 'PACS Cooperative',
    designated_centre: 'Designated Collection Centre',
    rythu_bazaar: 'Rythu Bazaar',
    wholesale_market: 'Wholesale Market Yard',
    fruit_market: 'Fruit Market',
    private_buyer: 'Private Agricultural Buyer',
    food_processor: 'Food Processing Mill',
  },
  te: {
    govt_centre: 'ప్రభుత్వ సేకరణ కేంద్రం',
    rbk: 'రైతు భరోసా కేంద్రం',
    pacs: 'సహకార ధాన్య కేంద్రం',
    designated_centre: 'నిర్దేశిత సేకరణ కేంద్రం',
    rythu_bazaar: 'రైతు బజార్',
    wholesale_market: 'హోల్‌సేల్ మార్కెట్ యార్డ్',
    fruit_market: 'పండ్ల మార్కెట్',
    private_buyer: 'ప్రైవేట్ వ్యవసాయ కొనుగోలుదారు',
    food_processor: 'ఆహార ప్రాసెసింగ్ కర్మాగారం',
  },
  hi: {
    govt_centre: 'सरकारी खरीद केंद्र',
    rbk: 'रैतू भरोसा केंद्र',
    pacs: 'सहकारी अनाज केंद्र',
    designated_centre: 'निर्धारित संग्रहण केंद्र',
    rythu_bazaar: 'रैतू बाज़ार',
    wholesale_market: 'थोक मंडी यार्ड',
    fruit_market: 'फल बाज़ार',
    private_buyer: 'निजी कृषि खरीदार',
    food_processor: 'खाद्य प्रसंस्करण मिल',
  },
};

export function getCentreTypeLabel(type: string, lang: AppLang): string {
  return CENTRE_TYPE_I18N[lang][type] || CENTRE_TYPE_I18N.en[type] || type;
}

const CENTRE_NAME_HI: Record<number, string> = {
  1: 'कोव्वूर आरबीके खरीद केंद्र (नमूना)',
  2: 'राजनगरम सहकारी अनाज डिपो (नमूना)',
  3: 'सामरलकोटा नागरिक आपूर्ति केंद्र (नमूना)',
  4: 'अमलापुरम नारियल संग्रहण केंद्र (नमूना)',
  5: 'भीमवरम पश्चिम सहकारी केंद्र (नमूना)',
  6: 'राजमुंदरी नगर रैतू बाज़ार (नमूना)',
  7: 'काकीनाडा थोक सब्जी मंडी (नमूना)',
  8: 'रावुलपालेम फल बाज़ार (नमूना)',
  9: 'गोदावरी फ्रेश ग्रीन्स खरीदार (नमूना)',
  10: 'तनुकू एग्रो व शुगर मिल (नमूना)',
};

export function getCentreName(
  centre: { id: number; name: string; nameTe?: string },
  lang: AppLang
): string {
  if (lang === 'te') return centre.nameTe || centre.name.replace('(DEMO)', '(నమూనా)');
  if (lang === 'hi') return CENTRE_NAME_HI[centre.id] || centre.name.replace('(DEMO)', '(नमूना)');
  return centre.name;
}

const PLACE_MAP: Record<AppLang, Record<string, string>> = {
  en: {},
  te: {
    'East Godavari': 'తూర్పు గోదావరి',
    'West Godavari': 'పశ్చిమ గోదావరి',
    Kakinada: 'కాకినాడ',
    Konaseema: 'కోనసీమ',
    Eluru: 'ఏలూరు',
    'Andhra Pradesh': 'ఆంధ్రప్రదేశ్',
    Rajahmundry: 'రాజమండ్రి',
    Kovvur: 'కొవ్వూరు',
    Rajanagaram: 'రాజానగరం',
    Samalkot: 'సామర్లకోట',
    Amalapuram: 'అమలాపురం',
    Bhimavaram: 'భీమవరం',
    Ravulapalem: 'రావులపాలెం',
    Kadiam: 'కడియం',
    Dowleswaram: 'ధవళేశ్వరం',
    Tanuku: 'తణుకు',
    Dommeru: 'దొమ్మేరు',
    Peddapuram: 'పెద్దాపురం',
    'Tanuku Rural': 'తణుకు రూరల్',
    Mandapeta: 'మండపేట',
  },
  hi: {
    'East Godavari': 'पूर्वी गोदावरी',
    'West Godavari': 'पश्चिमी गोदावरी',
    Kakinada: 'काकीनाडा',
    Konaseema: 'कोनसीमा',
    Eluru: 'एलूरू',
    'Andhra Pradesh': 'आंध्र प्रदेश',
    Rajahmundry: 'राजमुंदरी',
    Kovvur: 'कोव्वूर',
    Rajanagaram: 'राजनगरम',
    Samalkot: 'सामरलकोटा',
    Amalapuram: 'अमलापुरम',
    Bhimavaram: 'भीमवरम',
    Ravulapalem: 'रावुलपालेम',
    Kadiam: 'कडियम',
    Dowleswaram: 'धवलेश्वरम',
    Tanuku: 'तनुकू',
    Dommeru: 'डोम्मेरु',
    Peddapuram: 'पेद्दापुरम',
    'Tanuku Rural': 'तनुकू ग्रामीण',
    Mandapeta: 'मंडपेटा',
  },
};

export function localizePlace(place: string, lang: AppLang): string {
  if (!place || lang === 'en') return place;
  return PLACE_MAP[lang][place] || place;
}

const SEASON_MAP: Record<AppLang, Record<string, string>> = {
  en: {},
  te: {
    'Kharif & Rabi': 'ఖరీఫ్ & రబీ',
    Kharif: 'ఖరీఫ్',
    Rabi: 'రబీ',
    'Year-round': 'సంవత్సరం పొడవునా',
    Summer: 'వేసవి',
    'Rabi / Summer': 'రబీ / వేసవి',
    'Kharif / Summer': 'ఖరీఫ్ / వేసవి',
    'Kharif / Rabi': 'ఖరీఫ్ / రబీ',
    'Winter / Rabi': 'చలికాలం / రబీ',
    Annual: 'వార్షికం',
  },
  hi: {
    'Kharif & Rabi': 'खरीफ व रबी',
    Kharif: 'खरीफ',
    Rabi: 'रबी',
    'Year-round': 'साल भर',
    Summer: 'गर्मी',
    'Rabi / Summer': 'रबी / गर्मी',
    'Kharif / Summer': 'खरीफ / गर्मी',
    'Kharif / Rabi': 'खरीफ / रबी',
    'Winter / Rabi': 'सर्दी / रबी',
    Annual: 'वार्षिक',
  },
};

export function localizeSeason(season: string, lang: AppLang): string {
  if (lang === 'en') return season;
  return SEASON_MAP[lang][season] || season;
}

export function localizeUnit(unit: string, lang: AppLang): string {
  const key = unit.toLowerCase();
  const map: Record<AppLang, Record<string, string>> = {
    en: { gram: 'gram', kg: 'kg', quintal: 'quintal', qtl: 'qtl', tonne: 'tonne', bunch: 'bunch', piece: 'piece', dozen: 'dozen' },
    te: { gram: 'గ్రాము', kg: 'కిలో', quintal: 'క్వింటాల్', qtl: 'క్విం.', tonne: 'టన్ను', bunch: 'కట్ట', piece: 'కాయ', dozen: 'డజను' },
    hi: { gram: 'ग्राम', kg: 'किग्रा', quintal: 'क्विंटल', qtl: 'क्विं.', tonne: 'टन', bunch: 'गड्डी', piece: 'नग', dozen: 'दर्जन' },
  };
  return map[lang][key] || unit;
}

export function localizeStatus(status: string, lang: AppLang): string {
  const k = status.toLowerCase();
  const map: Record<AppLang, Record<string, string>> = {
    en: {
      active: 'Active',
      paused: 'Paused',
      closed: 'Closed',
      limited: 'Limited',
      open: 'Open',
      confirmed: 'Confirmed',
      arrived: 'Arrived',
      cancelled: 'Cancelled',
      completed: 'Completed',
      indicative: 'Indicative',
      msp: 'MSP',
      frp: 'FRP',
      manual: 'Buyer Rate',
      info: 'Notice',
      warning: 'Important',
      urgent: 'Urgent',
      farmer: 'Farmer',
      centre_admin: 'Centre Admin',
      platform_admin: 'Platform Admin',
      sms_unconfigured: 'Sent (Demo)',
      sent_demo: 'Sent (Demo)',
      sent: 'Sent',
      failed: 'Failed',
    },
    te: {
      active: 'పనిచేస్తోంది',
      paused: 'తాత్కాలిక విరామం',
      closed: 'మూసివేయబడింది',
      limited: 'పరిమితం',
      open: 'ఖాళీగా ఉంది',
      confirmed: 'నిర్ధారించబడింది',
      arrived: 'చేరుకున్నారు',
      cancelled: 'రద్దు చేయబడింది',
      completed: 'పూర్తయింది',
      indicative: 'సూచనాత్మకం',
      msp: 'మద్దతు ధర',
      frp: 'చెరకు ధర',
      manual: 'కొనుగోలుదారు ధర',
      info: 'సమాచారం',
      warning: 'ముఖ్యం',
      urgent: 'అత్యవసరం',
      farmer: 'రైతు',
      centre_admin: 'కేంద్ర అడ్మిన్',
      platform_admin: 'వేదిక అడ్మిన్',
      sms_unconfigured: 'పంపబడింది (డెమో)',
      sent_demo: 'పంపబడింది (డెమో)',
      sent: 'పంపబడింది',
      failed: 'విఫలమైంది',
    },
    hi: {
      active: 'सक्रिय',
      paused: 'रोका गया',
      closed: 'बंद',
      limited: 'सीमित',
      open: 'खुला है',
      confirmed: 'पुष्ट',
      arrived: 'पहुँचे',
      cancelled: 'रद्द',
      completed: 'पूर्ण',
      indicative: 'सूचक',
      msp: 'सरकारी दर',
      frp: 'गन्ना दर',
      manual: 'खरीदार दर',
      info: 'सूचना',
      warning: 'महत्वपूर्ण',
      urgent: 'तत्काल',
      farmer: 'किसान',
      centre_admin: 'केंद्र एडमिन',
      platform_admin: 'मंच एडमिन',
      sms_unconfigured: 'भेजा गया (डेमो)',
      sent_demo: 'भेजा गया (डेमो)',
      sent: 'भेजा गया',
      failed: 'विफल',
    },
  };
  return map[lang][k] || status;
}

export function localizeUserName(fullName: string, lang: AppLang): string {
  if (!fullName || lang === 'en') return fullName;
  const known: Record<AppLang, Record<string, string>> = {
    en: {},
    te: {
      'Lakshmi Narayana (DEMO)': 'లక్ష్మీ నారాయణ (నమూనా)',
      'Srinivas Rao — RBK Manager (DEMO)': 'శ్రీనివాస రావు — ఆర్‌బీకే మేనేజర్ (నమూనా)',
      'Venkateswara Rao (DEMO)': 'వెంకటేశ్వర రావు (నమూనా)',
      'Padmavathi Devi (DEMO)': 'పద్మావతి దేవి (నమూనా)',
    },
    hi: {
      'Lakshmi Narayana (DEMO)': 'लक्ष्मी नारायण (नमूना)',
      'Srinivas Rao — RBK Manager (DEMO)': 'श्रीनिवास राव — आरबीके प्रबंधक (नमूना)',
      'Venkateswara Rao (DEMO)': 'वेंकटेश्वर राव (नमूना)',
      'Padmavathi Devi (DEMO)': 'पद्मावती देवी (नमूना)',
    },
  };
  if (known[lang][fullName]) return known[lang][fullName];
  return fullName.replace(/\(DEMO\)/gi, lang === 'te' ? '(నమూనా)' : '(नमूना)');
}

export function formatSingleTime(hour24: number, minute: number, lang: AppLang): string {
  const h12 = hour24 % 12 === 0 ? 12 : hour24 % 12;
  const mm = String(minute).padStart(2, '0');
  if (lang === 'te') {
    const period =
      hour24 < 6 ? 'తెల్లవారుజామున' : hour24 < 12 ? 'ఉదయం' : hour24 < 16 ? 'మధ్యాహ్నం' : hour24 < 19 ? 'సాయంత్రం' : 'రాత్రి';
    return `${period} ${h12}:${mm}`;
  }
  if (lang === 'hi') {
    const period =
      hour24 < 12 ? 'सुबह' : hour24 < 16 ? 'दोपहर' : hour24 < 19 ? 'शाम' : 'रात';
    return `${period} ${h12}:${mm}`;
  }
  return `${h12}:${mm} ${hour24 < 12 ? 'AM' : 'PM'}`;
}

export function formatTimeWindow(timeWindow: string, lang: AppLang): string {
  const matches = String(timeWindow || '').match(/(\d{1,2}):(\d{2})/g);
  if (!matches || matches.length < 2) return timeWindow;
  const parse = (s: string) => {
    const [h, m] = s.split(':').map(Number);
    return { h: Number.isFinite(h) ? h : 0, m: Number.isFinite(m) ? m : 0 };
  };
  const a = parse(matches[0]);
  const b = parse(matches[1]);
  return `${formatSingleTime(a.h, a.m, lang)} – ${formatSingleTime(b.h, b.m, lang)}`;
}

export function formatOpeningHours(hours: string, lang: AppLang): string {
  if (lang === 'en') return hours;
  const range = formatTimeWindow(hours, lang);
  if (lang === 'te') {
    if (hours.includes('Daily')) return `${range} (ప్రతిరోజూ)`;
    if (hours.includes('Mon–Fri')) return `${range} (సోమ–శుక్ర)`;
    return `${range} (సోమ–శని)`;
  }
  if (hours.includes('Daily')) return `${range} (रोज़ाना)`;
  if (hours.includes('Mon–Fri')) return `${range} (सोम–शुक्र)`;
  return `${range} (सोम–शनि)`;
}

export function formatSlotDate(isoDate: string, lang: AppLang): { shortDay: string; fullLabel: string } {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(y || 2026, (m || 1) - 1, d || 1);
  const locale = lang === 'te' ? 'te-IN' : lang === 'hi' ? 'hi-IN' : 'en-IN';
  const shortDay = new Intl.DateTimeFormat(locale, { weekday: 'short' }).format(dt);
  const fullLabel = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short' }).format(dt);
  return { shortDay, fullLabel };
}

export function localizeAnnouncement(
  ann: { title: string; body: string },
  lang: AppLang
): { title: string; body: string } {
  if (lang === 'en') return ann;
  if (ann.title.includes('Moisture Testing')) {
    return lang === 'te'
      ? {
          title: 'నమూనా: ఖరీఫ్ వరి తేమ పరీక్షా సమయం',
          body: 'కొవ్వూరు ఆర్‌బీకేలో ప్రతిరోజూ ఉదయం 8:00 నుండి తేమ పరీక్షలు జరుగుతాయి. స్లాట్ బుక్ చేసిన రైతులకు మొదటి ప్రాధాన్యత ఉంటుంది.',
        }
      : {
          title: 'नमूना: खरीफ धान नमी जाँच समय',
          body: 'कोव्वूर केंद्र में प्रतिदिन सुबह 8:00 बजे से नमी जाँच होती है। पहले से स्लॉट बुक करने वाले किसानों को प्राथमिकता मिलेगी।',
        };
  }
  if (ann.title.includes('Leafy Vegetable')) {
    return lang === 'te'
      ? {
          title: 'నమూనా: ఆకుకూరల ఉదయపు విక్రయాలు ప్రారంభం',
          body: 'రాజమండ్రి రైతు బజార్‌లో ఉదయం 5:30 నుండి కరివేపాకు, గోంగూర, కొత్తిమీర మరియు పాలకూర స్టాళ్లు తెరిచి ఉంటాయి.',
        }
      : {
          title: 'नमूना: हरी पत्तेदार सब्ज़ियों की सुबह की आवक शुरू',
          body: 'राजमुंदरी रैतू बाज़ार में सुबह 5:30 बजे से करी पत्ता, गोंगुरा, धनिया और पालक के स्टॉल खुल जाते हैं।',
        };
  }
  return ann;
}

export function localizeSourceLabel(label: string, lang: AppLang): string {
  if (lang === 'en') return label;
  if (lang === 'te') {
    if (label.toLowerCase().includes('msp')) return 'నమూనా — ప్రభుత్వ మద్దతు ధర';
    if (label.toLowerCase().includes('frp')) return 'నమూనా — చెరకు కర్మాగార ధర';
    return 'నమూనా — సూచనాత్మక మార్కెట్ ధర';
  }
  if (label.toLowerCase().includes('msp')) return 'नमूना — सरकारी समर्थन मूल्य';
  if (label.toLowerCase().includes('frp')) return 'नमूना — गन्ना मिल दर';
  return 'नमूना — सूचक बाज़ार भाव';
}

export function localizeCapacityStatus(status: string, lang: AppLang): string {
  const map: Record<AppLang, Record<string, string>> = {
    en: {
      available: 'Available',
      limited_availability: 'Limited Availability',
      almost_full: 'Almost Full',
      capacity_reached: 'Capacity Reached',
      procurement_closed: 'Procurement Closed',
    },
    te: {
      available: 'అందుబాటులో ఉంది',
      limited_availability: 'పరిమిత లభ్యత',
      almost_full: 'దాదాపు నిండింది',
      capacity_reached: 'సామర్థ్యం పూర్తయింది',
      procurement_closed: 'సేకరణ మూసివేయబడింది',
    },
    hi: {
      available: 'उपलब्ध',
      limited_availability: 'सीमित उपलब्धता',
      almost_full: 'लगभग भरा हुआ',
      capacity_reached: 'क्षमता पूर्ण',
      procurement_closed: 'खरीद बंद',
    },
  };
  return map[lang][status] || status;
}

export function localizeInspectionStatus(status: string | null | undefined, lang: AppLang): string {
  const k = status || 'pending_inspection';
  const map: Record<AppLang, Record<string, string>> = {
    en: { pending_inspection: 'Pending Inspection', accepted: 'Accepted', rejected: 'Rejected' },
    te: { pending_inspection: 'తనిఖీ పెండింగ్‌లో ఉంది', accepted: 'ఆమోదించబడింది', rejected: 'తిరస్కరించబడింది' },
    hi: { pending_inspection: 'जांच लंबित', accepted: 'स्वीकृत', rejected: 'अस्वीकृत' },
  };
  return map[lang][k] || k;
}

export function localizePaymentStatus(status: string | null | undefined, lang: AppLang): string {
  const k = status || 'unpaid';
  const map: Record<AppLang, Record<string, string>> = {
    en: { unpaid: 'Not Due Yet', pending: 'Payment Pending', paid: 'Paid' },
    te: { unpaid: 'ఇంకా కాలేదు', pending: 'చెల్లింపు పెండింగ్', paid: 'చెల్లించబడింది' },
    hi: { unpaid: 'अभी देय नहीं', pending: 'भुगतान लंबित', paid: 'भुगतान पूर्ण' },
  };
  return map[lang][k] || k;
}

export function localizePaymentMethod(method: string | null | undefined, lang: AppLang): string {
  const k = (method || 'cash').toLowerCase();
  const map: Record<AppLang, Record<string, string>> = {
    en: { cash: 'Cash', upi: 'UPI', bank_transfer: 'Bank Transfer', other: 'Other' },
    te: { cash: 'నగదు', upi: 'యూపీఐ', bank_transfer: 'బ్యాంక్ బదిలీ', other: 'ఇతర' },
    hi: { cash: 'नकद', upi: 'यूपीआई', bank_transfer: 'बैंक ट्रांसफर', other: 'अन्य' },
  };
  return map[lang][k] || k;
}

export function localizeDayName(dow: number, lang: AppLang): string {
  const days: Record<AppLang, string[]> = {
    en: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
    te: ['ఆది', 'సోమ', 'మంగళ', 'బుధ', 'గురు', 'శుక్ర', 'శని'],
    hi: ['रवि', 'सोम', 'मंगल', 'बुध', 'गुरु', 'शुक्र', 'शनि'],
  };
  return days[lang][dow] || String(dow);
}

export function localizeSmsEventType(eventType: string | null | undefined, lang: AppLang): string {
  const k = (eventType || 'announcement').toLowerCase();
  const map: Record<AppLang, Record<string, string>> = {
    en: {
      booking_confirmed: 'Booking Confirmed',
      booking_cancelled: 'Booking Cancelled',
      booking_rescheduled: 'Slot Rescheduled',
      earlier_slot_offer: 'Earlier Slot Offer',
      earlier_slot_accepted: 'Preponed Slot',
      earlier_slot_declined: 'Original Slot Kept',
      booking_arrived: 'Arrival Confirmed',
      ticket_verified: 'Ticket Verified',
      crop_accepted: 'Crop Accepted',
      crop_rejected: 'Crop Rejected',
      payment_completed: 'Payment Completed',
      booking_completed: 'Procurement Completed',
      procurement_reminder: 'Reminder',
      centre_update: 'Centre Update',
      announcement: 'Notice',
    },
    te: {
      booking_confirmed: 'బుకింగ్ నిర్ధారణ',
      booking_cancelled: 'బుకింగ్ రద్దు',
      booking_rescheduled: 'స్లాట్ మార్పు',
      earlier_slot_offer: 'ముందు స్లాట్ అవకాశం',
      earlier_slot_accepted: 'ముందు స్లాట్‌కు మార్పు',
      earlier_slot_declined: 'పాత స్లాట్ అలాగే ఉంది',
      booking_arrived: 'హాజరు నమోదు',
      ticket_verified: 'టికెట్ ధృవీకరణ',
      crop_accepted: 'పంట ఆమోదం',
      crop_rejected: 'పంట తిరస్కరణ',
      payment_completed: 'చెల్లింపు పూర్తి',
      booking_completed: 'సేకరణ పూర్తి',
      procurement_reminder: 'జ్ఞాపిక',
      centre_update: 'కేంద్ర సమాచారం',
      announcement: 'ప్రకటన',
    },
    hi: {
      booking_confirmed: 'बुकिंग पुष्ट',
      booking_cancelled: 'बुकिंग रद्द',
      booking_rescheduled: 'स्लॉट बदला गया',
      earlier_slot_offer: 'पहले स्लॉट का प्रस्ताव',
      earlier_slot_accepted: 'स्लॉट पहले किया गया',
      earlier_slot_declined: 'मूल स्लॉट रखा गया',
      booking_arrived: 'आगमन दर्ज',
      ticket_verified: 'टिकट सत्यापित',
      crop_accepted: 'फसल स्वीकृत',
      crop_rejected: 'फसल अस्वीकृत',
      payment_completed: 'भुगतान पूर्ण',
      booking_completed: 'खरीद पूर्ण',
      procurement_reminder: 'अनुस्मारक',
      centre_update: 'केंद्र अपडेट',
      announcement: 'सूचना',
    },
  };
  return map[lang][k] || k;
}

export function localizeCropField(
  item: { cropName?: string; cropNameEn?: string; cropNameTe?: string; cropNameHi?: string; cropSlug?: string },
  lang: AppLang
): string {
  if (lang === 'te') return item.cropNameTe || item.cropNameEn || item.cropName || item.cropSlug || '';
  if (lang === 'hi') return item.cropNameHi || item.cropNameEn || item.cropName || item.cropSlug || '';
  return item.cropNameEn || item.cropName || item.cropSlug || '';
}

