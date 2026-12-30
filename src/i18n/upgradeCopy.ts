import type { AppLang } from '../types';

export interface UpgradeCopy {
  auth: {
    brand: string;
    tagline: string;
    subtitle: string;
    step1: string;
    step2: string;
    step3: string;
    signInTab: string;
    registerTab: string;
    mobileLabel: string;
    mobileHint: string;
    getOtpBtn: string;
    generatingOtp: string;
    otpScreenTitle: string;
    otpSentTo: string;
    changeNumber: string;
    demoOtpBadge: string;
    demoOtpNote: string;
    expiresIn: string;
    expiredMsg: string;
    resendOtp: string;
    autoFill: string;
    enterOtpLabel: string;
    verifyLoginBtn: string;
    verifyRegisterBtn: string;
    verifying: string;
    accountFound: string;
    demoQuickTitle: string;
    farmerBtn: string;
    adminBtn: string;
    langAria: string;
  };
  sms: {
    sentAlertTitle: string;
    sentAlertBanner: string;
    statusDemo: string;
    statusSent: string;
    statusFailed: string;
    recipientLabel: string;
    historyTitle: string;
    markAllRead: string;
    latestAlertLabel: string;
    noHistory: string;
    bellAria: string;
    eventLabels: Record<string, string>;
  };
  ticket: {
    modalTitle: string;
    bookingId: string;
    farmerName: string;
    mobile: string;
    crop: string;
    bookedQty: string;
    centre: string;
    address: string;
    bookingDate: string;
    reportingSlot: string;
    status: string;
    verificationCode: string;
    generatedAt: string;
    showInstruction: string;
    validityNote: string;
    viewBtn: string;
    downloadBtn: string;
    printBtn: string;
    shareBtn: string;
    copiedMsg: string;
    closeBtn: string;
    arrivedAt: string;
    completedAt: string;
    upcomingTitle: string;
    noUpcoming: string;
  };
  voice: {
    title: string;
    subtitle: string;
    bookHint: string;
    ticketHint: string;
    chipBookPaddy: string;
    chipNearest: string;
    chipTomorrow: string;
    chipShowTicket: string;
    confirmBtn: string;
    cancelDraftBtn: string;
    viewTicketBtn: string;
    summaryTitle: string;
    alternativeTag: string;
    spaceAfter: string;
    listeningLabel: string;
    startVoiceBtn: string;
    stopVoiceBtn: string;
    micNoSupport: string;
    micDenied: string;
    typePh: string;
    sendBtn: string;
    resetBtn: string;
    welcomeMsg: string;
    chooseTicketTitle: string;
  };
  adminVerify: {
    sectionTitle: string;
    sectionSubtitle: string;
    inputPlaceholder: string;
    lookupBtn: string;
    scanQrBtn: string;
    stopScanBtn: string;
    scanUnsupported: string;
    scanError: string;
    markArrivedBtn: string;
    markCompletedBtn: string;
    alreadyCompleted: string;
    alreadyArrived: string;
    cancelledError: string;
    verifiedSuccessArrived: string;
    verifiedSuccessCompleted: string;
    clearBtn: string;
  };
}

export const UPGRADE_COPY: Record<AppLang, UpgradeCopy> = {
  en: {
    auth: {
      brand: 'farmgain',
      tagline: 'Simple farming help, right in your hands.',
      subtitle:
        'Sign in or register with just your mobile number and Demo OTP. No password, email, or username needed.',
      step1: 'Enter your 10-digit mobile number',
      step2: 'Verify with the on-screen Demo OTP',
      step3: 'Book slots, get SMS alerts & QR tickets',
      signInTab: 'Sign In',
      registerTab: 'Register',
      mobileLabel: 'Mobile Number (10 digits)',
      mobileHint: 'Enter only your mobile number. We will never ask for a password or email.',
      getOtpBtn: 'Send Demo OTP',
      generatingOtp: 'Generating Demo OTP...',
      otpScreenTitle: 'Verify Mobile OTP',
      otpSentTo: 'OTP generated for',
      changeNumber: 'Change Number',
      demoOtpBadge: 'Demo OTP – For Testing Only',
      demoOtpNote: 'Simulated prototype OTP displayed on screen so you can test login and registration without real SMS.',
      expiresIn: 'Expires in',
      expiredMsg: 'This OTP expired. Please click Resend OTP.',
      resendOtp: 'Resend OTP',
      autoFill: 'Fill OTP',
      enterOtpLabel: 'Enter 6-Digit OTP',
      verifyLoginBtn: 'Verify & Enter Dashboard',
      verifyRegisterBtn: 'Verify & Create Account',
      verifying: 'Verifying...',
      accountFound: 'Account',
      demoQuickTitle: 'Quick Demo Login (Mobile + Demo OTP Only):',
      farmerBtn: 'Farmer Demo (9848000111)',
      adminBtn: 'Centre Admin Demo (9848000444)',
      langAria: 'Select language',
    },
    sms: {
      sentAlertTitle: 'Demo SMS Alert',
      sentAlertBanner: 'Demo SMS sent successfully to your registered mobile number.',
      statusDemo: 'Sent (Demo)',
      statusSent: 'Sent',
      statusFailed: 'Failed',
      recipientLabel: 'To',
      historyTitle: 'SMS Notification History (Demo)',
      markAllRead: 'Mark All Read',
      latestAlertLabel: 'Latest Demo SMS Alert',
      noHistory: 'No SMS notifications yet.',
      bellAria: 'Notifications',
      eventLabels: {
        booking_confirmed: 'Booking Confirmed',
        booking_cancelled: 'Booking Cancelled',
        booking_rescheduled: 'Slot Rescheduled',
        earlier_slot_offer: 'Earlier Slot Offer',
        earlier_slot_accepted: 'Slot Preponed',
        earlier_slot_declined: 'Original Slot Kept',
        booking_arrived: 'Checked In',
        booking_completed: 'Procurement Completed',
        procurement_reminder: 'Reminder',
        centre_update: 'Centre Update',
        announcement: 'Notice',
        booking: 'Booking Alert',
        sms_alert: 'Demo SMS',
      },
    },
    ticket: {
      modalTitle: 'Digital Procurement Booking Ticket',
      bookingId: 'Booking ID',
      farmerName: 'Farmer Name',
      mobile: 'Registered Mobile',
      crop: 'Crop',
      bookedQty: 'Booked Quantity',
      centre: 'Procurement Centre',
      address: 'Address',
      bookingDate: 'Booking Date',
      reportingSlot: 'Reporting Date & Time Slot',
      status: 'Booking Status',
      verificationCode: 'Verification Code',
      generatedAt: 'Generated',
      showInstruction: 'Show this ticket at the procurement centre.',
      validityNote: 'Valid only for the assigned reporting date, time slot, and listed crop at this procurement centre.',
      viewBtn: 'View Ticket',
      downloadBtn: 'Download PDF',
      printBtn: 'Print',
      shareBtn: 'Share',
      copiedMsg: 'Ticket details copied to clipboard.',
      closeBtn: 'Close',
      arrivedAt: 'Arrived At',
      completedAt: 'Completed At',
      upcomingTitle: 'Upcoming Procurement Booking',
      noUpcoming: 'No upcoming confirmed booking yet.',
    },
    voice: {
      title: 'Voice Booking Assistant',
      subtitle: 'Speak or type naturally to book a procurement slot or view your digital booking ticket.',
      bookHint: 'Book by voice',
      ticketHint: 'Show ticket',
      chipBookPaddy: 'Book 500 kg paddy at nearest centre tomorrow',
      chipNearest: 'Nearest available centre',
      chipTomorrow: 'Tomorrow morning',
      chipShowTicket: 'Show my ticket',
      confirmBtn: 'Yes, Confirm Booking',
      cancelDraftBtn: 'Cancel',
      viewTicketBtn: 'Open Digital Ticket',
      summaryTitle: 'Booking Summary — Please Confirm',
      alternativeTag: 'Alternative Available Slot',
      spaceAfter: 'Space remaining after booking',
      listeningLabel: 'Listening... speak clearly',
      startVoiceBtn: 'Speak',
      stopVoiceBtn: 'Stop',
      micNoSupport: 'Browser voice recognition is unavailable here. Please type your command below.',
      micDenied: 'Microphone permission was denied. Please type your command below.',
      typePh: 'Type or speak: "Book 500 kg paddy tomorrow" or "Show my ticket"',
      sendBtn: 'Send',
      resetBtn: 'Clear Chat',
      welcomeMsg:
        'Namaste! I can automatically check real slot availability and book for you, or show your QR booking ticket. Try: "Book a procurement slot for 500 kg of paddy at the nearest available procurement centre tomorrow."',
      chooseTicketTitle: 'Select a booking ticket:',
    },
    adminVerify: {
      sectionTitle: 'Ticket Verification Desk',
      sectionSubtitle: 'Enter a Booking ID or scan the farmer’s ticket QR code to verify and update arrival or completion.',
      inputPlaceholder: 'Enter Booking ID (e.g. FG-DEMO-1001)',
      lookupBtn: 'Verify Ticket',
      scanQrBtn: 'Scan QR Code',
      stopScanBtn: 'Stop Camera',
      scanUnsupported: 'Camera QR scanning is not supported on this browser. Please enter the Booking ID manually.',
      scanError: 'Could not access camera. Please enter the Booking ID manually.',
      markArrivedBtn: 'Mark Arrived',
      markCompletedBtn: 'Mark Completed',
      alreadyCompleted: 'Already marked as completed. Duplicate completion is prevented.',
      alreadyArrived: 'Farmer already checked in. Ready to mark completed after weighing.',
      cancelledError: 'This booking was cancelled and cannot be verified.',
      verifiedSuccessArrived: 'Farmer marked as arrived and Demo SMS alert sent.',
      verifiedSuccessCompleted: 'Booking marked as completed and Demo SMS alert sent.',
      clearBtn: 'Clear',
    },
  },
  te: {
    auth: {
      brand: 'ఫార్మ్‌గెయిన్',
      tagline: 'రైతుల కోసం సులభమైన అమ్మకాల వేదిక.',
      subtitle:
        'కేవలం మీ మొబైల్ నంబర్ మరియు డెమో ఓటీపీ తో సైన్ ఇన్ లేదా రిజిస్టర్ చేయండి. పాస్‌వర్డ్ లేదా ఇమెయిల్ అవసరం లేదు.',
      step1: 'మీ 10-అంకెల మొబైల్ నంబర్ నమోదు చేయండి',
      step2: 'స్క్రీన్‌పై చూపిన డెమో ఓటీపీ నిర్ధారించండి',
      step3: 'స్లాట్లు బుక్ చేసి ఎస్‌ఎంఎస్ & క్యూఆర్ టికెట్ పొందండి',
      signInTab: 'సైన్ ఇన్',
      registerTab: 'కొత్త రిజిస్ట్రేషన్',
      mobileLabel: 'మొబైల్ నంబర్ (10 అంకెలు)',
      mobileHint: 'మీ మొబైల్ నంబర్ మాత్రమే సరిపోతుంది. పాస్‌వర్డ్ లేదా ఇమెయిల్ అడగము.',
      getOtpBtn: 'డెమో ఓటీపీ పంపండి',
      generatingOtp: 'డెమో ఓటీపీ తయారవుతోంది...',
      otpScreenTitle: 'ఓటీపీ నిర్ధారించండి',
      otpSentTo: 'ఓటీపీ రూపొందించిన నంబర్',
      changeNumber: 'నంబర్ మార్చండి',
      demoOtpBadge: 'డెమో ఓటీపీ – పరీక్ష కోసం మాత్రమే',
      demoOtpNote: 'నిజమైన ఎస్‌ఎంఎస్ లేకుండా మీరు సులభంగా పరీక్షించుకోవడానికి స్క్రీన్‌పై చూపబడుతోంది.',
      expiresIn: 'గడువు',
      expiredMsg: 'ఓటీపీ గడువు ముగిసింది. దయచేసి మళ్లీ పంపండి.',
      resendOtp: 'మళ్లీ ఓటీపీ పంపండి',
      autoFill: 'ఓటీపీ నింపండి',
      enterOtpLabel: '6-అంకెల ఓటీపీ నమోదు చేయండి',
      verifyLoginBtn: 'నిర్ధారించి డాష్‌బోర్డ్‌కు వెళ్లండి',
      verifyRegisterBtn: 'నిర్ధారించి ఖాతా తెరవండి',
      verifying: 'పరిశీలించబడుతోంది...',
      accountFound: 'ఖాతా',
      demoQuickTitle: 'త్వరిత డెమో లాగిన్ (మొబైల్ + డెమో ఓటీపీ మాత్రమే):',
      farmerBtn: 'రైతు డెమో (9848000111)',
      adminBtn: 'కేంద్ర అడ్మిన్ డెమో (9848000444)',
      langAria: 'భాషను ఎంచుకోండి',
    },
    sms: {
      sentAlertTitle: 'డెమో ఎస్‌ఎంఎస్ హెచ్చరిక',
      sentAlertBanner: 'మీ నమోదిత మొబైల్ నంబర్‌కు డెమో ఎస్‌ఎంఎస్ విజయవంతంగా పంపబడింది.',
      statusDemo: 'పంపబడింది (డెమో)',
      statusSent: 'పంపబడింది',
      statusFailed: 'విఫలమైంది',
      recipientLabel: 'నంబర్',
      historyTitle: 'ఎస్‌ఎంఎస్ నోటిఫికేషన్ చరిత్ర (డెమో)',
      markAllRead: 'అన్నీ చదివినట్లు గుర్తించు',
      latestAlertLabel: 'తాజా డెమో ఎస్‌ఎంఎస్ హెచ్చరిక',
      noHistory: 'ఇంకా ఎస్‌ఎంఎస్ హెచ్చరికలు లేవు.',
      bellAria: 'హెచ్చరికలు',
      eventLabels: {
        booking_confirmed: 'బుకింగ్ నిర్ధారణ',
        booking_cancelled: 'బుకింగ్ రద్దు',
        booking_rescheduled: 'సమయం మార్పు',
        earlier_slot_offer: 'ముందు స్లాట్ అవకాశం',
        earlier_slot_accepted: 'ముందు స్లాట్‌కు మార్చబడింది',
        earlier_slot_declined: 'పాత స్లాట్ ఉంచబడింది',
        booking_arrived: 'కేంద్రానికి చేరుకున్నారు',
        booking_completed: 'సేకరణ పూర్తయింది',
        procurement_reminder: 'గుర్తు చేయుట',
        centre_update: 'కేంద్ర అప్‌డేట్',
        announcement: 'ప్రకటన',
        booking: 'బుకింగ్ హెచ్చరిక',
        sms_alert: 'డెమో ఎస్‌ఎంఎస్',
      },
    },
    ticket: {
      modalTitle: 'డిజిటల్ సేకరణ బుకింగ్ టికెట్',
      bookingId: 'బుకింగ్ సంఖ్య',
      farmerName: 'రైతు పేరు',
      mobile: 'మొబైల్ నంబర్',
      crop: 'పంట',
      bookedQty: 'బుక్ చేసిన పరిమాణం',
      centre: 'సేకరణ కేంద్రం',
      address: 'చిరునామా',
      bookingDate: 'బుకింగ్ తేదీ',
      reportingSlot: 'రావాల్సిన తేదీ & సమయం',
      status: 'స్థితి',
      verificationCode: 'ధృవీకరణ కోడ్',
      generatedAt: 'రూపొందించిన సమయం',
      showInstruction: 'ఈ టికెట్‌ను సేకరణ కేంద్రంలో చూపించండి.',
      validityNote: 'ఈ టికెట్ పేర్కొన్న తేదీ, సమయం మరియు పంటకు ఈ సేకరణ కేంద్రంలో మాత్రమే చెల్లుబాటు అవుతుంది.',
      viewBtn: 'టికెట్ చూడండి',
      downloadBtn: 'పీడీఎఫ్ డౌన్‌లోడ్',
      printBtn: 'ప్రింట్',
      shareBtn: 'షేర్',
      copiedMsg: 'టికెట్ వివరాలు కాపీ చేయబడ్డాయి.',
      closeBtn: 'మూసివేయండి',
      arrivedAt: 'చేరుకున్న సమయం',
      completedAt: 'పూర్తయిన సమయం',
      upcomingTitle: 'రాబోయే సేకరణ బుకింగ్',
      noUpcoming: 'ఇంకా నిర్ధారించిన బుకింగ్ లేదు.',
    },
    voice: {
      title: 'వాయిస్ బుకింగ్ సహాయకుడు',
      subtitle: 'స్లాట్ బుక్ చేయడానికి లేదా మీ బుకింగ్ టికెట్ చూడటానికి మాట్లాడండి లేదా టైప్ చేయండి.',
      bookHint: 'మాట్లాడి బుక్ చేయండి',
      ticketHint: 'టికెట్ చూపించండి',
      chipBookPaddy: 'రేపు సమీప కేంద్రంలో 500 కిలోల వరి స్లాట్ బుక్ చేయి',
      chipNearest: 'సమీప కేంద్రం',
      chipTomorrow: 'రేపు ఉదయం',
      chipShowTicket: 'నా బుకింగ్ టికెట్ చూపించు',
      confirmBtn: 'అవును, బుక్ చేయండి',
      cancelDraftBtn: 'రద్దు చేయండి',
      viewTicketBtn: 'డిజిటల్ టికెట్ తెరవండి',
      summaryTitle: 'బుకింగ్ సారాంశం — దయచేసి నిర్ధారించండి',
      alternativeTag: 'ప్రత్యామ్నాయ ఖాళీ స్లాట్',
      spaceAfter: 'బుకింగ్ తర్వాత మిగిలే సామర్థ్యం',
      listeningLabel: 'వింటోంది... స్పష్టంగా మాట్లాడండి',
      startVoiceBtn: 'మాట్లాడండి',
      stopVoiceBtn: 'ఆపండి',
      micNoSupport: 'ఈ బ్రౌజర్‌లో వాయిస్ గుర్తింపు అందుబాటులో లేదు. క్రింద టైప్ చేయండి.',
      micDenied: 'మైక్రోఫోన్ అనుమతి నిరాకరించబడింది. క్రింద టైప్ చేయండి.',
      typePh: 'టైప్ లేదా మాట్లాడండి: "రేపు 500 కిలోల వరి బుక్ చేయి" లేదా "నా బుకింగ్ టికెట్ చూపించు"',
      sendBtn: 'పంపండి',
      resetBtn: 'చాట్ క్లియర్',
      welcomeMsg:
        'నమస్కారం! నేను నిజమైన స్లాట్ ఖాళీలను చూసి మీ కోసం బుక్ చేయగలను లేదా మీ క్యూఆర్ టికెట్ చూపించగలను.',
      chooseTicketTitle: 'చూడాల్సిన టికెట్‌ను ఎంచుకోండి:',
    },
    adminVerify: {
      sectionTitle: 'టికెట్ ధృవీకరణ డెస్క్',
      sectionSubtitle: 'బుకింగ్ సంఖ్యను నమోదు చేయండి లేదా క్యూఆర్ కోడ్ స్కాన్ చేసి రాక లేదా పూర్తి స్థితిని నమోదు చేయండి.',
      inputPlaceholder: 'బుకింగ్ సంఖ్య (ఉదా: FG-DEMO-1001)',
      lookupBtn: 'టికెట్ పరిశీలించండి',
      scanQrBtn: 'క్యూఆర్ స్కాన్ చేయండి',
      stopScanBtn: 'కెమెరా ఆపండి',
      scanUnsupported: 'ఈ బ్రౌజర్‌లో క్యూఆర్ స్కానింగ్ లేదు. దయచేసి బుకింగ్ సంఖ్యను టైప్ చేయండి.',
      scanError: 'కెమెరా తెరవలేకపోయాము. బుకింగ్ సంఖ్యను టైప్ చేయండి.',
      markArrivedBtn: 'వచ్చినట్లు గుర్తించు',
      markCompletedBtn: 'పూర్తయినట్లు గుర్తించు',
      alreadyCompleted: 'ఈ టికెట్ ఇప్పటికే పూర్తయింది. మళ్లీ పూర్తి చేయలేరు.',
      alreadyArrived: 'రైతు ఇప్పటికే వచ్చారు. తూకం పూర్తయ్యాక పూర్తయినట్లు గుర్తించండి.',
      cancelledError: 'ఈ బుకింగ్ రద్దు చేయబడింది, ధృవీకరించలేరు.',
      verifiedSuccessArrived: 'రైతు వచ్చినట్లు గుర్తించి డెమో ఎస్‌ఎంఎస్ పంపబడింది.',
      verifiedSuccessCompleted: 'బుకింగ్ పూర్తయినట్లు గుర్తించి డెమో ఎస్‌ఎంఎస్ పంపబడింది.',
      clearBtn: 'క్లియర్',
    },
  },
  hi: {
    auth: {
      brand: 'फ़ार्मगेन',
      tagline: 'किसानों के लिए आसान बिक्री और बुकिंग मंच।',
      subtitle:
        'केवल अपने मोबाइल नंबर और डेमो ओटीपी से साइन इन या रजिस्टर करें। पासवर्ड, ईमेल या यूज़रनेम की आवश्यकता नहीं।',
      step1: 'अपना 10-अंकों का मोबाइल नंबर दर्ज करें',
      step2: 'स्क्रीन पर दिए गए डेमो ओटीपी से पुष्टि करें',
      step3: 'स्लॉट बुक करें, एसएमएस व क्यूआर टिकट पाएं',
      signInTab: 'साइन इन',
      registerTab: 'पंजीकरण',
      mobileLabel: 'मोबाइल नंबर (10 अंक)',
      mobileHint: 'केवल मोबाइल नंबर डालें। हम कभी पासवर्ड या ईमेल नहीं मांगते।',
      getOtpBtn: 'डेमो ओटीपी भेजें',
      generatingOtp: 'डेमो ओटीपी बन रहा है...',
      otpScreenTitle: 'मोबाइल ओटीपी सत्यापित करें',
      otpSentTo: 'ओटीपी बनाया गया नंबर',
      changeNumber: 'नंबर बदलें',
      demoOtpBadge: 'डेमो ओटीपी – केवल परीक्षण के लिए',
      demoOtpNote: 'बिना असली एसएमएस के आसान परीक्षण के लिए स्क्रीन पर दिखाया गया है।',
      expiresIn: 'समय शेष',
      expiredMsg: 'ओटीपी समाप्त हो गया। कृपया पुनः भेजें पर क्लिक करें।',
      resendOtp: 'ओटीपी पुनः भेजें',
      autoFill: 'ओटीपी भरें',
      enterOtpLabel: '6-अंकों का ओटीपी दर्ज करें',
      verifyLoginBtn: 'सत्यापित कर डैशबोर्ड खोलें',
      verifyRegisterBtn: 'सत्यापित कर खाता बनाएं',
      verifying: 'जाँच हो रही है...',
      accountFound: 'खाता',
      demoQuickTitle: 'त्वरित डेमो लॉगिन (केवल मोबाइल + डेमो ओटीपी):',
      farmerBtn: 'किसान डेमो (9848000111)',
      adminBtn: 'केंद्र एडमिन डेमो (9848000444)',
      langAria: 'भाषा चुनें',
    },
    sms: {
      sentAlertTitle: 'डेमो एसएमएस अलर्ट',
      sentAlertBanner: 'आपके पंजीकृत मोबाइल नंबर पर डेमो एसएमएस सफलतापूर्वक भेजा गया है।',
      statusDemo: 'भेजा गया (डेमो)',
      statusSent: 'भेजा गया',
      statusFailed: 'विफल',
      recipientLabel: 'प्राप्तकर्ता',
      historyTitle: 'एसएमएस सूचना इतिहास (डेमो)',
      markAllRead: 'सभी पढ़ा हुआ चिह्नित करें',
      latestAlertLabel: 'नवीनतम डेमो एसएमएस अलर्ट',
      noHistory: 'अभी कोई एसएमएस सूचना नहीं है।',
      bellAria: 'सूचनाएं',
      eventLabels: {
        booking_confirmed: 'बुकिंग पुष्ट',
        booking_cancelled: 'बुकिंग रद्द',
        booking_rescheduled: 'समय बदला गया',
        earlier_slot_offer: 'पहले स्लॉट का अवसर',
        earlier_slot_accepted: 'पहले स्लॉट पर बदला गया',
        earlier_slot_declined: 'पुराना स्लॉट रखा गया',
        booking_arrived: 'केंद्र पर पहुँचे',
        booking_completed: 'खरीद पूर्ण',
        procurement_reminder: 'अनुस्मारक',
        centre_update: 'केंद्र अपडेट',
        announcement: 'सूचना',
        booking: 'बुकिंग अलर्ट',
        sms_alert: 'डेमो एसएमएस',
      },
    },
    ticket: {
      modalTitle: 'डिजिटल खरीद बुकिंग टिकट',
      bookingId: 'बुकिंग आईडी',
      farmerName: 'किसान का नाम',
      mobile: 'पंजीकृत मोबाइल',
      crop: 'फसल',
      bookedQty: 'बुक की गई मात्रा',
      centre: 'खरीद केंद्र',
      address: 'पता',
      bookingDate: 'बुकिंग तिथि',
      reportingSlot: 'रिपोर्टिंग तिथि व समय स्लॉट',
      status: 'स्थिति',
      verificationCode: 'सत्यापन कोड',
      generatedAt: 'जारी समय',
      showInstruction: 'यह टिकट खरीद केंद्र पर दिखाएं।',
      validityNote: 'यह टिकट केवल निर्धारित रिपोर्टिंग तिथि, समय स्लॉट और सूचीबद्ध फसल के लिए इस केंद्र पर मान्य है।',
      viewBtn: 'टिकट देखें',
      downloadBtn: 'पीडीएफ डाउनलोड',
      printBtn: 'प्रिंट',
      shareBtn: 'शेयर',
      copiedMsg: 'टिकट विवरण कॉपी किया गया।',
      closeBtn: 'बंद करें',
      arrivedAt: 'आगमन समय',
      completedAt: 'पूर्ण समय',
      upcomingTitle: 'आगामी खरीद बुकिंग',
      noUpcoming: 'अभी कोई पुष्ट बुकिंग नहीं है।',
    },
    voice: {
      title: 'वॉइस बुकिंग सहायक',
      subtitle: 'स्लॉट बुक करने या अपनी डिजिटल बुकिंग टिकट देखने के लिए बोलें या लिखें।',
      bookHint: 'बोलकर बुक करें',
      ticketHint: 'टिकट दिखाएं',
      chipBookPaddy: 'कल नज़दीकी केंद्र में 500 किलो धान का स्लॉट बुक करें',
      chipNearest: 'नज़दीकी केंद्र',
      chipTomorrow: 'कल सुबह',
      chipShowTicket: 'मेरी बुकिंग टिकट दिखाओ',
      confirmBtn: 'हाँ, बुकिंग पक्की करें',
      cancelDraftBtn: 'रद्द करें',
      viewTicketBtn: 'डिजिटल टिकट खोलें',
      summaryTitle: 'बुकिंग सारांश — कृपया पुष्टि करें',
      alternativeTag: 'वैकल्पिक उपलब्ध स्लॉट',
      spaceAfter: 'बुकिंग के बाद बची क्षमता',
      listeningLabel: 'सुन रहा हूँ... स्पष्ट बोलें',
      startVoiceBtn: 'बोलें',
      stopVoiceBtn: 'रोकें',
      micNoSupport: 'इस ब्राउज़र में वॉइस पहचान उपलब्ध नहीं है। कृपया नीचे टाइप करें।',
      micDenied: 'माइक्रोफ़ोन अनुमति नहीं मिली। कृपया नीचे टाइप करें।',
      typePh: 'लिखें या बोलें: "कल 500 किलो धान बुक करें" या "मेरी बुकिंग टिकट दिखाओ"',
      sendBtn: 'भेजें',
      resetBtn: 'चैट साफ़ करें',
      welcomeMsg:
        'नमस्ते! मैं वास्तविक स्लॉट उपलब्धता जांच कर आपके लिए बुकिंग कर सकता हूँ या आपकी क्यूआर टिकट दिखा सकता हूँ।',
      chooseTicketTitle: 'टिकट चुनें:',
    },
    adminVerify: {
      sectionTitle: 'टिकट सत्यापन डेस्क',
      sectionSubtitle: 'बुकिंग आईडी दर्ज करें या किसान के टिकट का क्यूआर कोड स्कैन कर आगमन व पूर्ण स्थिति अपडेट करें।',
      inputPlaceholder: 'बुकिंग आईडी दर्ज करें (जैसे FG-DEMO-1001)',
      lookupBtn: 'टिकट जांचें',
      scanQrBtn: 'क्यूआर स्कैन करें',
      stopScanBtn: 'कैमरा बंद करें',
      scanUnsupported: 'इस ब्राउज़र में क्यूआर स्कैन उपलब्ध नहीं है। कृपया बुकिंग आईडी लिखें।',
      scanError: 'कैमरा खुल नहीं सका। कृपया बुकिंग आईडी लिखें।',
      markArrivedBtn: 'आगमन चिह्नित करें',
      markCompletedBtn: 'पूर्ण चिह्नित करें',
      alreadyCompleted: 'यह टिकट पहले ही पूर्ण चिह्नित है। दोबारा पूर्ण नहीं किया जा सकता।',
      alreadyArrived: 'किसान पहले ही पहुँच चुके हैं। तौल के बाद पूर्ण चिह्नित करें।',
      cancelledError: 'यह बुकिंग रद्द हो चुकी है और सत्यापित नहीं की जा सकती।',
      verifiedSuccessArrived: 'आगमन चिह्नित हुआ और डेमो एसएमएस भेजा गया।',
      verifiedSuccessCompleted: 'खरीद पूर्ण चिह्नित हुई और डेमो एसएमएस भेजा गया।',
      clearBtn: 'साफ़ करें',
    },
  },
};
