import type { AppLang } from '../types';

export interface MasterCopy {
  paymentsNav: string;
  depotNav: string;
  capacity: {
    title: string;
    subtitle: string;
    maxDaily: string;
    expectedTarget: string;
    alreadyReceived: string;
    alreadyBooked: string;
    remainingTotal: string;
    remainingTarget: string;
    remainingBookable: string;
    openingTime: string;
    closingTime: string;
    lastSlot: string;
    noSlotsLeft: string;
    minPerFarmer: string;
    maxPerFarmer: string;
    targetVsMaxNote: string;
    available: string;
    limited_availability: string;
    almost_full: string;
    capacity_reached: string;
    procurement_closed: string;
    expiredSlot: string;
    fullSlot: string;
    holidayClosed: string;
    farmersLeft: string;
    kgUnit: string;
    qtlUnit: string;
    reviewSummary: string;
    confirmNow: string;
    editSelection: string;
    summaryTitle: string;
    centreLabel: string;
    cropLabel: string;
    dateLabel: string;
    timeSlotLabel: string;
    quantityLabel: string;
    estValueLabel: string;
  };
  payments: {
    title: string;
    subtitle: string;
    totalPaid: string;
    pendingSettlements: string;
    completedCount: string;
    noPayments: string;
    viewReceipt: string;
    receiptTitle: string;
    paymentId: string;
    bookingId: string;
    farmerName: string;
    centreName: string;
    cropName: string;
    acceptedQty: string;
    approvedRate: string;
    totalAmount: string;
    method: string;
    transactionRef: string;
    paymentDate: string;
    recordedBy: string;
    grade: string;
    moisture: string;
    status: string;
    notes: string;
    printReceipt: string;
    downloadReceipt: string;
    close: string;
    demoNote: string;
    perKg: string;
  };
  inspection: {
    statusLabel: string;
    pending_inspection: string;
    accepted: string;
    rejected: string;
    paymentStatusLabel: string;
    unpaid: string;
    pending: string;
    paid: string;
    remarksLabel: string;
    rejectionReasonLabel: string;
    acceptedWeightLabel: string;
    measuredWeightLabel: string;
    gradeLabel: string;
    moistureLabel: string;
  };
  depot: {
    title: string;
    subtitle: string;
    assignedCentre: string;
    tabs: {
      overview: string;
      capacity: string;
      slots: string;
      desk: string;
      bookings: string;
      reports: string;
    };
    overview: {
      totalBookings: string;
      verifiedTickets: string;
      pendingInspections: string;
      acceptedCrops: string;
      rejectedCrops: string;
      pendingPayments: string;
      totalReceived: string;
      totalBooked: string;
      totalPaid: string;
      centreStatusTitle: string;
      saveStatus: string;
      updatedMsg: string;
      methodBreakdown: string;
    };
    capacityTab: {
      title: string;
      subtitle: string;
      acceptanceStatus: string;
      maxDailyKg: string;
      expectedTargetKg: string;
      minFarmerKg: string;
      maxFarmerKg: string;
      pricePerKg: string;
      pricePerQtl: string;
      openTime: string;
      closeTime: string;
      bookedLabel: string;
      receivedLabel: string;
      remainingLabel: string;
      saveCrop: string;
      savedMsg: string;
    };
    slotTab: {
      title: string;
      subtitle: string;
      openTime: string;
      closeTime: string;
      duration: string;
      minutes: string;
      breakStart: string;
      breakEnd: string;
      maxFarmers: string;
      maxKg: string;
      nonWorkingDays: string;
      holidays: string;
      addHoliday: string;
      removeHoliday: string;
      regenerateLabel: string;
      saveSchedule: string;
      savedMsg: string;
    };
    desk: {
      title: string;
      subtitle: string;
      searchPlaceholder: string;
      findTicket: string;
      step1Title: string;
      step2Title: string;
      step3Title: string;
      verifyBtn: string;
      markArrivedBtn: string;
      verifiedBadge: string;
      verifyNote: string;
      cancelledAlert: string;
      completedAlert: string;
      actualCrop: string;
      measuredKg: string;
      acceptedKg: string;
      grade: string;
      moisturePct: string;
      remarks: string;
      rejectionReason: string;
      acceptBtn: string;
      rejectBtn: string;
      rejectionRequired: string;
      inspectionSaved: string;
      paymentLocked: string;
      paymentAlreadyDone: string;
      ratePerKg: string;
      autoTotal: string;
      method: string;
      cash: string;
      upi: string;
      bank_transfer: string;
      other: string;
      txRef: string;
      txRefPlaceholder: string;
      payDate: string;
      payNotes: string;
      confirmCheckbox: string;
      recordPaymentBtn: string;
      paymentSaved: string;
      openReceiptBtn: string;
    };
    bookingsTab: {
      title: string;
      openDesk: string;
      empty: string;
      colTicket: string;
      colFarmer: string;
      colCropQty: string;
      colSlot: string;
      colInspection: string;
      colPayment: string;
      colAction: string;
    };
    reportsTab: {
      title: string;
      subtitle: string;
      cropSummary: string;
      paymentHistory: string;
      printReport: string;
      noPayments: string;
    };
  };
  voiceExtra: {
    checkCentres: string;
    checkSlots: string;
    checkCapacity: string;
    checkPayment: string;
    showReceipt: string;
    openReceiptBtn: string;
    bookSample: string;
    showTicket: string;
    availableCentresTitle: string;
    openSlotsTitle: string;
    capacityTitle: string;
    kmAway: string;
  };
  ticketExtra: {
    inspectionStatus: string;
    paymentStatus: string;
    acceptedQty: string;
    verifiedAt: string;
    viewReceipt: string;
    rejectionReason: string;
  };
}

const en: MasterCopy = {
  paymentsNav: 'Payments & Receipts',
  depotNav: 'Depot Manager Desk',
  capacity: {
    title: 'Crop-wise Daily Intake Capacity',
    subtitle: 'Live figures distinguishing expected daily target from maximum intake capacity.',
    maxDaily: 'Maximum Daily Capacity',
    expectedTarget: 'Expected Daily Target',
    alreadyReceived: 'Already Received',
    alreadyBooked: 'Already Booked',
    remainingTotal: 'Remaining Total Capacity',
    remainingTarget: 'Remaining Expected Target',
    remainingBookable: 'Remaining Bookable Qty',
    openingTime: 'Opening Time',
    closingTime: 'Closing Time',
    lastSlot: 'Last Available Slot',
    noSlotsLeft: 'No open slots left today',
    minPerFarmer: 'Min per Farmer',
    maxPerFarmer: 'Max per Farmer',
    targetVsMaxNote: 'Bookings are permitted up to the maximum daily capacity, not beyond it.',
    available: 'Available',
    limited_availability: 'Limited Availability',
    almost_full: 'Almost Full',
    capacity_reached: 'Capacity Reached',
    procurement_closed: 'Procurement Closed',
    expiredSlot: 'Expired',
    fullSlot: 'Full',
    holidayClosed: 'Closed / Holiday',
    farmersLeft: '{n} farmers left',
    kgUnit: 'kg',
    qtlUnit: 'qtl',
    reviewSummary: 'Review Booking Summary',
    confirmNow: 'Confirm & Generate Ticket',
    editSelection: 'Change Selection',
    summaryTitle: 'Review Before Confirming',
    centreLabel: 'Procurement Centre',
    cropLabel: 'Crop',
    dateLabel: 'Reporting Date',
    timeSlotLabel: 'Time Slot',
    quantityLabel: 'Quantity',
    estValueLabel: 'Indicative Value',
  },
  payments: {
    title: 'My Payments & Receipts',
    subtitle: 'Track payment status after crop acceptance and view or print official receipts.',
    totalPaid: 'Total Received',
    pendingSettlements: 'Pending Settlements',
    completedCount: 'Paid Lots',
    noPayments: 'No payment receipts yet. Receipts appear after depot inspection and settlement.',
    viewReceipt: 'View Receipt',
    receiptTitle: 'Official Payment Receipt',
    paymentId: 'Payment ID',
    bookingId: 'Booking ID',
    farmerName: 'Farmer Name',
    centreName: 'Procurement Centre',
    cropName: 'Crop',
    acceptedQty: 'Accepted Quantity',
    approvedRate: 'Approved Price',
    totalAmount: 'Total Amount',
    method: 'Payment Method',
    transactionRef: 'Transaction Reference',
    paymentDate: 'Payment Date',
    recordedBy: 'Recorded By',
    grade: 'Crop Grade',
    moisture: 'Moisture',
    status: 'Payment Status',
    notes: 'Notes',
    printReceipt: 'Print Receipt',
    downloadReceipt: 'Download Receipt',
    close: 'Close',
    demoNote: 'Payment record confirmed by the Depot Manager (no real bank gateway transfer executed in demo mode).',
    perKg: 'per kg',
  },
  inspection: {
    statusLabel: 'Crop Inspection',
    pending_inspection: 'Pending Inspection',
    accepted: 'Accepted',
    rejected: 'Rejected',
    paymentStatusLabel: 'Payment Status',
    unpaid: 'Not Due Yet',
    pending: 'Payment Pending',
    paid: 'Paid',
    remarksLabel: 'Inspection Remarks',
    rejectionReasonLabel: 'Rejection Reason',
    acceptedWeightLabel: 'Accepted Weight',
    measuredWeightLabel: 'Measured Weight',
    gradeLabel: 'Grade',
    moistureLabel: 'Moisture',
  },
  depot: {
    title: 'Depot Manager Operations Desk',
    subtitle: 'Manage daily intake capacity, slot schedules, ticket verification, crop inspection, and farmer payments for your assigned centre.',
    assignedCentre: 'Assigned Procurement Centre',
    tabs: {
      overview: 'Overview',
      capacity: 'Crop Capacity',
      slots: 'Slot Schedule',
      desk: 'Verify, Inspect & Pay',
      bookings: 'Bookings Queue',
      reports: 'Reports & History',
    },
    overview: {
      totalBookings: 'Total Bookings',
      verifiedTickets: 'Tickets Verified',
      pendingInspections: 'Pending Inspection',
      acceptedCrops: 'Crops Accepted',
      rejectedCrops: 'Crops Rejected',
      pendingPayments: 'Pending Payments',
      totalReceived: 'Actual Received',
      totalBooked: 'Reserved (Booked)',
      totalPaid: 'Total Paid Out',
      centreStatusTitle: 'Centre Operational Control',
      saveStatus: 'Update Centre Status',
      updatedMsg: 'Centre operational details updated.',
      methodBreakdown: 'Payments by Method',
    },
    capacityTab: {
      title: 'Crop-wise Daily Intake Capacity Configuration',
      subtitle: 'Set acceptance status, max daily capacity, expected daily target, farmer limits, and authorized purchase prices per crop.',
      acceptanceStatus: 'Acceptance Status',
      maxDailyKg: 'Max Daily Capacity (kg)',
      expectedTargetKg: 'Expected Daily Target (kg)',
      minFarmerKg: 'Min / Farmer (kg)',
      maxFarmerKg: 'Max / Farmer (kg)',
      pricePerKg: 'Price (₹/kg)',
      pricePerQtl: 'Price (₹/qtl)',
      openTime: 'Opening',
      closeTime: 'Closing',
      bookedLabel: 'Booked',
      receivedLabel: 'Received',
      remainingLabel: 'Remaining',
      saveCrop: 'Save Crop Config',
      savedMsg: 'Crop capacity updated.',
    },
    slotTab: {
      title: 'Time-Slot Schedule & Holiday Configuration',
      subtitle: 'Configure daily timings, slot duration, break period, capacity per slot, and holidays. Existing booked slots are preserved.',
      openTime: 'Opening Time',
      closeTime: 'Closing Time',
      duration: 'Slot Duration',
      minutes: 'min',
      breakStart: 'Break Start (Optional)',
      breakEnd: 'Break End (Optional)',
      maxFarmers: 'Max Farmers per Slot',
      maxKg: 'Max Quantity per Slot (kg)',
      nonWorkingDays: 'Weekly Non-Working Days',
      holidays: 'Specific Holiday Dates',
      addHoliday: 'Add Holiday',
      removeHoliday: 'Remove',
      regenerateLabel: 'Regenerate upcoming empty slots for the next 7 days',
      saveSchedule: 'Save Schedule',
      savedMsg: 'Slot schedule saved and upcoming empty slots updated.',
    },
    desk: {
      title: 'Ticket Verification, Physical Inspection & Payment Desk',
      subtitle: 'Search by Booking ID or paste QR code content. Verification does not auto-accept crops — complete inspection before payment.',
      searchPlaceholder: 'Enter Booking ID (e.g. FG-DEMO-1001) or paste QR JSON...',
      findTicket: 'Find Ticket',
      step1Title: '1. Digital Ticket Verification',
      step2Title: '2. Physical Crop Inspection',
      step3Title: '3. Farmer Payment Settlement',
      verifyBtn: 'Verify Ticket',
      markArrivedBtn: 'Mark Farmer Arrived',
      verifiedBadge: 'Ticket Verified',
      verifyNote: 'Verifying confirms the booking slot only. Proceed to Step 2 for physical crop weighing and acceptance.',
      cancelledAlert: 'This booking was cancelled and cannot be processed.',
      completedAlert: 'This booking is already completed and paid. Duplicate processing is blocked.',
      actualCrop: 'Actual Crop Delivered',
      measuredKg: 'Measured Weight (kg)',
      acceptedKg: 'Accepted Weight (kg)',
      grade: 'Quality Grade',
      moisturePct: 'Moisture (%)',
      remarks: 'Inspection Remarks',
      rejectionReason: 'Rejection Reason (Required to Reject)',
      acceptBtn: 'Accept Crop',
      rejectBtn: 'Reject Crop',
      rejectionRequired: 'Please enter a rejection reason before rejecting.',
      inspectionSaved: 'Physical crop inspection recorded.',
      paymentLocked: 'Complete and accept physical crop inspection in Step 2 to unlock payment settlement.',
      paymentAlreadyDone: 'Payment has already been recorded for this booking. Duplicate payments are blocked.',
      ratePerKg: 'Approved Price (₹ / kg)',
      autoTotal: 'Calculated Total Amount',
      method: 'Payment Method',
      cash: 'Cash',
      upi: 'UPI',
      bank_transfer: 'Bank Transfer',
      other: 'Other',
      txRef: 'Transaction / Receipt Reference',
      txRefPlaceholder: 'e.g. UPI Ref / Bank UTR / Cash Voucher No',
      payDate: 'Payment Date',
      payNotes: 'Settlement Notes',
      confirmCheckbox: 'I confirm the farmer payment amount, method, and reference have been verified.',
      recordPaymentBtn: 'Confirm Payment & Generate Receipt',
      paymentSaved: 'Payment recorded and official receipt generated.',
      openReceiptBtn: 'View / Print Receipt',
    },
    bookingsTab: {
      title: 'Assigned Centre Bookings Queue',
      openDesk: 'Open Desk',
      empty: 'No bookings recorded for this centre yet.',
      colTicket: 'Ticket',
      colFarmer: 'Farmer',
      colCropQty: 'Crop & Qty',
      colSlot: 'Date & Slot',
      colInspection: 'Inspection',
      colPayment: 'Payment',
      colAction: 'Action',
    },
    reportsTab: {
      title: 'Daily Procurement Report & Payment History',
      subtitle: 'Live summary of accepted quantities against expected targets and payment settlement records for your centre.',
      cropSummary: 'Crop-wise Intake Summary',
      paymentHistory: 'Centre Payment History',
      printReport: 'Print Report',
      noPayments: 'No payments settled at this centre yet.',
    },
  },
  voiceExtra: {
    checkCentres: 'Available centres',
    checkSlots: "Today's slots",
    checkCapacity: 'Paddy capacity',
    checkPayment: 'Payment status',
    showReceipt: 'Show receipt',
    openReceiptBtn: 'View / Print Receipt',
    bookSample: 'Book 500 kg paddy',
    showTicket: 'Show my ticket',
    availableCentresTitle: 'Active Procurement Centres',
    openSlotsTitle: 'Open Time Slots',
    capacityTitle: 'Daily Crop Intake Capacity',
    kmAway: 'km away',
  },
  ticketExtra: {
    inspectionStatus: 'Inspection',
    paymentStatus: 'Payment',
    acceptedQty: 'Accepted Weight',
    verifiedAt: 'Verified On',
    viewReceipt: 'View Payment Receipt',
    rejectionReason: 'Rejection Reason',
  },
};

const te: MasterCopy = {
  paymentsNav: 'చెల్లింపులు & రసీదులు',
  depotNav: 'డిపో మేనేజర్ డెస్క్',
  capacity: {
    title: 'పంట వారీగా రోజువారీ సేకరణ సామర్థ్యం',
    subtitle: 'రోజువారీ అంచనా లక్ష్యం మరియు గరిష్ట సేకరణ సామర్థ్యం మధ్య స్పష్టమైన తేడా చూపుతుంది.',
    maxDaily: 'గరిష్ట రోజువారీ సామర్థ్యం',
    expectedTarget: 'రోజువారీ అంచనా లక్ష్యం',
    alreadyReceived: 'ఇప్పటికే స్వీకరించినది',
    alreadyBooked: 'ఇప్పటికే బుక్ అయినది',
    remainingTotal: 'మిగిలిన మొత్తం సామర్థ్యం',
    remainingTarget: 'మిగిలిన అంచనా లక్ష్యం',
    remainingBookable: 'బుకింగ్‌కు మిగిలిన పరిమాణం',
    openingTime: 'తెరిచే సమయం',
    closingTime: 'మూసే సమయం',
    lastSlot: 'చివరి ఖాళీ స్లాట్',
    noSlotsLeft: 'ఈరోజు ఖాళీ స్లాట్లు లేవు',
    minPerFarmer: 'రైతుకు కనీసం',
    maxPerFarmer: 'రైతుకు గరిష్టం',
    targetVsMaxNote: 'బుకింగ్‌లు గరిష్ట రోజువారీ సామర్థ్యం వరకే అనుమతించబడతాయి.',
    available: 'అందుబాటులో ఉంది',
    limited_availability: 'పరిమిత లభ్యత',
    almost_full: 'దాదాపు నిండింది',
    capacity_reached: 'సామర్థ్యం పూర్తయింది',
    procurement_closed: 'సేకరణ మూసివేయబడింది',
    expiredSlot: 'సమయం ముగిసింది',
    fullSlot: 'నిండింది',
    holidayClosed: 'సెలవు / మూసి ఉంది',
    farmersLeft: '{n} మంది రైతులకు ఖాళీ',
    kgUnit: 'కిలోలు',
    qtlUnit: 'క్విం.',
    reviewSummary: 'బుకింగ్ వివరాలు పరిశీలించండి',
    confirmNow: 'నిర్ధారించి టికెట్ పొందండి',
    editSelection: 'ఎంపిక మార్చండి',
    summaryTitle: 'నిర్ధారణకు ముందు వివరాలు చూడండి',
    centreLabel: 'సేకరణ కేంద్రం',
    cropLabel: 'పంట',
    dateLabel: 'తేదీ',
    timeSlotLabel: 'సమయం',
    quantityLabel: 'పరిమాణం',
    estValueLabel: 'అంచనా విలువ',
  },
  payments: {
    title: 'నా చెల్లింపులు & రసీదులు',
    subtitle: 'పంట ఆమోదం తర్వాత చెల్లింపు స్థితిని చూసి అధికారిక రసీదును ప్రింట్ లేదా డౌన్‌లోడ్ చేయండి.',
    totalPaid: 'మొత్తం స్వీకరించినది',
    pendingSettlements: 'పెండింగ్ చెల్లింపులు',
    completedCount: 'పూర్తయిన చెల్లింపులు',
    noPayments: 'ఇంకా చెల్లింపు రసీదులు లేవు. పంట తనిఖీ మరియు చెల్లింపు పూర్తయ్యాక రసీదు ఇక్కడ కనిపిస్తుంది.',
    viewReceipt: 'రసీదు చూడండి',
    receiptTitle: 'అధికారిక చెల్లింపు రసీదు',
    paymentId: 'చెల్లింపు సంఖ్య',
    bookingId: 'బుకింగ్ సంఖ్య',
    farmerName: 'రైతు పేరు',
    centreName: 'సేకరణ కేంద్రం',
    cropName: 'పంట',
    acceptedQty: 'ఆమోదించిన పరిమాణం',
    approvedRate: 'ఆమోదించిన ధర',
    totalAmount: 'మొత్తం చెల్లింపు',
    method: 'చెల్లింపు విధానం',
    transactionRef: 'లావాదేవీ సంఖ్య',
    paymentDate: 'చెల్లింపు తేదీ',
    recordedBy: 'నమోదు చేసినవారు',
    grade: 'పంట నాణ్యత',
    moisture: 'తేమ',
    status: 'చెల్లింపు స్థితి',
    notes: 'గమనికలు',
    printReceipt: 'రసీదు ప్రింట్ చేయండి',
    downloadReceipt: 'రసీదు డౌన్‌లోడ్ చేయండి',
    close: 'మూసివేయండి',
    demoNote: 'ఈ చెల్లింపు వివరాలు డిపో మేనేజర్ ద్వారా నమోదు చేయబడ్డాయి (నమూనా విధానంలో నిజమైన బ్యాంక్ బదిలీ జరగదు).',
    perKg: 'కిలోకు',
  },
  inspection: {
    statusLabel: 'పంట తనిఖీ',
    pending_inspection: 'తనిఖీ పెండింగ్‌లో ఉంది',
    accepted: 'ఆమోదించబడింది',
    rejected: 'తిరస్కరించబడింది',
    paymentStatusLabel: 'చెల్లింపు స్థితి',
    unpaid: 'ఇంకా చెల్లింపు కాలేదు',
    pending: 'చెల్లింపు పెండింగ్‌లో ఉంది',
    paid: 'చెల్లించబడింది',
    remarksLabel: 'తనిఖీ గమనికలు',
    rejectionReasonLabel: 'తిరస్కరణ కారణం',
    acceptedWeightLabel: 'ఆమోదించిన బరువు',
    measuredWeightLabel: 'తూకం వేసిన బరువు',
    gradeLabel: 'గ్రేడ్',
    moistureLabel: 'తేమ శాతం',
  },
  depot: {
    title: 'డిపో మేనేజర్ నిర్వహణ డెస్క్',
    subtitle: 'మీకు కేటాయించిన సేకరణ కేంద్రం సామర్థ్యం, స్లాట్లు, టికెట్ ధృవీకరణ, పంట తనిఖీ మరియు రైతుల చెల్లింపులను నిర్వహించండి.',
    assignedCentre: 'కేటాయించిన సేకరణ కేంద్రం',
    tabs: {
      overview: 'సారాంశం',
      capacity: 'పంట సామర్థ్యం',
      slots: 'స్లాట్ సమయాలు',
      desk: 'ధృవీకరణ, తనిఖీ & చెల్లింపు',
      bookings: 'బుకింగ్‌ల జాబితా',
      reports: 'నివేదికలు & చరిత్ర',
    },
    overview: {
      totalBookings: 'మొత్తం బుకింగ్‌లు',
      verifiedTickets: 'ధృవీకరించిన టికెట్లు',
      pendingInspections: 'పెండింగ్ తనిఖీలు',
      acceptedCrops: 'ఆమోదించిన పంటలు',
      rejectedCrops: 'తిరస్కరించిన పంటలు',
      pendingPayments: 'పెండింగ్ చెల్లింపులు',
      totalReceived: 'మొత్తం స్వీకరించినది',
      totalBooked: 'బుక్ అయిన పరిమాణం',
      totalPaid: 'మొత్తం చెల్లించినది',
      centreStatusTitle: 'కేంద్ర నిర్వహణ నియంత్రణ',
      saveStatus: 'కేంద్ర స్థితి అప్‌డేట్ చేయండి',
      updatedMsg: 'కేంద్ర వివరాలు అప్‌డేట్ చేయబడ్డాయి.',
      methodBreakdown: 'విధానం వారీగా చెల్లింపులు',
    },
    capacityTab: {
      title: 'పంట వారీగా రోజువారీ సామర్థ్య అమరిక',
      subtitle: 'ప్రతి పంటకు సేకరణ స్థితి, గరిష్ట సామర్థ్యం, అంచనా లక్ష్యం, రైతు పరిమితి మరియు ధరను నిర్ణయించండి.',
      acceptanceStatus: 'స్వీకరణ స్థితి',
      maxDailyKg: 'గరిష్ట సామర్థ్యం (కిలో)',
      expectedTargetKg: 'అంచనా లక్ష్యం (కిలో)',
      minFarmerKg: 'కనీసం / రైతు (కిలో)',
      maxFarmerKg: 'గరిష్టం / రైతు (కిలో)',
      pricePerKg: 'ధర (₹/కిలో)',
      pricePerQtl: 'ధర (₹/క్విం.)',
      openTime: 'తెరిచే సమయం',
      closeTime: 'మూసే సమయం',
      bookedLabel: 'బుక్ అయినది',
      receivedLabel: 'స్వీకరించినది',
      remainingLabel: 'మిగిలినది',
      saveCrop: 'సేవ్ చేయండి',
      savedMsg: 'పంట సామర్థ్యం అప్‌డేట్ చేయబడింది.',
    },
    slotTab: {
      title: 'సమయ స్లాట్లు & సెలవుల అమరిక',
      subtitle: 'రోజువారీ సమయాలు, స్లాట్ వ్యవధి, విరామం, రైతుల పరిమితి మరియు సెలవులను అమర్చండి.',
      openTime: 'తెరిచే సమయం',
      closeTime: 'మూసే సమయం',
      duration: 'స్లాట్ వ్యవధి',
      minutes: 'నిమి.',
      breakStart: 'విరామం ప్రారంభం',
      breakEnd: 'విరామం ముగింపు',
      maxFarmers: 'ఒక్కో స్లాట్‌లో గరిష్ట రైతులు',
      maxKg: 'ఒక్కో స్లాట్ గరిష్ట బరువు (కిలో)',
      nonWorkingDays: 'వారాపు సెలవు రోజులు',
      holidays: 'ప్రత్యేక సెలవు తేదీలు',
      addHoliday: 'సెలవు చేర్చండి',
      removeHoliday: 'తొలగించండి',
      regenerateLabel: 'రాబోయే 7 రోజులకు ఖాళీ స్లాట్లను మళ్లీ రూపొందించండి',
      saveSchedule: 'సమయాలు సేవ్ చేయండి',
      savedMsg: 'స్లాట్ సమయాలు సేవ్ చేయబడ్డాయి.',
    },
    desk: {
      title: 'టికెట్ ధృవీకరణ, పంట తనిఖీ & చెల్లింపు డెస్క్',
      subtitle: 'బుకింగ్ సంఖ్యతో వెతకండి. టికెట్ ధృవీకరణ వల్ల పంట ఆటోమేటిక్‌గా ఆమోదం కాదు — తనిఖీ పూర్తయ్యాకే చెల్లింపు చేయండి.',
      searchPlaceholder: 'బుకింగ్ సంఖ్య నమోదు చేయండి (ఉదా: FG-DEMO-1001)...',
      findTicket: 'టికెట్ వెతకండి',
      step1Title: '1. డిజిటల్ టికెట్ ధృవీకరణ',
      step2Title: '2. ప్రత్యక్ష పంట తనిఖీ',
      step3Title: '3. రైతు చెల్లింపు నమోదు',
      verifyBtn: 'టికెట్ ధృవీకరించండి',
      markArrivedBtn: 'రైతు హాజరు నమోదు',
      verifiedBadge: 'టికెట్ ధృవీకరించబడింది',
      verifyNote: 'ధృవీకరణ బుకింగ్ స్లాట్‌ను మాత్రమే నిర్ధారిస్తుంది. దయచేసి 2వ దశలో పంట తూకం మరియు తనిఖీ పూర్తి చేయండి.',
      cancelledAlert: 'ఈ బుకింగ్ రద్దు చేయబడింది మరియు ప్రాసెస్ చేయబడదు.',
      completedAlert: 'ఈ బుకింగ్ ఇప్పటికే పూర్తయింది మరియు చెల్లింపు జరిగింది.',
      actualCrop: 'తీసుకువచ్చిన పంట',
      measuredKg: 'తూకం వేసిన బరువు (కిలో)',
      acceptedKg: 'ఆమోదించిన బరువు (కిలో)',
      grade: 'నాణ్యత గ్రేడ్',
      moisturePct: 'తేమ శాతం (%)',
      remarks: 'తనిఖీ గమనికలు',
      rejectionReason: 'తిరస్కరణ కారణం (తప్పనిసరి)',
      acceptBtn: 'పంట ఆమోదించండి',
      rejectBtn: 'పంట తిరస్కరించండి',
      rejectionRequired: 'తిరస్కరించడానికి ముందు కారణం నమోదు చేయండి.',
      inspectionSaved: 'పంట తనిఖీ వివరాలు నమోదయ్యాయి.',
      paymentLocked: 'చెల్లింపు నమోదు చేయడానికి ముందు 2వ దశలో పంటను ఆమోదించండి.',
      paymentAlreadyDone: 'ఈ బుకింగ్‌కు చెల్లింపు ఇప్పటికే నమోదైంది. మళ్లీ చెల్లింపు అనుమతించబడదు.',
      ratePerKg: 'ఆమోదించిన ధర (₹ / కిలో)',
      autoTotal: 'లెక్కించిన మొత్తం',
      method: 'చెల్లింపు విధానం',
      cash: 'నగదు',
      upi: 'యూపీఐ',
      bank_transfer: 'బ్యాంక్ బదిలీ',
      other: 'ఇతర',
      txRef: 'లావాదేవీ / రసీదు సంఖ్య',
      txRefPlaceholder: 'ఉదా: యూపీఐ సంఖ్య / బ్యాంక్ యూటీఆర్',
      payDate: 'చెల్లింపు తేదీ',
      payNotes: 'చెల్లింపు గమనికలు',
      confirmCheckbox: 'చెల్లింపు మొత్తం, విధానం మరియు లావాదేవీ వివరాలు సరిగ్గా ఉన్నాయని నిర్ధారిస్తున్నాను.',
      recordPaymentBtn: 'చెల్లింపు నిర్ధారించి రసీదు రూపొందించండి',
      paymentSaved: 'చెల్లింపు నమోదైంది మరియు రసీదు సిద్ధమైంది.',
      openReceiptBtn: 'రసీదు చూడండి / ప్రింట్ చేయండి',
    },
    bookingsTab: {
      title: 'కేంద్ర బుకింగ్‌ల జాబితా',
      openDesk: 'డెస్క్ తెరవండి',
      empty: 'ఈ కేంద్రానికి ఇంకా బుకింగ్‌లు లేవు.',
      colTicket: 'టికెట్',
      colFarmer: 'రైతు',
      colCropQty: 'పంట & పరిమాణం',
      colSlot: 'తేదీ & సమయం',
      colInspection: 'తనిఖీ',
      colPayment: 'చెల్లింపు',
      colAction: 'చర్య',
    },
    reportsTab: {
      title: 'రోజువారీ సేకరణ నివేదిక & చెల్లింపుల చరిత్ర',
      subtitle: 'లక్ష్యానికి అనుగుణంగా సేకరణ మరియు చెల్లింపుల పూర్తి వివరాలు.',
      cropSummary: 'పంట వారీ సేకరణ సారాంశం',
      paymentHistory: 'కేంద్ర చెల్లింపుల చరిత్ర',
      printReport: 'నివేదిక ప్రింట్ చేయండి',
      noPayments: 'ఈ కేంద్రంలో ఇంకా చెల్లింపులు జరగలేదు.',
    },
  },
  voiceExtra: {
    checkCentres: 'సేకరణ కేంద్రాలు',
    checkSlots: 'ఈరోజు స్లాట్లు',
    checkCapacity: 'వరి సామర్థ్యం',
    checkPayment: 'చెల్లింపు స్థితి',
    showReceipt: 'రసీదు చూపించు',
    openReceiptBtn: 'రసీదు చూడండి / ప్రింట్ చేయండి',
    bookSample: '500 కిలోల వరి బుక్ చేయి',
    showTicket: 'నా టికెట్ చూపించు',
    availableCentresTitle: 'అందుబాటులో ఉన్న సేకరణ కేంద్రాలు',
    openSlotsTitle: 'ఖాళీ సమయ స్లాట్లు',
    capacityTitle: 'రోజువారీ పంట సేకరణ సామర్థ్యం',
    kmAway: 'కి.మీ దూరంలో',
  },
  ticketExtra: {
    inspectionStatus: 'తనిఖీ స్థితి',
    paymentStatus: 'చెల్లింపు స్థితి',
    acceptedQty: 'ఆమోదించిన బరువు',
    verifiedAt: 'ధృవీకరించిన సమయం',
    viewReceipt: 'చెల్లింపు రసీదు చూడండి',
    rejectionReason: 'తిరస్కరణ కారణం',
  },
};

const hi: MasterCopy = {
  paymentsNav: 'भुगतान और रसीदें',
  depotNav: 'डिपो प्रबंधक डेस्क',
  capacity: {
    title: 'फसल-वार दैनिक खरीद क्षमता',
    subtitle: 'अपेक्षित दैनिक लक्ष्य और अधिकतम खरीद क्षमता को स्पष्ट रूप से अलग दिखाया गया है।',
    maxDaily: 'अधिकतम दैनिक क्षमता',
    expectedTarget: 'अपेक्षित दैनिक लक्ष्य',
    alreadyReceived: 'पहले से प्राप्त मात्रा',
    alreadyBooked: 'पहले से बुक मात्रा',
    remainingTotal: 'शेष कुल क्षमता',
    remainingTarget: 'शेष अपेक्षित लक्ष्य',
    remainingBookable: 'बुकिंग हेतु शेष मात्रा',
    openingTime: 'खुलने का समय',
    closingTime: 'बंद होने का समय',
    lastSlot: 'अंतिम उपलब्ध स्लॉट',
    noSlotsLeft: 'आज कोई खुला स्लॉट नहीं बचा',
    minPerFarmer: 'प्रति किसान न्यूनतम',
    maxPerFarmer: 'प्रति किसान अधिकतम',
    targetVsMaxNote: 'बुकिंग केवल अधिकतम दैनिक क्षमता तक ही स्वीकार की जाती है।',
    available: 'उपलब्ध',
    limited_availability: 'सीमित उपलब्धता',
    almost_full: 'लगभग भरा हुआ',
    capacity_reached: 'क्षमता पूर्ण',
    procurement_closed: 'खरीद बंद',
    expiredSlot: 'समाप्त',
    fullSlot: 'भरा हुआ',
    holidayClosed: 'बंद / अवकाश',
    farmersLeft: '{n} किसान शेष',
    kgUnit: 'किलो',
    qtlUnit: 'क्विं.',
    reviewSummary: 'बुकिंग सारांश देखें',
    confirmNow: 'पुष्टि करें और टिकट पाएं',
    editSelection: 'चयन बदलें',
    summaryTitle: 'पुष्टि से पहले जांचें',
    centreLabel: 'खरीद केंद्र',
    cropLabel: 'फसल',
    dateLabel: 'तारीख',
    timeSlotLabel: 'समय स्लॉट',
    quantityLabel: 'मात्रा',
    estValueLabel: 'अनुमानित मूल्य',
  },
  payments: {
    title: 'मेरे भुगतान और रसीदें',
    subtitle: 'फसल स्वीकृति के बाद भुगतान स्थिति देखें और आधिकारिक रसीद प्रिंट या डाउनलोड करें।',
    totalPaid: 'कुल प्राप्त राशि',
    pendingSettlements: 'लंबित भुगतान',
    completedCount: 'पूर्ण भुगतान',
    noPayments: 'अभी कोई भुगतान रसीद नहीं है। जांच और भुगतान पूरा होने के बाद रसीद यहाँ दिखेगी।',
    viewReceipt: 'रसीद देखें',
    receiptTitle: 'आधिकारिक भुगतान रसीद',
    paymentId: 'भुगतान आईडी',
    bookingId: 'बुकिंग आईडी',
    farmerName: 'किसान का नाम',
    centreName: 'खरीद केंद्र',
    cropName: 'फसल',
    acceptedQty: 'स्वीकृत मात्रा',
    approvedRate: 'स्वीकृत दर',
    totalAmount: 'कुल राशि',
    method: 'भुगतान माध्यम',
    transactionRef: 'लेनदेन संदर्भ',
    paymentDate: 'भुगतान तिथि',
    recordedBy: 'दर्जकर्ता अधिकारी',
    grade: 'फसल ग्रेड',
    moisture: 'नमी',
    status: 'भुगतान स्थिति',
    notes: 'टिप्पणी',
    printReceipt: 'रसीद प्रिंट करें',
    downloadReceipt: 'रसीद डाउनलोड करें',
    close: 'बंद करें',
    demoNote: 'यह भुगतान विवरण डिपो प्रबंधक द्वारा सत्यापित है (डेमो मोड में वास्तविक बैंक ट्रांसफर नहीं होता)।',
    perKg: 'प्रति किलो',
  },
  inspection: {
    statusLabel: 'फसल जांच',
    pending_inspection: 'जांच लंबित',
    accepted: 'स्वीकृत',
    rejected: 'अस्वीकृत',
    paymentStatusLabel: 'भुगतान स्थिति',
    unpaid: 'अभी देय नहीं',
    pending: 'भुगतान लंबित',
    paid: 'भुगतान पूर्ण',
    remarksLabel: 'जांच टिप्पणी',
    rejectionReasonLabel: 'अस्वीकृति कारण',
    acceptedWeightLabel: 'स्वीकृत वजन',
    measuredWeightLabel: 'मापा गया वजन',
    gradeLabel: 'ग्रेड',
    moistureLabel: 'नमी प्रतिशत',
  },
  depot: {
    title: 'डिपो प्रबंधक संचालन डेस्क',
    subtitle: 'अपने आवंटित केंद्र की दैनिक क्षमता, स्लॉट समय, टिकट सत्यापन, फसल जांच और किसान भुगतान प्रबंधित करें।',
    assignedCentre: 'आवंटित खरीद केंद्र',
    tabs: {
      overview: 'सारांश',
      capacity: 'फसल क्षमता',
      slots: 'स्लॉट समय',
      desk: 'सत्यापन, जांच व भुगतान',
      bookings: 'बुकिंग सूची',
      reports: 'रिपोर्ट व इतिहास',
    },
    overview: {
      totalBookings: 'कुल बुकिंग',
      verifiedTickets: 'सत्यापित टिकट',
      pendingInspections: 'लंबित जांच',
      acceptedCrops: 'स्वीकृत फसलें',
      rejectedCrops: 'अस्वीकृत फसलें',
      pendingPayments: 'लंबित भुगतान',
      totalReceived: 'कुल प्राप्त मात्रा',
      totalBooked: 'आरक्षित (बुक)',
      totalPaid: 'कुल भुगतान राशि',
      centreStatusTitle: 'केंद्र संचालन नियंत्रण',
      saveStatus: 'केंद्र स्थिति अपडेट करें',
      updatedMsg: 'केंद्र का विवरण अपडेट हो गया।',
      methodBreakdown: 'माध्यम अनुसार भुगतान',
    },
    capacityTab: {
      title: 'फसल-वार दैनिक खरीद क्षमता प्रबंधन',
      subtitle: 'प्रत्येक फसल के लिए स्वीकृति स्थिति, अधिकतम क्षमता, अपेक्षित लक्ष्य, किसान सीमा और दर निर्धारित करें।',
      acceptanceStatus: 'स्वीकृति स्थिति',
      maxDailyKg: 'अधिकतम क्षमता (किलो)',
      expectedTargetKg: 'अपेक्षित लक्ष्य (किलो)',
      minFarmerKg: 'न्यूनतम / किसान (किलो)',
      maxFarmerKg: 'अधिकतम / किसान (किलो)',
      pricePerKg: 'दर (₹/किलो)',
      pricePerQtl: 'दर (₹/क्विं.)',
      openTime: 'खुलने का समय',
      closeTime: 'बंद होने का समय',
      bookedLabel: 'बुक',
      receivedLabel: 'प्राप्त',
      remainingLabel: 'शेष',
      saveCrop: 'फसल सेटिंग सहेजें',
      savedMsg: 'फसल क्षमता अपडेट हो गई।',
    },
    slotTab: {
      title: 'समय स्लॉट और अवकाश प्रबंधन',
      subtitle: 'दैनिक समय, स्लॉट अवधि, अवकाश समय, प्रति स्लॉट क्षमता और छुट्टियाँ निर्धारित करें।',
      openTime: 'खुलने का समय',
      closeTime: 'बंद होने का समय',
      duration: 'स्लॉट अवधि',
      minutes: 'मिनट',
      breakStart: 'विराम प्रारंभ',
      breakEnd: 'विराम समाप्त',
      maxFarmers: 'प्रति स्लॉट अधिकतम किसान',
      maxKg: 'प्रति स्लॉट अधिकतम वजन (किलो)',
      nonWorkingDays: 'साप्ताहिक अवकाश दिन',
      holidays: 'विशेष अवकाश तिथियां',
      addHoliday: 'अवकाश जोड़ें',
      removeHoliday: 'हटाएं',
      regenerateLabel: 'अगले 7 दिनों के खाली स्लॉट पुनः बनाएं',
      saveSchedule: 'समय सहेजें',
      savedMsg: 'स्लॉट समय सहेजे गए और खाली स्लॉट अपडेट हुए।',
    },
    desk: {
      title: 'टिकट सत्यापन, भौतिक जांच व भुगतान डेस्क',
      subtitle: 'बुकिंग आईडी खोजें या क्यूआर कोड पेस्ट करें। सत्यापन से फसल स्वतः स्वीकृत नहीं होती — भुगतान से पहले जांच करें।',
      searchPlaceholder: 'बुकिंग आईडी दर्ज करें (जैसे FG-DEMO-1001)...',
      findTicket: 'टिकट खोजें',
      step1Title: '1. डिजिटल टिकट सत्यापन',
      step2Title: '2. भौतिक फसल जांच',
      step3Title: '3. किसान भुगतान निपटान',
      verifyBtn: 'टिकट सत्यापित करें',
      markArrivedBtn: 'किसान आगमन दर्ज करें',
      verifiedBadge: 'टिकट सत्यापित',
      verifyNote: 'सत्यापन केवल बुकिंग स्लॉट की पुष्टि करता है। वजन और स्वीकृति के लिए चरण 2 पूरा करें।',
      cancelledAlert: 'यह बुकिंग रद्द हो चुकी है और संसाधित नहीं की जा सकती।',
      completedAlert: 'यह बुकिंग पूर्ण हो चुकी है और भुगतान दर्ज है।',
      actualCrop: 'प्राप्त वास्तविक फसल',
      measuredKg: 'मापा गया वजन (किलो)',
      acceptedKg: 'स्वीकृत वजन (किलो)',
      grade: 'गुणवत्ता ग्रेड',
      moisturePct: 'नमी (%)',
      remarks: 'जांच टिप्पणी',
      rejectionReason: 'अस्वीकृति कारण (अनिवार्य)',
      acceptBtn: 'फसल स्वीकार करें',
      rejectBtn: 'फसल अस्वीकार करें',
      rejectionRequired: 'अस्वीकार करने से पहले कारण दर्ज करें।',
      inspectionSaved: 'भौतिक फसल जांच दर्ज हो गई।',
      paymentLocked: 'भुगतान खोलने के लिए चरण 2 में फसल जांच स्वीकार करें।',
      paymentAlreadyDone: 'इस बुकिंग का भुगतान पहले ही दर्ज है। दोहरा भुगतान वर्जित है।',
      ratePerKg: 'स्वीकृत दर (₹ / किलो)',
      autoTotal: 'गणना की गई कुल राशि',
      method: 'भुगतान माध्यम',
      cash: 'नकद',
      upi: 'यूपीआई',
      bank_transfer: 'बैंक ट्रांसफर',
      other: 'अन्य',
      txRef: 'लेनदेन / रसीद संख्या',
      txRefPlaceholder: 'जैसे यूपीआई संदर्भ / बैंक यूटीआर',
      payDate: 'भुगतान तिथि',
      payNotes: 'भुगतान टिप्पणी',
      confirmCheckbox: 'मैं पुष्टि करता हूँ कि राशि, माध्यम और संदर्भ विवरण सही हैं।',
      recordPaymentBtn: 'भुगतान दर्ज करें व रसीद बनाएं',
      paymentSaved: 'भुगतान दर्ज हुआ और रसीद बन गई।',
      openReceiptBtn: 'रसीद देखें / प्रिंट करें',
    },
    bookingsTab: {
      title: 'आवंटित केंद्र की बुकिंग सूची',
      openDesk: 'डेस्क खोलें',
      empty: 'इस केंद्र के लिए अभी कोई बुकिंग नहीं है।',
      colTicket: 'टिकट',
      colFarmer: 'किसान',
      colCropQty: 'फसल व मात्रा',
      colSlot: 'तारीख व स्लॉट',
      colInspection: 'जांच',
      colPayment: 'भुगतान',
      colAction: 'कार्रवाई',
    },
    reportsTab: {
      title: 'दैनिक खरीद रिपोर्ट व भुगतान इतिहास',
      subtitle: 'लक्ष्य की तुलना में वास्तविक खरीद और भुगतान का पूरा विवरण।',
      cropSummary: 'फसल-वार खरीद सारांश',
      paymentHistory: 'केंद्र भुगतान इतिहास',
      printReport: 'रिपोर्ट प्रिंट करें',
      noPayments: 'इस केंद्र पर अभी कोई भुगतान दर्ज नहीं हुआ है।',
    },
  },
  voiceExtra: {
    checkCentres: 'उपलब्ध केंद्र',
    checkSlots: 'आज के स्लॉट',
    checkCapacity: 'धान क्षमता',
    checkPayment: 'भुगतान स्थिति',
    showReceipt: 'रसीद दिखाओ',
    openReceiptBtn: 'रसीद देखें / प्रिंट करें',
    bookSample: '500 किलो धान बुक करें',
    showTicket: 'मेरी टिकट दिखाओ',
    availableCentresTitle: 'सक्रिय खरीद केंद्र',
    openSlotsTitle: 'उपलब्ध समय स्लॉट',
    capacityTitle: 'दैनिक फसल खरीद क्षमता',
    kmAway: 'कि.मी. दूर',
  },
  ticketExtra: {
    inspectionStatus: 'जांच',
    paymentStatus: 'भुगतान',
    acceptedQty: 'स्वीकृत वजन',
    verifiedAt: 'सत्यापन समय',
    viewReceipt: 'भुगतान रसीद देखें',
    rejectionReason: 'अस्वीकृति कारण',
  },
};

const MASTER_COPY: Record<AppLang, MasterCopy> = { en, te, hi };

export function getMasterCopy(lang: AppLang): MasterCopy {
  return MASTER_COPY[lang] || MASTER_COPY.en;
}
