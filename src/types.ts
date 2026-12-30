export type AppLang = 'en' | 'te' | 'hi';

export type ViewId =
  | 'dashboard'
  | 'crops'
  | 'procurement'
  | 'marketplace'
  | 'prices'
  | 'advice'
  | 'bookings'
  | 'payments'
  | 'alerts'
  | 'profile'
  | 'centre_admin'
  | 'platform_admin';

export interface UserProfile {
  id: number;
  uid: string;
  email: string;
  role: 'farmer' | 'centre_admin' | 'platform_admin';
  fullName: string;
  mobile: string;
  village: string;
  district: string;
  state: string;
  preferredLanguage: AppLang;
  landAreaAcres: number;
  primaryCrops: string[];
  savedCentreIds: number[];
  optInEarlierSlots: boolean;
  managedCentreId: number | null;
}

export interface CropCategory {
  id: number;
  slug: string;
  nameEn: string;
  nameTe: string;
  nameHi: string;
  procurementType: 'msp' | 'frp' | 'marketplace';
  imageUrl: string;
  sortOrder: number;
}

export interface CropItem {
  id: number;
  slug: string;
  categorySlug: string;
  nameEn: string;
  nameTe: string;
  nameHi: string;
  procurementType: 'msp' | 'frp' | 'marketplace';
  sellingChannels: string[];
  eligibilityNoteEn: string;
  eligibilityNoteTe: string;
  eligibilityNoteHi: string;
  defaultUnit: string;
  season: string;
  isDemoData: boolean;
}

export type CapacityStatusKey =
  | 'available'
  | 'limited_availability'
  | 'almost_full'
  | 'capacity_reached'
  | 'procurement_closed';

export interface CentreAcceptedCrop {
  id?: number;
  centreId?: number;
  cropSlug: string;
  pricePerQtl: number | null;
  pricePerKg: number | null;
  priceType: string;
  sourceLabel: string;
  verified: boolean;
  minQtyKg: number;
  maxFarmerQtyKg?: number | null;
  maxDailyCapacityKg?: number;
  expectedDailyTargetKg?: number;
  alreadyBookedKg?: number;
  actualReceivedKg?: number;
  remainingTotalCapacityKg?: number;
  remainingTargetKg?: number;
  remainingBookableKg?: number;
  receivedPercent?: number;
  bookedPercent?: number;
  targetPercent?: number;
  utilizationPercent?: number;
  targetProgressPercent?: number;
  lastAvailableSlot?: string | null;
  acceptanceStatus?: string;
  openingTime?: string;
  closingTime?: string;
  dailyOperationalStatus?: CapacityStatusKey | string;
}

export interface CentreSlotConfig {
  id?: number;
  centreId: number;
  openingTime: string;
  closingTime: string;
  slotDurationMinutes: number;
  breakStartTime: string | null;
  breakEndTime: string | null;
  maxFarmersPerSlot: number;
  maxQuantityKgPerSlot: number;
  holidays: string[];
  nonWorkingDays: number[];
}

export interface CentreItem {
  id: number;
  code: string;
  name: string;
  nameTe: string;
  type: string;
  channelKind: 'procurement' | 'marketplace';
  address: string;
  village: string;
  district: string;
  state: string;
  pincode: string;
  lat: number;
  lng: number;
  phone: string;
  openingHours: string;
  dailyCapacityQtl: number;
  availableCapacityQtl: number;
  status: string;
  minQtyKg: number;
  verified: boolean;
  isDemoData: boolean;
  announcement: string;
  acceptedCrops: CentreAcceptedCrop[];
  distanceKm?: number;
}

export interface SlotItem {
  id: number;
  centreId: number;
  cropSlug?: string | null;
  slotDate: string;
  timeWindow: string;
  capacityQtl: number;
  bookedQtl: number;
  maxFarmers?: number;
  bookedFarmers?: number;
  farmersRemaining?: number;
  remainingQtl?: number;
  effectiveStatus?: string;
  slotDurationMinutes?: number;
  status: string;
  expired?: boolean;
}

export interface BookingItem {
  id: number;
  bookingCode: string;
  userId: number;
  centreId: number;
  centreName?: string;
  centreNameTe?: string;
  centreType?: string;
  centreAddress?: string;
  slotId: number;
  slotDate?: string;
  timeWindow?: string;
  cropSlug: string;
  cropName?: string;
  quantityInput: number;
  unitInput: string;
  quantityQtl: number;
  quantityKg?: number;
  status: string;
  optInEarlier: boolean;
  proposedSlotId: number | null;
  proposedNote: string;
  notes: string;
  verificationToken?: string | null;
  ticketVerifiedAt?: string | null;
  arrivedAt?: string | null;
  completedAt?: string | null;
  verifiedByUid?: string | null;
  ticketGeneratedAt?: string | null;
  inspectionStatus?: 'pending_inspection' | 'accepted' | 'rejected' | string;
  actualCropSlug?: string | null;
  measuredWeightKg?: number | null;
  acceptedWeightKg?: number | null;
  cropGrade?: string | null;
  moisturePercent?: number | null;
  inspectionRemarks?: string | null;
  rejectionReason?: string | null;
  inspectedAt?: string | null;
  inspectedByUid?: string | null;
  paymentStatus?: 'unpaid' | 'pending' | 'paid' | string;
  paymentId?: number | null;
  paymentCode?: string | null;
  approvedPricePerKg?: number | null;
  totalAmount?: number | null;
  isDemoData: boolean;
  createdAt: string;
  farmerName?: string;
  farmerMobile?: string;
  farmerMobileMasked?: string;
}

export interface BookingTicket {
  bookingCode: string;
  verificationCode: string;
  qrDataUrl: string;
  status: string;
  inspectionStatus?: string;
  paymentStatus?: string;
  farmerName: string;
  maskedMobile: string;
  cropSlug: string;
  cropName: string;
  quantityInput: number;
  unitInput: string;
  quantityQtl: number;
  quantityKg?: number;
  centreId: number;
  centreName: string;
  centreNameTe?: string;
  centreAddress: string;
  centreVillage: string;
  centreDistrict: string;
  bookingDate: string;
  reportingDate: string;
  reportingTimeWindow: string;
  ticketGeneratedAt: string;
  ticketVerifiedAt?: string | null;
  arrivedAt?: string | null;
  completedAt?: string | null;
  acceptedWeightKg?: number | null;
  measuredWeightKg?: number | null;
  cropGrade?: string | null;
  moisturePercent?: number | null;
  inspectionRemarks?: string | null;
  rejectionReason?: string | null;
  approvedPricePerKg?: number | null;
  paymentCode?: string | null;
  validityNote: string;
}

export interface PaymentReceipt {
  id: number;
  paymentCode: string;
  bookingId: number;
  bookingCode: string;
  userId: number;
  farmerName: string;
  farmerMobileMasked: string;
  centreId: number;
  centreName: string;
  centreNameTe?: string;
  centreAddress?: string;
  centreDistrict?: string;
  cropSlug: string;
  cropName: string;
  cropNameTe?: string;
  cropNameHi?: string;
  acceptedWeightKg: number;
  approvedPricePerKg: number;
  totalAmount: number;
  paymentMethod: 'cash' | 'upi' | 'bank_transfer' | 'other' | string;
  transactionRef: string;
  paymentDate: string;
  confirmedByUid: string;
  confirmedByName: string;
  notes: string;
  status: string;
  inspectionGrade?: string;
  moisturePercent?: number | null;
  createdAt: string;
}

export interface BookingHistoryEntry {
  id: number;
  bookingId: number;
  bookingCode: string;
  stage: string;
  note: string;
  actorUid: string;
  createdAt: string;
}

export interface MarketPriceItem {
  id: number;
  cropSlug: string;
  cropNameEn?: string;
  district: string;
  marketName: string;
  mspPerQtl: number | null;
  procurementPerQtl: number | null;
  wholesalePerQtl: number | null;
  privateBuyerPerQtl: number | null;
  priceType: string;
  sourceLabel: string;
  recordedDate: string;
  isDemoData: boolean;
}

export interface NotificationItem {
  id: number;
  userId: number | null;
  title: string;
  message: string;
  kind: string;
  relatedBookingId: number | null;
  proposedSlotId: number | null;
  actionStatus: string;
  smsChannelStatus: string;
  recipientMobileMasked?: string;
  deliveryStatus?: string;
  eventType?: string;
  bookingCode?: string;
  isRead: boolean;
  createdAt: string;
}

export interface VoiceSummaryCard {
  cropSlug: string;
  cropName: string;
  quantityInput: number;
  unitInput: string;
  quantityQtl: number;
  quantityKg?: number;
  centreId: number;
  centreName: string;
  centreNameTe?: string;
  centreAddress: string;
  slotId: number;
  slotDate: string;
  timeWindow: string;
  remainingAfterQtl: number;
  remainingAfterKg?: number;
  isAlternative?: boolean;
  alternativeReason?: string;
}

export interface VoiceTurnResponse {
  reply: string;
  action:
    | 'ask_field'
    | 'confirm_summary'
    | 'booked'
    | 'show_ticket'
    | 'choose_ticket'
    | 'show_receipt'
    | 'show_centres'
    | 'list_centres'
    | 'show_slots'
    | 'list_slots'
    | 'show_capacity'
    | 'no_bookings'
    | 'cancelled'
    | 'info';
  state: Record<string, unknown>;
  summary?: VoiceSummaryCard | null;
  ticket?: BookingTicket | null;
  tickets?: BookingItem[];
  receipt?: PaymentReceipt | null;
  centres?: Array<{
    id: number;
    name: string;
    district?: string;
    village?: string;
    openingHours?: string;
    distanceKm?: number;
  }>;
  slots?: Array<{
    id: number;
    slotDate: string;
    timeWindow: string;
    remainingQtl?: number;
    farmersRemaining?: number;
  }>;
  capacities?: Array<
    CentreAcceptedCrop & {
      centreName?: string;
      cropName?: string;
    }
  >;
  smsNotice?: string | null;
  booking?: BookingItem | null;
}

export interface AnnouncementItem {
  id: number;
  centreId: number | null;
  title: string;
  body: string;
  severity: string;
  createdAt: string;
}

export interface AnalyticsResponse {
  isDemoLabelled: boolean;
  totals: {
    users: number;
    centres: number;
    procurementCentres: number;
    marketplaceBuyers: number;
    crops: number;
    bookings: number;
    confirmedBookings: number;
    cancelledBookings: number;
    notifications: number;
  };
  bookingStatusBreakdown: { status: string; count: number }[];
  cropDemand: { cropSlug: string; count: number; totalQtl: number }[];
  cropSelections: { slug: string; count: number }[];
  topCentres: { centreId: number; name: string; count: number }[];
  districtDistribution: { district: string; count: number }[];
  runtime: {
    nodeVersion: string;
    uptimeSeconds: number;
    memoryRssMb: number;
    smsConfigured: boolean;
    mapsKeyConfigured: boolean;
    liveVoiceConfigured: boolean;
    databaseConnected: boolean;
  };
}
