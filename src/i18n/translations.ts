import type { AppLang } from '../types';

export interface Translations {
  appName: string;
  demoBanner: string;
  mapsQuotaBanner: string;
  signIn: string;
  signOut: string;
  voiceHelp: string;
  backToHome: string;
  loadingAccount: string;
  nav: {
    dashboard: string;
    crops: string;
    procurement: string;
    marketplace: string;
    prices: string;
    advice: string;
    bookings: string;
    alerts: string;
    profile: string;
    admin: string;
    centreAdmin: string;
  };
  home: {
    welcome: string;
    whatToDo: string;
    stepTitle: string;
    steps: { n: string; title: string; desc: string }[];
    cards: {
      adviceTitle: string;
      adviceDesc: string;
      bookTitle: string;
      bookDesc: string;
      pricesTitle: string;
      pricesDesc: string;
      cropsTitle: string;
      cropsDesc: string;
    };
    tapCrop: string;
    moreTools: string;
    myBookings: string;
    announcements: string;
    centresCount: string;
    buyersCount: string;
    noticesCount: string;
    bookNow: string;
  };
  crops: {
    title: string;
    subtitle: string;
    searchPlaceholder: string;
    allCategories: string;
    allTypes: string;
    mspEligible: string;
    frpSystem: string;
    marketplaceOnly: string;
    season: string;
    unit: string;
    channels: string;
    checkAdvice: string;
    showingCount: string;
  };
  centres: {
    procurementTitle: string;
    procurementSubtitle: string;
    marketplaceTitle: string;
    marketplaceSubtitle: string;
    searchPlaceholder: string;
    useMyLocation: string;
    allTypes: string;
    allCrops: string;
    mapView: string;
    listView: string;
    directions: string;
    bookSlot: string;
    dailyLimit: string;
    takenToday: string;
    leftToday: string;
    expectedFillBy: string;
    perFarmerCap: string;
    cropIntakeTitle: string;
    openingHours: string;
    minQty: string;
    verifiedCrops: string;
    fallbackNotice: string;
    noResults: string;
    qtlUnit: string;
    kgUnit: string;
  };
  prices: {
    title: string;
    subtitle: string;
    perQuintal: string;
    perKg: string;
    allDistricts: string;
    allCrops: string;
    cropCol: string;
    marketCol: string;
    msp: string;
    procurement: string;
    wholesale: string;
    privateBuyer: string;
    sourceCol: string;
    converterTitle: string;
    converterSubtitle: string;
    grams: string;
    kg: string;
    quintals: string;
    tonnes: string;
    sourceNote: string;
  };
  advice: {
    title: string;
    subtitle: string;
    selectCrop: string;
    quantity: string;
    unit: string;
    getAdvice: string;
    checking: string;
    primaryOptions: string;
    alternatives: string;
    distance: string;
    price: string;
    bookHere: string;
    noMatches: string;
    mspSummary: string;
    frpSummary: string;
    marketplaceSummary: string;
    mspReason: string;
    frpReason: string;
    marketplaceReason: string;
    minLotWarn: string;
    lowCapWarn: string;
    inactiveWarn: string;
    invalidQty: string;
  };
  bookings: {
    title: string;
    subtitle: string;
    newBooking: string;
    selectCentre: string;
    selectCrop: string;
    chooseDate: string;
    chooseTime: string;
    intakeCardTitle: string;
    dailyCentreLimit: string;
    cropDailyLimit: string;
    alreadyTaken: string;
    remainingLeft: string;
    expectedFullBy: string;
    perFarmerMax: string;
    slotsFreeCount: string;
    noOpenSlotsDay: string;
    slotCapacityShort: string;
    normalizedLoad: string;
    quantity: string;
    unit: string;
    optInEarlier: string;
    notes: string;
    confirmBooking: string;
    bookingBusy: string;
    historyTitle: string;
    cancel: string;
    reschedule: string;
    selectNewSlot: string;
    acceptEarlier: string;
    declineEarlier: string;
    status: string;
    noBookings: string;
    freeLabel: string;
    fullLabel: string;
    fillingFast: string;
    almostFull: string;
    openLabel: string;
    bookingConfirmedPrefix: string;
    bookingCancelledMsg: string;
    bookingRescheduledMsg: string;
    earlierAcceptedMsg: string;
    earlierDeclinedMsg: string;
    selectSlotPrompt: string;
    cannotExceedSlot: string;
  };
  alerts: {
    title: string;
    subtitle: string;
    smsNotice: string;
    announcementsTitle: string;
    notificationsTitle: string;
    markRead: string;
    noNotifications: string;
    channelLabel: string;
    smsStatusLabel: string;
  };
  profile: {
    title: string;
    subtitle: string;
    fullName: string;
    mobile: string;
    village: string;
    district: string;
    state: string;
    language: string;
    landArea: string;
    optInEarlier: string;
    save: string;
    saving: string;
    saved: string;
    role: string;
  };
  admin: {
    title: string;
    subtitle: string;
    platformUsers: string;
    totalCentres: string;
    totalBookings: string;
    confirmedCancelled: string;
    cropDemand: string;
    districtCoverage: string;
    runtimeHealth: string;
    uptime: string;
    memory: string;
    database: string;
    smsGateway: string;
    mapsKey: string;
    voiceApi: string;
    configured: string;
    notConfigured: string;
    connected: string;
    disconnected: string;
    postAnnouncement: string;
    announcementTitle: string;
    announcementBody: string;
    publish: string;
    publishedMsg: string;
    loadingAnalytics: string;
    centreDeskTitle: string;
    operationalStatus: string;
    availableCapacity: string;
    centreNotice: string;
    updateCentre: string;
    updatedCentreMsg: string;
    bookingIdCol: string;
    farmerCol: string;
    slotCol: string;
  };
  footer: {
    tagline: string;
  };
  voice: {
    title: string;
    subtitle: string;
    startMic: string;
    stopMic: string;
    sendText: string;
    typePlaceholder: string;
    connecting: string;
    listening: string;
    idle: string;
    close: string;
    examplePrompt: string;
    micUnavailable: string;
  };
}

const en: Translations = {
  appName: 'farmgain',
  demoBanner:
    'Sample Andhra Pradesh & Godavari-region entries for demonstration. Prices and capacities are indicative.',
  mapsQuotaBanner:
    'Interactive map tiles are currently unavailable. Showing the searchable directory list with directions links.',
  signIn: 'Sign In',
  signOut: 'Sign Out',
  voiceHelp: 'Voice Help',
  backToHome: 'Back to Home',
  loadingAccount: 'Loading your account...',
  nav: {
    dashboard: 'Home',
    crops: 'Crops',
    procurement: 'Procurement Centres',
    marketplace: 'Marketplace & Buyers',
    prices: 'Prices & Converter',
    advice: 'Where to Sell',
    bookings: 'Slot Booking',
    alerts: 'Alerts & Notices',
    profile: 'My Profile',
    admin: 'Admin Analytics',
    centreAdmin: 'Centre Desk',
  },
  home: {
    welcome: 'Namaste',
    whatToDo: 'What would you like to do today?',
    stepTitle: 'How this portal works in 3 easy steps',
    steps: [
      { n: '1', title: 'Choose your crop', desc: 'Pick Paddy, Curry Leaves, Tomato, or any of 55 crops.' },
      { n: '2', title: 'See where to sell', desc: 'Minimum-support crops match RBK/PACS; fresh crops match Rythu Bazaars.' },
      { n: '3', title: 'Book a delivery slot', desc: 'Check today’s remaining limit, pick a time window, and avoid waiting.' },
    ],
    cards: {
      adviceTitle: 'Where to Sell My Crop?',
      adviceDesc: 'Find the right verified centre or buyer for your harvest.',
      bookTitle: 'Book a Delivery Slot',
      bookDesc: 'See daily intake limits, pick a date and time window, and get a booking code.',
      pricesTitle: 'Check Today’s Prices',
      pricesDesc: 'Compare rates and convert grams, kilograms, quintals, and tonnes.',
      cropsTitle: 'Browse All Crops',
      cropsDesc: 'Check which crops qualify for government support, sugarcane price, or market sale.',
    },
    tapCrop: 'Tap a crop to check where to sell right away:',
    moreTools: 'More helpful tools',
    myBookings: 'My Booking History',
    announcements: 'Centre & Platform Notices',
    centresCount: '{count} centres',
    buyersCount: '{count} buyers',
    noticesCount: '{count} notices',
    bookNow: 'Book Slot',
  },
  crops: {
    title: 'Complete Crop Catalogue',
    subtitle:
      'Government price-support crops, sugarcane factory crops, and everyday market produce are clearly separated.',
    searchPlaceholder: 'Search crop name (e.g. Paddy, Curry Leaves, Tomato)...',
    allCategories: 'All Categories',
    allTypes: 'All Selling Types',
    mspEligible: 'Govt Price Support (MSP)',
    frpSystem: 'Sugarcane Factory Rate (FRP)',
    marketplaceOnly: 'Market Sale Only',
    season: 'Season',
    unit: 'Unit',
    channels: 'Where to Sell',
    checkAdvice: 'Where to Sell This Crop',
    showingCount: 'Showing {shown} of {total} crops',
  },
  centres: {
    procurementTitle: 'Government & Cooperative Procurement Centres',
    procurementSubtitle: 'View daily intake limits, remaining quantity left today, expected fill time, and open slots.',
    marketplaceTitle: 'Agricultural Marketplace & Private Buyers',
    marketplaceSubtitle: 'Find Rythu Bazaars, wholesale yards, fruit markets, and food processors.',
    searchPlaceholder: 'Search by village, district, PIN code, or name...',
    useMyLocation: 'Use My Location',
    allTypes: 'All Types',
    allCrops: 'All Crops',
    mapView: 'Show Map',
    listView: 'Hide Map',
    directions: 'Directions',
    bookSlot: 'Book Slot',
    dailyLimit: 'Daily Intake Limit',
    takenToday: 'Taken Today',
    leftToday: 'Left to Take',
    expectedFillBy: 'Expected Full By',
    perFarmerCap: 'Max per Farmer',
    cropIntakeTitle: 'Item-wise Daily Intake Limit',
    openingHours: 'Hours',
    minQty: 'Min Load',
    verifiedCrops: 'Accepted Crops & Limits',
    fallbackNotice: 'Interactive map is unavailable right now — showing the full directory below with directions links.',
    noResults: 'No matching centres or buyers found for your filters.',
    qtlUnit: 'qtl',
    kgUnit: 'kg',
  },
  prices: {
    title: 'Crop Price Comparison & Unit Converter',
    subtitle: 'Compare government support, procurement, wholesale, and private buyer indicative rates.',
    perQuintal: '₹ / qtl',
    perKg: '₹ / kg',
    allDistricts: 'All Districts',
    allCrops: 'All Crops',
    cropCol: 'Crop',
    marketCol: 'Market / District',
    msp: 'Govt MSP',
    procurement: 'Procurement',
    wholesale: 'Wholesale',
    privateBuyer: 'Private Buyer',
    sourceCol: 'Source',
    converterTitle: 'Weight Unit Converter',
    converterSubtitle: 'Convert instantly between grams, kilograms, quintals (100 kg), and metric tonnes (1,000 kg).',
    grams: 'Grams',
    kg: 'Kilograms',
    quintals: 'Quintals',
    tonnes: 'Metric Tonnes',
    sourceNote: 'All displayed rates are sample demonstration figures with explicit source labels.',
  },
  advice: {
    title: 'Smart Crop Selling Recommendation',
    subtitle: 'Matches your exact crop and harvest weight only to verified channels that buy that crop.',
    selectCrop: 'Select Crop',
    quantity: 'Harvest Quantity',
    unit: 'Unit',
    getAdvice: 'Find Best Places',
    checking: 'Checking...',
    primaryOptions: 'Recommended Verified Channels',
    alternatives: 'Alternative Channels',
    distance: 'Distance',
    price: 'Indicative Price',
    bookHere: 'Book Slot Here',
    noMatches: 'No verified buyers found for this crop in the current directory.',
    mspSummary: 'Eligible for government price-support procurement where active centres operate. Market buyers are listed as alternatives.',
    frpSummary: 'Follows the separate sugar mill fair and remunerative price system rather than regular grain centres.',
    marketplaceSummary: 'Sold through Rythu Bazaars, wholesale yards, and private buyers — not grain procurement centres.',
    mspReason: 'Active procurement centre accepting this crop.',
    frpReason: 'Designated processing mill intake for this crop.',
    marketplaceReason: 'Direct marketplace buyer for fresh produce.',
    minLotWarn: 'Minimum load required is {kg} kg.',
    lowCapWarn: 'Remaining daily capacity may be lower than your load. Book an upcoming slot.',
    inactiveWarn: 'Centre is not currently active. Confirm before travel.',
    invalidQty: 'Enter a valid quantity greater than zero.',
  },
  bookings: {
    title: 'Procurement & Delivery Slot Booking',
    subtitle: 'Check the centre daily limit, crop intake remaining, expected fill time, and choose a properly ordered date and time window.',
    newBooking: 'Book a Delivery Slot',
    selectCentre: '1. Select Centre / Market',
    selectCrop: '2. Select Accepted Crop',
    chooseDate: '3. Choose Date',
    chooseTime: '4. Choose Time Window (Morning to Evening)',
    intakeCardTitle: 'Daily Intake Status & Limit',
    dailyCentreLimit: 'Centre Daily Limit',
    cropDailyLimit: 'Item Daily Limit',
    alreadyTaken: 'Already Booked / Taken',
    remainingLeft: 'Left to Take Today',
    expectedFullBy: 'Expected to Fill By',
    perFarmerMax: 'Per-Farmer Limit',
    slotsFreeCount: '{qtl} qtl left',
    noOpenSlotsDay: 'No open time slots remaining on this date.',
    slotCapacityShort: 'Not enough space left for {qty} qtl.',
    normalizedLoad: 'Converted Load',
    quantity: 'Quantity',
    unit: 'Unit',
    optInEarlier: 'Notify me if an earlier slot opens up (never changed without my approval)',
    notes: 'Optional Vehicle or Lot Notes',
    confirmBooking: 'Confirm Slot Booking',
    bookingBusy: 'Confirming...',
    historyTitle: 'My Booking History',
    cancel: 'Cancel',
    reschedule: 'Reschedule',
    selectNewSlot: 'Pick a new time slot:',
    acceptEarlier: 'Move to Earlier Slot',
    declineEarlier: 'Keep Current Slot',
    status: 'Status',
    noBookings: 'No bookings yet. Reserve your first delivery slot above.',
    freeLabel: 'free',
    fullLabel: 'Full',
    fillingFast: 'Filling Fast',
    almostFull: 'Almost Full',
    openLabel: 'Open',
    bookingConfirmedPrefix: 'Booking confirmed! Code:',
    bookingCancelledMsg: 'Booking cancelled and capacity returned to the centre.',
    bookingRescheduledMsg: 'Booking moved to the new time slot.',
    earlierAcceptedMsg: 'Moved to the earlier slot.',
    earlierDeclinedMsg: 'Kept your original slot.',
    selectSlotPrompt: 'Please choose an accepted crop and an open time slot.',
    cannotExceedSlot: 'Entered load ({need} qtl) exceeds this slot’s remaining space ({left} qtl).',
  },
  alerts: {
    title: 'Notifications & Announcements',
    subtitle: 'Track booking confirmations, earlier-slot offers, and official centre notices.',
    smsNotice: 'In-app notifications are saved live in the database. External text-message delivery requires provider setup.',
    announcementsTitle: 'Centre & Platform Announcements',
    notificationsTitle: 'Your Notifications',
    markRead: 'Mark Read',
    noNotifications: 'No notifications yet.',
    channelLabel: 'Channel: In-app',
    smsStatusLabel: 'Text Alert',
  },
  profile: {
    title: 'My Profile & Farm Details',
    subtitle: 'Manage your name, village, district, language preference, and land area.',
    fullName: 'Full Name',
    mobile: 'Mobile Number',
    village: 'Village / Town',
    district: 'District',
    state: 'State',
    language: 'Preferred Language',
    landArea: 'Land Area (acres)',
    optInEarlier: 'Notify me when an earlier slot opens up',
    save: 'Save Profile',
    saving: 'Saving...',
    saved: 'Profile saved successfully.',
    role: 'Account Role',
  },
  admin: {
    title: 'Platform Admin & Analytics',
    subtitle: 'Live database counts, crop demand, district coverage, and server health.',
    platformUsers: 'Registered Users',
    totalCentres: 'Centres & Markets',
    totalBookings: 'Total Bookings',
    confirmedCancelled: 'Confirmed / Cancelled',
    cropDemand: 'Crop Demand (Bookings)',
    districtCoverage: 'District Coverage',
    runtimeHealth: 'Server Health',
    uptime: 'Server Uptime',
    memory: 'Memory Used',
    database: 'Database',
    smsGateway: 'Text Alerts',
    mapsKey: 'Map Service',
    voiceApi: 'Voice Service',
    configured: 'Configured',
    notConfigured: 'Not Configured',
    connected: 'Connected',
    disconnected: 'Disconnected',
    postAnnouncement: 'Publish Platform Announcement',
    announcementTitle: 'Announcement Title',
    announcementBody: 'Message',
    publish: 'Publish Notice',
    publishedMsg: 'Announcement published.',
    loadingAnalytics: 'Loading analytics...',
    centreDeskTitle: 'Procurement Centre Operations Desk',
    operationalStatus: 'Operational Status',
    availableCapacity: 'Available Capacity (qtl)',
    centreNotice: 'Centre Notice',
    updateCentre: 'Update Centre',
    updatedCentreMsg: 'Centre details updated.',
    bookingIdCol: 'Booking ID',
    farmerCol: 'Farmer',
    slotCol: 'Time Slot',
  },
  footer: {
    tagline: 'Agricultural procurement & marketplace portal · Andhra Pradesh & Godavari region demonstration',
  },
  voice: {
    title: 'Voice Assistant',
    subtitle: 'Speak in your chosen language for quick help on crops, centres, and market sales.',
    startMic: 'Start Speaking',
    stopMic: 'Stop Mic',
    sendText: 'Send',
    typePlaceholder: 'Or type your question here...',
    connecting: 'Connecting...',
    listening: 'Listening — speak now',
    idle: 'Ready to help',
    close: 'Close',
    examplePrompt: 'Try asking where to sell curry leaves or paddy near your village.',
    micUnavailable: 'Microphone unavailable. Please type your question below.',
  },
};

const te: Translations = {
  appName: 'ఫార్మ్‌గెయిన్',
  demoBanner:
    'ప్రదర్శన కోసం నమూనా ఆంధ్రప్రదేశ్ మరియు గోదావరి ప్రాంత వివరాలు మాత్రమే. ధరలు మరియు సామర్థ్యాలు సూచనాత్మకమైనవి.',
  mapsQuotaBanner:
    'ఇంటరాక్టివ్ పటం ప్రస్తుతం అందుబాటులో లేదు. మార్గం లింక్‌లతో కూడిన పూర్తి జాబితా క్రింద చూపబడుతోంది.',
  signIn: 'సైన్ ఇన్',
  signOut: 'సైన్ అవుట్',
  voiceHelp: 'వాయిస్ సహాయం',
  backToHome: 'హోమ్‌కు తిరిగి వెళ్లండి',
  loadingAccount: 'మీ ఖాతా లోడ్ అవుతోంది...',
  nav: {
    dashboard: 'హోమ్',
    crops: 'పంటలు',
    procurement: 'సేకరణ కేంద్రాలు',
    marketplace: 'మార్కెట్లు & కొనుగోలుదారులు',
    prices: 'ధరలు & కన్వర్టర్',
    advice: 'ఎక్కడ అమ్మాలి',
    bookings: 'స్లాట్ బుకింగ్',
    alerts: 'హెచ్చరికలు & ప్రకటనలు',
    profile: 'నా ప్రొఫైల్',
    admin: 'అడ్మిన్ విశ్లేషణ',
    centreAdmin: 'కేంద్ర డెస్క్',
  },
  home: {
    welcome: 'నమస్కారం',
    whatToDo: 'ఈరోజు మీరు ఏమి చేయాలనుకుంటున్నారు?',
    stepTitle: 'ఈ వేదిక 3 సులభమైన దశల్లో ఎలా పనిచేస్తుంది',
    steps: [
      { n: '1', title: 'మీ పంటను ఎంచుకోండి', desc: 'వరి, కరివేపాకు, టమాటా లేదా 55 పంటలలో ఏదైనా ఎంచుకోండి.' },
      { n: '2', title: 'ఎక్కడ అమ్మాలో చూడండి', desc: 'కనీస మద్దతు ధర పంటలకు ఆర్‌బీకే/పీఏసీఎస్, తాజా పంటలకు రైతు బజార్లు చూపుతాము.' },
      { n: '3', title: 'స్లాట్ బుక్ చేయండి', desc: 'నేటి మిగిలిన పరిమితి చూసి, మీ సమయాన్ని ముందే రిజర్వ్ చేసుకోండి.' },
    ],
    cards: {
      adviceTitle: 'నా పంటను ఎక్కడ అమ్మాలి?',
      adviceDesc: 'మీ పంటకు సరైన ధృవీకరించబడిన కేంద్రం లేదా కొనుగోలుదారును కనుగొనండి.',
      bookTitle: 'డెలివరీ స్లాట్ బుక్ చేయండి',
      bookDesc: 'రోజువారీ పరిమితి చూసి, తేదీ మరియు సమయాన్ని ఎంచుకుని బుకింగ్ కోడ్ పొందండి.',
      pricesTitle: 'నేటి ధరలు చూడండి',
      pricesDesc: 'ధరలను పోల్చి గ్రాములు, కిలోలు, క్వింటాళ్లు మరియు టన్నులను లెక్కించండి.',
      cropsTitle: 'అన్ని పంటలు చూడండి',
      cropsDesc: 'ప్రభుత్వ మద్దతు ధర, చెరకు కర్మాగార ధర లేదా మార్కెట్ పంటల వివరాలను చూడండి.',
    },
    tapCrop: 'ఎక్కడ అమ్మాలో వెంటనే చూడటానికి పంటపై నొక్కండి:',
    moreTools: 'మరిన్ని ఉపయోగకరమైన సేవలు',
    myBookings: 'నా బుకింగ్ చరిత్ర',
    announcements: 'కేంద్రం & వేదిక ప్రకటనలు',
    centresCount: '{count} కేంద్రాలు',
    buyersCount: '{count} కొనుగోలుదారులు',
    noticesCount: '{count} ప్రకటనలు',
    bookNow: 'స్లాట్ బుక్',
  },
  crops: {
    title: 'పూర్తి పంటల జాబితా',
    subtitle:
      'ప్రభుత్వ మద్దతు ధర పంటలు, చెరకు కర్మాగార పంటలు మరియు రోజువారీ మార్కెట్ పంటలు స్పష్టంగా వేరు చేయబడ్డాయి.',
    searchPlaceholder: 'పంట పేరు వెతకండి (ఉదా: వరి, కరివేపాకు, టమాటా)...',
    allCategories: 'అన్ని వర్గాలు',
    allTypes: 'అన్ని అమ్మకాల రకాలు',
    mspEligible: 'ప్రభుత్వ మద్దతు ధర (ఎమ్‌ఎస్‌పీ)',
    frpSystem: 'చెరకు కర్మాగార ధర (ఎఫ్‌ఆర్‌పీ)',
    marketplaceOnly: 'మార్కెట్ అమ్మకం మాత్రమే',
    season: 'కాలం',
    unit: 'యూనిట్',
    channels: 'అమ్మే ప్రదేశాలు',
    checkAdvice: 'ఈ పంట ఎక్కడ అమ్మాలి',
    showingCount: 'మొత్తం {total} పంటలలో {shown} చూపబడుతున్నాయి',
  },
  centres: {
    procurementTitle: 'ప్రభుత్వ & సహకార సేకరణ కేంద్రాలు',
    procurementSubtitle: 'రోజువారీ సేకరణ పరిమితి, ఈరోజు మిగిలిన పరిమాణం, నిండే అంచనా సమయం మరియు ఖాళీ స్లాట్లు చూడండి.',
    marketplaceTitle: 'వ్యవసాయ మార్కెట్లు & ప్రైవేట్ కొనుగోలుదారులు',
    marketplaceSubtitle: 'రైతు బజార్లు, హోల్‌సేల్ యార్డులు, పండ్ల మార్కెట్లు మరియు ప్రాసెసింగ్ సంస్థలను కనుగొనండి.',
    searchPlaceholder: 'గ్రామం, జిల్లా, పిన్‌కోడ్ లేదా పేరుతో వెతకండి...',
    useMyLocation: 'నా స్థానం ఉపయోగించండి',
    allTypes: 'అన్ని రకాలు',
    allCrops: 'అన్ని పంటలు',
    mapView: 'పటం చూపించు',
    listView: 'పటం దాచు',
    directions: 'మార్గం',
    bookSlot: 'స్లాట్ బుక్',
    dailyLimit: 'రోజువారీ పరిమితి',
    takenToday: 'ఈరోజు తీసుకున్నది',
    leftToday: 'మిగిలిన పరిమాణం',
    expectedFillBy: 'నిండే అంచనా సమయం',
    perFarmerCap: 'ఒక్కో రైతు గరిష్ట పరిమితి',
    cropIntakeTitle: 'పంట వారీగా రోజువారీ సేకరణ పరిమితి',
    openingHours: 'సమయాలు',
    minQty: 'కనీస పరిమాణం',
    verifiedCrops: 'స్వీకరించే పంటలు & పరిమితులు',
    fallbackNotice: 'ఇంటరాక్టివ్ పటం ప్రస్తుతం అందుబాటులో లేదు — మార్గం లింక్‌లతో పూర్తి జాబితా క్రింద ఉంది.',
    noResults: 'మీ ఎంపికలకు తగిన కేంద్రాలు లేదా కొనుగోలుదారులు కనుగొనబడలేదు.',
    qtlUnit: 'క్విం.',
    kgUnit: 'కిలో',
  },
  prices: {
    title: 'పంట ధరల పోలిక & కొలతల కన్వర్టర్',
    subtitle: 'ప్రభుత్వ మద్దతు, సేకరణ, హోల్‌సేల్ మరియు ప్రైవేట్ కొనుగోలుదారుల సూచనాత్మక ధరలను పోల్చండి.',
    perQuintal: '₹ / క్విం.',
    perKg: '₹ / కిలో',
    allDistricts: 'అన్ని జిల్లాలు',
    allCrops: 'అన్ని పంటలు',
    cropCol: 'పంట',
    marketCol: 'మార్కెట్ / జిల్లా',
    msp: 'ప్రభుత్వ మద్దతు',
    procurement: 'సేకరణ',
    wholesale: 'హోల్‌సేల్',
    privateBuyer: 'ప్రైవేట్ కొనుగోలుదారు',
    sourceCol: 'మూలం',
    converterTitle: 'బరువు కొలతల కన్వర్టర్',
    converterSubtitle: 'గ్రాములు, కిలోగ్రాములు, క్వింటాళ్లు (100 కిలోలు) మరియు టన్నుల (1,000 కిలోలు) మధ్య తక్షణమే మార్చండి.',
    grams: 'గ్రాములు',
    kg: 'కిలోగ్రాములు',
    quintals: 'క్వింటాళ్లు',
    tonnes: 'మెట్రిక్ టన్నులు',
    sourceNote: 'చూపించిన ధరలన్నీ స్పష్టమైన మూల వివరాలతో కూడిన నమూనా గణాంకాలు మాత్రమే.',
  },
  advice: {
    title: 'స్మార్ట్ పంట అమ్మకాల సిఫార్సు',
    subtitle: 'మీ పంట మరియు బరువుకు సరిపోయే ధృవీకరించబడిన కొనుగోలు కేంద్రాలను మాత్రమే చూపిస్తుంది.',
    selectCrop: 'పంటను ఎంచుకోండి',
    quantity: 'పంట పరిమాణం',
    unit: 'యూనిట్',
    getAdvice: 'ఉత్తమ ప్రదేశాలు కనుగొనండి',
    checking: 'పరిశీలిస్తోంది...',
    primaryOptions: 'సిఫార్సు చేసిన ధృవీకరించబడిన ప్రదేశాలు',
    alternatives: 'ప్రత్యామ్నాయ ప్రదేశాలు',
    distance: 'దూరం',
    price: 'సూచనాత్మక ధర',
    bookHere: 'ఇక్కడ స్లాట్ బుక్ చేయండి',
    noMatches: 'ఈ పంటకు ప్రస్తుతం ధృవీకరించబడిన కొనుగోలుదారులు లభించలేదు.',
    mspSummary: 'ఈ పంట ప్రభుత్వ మద్దతు ధర సేకరణకు అర్హమైనది. ప్రత్యామ్నాయ మార్కెట్ కొనుగోలుదారులను కూడా చూపించాము.',
    frpSummary: 'ఈ పంట సాధారణ ధాన్యం కేంద్రాలలో కాకుండా చక్కెర కర్మాగారాల ప్రత్యేక ధర విధానం కింద కొనుగోలు చేయబడుతుంది.',
    marketplaceSummary: 'ఈ పంట రైతు బజార్లు, హోల్‌సేల్ మార్కెట్లు మరియు ప్రైవేట్ కొనుగోలుదారుల ద్వారా అమ్ముడవుతుంది — ధాన్యం సేకరణ కేంద్రాలలో కాదు.',
    mspReason: 'ఈ పంటను స్వీకరించే క్రియాశీల సేకరణ కేంద్రం.',
    frpReason: 'ఈ పంటకు నిర్దేశించబడిన ప్రాసెసింగ్ కర్మాగారం.',
    marketplaceReason: 'తాజా ఉత్పత్తుల కోసం ప్రత్యక్ష మార్కెట్ కొనుగోలుదారు.',
    minLotWarn: 'కనీస పరిమాణం {kg} కిలోలు ఉండాలి.',
    lowCapWarn: 'రోజువారీ మిగిలిన సామర్థ్యం మీ లోడ్ కంటే తక్కువగా ఉండవచ్చు. రాబోయే స్లాట్ బుక్ చేయండి.',
    inactiveWarn: 'కేంద్రం ప్రస్తుతం పనిచేయడం లేదు. ప్రయాణం ముందు నిర్ధారించుకోండి.',
    invalidQty: 'సున్నా కంటే ఎక్కువ సరైన పరిమాణాన్ని నమోదు చేయండి.',
  },
  bookings: {
    title: 'సేకరణ & డెలివరీ స్లాట్ బుకింగ్',
    subtitle: 'రోజువారీ పరిమితి, మిగిలిన పరిమాణం, నిండే అంచనా సమయాన్ని చూసి, వరుసగా ఉన్న తేదీ మరియు సమయాన్ని ఎంచుకోండి.',
    newBooking: 'డెలివరీ స్లాట్ బుక్ చేయండి',
    selectCentre: '1. కేంద్రం / మార్కెట్ ఎంచుకోండి',
    selectCrop: '2. స్వీకరించే పంటను ఎంచుకోండి',
    chooseDate: '3. తేదీని ఎంచుకోండి',
    chooseTime: '4. సమయాన్ని ఎంచుకోండి (ఉదయం నుండి సాయంత్రం)',
    intakeCardTitle: 'రోజువారీ సేకరణ స్థితి & పరిమితి',
    dailyCentreLimit: 'కేంద్ర రోజువారీ పరిమితి',
    cropDailyLimit: 'పంట రోజువారీ పరిమితి',
    alreadyTaken: 'ఇప్పటికే బుక్ అయినది',
    remainingLeft: 'ఈరోజు మిగిలినది',
    expectedFullBy: 'నిండే అంచనా సమయం',
    perFarmerMax: 'ఒక్కో రైతు పరిమితి',
    slotsFreeCount: '{qtl} క్విం. ఖాళీ',
    noOpenSlotsDay: 'ఈ తేదీలో ఖాళీ స్లాట్లు లేవు.',
    slotCapacityShort: '{qty} క్విం. కోసం సరిపడా ఖాళీ లేదు.',
    normalizedLoad: 'మార్చిన పరిమాణం',
    quantity: 'పరిమాణం',
    unit: 'యూనిట్',
    optInEarlier: 'ముందు స్లాట్ ఖాళీ అయితే నాకు తెలియజేయండి (నా అనుమతి లేకుండా మార్చవద్దు)',
    notes: 'వాహనం లేదా పంట గమనికలు (ఐచ్ఛికం)',
    confirmBooking: 'స్లాట్ బుకింగ్ నిర్ధారించండి',
    bookingBusy: 'నిర్ధారిస్తోంది...',
    historyTitle: 'నా బుకింగ్ చరిత్ర',
    cancel: 'రద్దు చేయండి',
    reschedule: 'సమయం మార్చండి',
    selectNewSlot: 'కొత్త సమయాన్ని ఎంచుకోండి:',
    acceptEarlier: 'ముందు స్లాట్‌కు మార్చండి',
    declineEarlier: 'ప్రస్తుత స్లాట్ ఉంచండి',
    status: 'స్థితి',
    noBookings: 'ఇంకా బుకింగ్‌లు లేవు. పైన మీ మొదటి డెలివరీ స్లాట్ బుక్ చేయండి.',
    freeLabel: 'ఖాళీ',
    fullLabel: 'నిండిపోయింది',
    fillingFast: 'వేగంగా నిండుతోంది',
    almostFull: 'దాదాపు నిండింది',
    openLabel: 'ఖాళీగా ఉంది',
    bookingConfirmedPrefix: 'బుకింగ్ నిర్ధారించబడింది! కోడ్:',
    bookingCancelledMsg: 'బుకింగ్ రద్దు చేయబడింది మరియు సామర్థ్యం కేంద్రానికి తిరిగి చేర్చబడింది.',
    bookingRescheduledMsg: 'బుకింగ్ కొత్త సమయానికి మార్చబడింది.',
    earlierAcceptedMsg: 'ముందు స్లాట్‌కు మార్చబడింది.',
    earlierDeclinedMsg: 'మీ పాత స్లాట్ అలాగే ఉంచబడింది.',
    selectSlotPrompt: 'దయచేసి స్వీకరించే పంట మరియు ఖాళీ సమయాన్ని ఎంచుకోండి.',
    cannotExceedSlot: 'మీ లోడ్ ({need} క్విం.) ఈ స్లాట్ ఖాళీ సామర్థ్యం ({left} క్విం.) కంటే ఎక్కువగా ఉంది.',
  },
  alerts: {
    title: 'హెచ్చరికలు & ప్రకటనలు',
    subtitle: 'బుకింగ్ నిర్ధారణలు, ముందు స్లాట్ అవకాశాలు మరియు కేంద్ర ప్రకటనలను ఇక్కడ చూడండి.',
    smsNotice: 'యాప్‌లో హెచ్చరికలు డేటాబేస్‌లో సేవ్ అవుతాయి. బయటి మొబైల్ సందేశాలకు అదనపు సేవ అవసరం.',
    announcementsTitle: 'కేంద్రం & వేదిక ప్రకటనలు',
    notificationsTitle: 'మీ హెచ్చరికలు',
    markRead: 'చదివినట్లు గుర్తించు',
    noNotifications: 'ఇంకా హెచ్చరికలు లేవు.',
    channelLabel: 'మార్గం: యాప్‌లో',
    smsStatusLabel: 'సందేశ స్థితి',
  },
  profile: {
    title: 'నా ప్రొఫైల్ & పొలం వివరాలు',
    subtitle: 'మీ పేరు, గ్రామం, జిల్లా, భాష మరియు భూమి వివరాలను నిర్వహించండి.',
    fullName: 'పూర్తి పేరు',
    mobile: 'మొబైల్ నంబర్',
    village: 'గ్రామం / పట్టణం',
    district: 'జిల్లా',
    state: 'రాష్ట్రం',
    language: 'ఇష్టమైన భాష',
    landArea: 'భూమి విస్తీర్ణం (ఎకరాలు)',
    optInEarlier: 'ముందు స్లాట్ ఖాళీ అయితే నాకు తెలియజేయండి',
    save: 'ప్రొఫైల్ సేవ్ చేయండి',
    saving: 'సేవ్ అవుతోంది...',
    saved: 'ప్రొఫైల్ విజయవంతంగా సేవ్ చేయబడింది.',
    role: 'ఖాతా పాత్ర',
  },
  admin: {
    title: 'ప్లాట్‌ఫారమ్ అడ్మిన్ & విశ్లేషణ',
    subtitle: 'డేటాబేస్ గణాంకాలు, పంట డిమాండ్, జిల్లాల వారీ కవరేజీ మరియు సర్వర్ స్థితి.',
    platformUsers: 'నమోదైన వినియోగదారులు',
    totalCentres: 'కేంద్రాలు & మార్కెట్లు',
    totalBookings: 'మొత్తం బుకింగ్‌లు',
    confirmedCancelled: 'నిర్ధారించినవి / రద్దు అయినవి',
    cropDemand: 'పంట డిమాండ్ (బుకింగ్‌లు)',
    districtCoverage: 'జిల్లాల వారీ కవరేజీ',
    runtimeHealth: 'సర్వర్ ఆరోగ్యం',
    uptime: 'సర్వర్ సమయం',
    memory: 'మెమరీ వినియోగం',
    database: 'డేటాబేస్',
    smsGateway: 'సందేశ సేవ',
    mapsKey: 'పటం సేవ',
    voiceApi: 'వాయిస్ సేవ',
    configured: 'అమర్చబడింది',
    notConfigured: 'అమర్చబడలేదు',
    connected: 'అనుసంధానమైంది',
    disconnected: 'అనుసంధానం లేదు',
    postAnnouncement: 'కొత్త ప్రకటన ప్రచురించండి',
    announcementTitle: 'ప్రకటన శీర్షిక',
    announcementBody: 'సందేశం',
    publish: 'ప్రకటన పంపండి',
    publishedMsg: 'ప్రకటన విజయవంతంగా ప్రచురించబడింది.',
    loadingAnalytics: 'విశ్లేషణ లోడ్ అవుతోంది...',
    centreDeskTitle: 'సేకరణ కేంద్రం నిర్వహణ డెస్క్',
    operationalStatus: 'నిర్వహణ స్థితి',
    availableCapacity: 'అందుబాటులో ఉన్న సామర్థ్యం (క్విం.)',
    centreNotice: 'కేంద్ర ప్రకటన',
    updateCentre: 'కేంద్రాన్ని అప్‌డేట్ చేయండి',
    updatedCentreMsg: 'కేంద్ర వివరాలు అప్‌డేట్ చేయబడ్డాయి.',
    bookingIdCol: 'బుకింగ్ సంఖ్య',
    farmerCol: 'రైతు',
    slotCol: 'సమయం',
  },
  footer: {
    tagline: 'వ్యవసాయ సేకరణ & మార్కెట్ వేదిక · ఆంధ్రప్రదేశ్ మరియు గోదావరి ప్రాంత ప్రదర్శన',
  },
  voice: {
    title: 'వాయిస్ సహాయకుడు',
    subtitle: 'పంటలు, సేకరణ కేంద్రాలు మరియు మార్కెట్ల గురించి మీ భాషలో మాట్లాడి తెలుసుకోండి.',
    startMic: 'మాట్లాడటం ప్రారంభించండి',
    stopMic: 'మైక్ ఆపండి',
    sendText: 'పంపండి',
    typePlaceholder: 'లేదా మీ ప్రశ్నను ఇక్కడ టైప్ చేయండి...',
    connecting: 'కలుపుతోంది...',
    listening: 'వింటోంది — ఇప్పుడు మాట్లాడండి',
    idle: 'సహాయానికి సిద్ధం',
    close: 'మూసివేయండి',
    examplePrompt: 'మీ గ్రామ సమీపంలో కరివేపాకు లేదా వరి ఎక్కడ అమ్మాలో అడగండి.',
    micUnavailable: 'మైక్రోఫోన్ అందుబాటులో లేదు. క్రింద మీ ప్రశ్నను టైప్ చేయండి.',
  },
};

const hi: Translations = {
  appName: 'फ़ार्मगेन',
  demoBanner:
    'प्रदर्शन के लिए आंध्र प्रदेश और गोदावरी क्षेत्र की नमूना प्रविष्टियाँ। कीमतें और क्षमता सूचक मात्र हैं।',
  mapsQuotaBanner:
    'इंटरैक्टिव मानचित्र अभी उपलब्ध नहीं है। रास्ता लिंक के साथ पूरी सूची नीचे दिखाई जा रही है।',
  signIn: 'साइन इन',
  signOut: 'साइन आउट',
  voiceHelp: 'वॉइस सहायता',
  backToHome: 'होम पर वापस जाएं',
  loadingAccount: 'आपका खाता लोड हो रहा है...',
  nav: {
    dashboard: 'होम',
    crops: 'फसलें',
    procurement: 'खरीद केंद्र',
    marketplace: 'बाज़ार और खरीदार',
    prices: 'भाव और कन्वर्टर',
    advice: 'कहाँ बेचें',
    bookings: 'स्लॉट बुकिंग',
    alerts: 'सूचनाएं और घोषणाएं',
    profile: 'मेरी प्रोफ़ाइल',
    admin: 'एडमिन विश्लेषण',
    centreAdmin: 'केंद्र डेस्क',
  },
  home: {
    welcome: 'नमस्ते',
    whatToDo: 'आज आप क्या करना चाहते हैं?',
    stepTitle: 'यह पोर्टल 3 आसान कदमों में कैसे काम करता है',
    steps: [
      { n: '1', title: 'अपनी फसल चुनें', desc: 'धान, करी पत्ता, टमाटर या 55 में से कोई भी फसल चुनें।' },
      { n: '2', title: 'कहाँ बेचें जानें', desc: 'समर्थन मूल्य फसलें आरबीके/पीएसीएस से और ताज़ी फसलें रैतू बाज़ार से जुड़ेंगी।' },
      { n: '3', title: 'स्लॉट बुक करें', desc: 'आज की बची सीमा देखें, समय चुनें और लंबी लाइन से बचें।' },
    ],
    cards: {
      adviceTitle: 'मेरी फसल कहाँ बेचूँ?',
      adviceDesc: 'अपनी उपज के लिए सही सत्यापित केंद्र या खरीदार खोजें।',
      bookTitle: 'डिलीवरी स्लॉट बुक करें',
      bookDesc: 'दैनिक सीमा देखें, तारीख व समय चुनें और बुकिंग कोड पाएं।',
      pricesTitle: 'आज के भाव देखें',
      pricesDesc: 'भावों की तुलना करें और ग्राम, किलो, क्विंटल व टन बदलें।',
      cropsTitle: 'सभी फसलें देखें',
      cropsDesc: 'जानें किस फसल पर सरकारी समर्थन मूल्य, गन्ना दर या बाज़ार भाव लागू है।',
    },
    tapCrop: 'कहाँ बेचें तुरंत जानने के लिए फसल पर क्लिक करें:',
    moreTools: 'अन्य उपयोगी सेवाएं',
    myBookings: 'मेरी बुकिंग सूची',
    announcements: 'केंद्र व मंच घोषणाएं',
    centresCount: '{count} केंद्र',
    buyersCount: '{count} खरीदार',
    noticesCount: '{count} सूचनाएं',
    bookNow: 'स्लॉट बुक करें',
  },
  crops: {
    title: 'संपूर्ण फसल सूची',
    subtitle:
      'सरकारी समर्थन मूल्य की फसलें, गन्ना मिल फसलें और रोज़मर्रा की बाज़ार उपज स्पष्ट रूप से अलग रखी गई हैं।',
    searchPlaceholder: 'फसल का नाम खोजें (जैसे धान, करी पत्ता, टमाटर)...',
    allCategories: 'सभी श्रेणियाँ',
    allTypes: 'सभी बिक्री प्रकार',
    mspEligible: 'सरकारी समर्थन मूल्य (एमएसपी)',
    frpSystem: 'गन्ना मिल दर (एफआरपी)',
    marketplaceOnly: 'केवल बाज़ार बिक्री',
    season: 'मौसम',
    unit: 'इकाई',
    channels: 'कहाँ बेचें',
    checkAdvice: 'इस फसल को कहाँ बेचें',
    showingCount: 'कुल {total} में से {shown} फसलें दिखाई जा रही हैं',
  },
  centres: {
    procurementTitle: 'सरकारी और सहकारी खरीद केंद्र',
    procurementSubtitle: 'दैनिक खरीद सीमा, आज बची मात्रा, भरने का अनुमानित समय और खाली स्लॉट देखें।',
    marketplaceTitle: 'कृषि बाज़ार और निजी खरीदार',
    marketplaceSubtitle: 'रैतू बाज़ार, थोक मंडी, फल बाज़ार और प्रसंस्करण कंपनियाँ खोजें।',
    searchPlaceholder: 'गाँव, ज़िला, पिनकोड या नाम से खोजें...',
    useMyLocation: 'मेरा स्थान उपयोग करें',
    allTypes: 'सभी प्रकार',
    allCrops: 'सभी फसलें',
    mapView: 'नक्शा दिखाएं',
    listView: 'नक्शा छिपाएं',
    directions: 'रास्ता',
    bookSlot: 'स्लॉट बुक करें',
    dailyLimit: 'दैनिक सीमा',
    takenToday: 'आज लिया गया',
    leftToday: 'लेने के लिए शेष',
    expectedFillBy: 'भरने का अनुमानित समय',
    perFarmerCap: 'प्रति किसान सीमा',
    cropIntakeTitle: 'फसल अनुसार दैनिक खरीद सीमा',
    openingHours: 'समय',
    minQty: 'न्यूनतम मात्रा',
    verifiedCrops: 'स्वीकार की गई फसलें व सीमा',
    fallbackNotice: 'इंटरैक्टिव मानचित्र अभी उपलब्ध नहीं है — रास्ता लिंक के साथ पूरी सूची नीचे है।',
    noResults: 'आपकी खोज के लिए कोई केंद्र या खरीदार नहीं मिला।',
    qtlUnit: 'क्विं.',
    kgUnit: 'किग्रा',
  },
  prices: {
    title: 'फसल भाव तुलना और वजन कन्वर्टर',
    subtitle: 'सरकारी समर्थन, खरीद, थोक और निजी खरीदार के सूचक भावों की तुलना करें।',
    perQuintal: '₹ / क्विं.',
    perKg: '₹ / किग्रा',
    allDistricts: 'सभी ज़िले',
    allCrops: 'सभी फसलें',
    cropCol: 'फसल',
    marketCol: 'मंडी / ज़िला',
    msp: 'सरकारी भाव',
    procurement: 'खरीद',
    wholesale: 'थोक',
    privateBuyer: 'निजी खरीदार',
    sourceCol: 'स्रोत',
    converterTitle: 'वजन इकाई कन्वर्टर',
    converterSubtitle: 'ग्राम, किलोग्राम, क्विंटल (100 किग्रा) और मीट्रिक टन (1,000 किग्रा) में तुरंत बदलें।',
    grams: 'ग्राम',
    kg: 'किलोग्राम',
    quintals: 'क्विंटल',
    tonnes: 'मीट्रिक टन',
    sourceNote: 'दिखाए गए सभी भाव स्पष्ट स्रोत लेबल वाले नमूना आँकड़े हैं।',
  },
  advice: {
    title: 'स्मार्ट फसल बिक्री सलाह',
    subtitle: 'आपकी फसल और वजन को केवल उन्हीं सत्यापित खरीदारों से जोड़ता है जो वह फसल खरीदते हैं।',
    selectCrop: 'फसल चुनें',
    quantity: 'फसल की मात्रा',
    unit: 'इकाई',
    getAdvice: 'सबसे अच्छी जगह खोजें',
    checking: 'जाँच हो रही है...',
    primaryOptions: 'अनुशंसित सत्यापित केंद्र / बाज़ार',
    alternatives: 'वैकल्पिक स्थान',
    distance: 'दूरी',
    price: 'सूचक भाव',
    bookHere: 'यहाँ स्लॉट बुक करें',
    noMatches: 'इस फसल के लिए अभी कोई सत्यापित खरीदार नहीं मिला।',
    mspSummary: 'यह फसल सरकारी समर्थन मूल्य खरीद के योग्य है। वैकल्पिक बाज़ार खरीदार भी दिखाए गए हैं।',
    frpSummary: 'यह फसल सामान्य अनाज केंद्रों के बजाय चीनी मिलों की अलग दर प्रणाली में खरीदी जाती है।',
    marketplaceSummary: 'यह फसल रैतू बाज़ार, थोक मंडी और निजी खरीदारों को बेची जाती है — अनाज खरीद केंद्रों पर नहीं।',
    mspReason: 'इस फसल को स्वीकार करने वाला सक्रिय खरीद केंद्र।',
    frpReason: 'इस फसल के लिए निर्धारित प्रसंस्करण मिल।',
    marketplaceReason: 'ताज़ी उपज के लिए सीधा बाज़ार खरीदार।',
    minLotWarn: 'न्यूनतम मात्रा {kg} किग्रा होनी चाहिए।',
    lowCapWarn: 'आज की बची क्षमता आपके माल से कम हो सकती है। आगे का स्लॉट बुक करें।',
    inactiveWarn: 'केंद्र अभी सक्रिय नहीं है। जाने से पहले पुष्टि करें।',
    invalidQty: 'शून्य से अधिक सही मात्रा दर्ज करें।',
  },
  bookings: {
    title: 'खरीद और डिलीवरी स्लॉट बुकिंग',
    subtitle: 'केंद्र की दैनिक सीमा, बची मात्रा और भरने का समय देखकर क्रमबद्ध तारीख और समय चुनें।',
    newBooking: 'डिलीवरी स्लॉट बुक करें',
    selectCentre: '1. केंद्र / मंडी चुनें',
    selectCrop: '2. स्वीकार की गई फसल चुनें',
    chooseDate: '3. तारीख चुनें',
    chooseTime: '4. समय चुनें (सुबह से शाम तक)',
    intakeCardTitle: 'दैनिक खरीद स्थिति और सीमा',
    dailyCentreLimit: 'केंद्र की दैनिक सीमा',
    cropDailyLimit: 'फसल की दैनिक सीमा',
    alreadyTaken: 'पहले से बुक',
    remainingLeft: 'आज के लिए शेष',
    expectedFullBy: 'भरने का अनुमानित समय',
    perFarmerMax: 'प्रति किसान सीमा',
    slotsFreeCount: '{qtl} क्विं. खाली',
    noOpenSlotsDay: 'इस तारीख पर कोई खाली स्लॉट नहीं बचा है।',
    slotCapacityShort: '{qty} क्विं. के लिए पर्याप्त जगह नहीं है।',
    normalizedLoad: 'बदली गई मात्रा',
    quantity: 'मात्रा',
    unit: 'इकाई',
    optInEarlier: 'पहले का स्लॉट खाली होने पर मुझे बताएं (मेरी सहमति के बिना न बदलें)',
    notes: 'वाहन या लॉट टिप्पणी (वैकल्पिक)',
    confirmBooking: 'स्लॉट बुकिंग पक्की करें',
    bookingBusy: 'पक्का हो रहा है...',
    historyTitle: 'मेरी बुकिंग सूची',
    cancel: 'रद्द करें',
    reschedule: 'समय बदलें',
    selectNewSlot: 'नया समय चुनें:',
    acceptEarlier: 'पहले स्लॉट में जाएं',
    declineEarlier: 'वर्तमान स्लॉट रखें',
    status: 'स्थिति',
    noBookings: 'अभी कोई बुकिंग नहीं है। ऊपर अपना पहला स्लॉट बुक करें।',
    freeLabel: 'खाली',
    fullLabel: 'भर गया',
    fillingFast: 'तेज़ी से भर रहा',
    almostFull: 'लगभग भर गया',
    openLabel: 'खुला है',
    bookingConfirmedPrefix: 'बुकिंग पक्की हो गई! कोड:',
    bookingCancelledMsg: 'बुकिंग रद्द कर दी गई और क्षमता केंद्र को लौटा दी गई।',
    bookingRescheduledMsg: 'बुकिंग नए समय पर स्थानांतरित हो गई।',
    earlierAcceptedMsg: 'पहले वाले स्लॉट पर बदल दिया गया।',
    earlierDeclinedMsg: 'आपका पुराना स्लॉट बरकरार रखा गया।',
    selectSlotPrompt: 'कृपया स्वीकार की गई फसल और एक खाली समय चुनें।',
    cannotExceedSlot: 'आपकी मात्रा ({need} क्विं.) इस स्लॉट की बची जगह ({left} क्विं.) से अधिक है।',
  },
  alerts: {
    title: 'सूचनाएं और घोषणाएं',
    subtitle: 'बुकिंग पुष्टि, पहले स्लॉट के प्रस्ताव और केंद्र की घोषणाएं यहाँ देखें।',
    smsNotice: 'ऐप सूचनाएं डेटाबेस में सुरक्षित रहती हैं। बाहरी मोबाइल संदेश सेवा के लिए अलग सेटअप आवश्यक है।',
    announcementsTitle: 'केंद्र व मंच घोषणाएं',
    notificationsTitle: 'आपकी सूचनाएं',
    markRead: 'पढ़ा हुआ लिखें',
    noNotifications: 'अभी कोई सूचना नहीं है।',
    channelLabel: 'माध्यम: ऐप में',
    smsStatusLabel: 'संदेश स्थिति',
  },
  profile: {
    title: 'मेरी प्रोफ़ाइल और खेत का विवरण',
    subtitle: 'अपना नाम, गाँव, ज़िला, भाषा और भूमि विवरण अपडेट करें।',
    fullName: 'पूरा नाम',
    mobile: 'मोबाइल नंबर',
    village: 'गाँव / शहर',
    district: 'ज़िला',
    state: 'राज्य',
    language: 'पसंदीदा भाषा',
    landArea: 'भूमि क्षेत्र (एकड़)',
    optInEarlier: 'पहले का स्लॉट खाली होने पर मुझे सूचना दें',
    save: 'प्रोफ़ाइल सहेजें',
    saving: 'सहेजा जा रहा है...',
    saved: 'प्रोफ़ाइल सफलतापूर्वक सहेजी गई।',
    role: 'खाता भूमिका',
  },
  admin: {
    title: 'प्लेटफ़ॉर्म एडमिन और विश्लेषण',
    subtitle: 'डेटाबेस आँकड़े, फसल मांग, ज़िला विस्तार और सर्वर स्थिति।',
    platformUsers: 'पंजीकृत उपयोगकर्ता',
    totalCentres: 'केंद्र और बाज़ार',
    totalBookings: 'कुल बुकिंग',
    confirmedCancelled: 'पुष्ट / रद्द',
    cropDemand: 'फसल मांग (बुकिंग)',
    districtCoverage: 'ज़िला अनुसार विस्तार',
    runtimeHealth: 'सर्वर स्थिति',
    uptime: 'सर्वर समय',
    memory: 'मेमोरी उपयोग',
    database: 'डेटाबेस',
    smsGateway: 'संदेश सेवा',
    mapsKey: 'नक्शा सेवा',
    voiceApi: 'वॉइस सेवा',
    configured: 'सक्रिय',
    notConfigured: 'असक्रिय',
    connected: 'जुड़ा हुआ',
    disconnected: 'अलग है',
    postAnnouncement: 'नई घोषणा प्रकाशित करें',
    announcementTitle: 'घोषणा का शीर्षक',
    announcementBody: 'संदेश',
    publish: 'घोषणा भेजें',
    publishedMsg: 'घोषणा प्रकाशित हो गई।',
    loadingAnalytics: 'विश्लेषण लोड हो रहा है...',
    centreDeskTitle: 'खरीद केंद्र संचालन डेस्क',
    operationalStatus: 'संचालन स्थिति',
    availableCapacity: 'उपलब्ध क्षमता (क्विं.)',
    centreNotice: 'केंद्र सूचना',
    updateCentre: 'केंद्र अपडेट करें',
    updatedCentreMsg: 'केंद्र विवरण अपडेट हो गया।',
    bookingIdCol: 'बुकिंग कोड',
    farmerCol: 'किसान',
    slotCol: 'समय',
  },
  footer: {
    tagline: 'कृषि खरीद एवं बाज़ार मंच · आंध्र प्रदेश और गोदावरी क्षेत्र प्रदर्शन',
  },
  voice: {
    title: 'वॉइस सहायक',
    subtitle: 'फसल, खरीद केंद्र और मंडी की जानकारी के लिए अपनी भाषा में बोलें।',
    startMic: 'बोलना शुरू करें',
    stopMic: 'माइक बंद करें',
    sendText: 'भेजें',
    typePlaceholder: 'या अपना प्रश्न यहाँ लिखें...',
    connecting: 'जुड़ रहा है...',
    listening: 'सुन रहा है — अभी बोलें',
    idle: 'मदद के लिए तैयार',
    close: 'बंद करें',
    examplePrompt: 'अपने गाँव के पास करी पत्ता या धान कहाँ बेचें पूछकर देखें।',
    micUnavailable: 'माइक्रोफ़ोन उपलब्ध नहीं है। कृपया नीचे अपना प्रश्न लिखें।',
  },
};

export const TRANSLATIONS: Record<AppLang, Translations> = { en, te, hi };

export function getCropLabel(crop: { nameEn: string; nameTe: string; nameHi: string }, lang: AppLang): string {
  if (lang === 'te') return crop.nameTe || crop.nameEn;
  if (lang === 'hi') return crop.nameHi || crop.nameEn;
  return crop.nameEn;
}

export function getCropNote(
  crop: { eligibilityNoteEn: string; eligibilityNoteTe: string; eligibilityNoteHi: string },
  lang: AppLang
): string {
  if (lang === 'te') return crop.eligibilityNoteTe || crop.eligibilityNoteEn;
  if (lang === 'hi') return crop.eligibilityNoteHi || crop.eligibilityNoteEn;
  return crop.eligibilityNoteEn;
}
