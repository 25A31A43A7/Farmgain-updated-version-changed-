import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ClipboardList,
  QrCode,
  Search,
  CheckCircle2,
  XCircle,
  UserCheck,
  ShieldCheck,
  X,
  Ticket,
  LayoutDashboard,
  Gauge,
  CalendarClock,
  ReceiptIndianRupee,
  FileBarChart2,
  Printer,
  Plus,
  Trash2,
  AlertTriangle,
  Lock,
  Save,
  Scale,
} from 'lucide-react';
import type {
  AppLang,
  BookingItem,
  BookingTicket,
  CentreAcceptedCrop,
  CentreItem,
  CentreSlotConfig,
  CropItem,
  PaymentReceipt,
  UserProfile,
} from '../types';
import { getCropLabel, type Translations } from '../i18n/translations';
import { UPGRADE_COPY } from '../i18n/upgradeCopy';
import { getMasterCopy } from '../i18n/masterCopy';
import {
  formatSlotDate,
  formatTimeWindow,
  getCentreName,
  localizeCapacityStatus,
  localizeCropField,
  localizeDayName,
  localizeInspectionStatus,
  localizePaymentMethod,
  localizePaymentStatus,
  localizeStatus,
  localizeUnit,
  localizeUserName,
} from '../i18n/localize';
import { PaymentReceiptModal } from './PaymentReceiptModal';

interface CentreAdminViewProps {
  lang: AppLang;
  t: Translations;
  user: UserProfile;
  centres: CentreItem[];
  crops: CropItem[];
  getToken: () => Promise<string | null>;
  onDataChanged?: () => Promise<void>;
}

type DepotTab = 'overview' | 'capacity' | 'slots' | 'desk' | 'bookings' | 'reports';

interface BarcodeDetectorLike {
  detect: (source: HTMLVideoElement) => Promise<{ rawValue?: string }[]>;
}

interface ReportOverview {
  totalBookings: number;
  confirmedBookings: number;
  verifiedTickets: number;
  pendingInspections: number;
  acceptedCrops: number;
  rejectedCrops: number;
  paidBookings: number;
  pendingPayments: number;
  totalReceivedKg: number;
  totalBookedKg: number;
  totalMaxCapacityKg: number;
  totalExpectedTargetKg: number;
  totalPaidAmount: number;
  paymentsByMethod: Record<string, number>;
}

interface CapacityDraft {
  acceptanceStatus: 'active' | 'paused' | 'closed';
  maxDailyCapacityKg: string;
  expectedDailyTargetKg: string;
  minQtyKg: string;
  maxFarmerQtyKg: string;
  pricePerKg: string;
  pricePerQtl: string;
  openingTime: string;
  closingTime: string;
}

function todayIso(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function CentreAdminView({
  lang,
  t,
  user,
  centres,
  crops,
  getToken,
  onDataChanged,
}: CentreAdminViewProps) {
  const mc = getMasterCopy(lang);
  const dc = mc.depot;
  const vc = UPGRADE_COPY[lang].adminVerify;
  const tc = UPGRADE_COPY[lang].ticket;

  const allowedCentres = useMemo(
    () =>
      user.role === 'platform_admin'
        ? centres
        : centres.filter((c) => c.id === user.managedCentreId),
    [centres, user.managedCentreId, user.role]
  );

  const [activeTab, setActiveTab] = useState<DepotTab>('overview');
  const [selectedId, setSelectedId] = useState<number>(allowedCentres[0]?.id || 0);
  const [bookings, setBookings] = useState<BookingItem[]>([]);
  const [capacities, setCapacities] = useState<CentreAcceptedCrop[]>([]);
  const [capacityDrafts, setCapacityDrafts] = useState<Record<string, CapacityDraft>>({});
  const [savingCrop, setSavingCrop] = useState<string | null>(null);
  const [capMsg, setCapMsg] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  // Operational status form
  const [status, setStatus] = useState('active');
  const [capacityQtl, setCapacityQtl] = useState('0');
  const [announcement, setAnnouncement] = useState('');
  const [statusMsg, setStatusMsg] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  // Slot Schedule config
  const [slotConfig, setSlotConfig] = useState<CentreSlotConfig | null>(null);
  const [newHoliday, setNewHoliday] = useState('');
  const [regenerateSlots, setRegenerateSlots] = useState(true);
  const [savingSlots, setSavingSlots] = useState(false);
  const [slotMsg, setSlotMsg] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  // Reports & History
  const [reportOverview, setReportOverview] = useState<ReportOverview | null>(null);
  const [centrePayments, setCentrePayments] = useState<PaymentReceipt[]>([]);
  const [activeReceipt, setActiveReceipt] = useState<PaymentReceipt | null>(null);

  // Desk: Ticket Lookup + Verify + Inspect + Payment
  const [lookupCode, setLookupCode] = useState('');
  const [verifiedTicket, setVerifiedTicket] = useState<BookingTicket | null>(null);
  const [verifyMsg, setVerifyMsg] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [verifyBusy, setVerifyBusy] = useState(false);

  // Inspection Form state
  const [actualCropSlug, setActualCropSlug] = useState('paddy');
  const [measuredWeightKg, setMeasuredWeightKg] = useState('');
  const [acceptedWeightKg, setAcceptedWeightKg] = useState('');
  const [cropGrade, setCropGrade] = useState('Grade A');
  const [moisturePercent, setMoisturePercent] = useState('');
  const [inspectionRemarks, setInspectionRemarks] = useState('');
  const [rejectionReason, setRejectionReason] = useState('');
  const [inspectBusy, setInspectBusy] = useState(false);
  const [inspectMsg, setInspectMsg] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  // Payment Form state
  const [approvedPricePerKg, setApprovedPricePerKg] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'cash' | 'upi' | 'bank_transfer' | 'other'>('upi');
  const [transactionRef, setTransactionRef] = useState('');
  const [paymentDate, setPaymentDate] = useState(todayIso());
  const [payNotes, setPayNotes] = useState('');
  const [payConfirmed, setPayConfirmed] = useState(false);
  const [payBusy, setPayBusy] = useState(false);
  const [payMsg, setPayMsg] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  // QR Scanner
  const [scanning, setScanning] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const scanTimerRef = useRef<number | null>(null);

  const cropMap = useMemo(() => new Map(crops.map((c) => [c.slug, c])), [crops]);
  const selectedCentre = allowedCentres.find((c) => c.id === selectedId) || allowedCentres[0] || null;
  const locale = lang === 'te' ? 'te-IN' : lang === 'hi' ? 'hi-IN' : 'en-IN';
  const fmtKg = (n: number | undefined | null) =>
    new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(Number(n || 0));
  const fmtInr = (n: number | undefined | null) =>
    new Intl.NumberFormat(locale, { style: 'currency', currency: 'INR', maximumFractionDigits: 2 }).format(
      Number(n || 0)
    );
  const kgUnit = mc.capacity.kgUnit;
  const qtlUnit = localizeUnit('qtl', lang);

  const syncCapacityDrafts = useCallback((rows: CentreAcceptedCrop[]) => {
    const next: Record<string, CapacityDraft> = {};
    for (const r of rows) {
      next[r.cropSlug] = {
        acceptanceStatus: (r.acceptanceStatus as 'active' | 'paused' | 'closed') || 'active',
        maxDailyCapacityKg: String(r.maxDailyCapacityKg ?? 10000),
        expectedDailyTargetKg: String(r.expectedDailyTargetKg ?? 8000),
        minQtyKg: String(r.minQtyKg ?? 0),
        maxFarmerQtyKg: String(r.maxFarmerQtyKg ?? 25000),
        pricePerKg: String(r.pricePerKg ?? (r.pricePerQtl ? Math.round((r.pricePerQtl / 100) * 100) / 100 : 0)),
        pricePerQtl: String(r.pricePerQtl ?? 0),
        openingTime: r.openingTime || '08:00',
        closingTime: r.closingTime || '17:00',
      };
    }
    setCapacityDrafts(next);
  }, []);

  const loadCentreAll = useCallback(
    async (centreId: number) => {
      if (!centreId) return;
      const token = await getToken();
      const headers = { Authorization: `Bearer ${token}` };
      const [bRes, rRes] = await Promise.all([
        fetch(`/api/admin/centre/${centreId}/bookings`, { headers }),
        fetch(`/api/admin/centre/${centreId}/reports`, { headers }),
      ]);
      if (bRes.ok) {
        const d = await bRes.json();
        setBookings(d.bookings || []);
        const caps = (d.capacities || []) as CentreAcceptedCrop[];
        setCapacities(caps);
        syncCapacityDrafts(caps);
        if (d.slotConfig) setSlotConfig(d.slotConfig as CentreSlotConfig);
        if (d.centre) {
          setStatus(d.centre.status);
          setCapacityQtl(String(d.centre.availableCapacityQtl));
          setAnnouncement(d.centre.announcement || '');
        }
      }
      if (rRes.ok) {
        const r = await rRes.json();
        setReportOverview(r.overview || null);
        setCentrePayments(r.payments || []);
      }
    },
    [getToken, syncCapacityDrafts]
  );

  useEffect(() => {
    if (!selectedId && allowedCentres[0]?.id) setSelectedId(allowedCentres[0].id);
  }, [allowedCentres, selectedId]);

  useEffect(() => {
    if (!selectedId) return;
    loadCentreAll(selectedId).catch(() => {});
  }, [selectedId, loadCentreAll]);

  const stopScanner = useCallback(() => {
    if (scanTimerRef.current) {
      window.clearInterval(scanTimerRef.current);
      scanTimerRef.current = null;
    }
    try {
      streamRef.current?.getTracks().forEach((tr) => tr.stop());
      streamRef.current = null;
    } catch {}
    setScanning(false);
  }, []);

  useEffect(() => () => stopScanner(), [stopScanner]);

  const populateDeskForms = useCallback(
    (tk: BookingTicket) => {
      const bookedKg = tk.quantityKg ?? Math.round(tk.quantityQtl * 100);
      setActualCropSlug(tk.cropSlug);
      setMeasuredWeightKg(String(tk.measuredWeightKg ?? bookedKg));
      setAcceptedWeightKg(String(tk.acceptedWeightKg ?? bookedKg));
      setCropGrade(tk.cropGrade || 'Grade A');
      setMoisturePercent(tk.moisturePercent != null ? String(tk.moisturePercent) : '14');
      setInspectionRemarks(tk.inspectionRemarks || '');
      setRejectionReason(tk.rejectionReason || '');

      const mapped = capacities.find((c) => c.cropSlug === tk.cropSlug);
      const defaultRate =
        tk.approvedPricePerKg ??
        mapped?.pricePerKg ??
        (mapped?.pricePerQtl ? Math.round((mapped.pricePerQtl / 100) * 100) / 100 : 20);
      setApprovedPricePerKg(String(defaultRate || 20));
      setPaymentDate(todayIso());
      setTransactionRef('');
      setPayNotes('');
      setPayConfirmed(false);
    },
    [capacities]
  );

  const handleLookup = async (rawCode?: string, switchToDesk = false) => {
    const code = (rawCode ?? lookupCode).trim();
    if (!code) return;
    if (switchToDesk) setActiveTab('desk');
    setLookupCode(code);
    setVerifyMsg(null);
    setInspectMsg(null);
    setPayMsg(null);
    setVerifyBusy(true);
    try {
      const token = await getToken();
      const res = await fetch(`/api/admin/tickets/lookup?code=${encodeURIComponent(code)}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) {
        setVerifiedTicket(null);
        setVerifyMsg({ kind: 'err', text: data.error || dc.desk.cancelledAlert });
        return;
      }
      const tk = data.ticket as BookingTicket;
      setVerifiedTicket(tk);
      populateDeskForms(tk);
    } catch {
      setVerifyMsg({ kind: 'err', text: dc.desk.cancelledAlert });
    } finally {
      setVerifyBusy(false);
    }
  };

  const handleVerifyAction = async (action: 'verify' | 'arrived' | 'completed') => {
    if (!verifiedTicket) return;
    setVerifyMsg(null);
    setVerifyBusy(true);
    try {
      const token = await getToken();
      const res = await fetch(
        `/api/admin/tickets/${encodeURIComponent(verifiedTicket.bookingCode)}/verify`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ action }),
        }
      );
      const data = await res.json();
      if (!res.ok) {
        setVerifyMsg({ kind: 'err', text: data.error || dc.desk.cancelledAlert });
        return;
      }
      const tk = data.ticket as BookingTicket;
      setVerifiedTicket(tk);
      populateDeskForms(tk);
      setVerifyMsg({
        kind: 'ok',
        text:
          action === 'verify'
            ? `${dc.desk.verifiedBadge} — ${dc.desk.verifyNote}`
            : action === 'arrived'
              ? vc.verifiedSuccessArrived
              : vc.verifiedSuccessCompleted,
      });
      if (selectedId) await loadCentreAll(selectedId);
      await onDataChanged?.();
    } catch {
      setVerifyMsg({ kind: 'err', text: dc.desk.cancelledAlert });
    } finally {
      setVerifyBusy(false);
    }
  };

  const handleInspect = async (decision: 'accepted' | 'rejected') => {
    if (!verifiedTicket) return;
    setInspectMsg(null);
    if (decision === 'rejected' && rejectionReason.trim().length < 3) {
      setInspectMsg({ kind: 'err', text: dc.desk.rejectionRequired });
      return;
    }
    setInspectBusy(true);
    try {
      const token = await getToken();
      const res = await fetch(
        `/api/admin/bookings/${encodeURIComponent(verifiedTicket.bookingCode)}/inspect`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            decision,
            actualCropSlug,
            measuredWeightKg: Number(measuredWeightKg) || 0,
            acceptedWeightKg: decision === 'accepted' ? Number(acceptedWeightKg) || 0 : 0,
            cropGrade: cropGrade.trim() || undefined,
            moisturePercent: moisturePercent !== '' ? Number(moisturePercent) : null,
            inspectionRemarks: inspectionRemarks.trim(),
            rejectionReason: decision === 'rejected' ? rejectionReason.trim() : '',
          }),
        }
      );
      const data = await res.json();
      if (!res.ok) {
        setInspectMsg({ kind: 'err', text: data.error || dc.desk.rejectionRequired });
        return;
      }
      const tk = data.ticket as BookingTicket;
      setVerifiedTicket(tk);
      populateDeskForms(tk);
      setInspectMsg({ kind: 'ok', text: dc.desk.inspectionSaved });
      if (selectedId) await loadCentreAll(selectedId);
      await onDataChanged?.();
    } catch {
      setInspectMsg({ kind: 'err', text: dc.desk.rejectionRequired });
    } finally {
      setInspectBusy(false);
    }
  };

  const handleRecordPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!verifiedTicket) return;
    setPayMsg(null);
    if (!payConfirmed) {
      setPayMsg({ kind: 'err', text: dc.desk.confirmCheckbox });
      return;
    }
    setPayBusy(true);
    try {
      const token = await getToken();
      const res = await fetch(
        `/api/admin/bookings/${encodeURIComponent(verifiedTicket.bookingCode)}/payment`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            approvedPricePerKg: Number(approvedPricePerKg),
            paymentMethod,
            transactionRef: transactionRef.trim(),
            paymentDate,
            notes: payNotes.trim(),
            confirmed: payConfirmed,
          }),
        }
      );
      const data = await res.json();
      if (!res.ok) {
        setPayMsg({ kind: 'err', text: data.error || dc.desk.paymentAlreadyDone });
        return;
      }
      setVerifiedTicket(data.ticket as BookingTicket);
      setPayMsg({ kind: 'ok', text: dc.desk.paymentSaved });
      if (data.receipt) setActiveReceipt(data.receipt as PaymentReceipt);
      if (selectedId) await loadCentreAll(selectedId);
      await onDataChanged?.();
    } catch {
      setPayMsg({ kind: 'err', text: dc.desk.paymentAlreadyDone });
    } finally {
      setPayBusy(false);
    }
  };

  const openReceiptByCode = async (paymentCode: string) => {
    try {
      const token = await getToken();
      const res = await fetch(`/api/payments/${encodeURIComponent(paymentCode)}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) return;
      const d = await res.json();
      if (d.receipt) setActiveReceipt(d.receipt as PaymentReceipt);
    } catch {}
  };

  const handleStartQrScan = async () => {
    if (scanning) {
      stopScanner();
      return;
    }
    const BD = (
      window as unknown as {
        BarcodeDetector?: new (opts: { formats: string[] }) => BarcodeDetectorLike;
      }
    ).BarcodeDetector;
    if (!BD || !navigator.mediaDevices?.getUserMedia) {
      setVerifyMsg({ kind: 'err', text: vc.scanUnsupported });
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
      });
      streamRef.current = stream;
      setScanning(true);
      window.setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
      }, 100);

      const detector = new BD({ formats: ['qr_code'] });
      scanTimerRef.current = window.setInterval(async () => {
        if (!videoRef.current) return;
        try {
          const hits = await detector.detect(videoRef.current);
          const raw = hits?.[0]?.rawValue;
          if (raw) {
            stopScanner();
            await handleLookup(raw);
          }
        } catch {}
      }, 450);
    } catch {
      setVerifyMsg({ kind: 'err', text: vc.scanError });
      stopScanner();
    }
  };

  const handleSaveStatus = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMsg(null);
    const token = await getToken();
    const res = await fetch(`/api/admin/centre/${selectedId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        status,
        availableCapacityQtl: Number(capacityQtl) || 0,
        announcement,
      }),
    });
    if (res.ok) {
      setStatusMsg({ kind: 'ok', text: dc.overview.updatedMsg });
      await loadCentreAll(selectedId);
      await onDataChanged?.();
    } else {
      setStatusMsg({ kind: 'err', text: t.advice.invalidQty });
    }
  };

  const handleSaveCropCapacity = async (cropSlug: string) => {
    const draft = capacityDrafts[cropSlug];
    if (!draft || !selectedId) return;
    setCapMsg(null);
    setSavingCrop(cropSlug);
    try {
      const token = await getToken();
      const res = await fetch(`/api/admin/centre/${selectedId}/capacity`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          cropSlug,
          acceptanceStatus: draft.acceptanceStatus,
          maxDailyCapacityKg: Number(draft.maxDailyCapacityKg) || 0,
          expectedDailyTargetKg: Number(draft.expectedDailyTargetKg) || 0,
          minQtyKg: Number(draft.minQtyKg) || 0,
          maxFarmerQtyKg: Number(draft.maxFarmerQtyKg) || 0,
          pricePerKg: Number(draft.pricePerKg) || 0,
          pricePerQtl: Number(draft.pricePerQtl) || 0,
          openingTime: draft.openingTime,
          closingTime: draft.closingTime,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setCapMsg({ kind: 'err', text: data.error || t.advice.invalidQty });
        return;
      }
      setCapMsg({ kind: 'ok', text: `${cropLabelForSlug(cropSlug)}: ${dc.capacityTab.savedMsg}` });
      await loadCentreAll(selectedId);
      await onDataChanged?.();
    } finally {
      setSavingCrop(null);
    }
  };

  const handleSaveSlotSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!slotConfig || !selectedId) return;
    setSlotMsg(null);
    setSavingSlots(true);
    try {
      const token = await getToken();
      const res = await fetch(`/api/admin/centre/${selectedId}/slot-config`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          openingTime: slotConfig.openingTime,
          closingTime: slotConfig.closingTime,
          slotDurationMinutes: Number(slotConfig.slotDurationMinutes) || 60,
          breakStartTime: slotConfig.breakStartTime || null,
          breakEndTime: slotConfig.breakEndTime || null,
          maxFarmersPerSlot: Number(slotConfig.maxFarmersPerSlot) || 10,
          maxQuantityKgPerSlot: Number(slotConfig.maxQuantityKgPerSlot) || 25000,
          holidays: slotConfig.holidays || [],
          nonWorkingDays: slotConfig.nonWorkingDays || [],
          regenerateSlots,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setSlotMsg({ kind: 'err', text: data.error || t.advice.invalidQty });
        return;
      }
      setSlotMsg({ kind: 'ok', text: dc.slotTab.savedMsg });
      await loadCentreAll(selectedId);
      await onDataChanged?.();
    } finally {
      setSavingSlots(false);
    }
  };

  const cropLabelForSlug = (slug: string) => {
    const c = cropMap.get(slug);
    return c ? getCropLabel(c, lang) : slug;
  };

  const statusTone = (st?: string) => {
    if (st === 'available') return 'bg-[#dcfce7] text-[#14532d]';
    if (st === 'limited_availability') return 'bg-[#fef3c7] text-[#92400e]';
    if (st === 'almost_full') return 'bg-[#ffedd5] text-[#9a3412]';
    return 'bg-[#fee2e2] text-[#991b1b]';
  };

  const inspectionTone = (st?: string) => {
    if (st === 'accepted') return 'bg-[#dcfce7] text-[#14532d]';
    if (st === 'rejected') return 'bg-[#fee2e2] text-[#991b1b]';
    return 'bg-[#fef3c7] text-[#92400e]';
  };

  const paymentTone = (st?: string) => {
    if (st === 'paid') return 'bg-[#dbeafe] text-[#1e40af]';
    if (st === 'pending') return 'bg-[#fef3c7] text-[#92400e]';
    return 'bg-[#eef2ef] text-[#516558]';
  };

  const calculatedTotal = Math.round(
    (Number(verifiedTicket?.acceptedWeightKg ?? acceptedWeightKg) || 0) *
      (Number(approvedPricePerKg) || 0) *
      100
  ) / 100;

  const tabs: { id: DepotTab; label: string; icon: typeof LayoutDashboard }[] = [
    { id: 'overview', label: dc.tabs.overview, icon: LayoutDashboard },
    { id: 'capacity', label: dc.tabs.capacity, icon: Gauge },
    { id: 'slots', label: dc.tabs.slots, icon: CalendarClock },
    { id: 'desk', label: dc.tabs.desk, icon: ShieldCheck },
    { id: 'bookings', label: dc.tabs.bookings, icon: ClipboardList },
    { id: 'reports', label: dc.tabs.reports, icon: FileBarChart2 },
  ];

  const ov = reportOverview || {
    totalBookings: bookings.length,
    confirmedBookings: bookings.filter((b) => b.status === 'confirmed').length,
    verifiedTickets: bookings.filter((b) => Boolean(b.ticketVerifiedAt || b.arrivedAt)).length,
    pendingInspections: bookings.filter((b) => b.status !== 'cancelled' && (b.inspectionStatus || 'pending_inspection') === 'pending_inspection').length,
    acceptedCrops: bookings.filter((b) => b.inspectionStatus === 'accepted').length,
    rejectedCrops: bookings.filter((b) => b.inspectionStatus === 'rejected').length,
    paidBookings: bookings.filter((b) => b.paymentStatus === 'paid').length,
    pendingPayments: bookings.filter((b) => b.inspectionStatus === 'accepted' && b.paymentStatus !== 'paid').length,
    totalReceivedKg: capacities.reduce((s, c) => s + Number(c.actualReceivedKg || 0), 0),
    totalBookedKg: capacities.reduce((s, c) => s + Number(c.alreadyBookedKg || 0), 0),
    totalMaxCapacityKg: capacities.reduce((s, c) => s + Number(c.maxDailyCapacityKg || 0), 0),
    totalExpectedTargetKg: capacities.reduce((s, c) => s + Number(c.expectedDailyTargetKg || 0), 0),
    totalPaidAmount: centrePayments.reduce((s, p) => s + Number(p.totalAmount || 0), 0),
    paymentsByMethod: { cash: 0, upi: 0, bank_transfer: 0, other: 0 },
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#16241b] flex items-center gap-2">
            <ClipboardList className="w-6 h-6 text-[#1d6338]" />
            {dc.title}
          </h1>
          <p className="text-sm text-[#4f6456] mt-0.5">{dc.subtitle}</p>
        </div>

        <div className="shrink-0">
          {allowedCentres.length > 1 ? (
            <select
              value={selectedId}
              onChange={(e) => setSelectedId(Number(e.target.value))}
              className="rounded-xl border border-[#cfdcd1] bg-white px-3.5 py-2 text-sm font-semibold text-[#16241b]"
            >
              {allowedCentres.map((c) => (
                <option key={c.id} value={c.id}>
                  {getCentreName(c, lang)}
                </option>
              ))}
            </select>
          ) : selectedCentre ? (
            <div className="rounded-xl border border-[#b9d6be] bg-[#eef7f0] px-3.5 py-2 text-xs">
              <p className="text-[#4a6652] font-semibold">{dc.assignedCentre}</p>
              <p className="text-sm font-bold text-[#0f3d21]">{getCentreName(selectedCentre, lang)}</p>
            </div>
          ) : null}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-[#dce6de] pb-3 print:hidden">
        {tabs.map((tb) => {
          const Icon = tb.icon;
          const active = activeTab === tb.id;
          return (
            <button
              key={tb.id}
              type="button"
              data-testid={`depot-tab-${tb.id}`}
              onClick={() => setActiveTab(tb.id)}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs sm:text-sm font-bold transition cursor-pointer ${
                active
                  ? 'bg-[#1d6338] text-white shadow-sm'
                  : 'bg-white border border-[#d6e2d8] text-[#284231] hover:bg-[#eef6f0]'
              }`}
            >
              <Icon className="w-4 h-4" />
              {tb.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: OVERVIEW */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
            {[
              { label: dc.overview.totalBookings, value: String(ov.totalBookings), tone: 'text-[#0f3d21]' },
              { label: dc.overview.verifiedTickets, value: String(ov.verifiedTickets), tone: 'text-[#1e40af]' },
              { label: dc.overview.pendingInspections, value: String(ov.pendingInspections), tone: 'text-[#92400e]' },
              { label: dc.overview.acceptedCrops, value: String(ov.acceptedCrops), tone: 'text-[#14532d]' },
              { label: dc.overview.rejectedCrops, value: String(ov.rejectedCrops), tone: 'text-[#991b1b]' },
              { label: dc.overview.pendingPayments, value: String(ov.pendingPayments), tone: 'text-[#92400e]' },
              { label: dc.overview.totalReceived, value: `${fmtKg(ov.totalReceivedKg)} ${kgUnit}`, tone: 'text-[#14532d]' },
              { label: dc.overview.totalBooked, value: `${fmtKg(ov.totalBookedKg)} ${kgUnit}`, tone: 'text-[#1e40af]' },
              { label: dc.overview.totalPaid, value: fmtInr(ov.totalPaidAmount), tone: 'text-[#0f3d21]' },
            ].map((kpi) => (
              <div key={kpi.label} className="rounded-2xl border border-[#dce6de] bg-white p-4">
                <p className="text-[11px] font-semibold text-[#566c5d]">{kpi.label}</p>
                <p className={`text-xl font-extrabold tabular-nums mt-1 ${kpi.tone}`}>{kpi.value}</p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="rounded-2xl border border-[#dce6de] bg-white p-5 space-y-3">
              <h2 className="text-base font-bold text-[#16241b]">{dc.overview.methodBreakdown}</h2>
              <div className="grid grid-cols-2 gap-3 text-sm">
                {(['cash', 'upi', 'bank_transfer', 'other'] as const).map((m) => (
                  <div key={m} className="rounded-xl bg-[#f4f8f4] border border-[#e3ece5] p-3">
                    <p className="text-xs text-[#54685a]">{localizePaymentMethod(m, lang)}</p>
                    <p className="text-base font-bold text-[#0f3d21] tabular-nums mt-0.5">
                      {fmtInr(ov.paymentsByMethod?.[m] || 0)}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <form
              onSubmit={handleSaveStatus}
              className="rounded-2xl border border-[#dce6de] bg-white p-5 space-y-3.5"
            >
              <h2 className="text-base font-bold text-[#16241b]">{dc.overview.centreStatusTitle}</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#3f5445] mb-1">
                    {t.admin.operationalStatus}
                  </label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value)}
                    className="w-full rounded-xl border border-[#cfdcd1] bg-white px-3 py-2 text-sm"
                  >
                    <option value="active">{localizeStatus('active', lang)}</option>
                    <option value="paused">{localizeStatus('paused', lang)}</option>
                    <option value="closed">{localizeStatus('closed', lang)}</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#3f5445] mb-1">
                    {t.admin.availableCapacity}
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={capacityQtl}
                    onChange={(e) => setCapacityQtl(e.target.value)}
                    className="w-full rounded-xl border border-[#cfdcd1] px-3 py-2 text-sm tabular-nums"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#3f5445] mb-1">
                  {t.admin.centreNotice}
                </label>
                <input
                  type="text"
                  value={announcement}
                  onChange={(e) => setAnnouncement(e.target.value)}
                  className="w-full rounded-xl border border-[#cfdcd1] px-3 py-2 text-sm"
                />
              </div>
              {statusMsg && (
                <p
                  className={`text-xs font-semibold ${
                    statusMsg.kind === 'ok' ? 'text-[#14532d]' : 'text-[#991b1b]'
                  }`}
                >
                  {statusMsg.text}
                </p>
              )}
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#1d6338] px-4 py-2 text-sm font-bold text-white hover:bg-[#17512d] cursor-pointer"
              >
                <Save className="w-4 h-4" />
                {dc.overview.saveStatus}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* TAB 2: CROP CAPACITY */}
      {activeTab === 'capacity' && (
        <section className="space-y-4">
          <div>
            <h2 className="text-lg font-bold text-[#16241b]">{dc.capacityTab.title}</h2>
            <p className="text-xs text-[#54685a] mt-0.5">{dc.capacityTab.subtitle}</p>
          </div>

          {capMsg && (
            <div
              data-testid="depot-capacity-msg"
              className={`rounded-xl px-4 py-2.5 text-sm font-semibold ${
                capMsg.kind === 'ok' ? 'bg-[#e6f4ea] text-[#14532d]' : 'bg-[#fee2e2] text-[#991b1b]'
              }`}
            >
              {capMsg.text}
            </div>
          )}

          <div className="space-y-4">
            {capacities.map((cap) => {
              const draft = capacityDrafts[cap.cropSlug];
              if (!draft) return null;
              const maxCap = Math.max(1, Number(cap.maxDailyCapacityKg || 0));
              const recPct = Math.min(100, Math.round((Number(cap.actualReceivedKg || 0) / maxCap) * 100));
              const bookPct = Math.min(
                100 - recPct,
                Math.round((Number(cap.alreadyBookedKg || 0) / maxCap) * 100)
              );
              const updateField = <K extends keyof CapacityDraft>(k: K, val: CapacityDraft[K]) => {
                setCapacityDrafts((prev) => ({
                  ...prev,
                  [cap.cropSlug]: { ...prev[cap.cropSlug], [k]: val },
                }));
              };

              return (
                <div
                  key={cap.cropSlug}
                  data-testid={`capacity-card-${cap.cropSlug}`}
                  className="rounded-2xl border border-[#dce6de] bg-white p-5 space-y-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="text-base font-bold text-[#16241b]">
                        {cropLabelForSlug(cap.cropSlug)}
                      </h3>
                      <p className="text-xs text-[#54685a] tabular-nums">
                        {dc.capacityTab.receivedLabel}: <strong>{fmtKg(cap.actualReceivedKg)} {kgUnit}</strong> ·{' '}
                        {dc.capacityTab.bookedLabel}: <strong>{fmtKg(cap.alreadyBookedKg)} {kgUnit}</strong> ·{' '}
                        {dc.capacityTab.remainingLabel}:{' '}
                        <strong>{fmtKg(cap.remainingTotalCapacityKg)} {kgUnit}</strong>
                      </p>
                    </div>
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-bold ${statusTone(
                        cap.dailyOperationalStatus
                      )}`}
                    >
                      {localizeCapacityStatus(cap.dailyOperationalStatus || 'available', lang)}
                    </span>
                  </div>

                  {/* Progress bar */}
                  <div className="h-2.5 w-full rounded-full bg-[#e6eee8] overflow-hidden flex">
                    <div className="bg-[#1d6338] h-full" style={{ width: `${recPct}%` }} />
                    <div className="bg-[#f59e0b] h-full" style={{ width: `${bookPct}%` }} />
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 text-xs">
                    <div>
                      <label className="block font-semibold text-[#475d4e] mb-1">
                        {dc.capacityTab.acceptanceStatus}
                      </label>
                      <select
                        value={draft.acceptanceStatus}
                        onChange={(e) =>
                          updateField('acceptanceStatus', e.target.value as 'active' | 'paused' | 'closed')
                        }
                        className="w-full rounded-xl border border-[#cfdcd1] bg-white px-2.5 py-2"
                      >
                        <option value="active">{localizeStatus('active', lang)}</option>
                        <option value="paused">{localizeStatus('paused', lang)}</option>
                        <option value="closed">{localizeStatus('closed', lang)}</option>
                      </select>
                    </div>
                    <div>
                      <label className="block font-semibold text-[#475d4e] mb-1">
                        {dc.capacityTab.maxDailyKg}
                      </label>
                      <input
                        type="number"
                        min="0"
                        value={draft.maxDailyCapacityKg}
                        onChange={(e) => updateField('maxDailyCapacityKg', e.target.value)}
                        className="w-full rounded-xl border border-[#cfdcd1] px-2.5 py-2 tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-[#475d4e] mb-1">
                        {dc.capacityTab.expectedTargetKg}
                      </label>
                      <input
                        type="number"
                        min="0"
                        value={draft.expectedDailyTargetKg}
                        onChange={(e) => updateField('expectedDailyTargetKg', e.target.value)}
                        className="w-full rounded-xl border border-[#cfdcd1] px-2.5 py-2 tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-[#475d4e] mb-1">
                        {dc.capacityTab.minFarmerKg}
                      </label>
                      <input
                        type="number"
                        min="0"
                        value={draft.minQtyKg}
                        onChange={(e) => updateField('minQtyKg', e.target.value)}
                        className="w-full rounded-xl border border-[#cfdcd1] px-2.5 py-2 tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-[#475d4e] mb-1">
                        {dc.capacityTab.maxFarmerKg}
                      </label>
                      <input
                        type="number"
                        min="0"
                        value={draft.maxFarmerQtyKg}
                        onChange={(e) => updateField('maxFarmerQtyKg', e.target.value)}
                        className="w-full rounded-xl border border-[#cfdcd1] px-2.5 py-2 tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-[#475d4e] mb-1">
                        {dc.capacityTab.pricePerKg}
                      </label>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={draft.pricePerKg}
                        onChange={(e) => {
                          const v = e.target.value;
                          setCapacityDrafts((prev) => ({
                            ...prev,
                            [cap.cropSlug]: {
                              ...prev[cap.cropSlug],
                              pricePerKg: v,
                              pricePerQtl: String(Math.round((Number(v) || 0) * 100 * 100) / 100),
                            },
                          }));
                        }}
                        className="w-full rounded-xl border border-[#cfdcd1] px-2.5 py-2 tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-[#475d4e] mb-1">
                        {dc.capacityTab.pricePerQtl}
                      </label>
                      <input
                        type="number"
                        min="0"
                        step="1"
                        value={draft.pricePerQtl}
                        onChange={(e) => {
                          const v = e.target.value;
                          setCapacityDrafts((prev) => ({
                            ...prev,
                            [cap.cropSlug]: {
                              ...prev[cap.cropSlug],
                              pricePerQtl: v,
                              pricePerKg: String(Math.round(((Number(v) || 0) / 100) * 100) / 100),
                            },
                          }));
                        }}
                        className="w-full rounded-xl border border-[#cfdcd1] px-2.5 py-2 tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-[#475d4e] mb-1">
                        {dc.capacityTab.openTime}
                      </label>
                      <input
                        type="time"
                        value={draft.openingTime}
                        onChange={(e) => updateField('openingTime', e.target.value)}
                        className="w-full rounded-xl border border-[#cfdcd1] px-2.5 py-2 tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-[#475d4e] mb-1">
                        {dc.capacityTab.closeTime}
                      </label>
                      <input
                        type="time"
                        value={draft.closingTime}
                        onChange={(e) => updateField('closingTime', e.target.value)}
                        className="w-full rounded-xl border border-[#cfdcd1] px-2.5 py-2 tabular-nums"
                      />
                    </div>
                    <div className="flex items-end">
                      <button
                        type="button"
                        disabled={savingCrop === cap.cropSlug}
                        onClick={() => handleSaveCropCapacity(cap.cropSlug)}
                        className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#1d6338] px-3 py-2 text-xs font-bold text-white hover:bg-[#17512d] disabled:opacity-50 cursor-pointer"
                      >
                        <Save className="w-3.5 h-3.5" />
                        {dc.capacityTab.saveCrop}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* TAB 3: SLOT SCHEDULE */}
      {activeTab === 'slots' && slotConfig && (
        <form
          onSubmit={handleSaveSlotSchedule}
          className="rounded-2xl border border-[#dce6de] bg-white p-5 sm:p-6 space-y-5"
        >
          <div>
            <h2 className="text-lg font-bold text-[#16241b]">{dc.slotTab.title}</h2>
            <p className="text-xs text-[#54685a] mt-0.5">{dc.slotTab.subtitle}</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-sm">
            <div>
              <label className="block text-xs font-semibold text-[#475d4e] mb-1">
                {dc.slotTab.openTime}
              </label>
              <input
                type="time"
                value={slotConfig.openingTime}
                onChange={(e) => setSlotConfig({ ...slotConfig, openingTime: e.target.value })}
                className="w-full rounded-xl border border-[#cfdcd1] px-3 py-2 tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#475d4e] mb-1">
                {dc.slotTab.closeTime}
              </label>
              <input
                type="time"
                value={slotConfig.closingTime}
                onChange={(e) => setSlotConfig({ ...slotConfig, closingTime: e.target.value })}
                className="w-full rounded-xl border border-[#cfdcd1] px-3 py-2 tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#475d4e] mb-1">
                {dc.slotTab.duration} ({dc.slotTab.minutes})
              </label>
              <select
                value={slotConfig.slotDurationMinutes}
                onChange={(e) =>
                  setSlotConfig({ ...slotConfig, slotDurationMinutes: Number(e.target.value) })
                }
                className="w-full rounded-xl border border-[#cfdcd1] bg-white px-3 py-2"
              >
                {[30, 45, 60, 90, 120, 180].map((m) => (
                  <option key={m} value={m}>
                    {m} {dc.slotTab.minutes}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#475d4e] mb-1">
                {dc.slotTab.breakStart}
              </label>
              <input
                type="time"
                value={slotConfig.breakStartTime || ''}
                onChange={(e) =>
                  setSlotConfig({ ...slotConfig, breakStartTime: e.target.value || null })
                }
                className="w-full rounded-xl border border-[#cfdcd1] px-3 py-2 tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#475d4e] mb-1">
                {dc.slotTab.breakEnd}
              </label>
              <input
                type="time"
                value={slotConfig.breakEndTime || ''}
                onChange={(e) =>
                  setSlotConfig({ ...slotConfig, breakEndTime: e.target.value || null })
                }
                className="w-full rounded-xl border border-[#cfdcd1] px-3 py-2 tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#475d4e] mb-1">
                {dc.slotTab.maxFarmers}
              </label>
              <input
                type="number"
                min="1"
                max="500"
                value={slotConfig.maxFarmersPerSlot}
                onChange={(e) =>
                  setSlotConfig({ ...slotConfig, maxFarmersPerSlot: Number(e.target.value) })
                }
                className="w-full rounded-xl border border-[#cfdcd1] px-3 py-2 tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#475d4e] mb-1">
                {dc.slotTab.maxKg}
              </label>
              <input
                type="number"
                min="100"
                step="100"
                value={slotConfig.maxQuantityKgPerSlot}
                onChange={(e) =>
                  setSlotConfig({ ...slotConfig, maxQuantityKgPerSlot: Number(e.target.value) })
                }
                className="w-full rounded-xl border border-[#cfdcd1] px-3 py-2 tabular-nums"
              />
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-semibold text-[#475d4e]">{dc.slotTab.nonWorkingDays}</p>
            <div className="flex flex-wrap gap-2">
              {[0, 1, 2, 3, 4, 5, 6].map((dow) => {
                const checked = (slotConfig.nonWorkingDays || []).includes(dow);
                return (
                  <label
                    key={dow}
                    className={`inline-flex items-center gap-2 rounded-xl border px-3 py-1.5 text-xs font-bold cursor-pointer ${
                      checked
                        ? 'border-[#991b1b] bg-[#fee2e2] text-[#991b1b]'
                        : 'border-[#cfdcd1] bg-[#f8faf8] text-[#2c4434]'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => {
                        const prev = slotConfig.nonWorkingDays || [];
                        const next = checked ? prev.filter((x) => x !== dow) : [...prev, dow];
                        setSlotConfig({ ...slotConfig, nonWorkingDays: next });
                      }}
                    />
                    {localizeDayName(dow, lang)}
                  </label>
                );
              })}
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-semibold text-[#475d4e]">{dc.slotTab.holidays}</p>
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="date"
                value={newHoliday}
                onChange={(e) => setNewHoliday(e.target.value)}
                className="rounded-xl border border-[#cfdcd1] px-3 py-1.5 text-sm tabular-nums"
              />
              <button
                type="button"
                onClick={() => {
                  if (!newHoliday) return;
                  const list = slotConfig.holidays || [];
                  if (!list.includes(newHoliday)) {
                    setSlotConfig({ ...slotConfig, holidays: [...list, newHoliday].sort() });
                  }
                  setNewHoliday('');
                }}
                className="inline-flex items-center gap-1 rounded-xl border border-[#1d6338] bg-[#f4faf5] px-3 py-1.5 text-xs font-bold text-[#1d6338] hover:bg-[#e5f2e7] cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                {dc.slotTab.addHoliday}
              </button>
            </div>
            {(slotConfig.holidays || []).length > 0 && (
              <div className="flex flex-wrap gap-2 pt-1">
                {(slotConfig.holidays || []).map((h) => (
                  <span
                    key={h}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#fee2e2] px-3 py-1 text-xs font-bold text-[#991b1b] tabular-nums"
                  >
                    {h}
                    <button
                      type="button"
                      aria-label={dc.slotTab.removeHoliday}
                      onClick={() =>
                        setSlotConfig({
                          ...slotConfig,
                          holidays: (slotConfig.holidays || []).filter((x) => x !== h),
                        })
                      }
                      className="hover:opacity-75 cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#2e4636] cursor-pointer">
            <input
              type="checkbox"
              checked={regenerateSlots}
              onChange={(e) => setRegenerateSlots(e.target.checked)}
            />
            {dc.slotTab.regenerateLabel}
          </label>

          {slotMsg && (
            <div
              className={`rounded-xl px-4 py-2.5 text-sm font-semibold ${
                slotMsg.kind === 'ok' ? 'bg-[#e6f4ea] text-[#14532d]' : 'bg-[#fee2e2] text-[#991b1b]'
              }`}
            >
              {slotMsg.text}
            </div>
          )}

          <div>
            <button
              type="submit"
              disabled={savingSlots}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#1d6338] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#17512d] disabled:opacity-50 cursor-pointer"
            >
              <Save className="w-4 h-4" />
              {dc.slotTab.saveSchedule}
            </button>
          </div>
        </form>
      )}

      {/* TAB 4: VERIFY, INSPECT & PAY DESK */}
      {activeTab === 'desk' && (
        <section
          data-testid="admin-ticket-verify-panel"
          className="rounded-2xl border-2 border-[#1d6338]/30 bg-white p-5 sm:p-6 space-y-5"
        >
          <div>
            <h2 className="text-lg font-bold text-[#16241b] flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-[#1d6338]" />
              {dc.desk.title}
            </h2>
            <p className="text-xs text-[#54685a] mt-0.5">{dc.desk.subtitle}</p>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void handleLookup();
            }}
            className="flex flex-col sm:flex-row gap-2.5"
          >
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#647a6b] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={lookupCode}
                onChange={(e) => setLookupCode(e.target.value)}
                placeholder={dc.desk.searchPlaceholder}
                data-testid="admin-lookup-input"
                className="w-full rounded-xl border border-[#c8d8cb] pl-10 pr-4 py-2.5 text-sm font-semibold tabular-nums focus:outline-none focus:ring-2 focus:ring-[#1d6338]/30"
              />
            </div>
            <button
              type="submit"
              disabled={verifyBusy || !lookupCode.trim()}
              data-testid="admin-lookup-btn"
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#1d6338] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#17512d] disabled:opacity-50 cursor-pointer shrink-0"
            >
              <Ticket className="w-4 h-4" />
              {dc.desk.findTicket}
            </button>
            <button
              type="button"
              onClick={handleStartQrScan}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#1d6338] bg-[#f4faf5] px-4 py-2.5 text-sm font-bold text-[#1d6338] hover:bg-[#e5f2e7] cursor-pointer shrink-0"
            >
              {scanning ? <X className="w-4 h-4" /> : <QrCode className="w-4 h-4" />}
              {scanning ? vc.stopScanBtn : vc.scanQrBtn}
            </button>
          </form>

          {scanning && (
            <div className="rounded-2xl overflow-hidden border border-[#1d6338]/40 bg-black max-w-sm">
              <video ref={videoRef} className="w-full h-56 object-cover" muted playsInline />
            </div>
          )}

          {verifyMsg && (
            <div
              data-testid="admin-verify-message"
              className={`rounded-xl px-4 py-3 text-sm font-semibold ${
                verifyMsg.kind === 'ok'
                  ? 'bg-[#e6f4ea] text-[#14532d]'
                  : 'bg-[#fee2e2] text-[#991b1b]'
              }`}
            >
              {verifyMsg.text}
            </div>
          )}

          {verifiedTicket && (
            <div data-testid="admin-verified-ticket-card" className="space-y-5">
              {/* Ticket Summary Header */}
              <div className="rounded-2xl border border-[#cfe0d2] bg-[#f4faf5] p-4 sm:p-5 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-4">
                    <img
                      src={verifiedTicket.qrDataUrl}
                      alt={`QR ${verifiedTicket.bookingCode}`}
                      className="w-20 h-20 rounded-xl bg-white border border-[#d4e2d6] p-1 shrink-0"
                    />
                    <div className="space-y-1">
                      <p className="text-lg font-extrabold text-[#0f3d21] tabular-nums">
                        {verifiedTicket.bookingCode}
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        <span className="rounded-full bg-[#e6f4ea] px-2.5 py-0.5 text-[11px] font-bold text-[#14532d]">
                          {localizeStatus(verifiedTicket.status, lang)}
                        </span>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${inspectionTone(
                            verifiedTicket.inspectionStatus
                          )}`}
                        >
                          {localizeInspectionStatus(verifiedTicket.inspectionStatus, lang)}
                        </span>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${paymentTone(
                            verifiedTicket.paymentStatus
                          )}`}
                        >
                          {localizePaymentStatus(verifiedTicket.paymentStatus, lang)}
                        </span>
                      </div>
                      <p className="text-xs text-[#4b6052]">
                        {tc.farmerName}: <strong>{localizeUserName(verifiedTicket.farmerName, lang)}</strong> (
                        {verifiedTicket.maskedMobile})
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setVerifiedTicket(null);
                      setLookupCode('');
                      setVerifyMsg(null);
                      setInspectMsg(null);
                      setPayMsg(null);
                    }}
                    className="rounded-lg border border-[#cddccf] bg-white px-3 py-1.5 text-xs font-semibold text-[#475d4e] cursor-pointer self-start"
                  >
                    {vc.clearBtn}
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs bg-white rounded-xl border border-[#dce6de] p-3.5">
                  <div>
                    <p className="text-[#5a7061]">{tc.crop}</p>
                    <p className="font-bold text-[#16241b] mt-0.5">
                      {cropLabelForSlug(verifiedTicket.cropSlug)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[#5a7061]">{tc.bookedQty}</p>
                    <p className="font-bold text-[#16241b] tabular-nums mt-0.5">
                      {verifiedTicket.quantityInput} {localizeUnit(verifiedTicket.unitInput, lang)} (
                      {verifiedTicket.quantityQtl.toFixed(2)} {qtlUnit})
                    </p>
                  </div>
                  <div>
                    <p className="text-[#5a7061]">{tc.reportingSlot}</p>
                    <p className="font-bold text-[#16241b] tabular-nums mt-0.5">
                      {verifiedTicket.reportingDate} ·{' '}
                      {formatTimeWindow(verifiedTicket.reportingTimeWindow, lang)}
                    </p>
                  </div>
                </div>

                {verifiedTicket.status === 'cancelled' && (
                  <div className="rounded-xl bg-[#fee2e2] border border-[#f5c2c2] px-3.5 py-2.5 text-xs font-bold text-[#991b1b] flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    {dc.desk.cancelledAlert}
                  </div>
                )}
                {verifiedTicket.status === 'completed' && (
                  <div className="rounded-xl bg-[#dbeafe] border border-[#bfdbfe] px-3.5 py-2.5 text-xs font-bold text-[#1e40af] flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    {dc.desk.completedAlert}
                  </div>
                )}
              </div>

              {/* STEP 1: Digital Ticket Verification */}
              <div className="rounded-2xl border border-[#dce6de] bg-white p-4 sm:p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-bold text-[#16241b]">{dc.desk.step1Title}</h3>
                  {verifiedTicket.ticketVerifiedAt && (
                    <span className="rounded-full bg-[#dcfce7] px-2.5 py-0.5 text-[11px] font-bold text-[#14532d]">
                      {dc.desk.verifiedBadge}
                    </span>
                  )}
                </div>
                <p className="text-xs text-[#54685a]">{dc.desk.verifyNote}</p>
                <div className="flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    disabled={
                      verifyBusy ||
                      verifiedTicket.status === 'cancelled' ||
                      verifiedTicket.status === 'completed'
                    }
                    data-testid="verify-ticket-btn"
                    onClick={() => handleVerifyAction('verify')}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#1d6338] px-4 py-2 text-xs font-bold text-white hover:bg-[#17512d] disabled:opacity-45 cursor-pointer"
                  >
                    <ShieldCheck className="w-4 h-4" />
                    {dc.desk.verifyBtn}
                  </button>
                  <button
                    type="button"
                    disabled={
                      verifyBusy ||
                      verifiedTicket.status === 'cancelled' ||
                      verifiedTicket.status === 'arrived' ||
                      verifiedTicket.status === 'completed'
                    }
                    data-testid="mark-arrived-btn"
                    onClick={() => handleVerifyAction('arrived')}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#1e40af] px-4 py-2 text-xs font-bold text-white hover:bg-[#1e3a8a] disabled:opacity-45 cursor-pointer"
                  >
                    <UserCheck className="w-4 h-4" />
                    {dc.desk.markArrivedBtn}
                  </button>
                </div>
              </div>

              {/* STEP 2: Physical Crop Inspection */}
              <div className="rounded-2xl border border-[#dce6de] bg-white p-4 sm:p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-bold text-[#16241b] flex items-center gap-2">
                    <Scale className="w-4 h-4 text-[#1d6338]" />
                    {dc.desk.step2Title}
                  </h3>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${inspectionTone(
                      verifiedTicket.inspectionStatus
                    )}`}
                  >
                    {localizeInspectionStatus(verifiedTicket.inspectionStatus, lang)}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
                  <div>
                    <label className="block font-semibold text-[#475d4e] mb-1">
                      {dc.desk.actualCrop}
                    </label>
                    <select
                      value={actualCropSlug}
                      onChange={(e) => setActualCropSlug(e.target.value)}
                      disabled={verifiedTicket.paymentStatus === 'paid' || verifiedTicket.status === 'cancelled'}
                      className="w-full rounded-xl border border-[#cfdcd1] bg-white px-3 py-2"
                    >
                      {crops.map((c) => (
                        <option key={c.slug} value={c.slug}>
                          {getCropLabel(c, lang)}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold text-[#475d4e] mb-1">
                      {dc.desk.measuredKg}
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="0.5"
                      data-testid="inspect-measured-kg"
                      value={measuredWeightKg}
                      onChange={(e) => setMeasuredWeightKg(e.target.value)}
                      disabled={verifiedTicket.paymentStatus === 'paid' || verifiedTicket.status === 'cancelled'}
                      className="w-full rounded-xl border border-[#cfdcd1] px-3 py-2 tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-[#475d4e] mb-1">
                      {dc.desk.acceptedKg}
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="0.5"
                      data-testid="inspect-accepted-kg"
                      value={acceptedWeightKg}
                      onChange={(e) => setAcceptedWeightKg(e.target.value)}
                      disabled={verifiedTicket.paymentStatus === 'paid' || verifiedTicket.status === 'cancelled'}
                      className="w-full rounded-xl border border-[#cfdcd1] px-3 py-2 tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-[#475d4e] mb-1">
                      {dc.desk.grade}
                    </label>
                    <input
                      type="text"
                      value={cropGrade}
                      onChange={(e) => setCropGrade(e.target.value)}
                      disabled={verifiedTicket.paymentStatus === 'paid' || verifiedTicket.status === 'cancelled'}
                      className="w-full rounded-xl border border-[#cfdcd1] px-3 py-2"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-[#475d4e] mb-1">
                      {dc.desk.moisturePct}
                    </label>
                    <input
                      type="number"
                      min="0"
                      max="100"
                      step="0.1"
                      value={moisturePercent}
                      onChange={(e) => setMoisturePercent(e.target.value)}
                      disabled={verifiedTicket.paymentStatus === 'paid' || verifiedTicket.status === 'cancelled'}
                      className="w-full rounded-xl border border-[#cfdcd1] px-3 py-2 tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-[#475d4e] mb-1">
                      {dc.desk.remarks}
                    </label>
                    <input
                      type="text"
                      value={inspectionRemarks}
                      onChange={(e) => setInspectionRemarks(e.target.value)}
                      disabled={verifiedTicket.paymentStatus === 'paid' || verifiedTicket.status === 'cancelled'}
                      className="w-full rounded-xl border border-[#cfdcd1] px-3 py-2"
                    />
                  </div>
                  <div className="sm:col-span-2 lg:col-span-3">
                    <label className="block font-semibold text-[#991b1b] mb-1">
                      {dc.desk.rejectionReason}
                    </label>
                    <input
                      type="text"
                      data-testid="inspect-rejection-reason"
                      value={rejectionReason}
                      onChange={(e) => setRejectionReason(e.target.value)}
                      disabled={verifiedTicket.paymentStatus === 'paid' || verifiedTicket.status === 'cancelled'}
                      className="w-full rounded-xl border border-[#e5c5c5] px-3 py-2"
                    />
                  </div>
                </div>

                {inspectMsg && (
                  <div
                    data-testid="inspect-message"
                    className={`rounded-xl px-3.5 py-2.5 text-xs font-semibold ${
                      inspectMsg.kind === 'ok'
                        ? 'bg-[#e6f4ea] text-[#14532d]'
                        : 'bg-[#fee2e2] text-[#991b1b]'
                    }`}
                  >
                    {inspectMsg.text}
                  </div>
                )}

                <div className="flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    disabled={
                      inspectBusy ||
                      verifiedTicket.paymentStatus === 'paid' ||
                      verifiedTicket.status === 'cancelled'
                    }
                    data-testid="inspect-accept-btn"
                    onClick={() => handleInspect('accepted')}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#1d6338] px-4 py-2 text-xs font-bold text-white hover:bg-[#17512d] disabled:opacity-45 cursor-pointer"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    {dc.desk.acceptBtn}
                  </button>
                  <button
                    type="button"
                    disabled={
                      inspectBusy ||
                      verifiedTicket.paymentStatus === 'paid' ||
                      verifiedTicket.status === 'cancelled'
                    }
                    data-testid="inspect-reject-btn"
                    onClick={() => handleInspect('rejected')}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#b91c1c] px-4 py-2 text-xs font-bold text-white hover:bg-[#991b1b] disabled:opacity-45 cursor-pointer"
                  >
                    <XCircle className="w-4 h-4" />
                    {dc.desk.rejectBtn}
                  </button>
                </div>
              </div>

              {/* STEP 3: Payment Settlement */}
              <div className="rounded-2xl border border-[#dce6de] bg-white p-4 sm:p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-bold text-[#16241b] flex items-center gap-2">
                    <ReceiptIndianRupee className="w-4 h-4 text-[#1d6338]" />
                    {dc.desk.step3Title}
                  </h3>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${paymentTone(
                      verifiedTicket.paymentStatus
                    )}`}
                  >
                    {localizePaymentStatus(verifiedTicket.paymentStatus, lang)}
                  </span>
                </div>

                {verifiedTicket.paymentStatus === 'paid' ? (
                  <div className="space-y-3">
                    <div className="rounded-xl bg-[#dbeafe] border border-[#bfdbfe] px-4 py-3 text-xs font-semibold text-[#1e40af]">
                      {dc.desk.paymentAlreadyDone}
                    </div>
                    {verifiedTicket.paymentCode && (
                      <button
                        type="button"
                        data-testid="desk-open-receipt-btn"
                        onClick={() => openReceiptByCode(verifiedTicket.paymentCode!)}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-[#1d6338] px-4 py-2 text-xs font-bold text-white hover:bg-[#17512d] cursor-pointer"
                      >
                        <ReceiptIndianRupee className="w-4 h-4" />
                        {dc.desk.openReceiptBtn} ({verifiedTicket.paymentCode})
                      </button>
                    )}
                  </div>
                ) : verifiedTicket.inspectionStatus !== 'accepted' ? (
                  <div className="rounded-xl bg-[#fef3c7] border border-[#f5d06c] px-4 py-3 text-xs font-semibold text-[#92400e] flex items-center gap-2">
                    <Lock className="w-4 h-4 shrink-0" />
                    {dc.desk.paymentLocked}
                  </div>
                ) : (
                  <form onSubmit={handleRecordPayment} className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
                      <div>
                        <label className="block font-semibold text-[#475d4e] mb-1">
                          {dc.desk.ratePerKg}
                        </label>
                        <input
                          type="number"
                          min="0.01"
                          step="0.01"
                          data-testid="pay-rate-input"
                          value={approvedPricePerKg}
                          onChange={(e) => setApprovedPricePerKg(e.target.value)}
                          className="w-full rounded-xl border border-[#cfdcd1] px-3 py-2 tabular-nums"
                        />
                      </div>
                      <div className="rounded-xl bg-[#f4faf5] border border-[#cfe0d2] p-2.5 flex flex-col justify-center">
                        <p className="text-[11px] font-semibold text-[#4a6652]">{dc.desk.autoTotal}</p>
                        <p className="text-lg font-extrabold text-[#0f3d21] tabular-nums">
                          {fmtInr(calculatedTotal)}
                        </p>
                      </div>
                      <div>
                        <label className="block font-semibold text-[#475d4e] mb-1">
                          {dc.desk.method}
                        </label>
                        <select
                          value={paymentMethod}
                          data-testid="pay-method-select"
                          onChange={(e) =>
                            setPaymentMethod(
                              e.target.value as 'cash' | 'upi' | 'bank_transfer' | 'other'
                            )
                          }
                          className="w-full rounded-xl border border-[#cfdcd1] bg-white px-3 py-2"
                        >
                          <option value="cash">{dc.desk.cash}</option>
                          <option value="upi">{dc.desk.upi}</option>
                          <option value="bank_transfer">{dc.desk.bank_transfer}</option>
                          <option value="other">{dc.desk.other}</option>
                        </select>
                      </div>
                      <div>
                        <label className="block font-semibold text-[#475d4e] mb-1">
                          {dc.desk.txRef}
                        </label>
                        <input
                          type="text"
                          data-testid="pay-tx-ref"
                          placeholder={dc.desk.txRefPlaceholder}
                          value={transactionRef}
                          onChange={(e) => setTransactionRef(e.target.value)}
                          className="w-full rounded-xl border border-[#cfdcd1] px-3 py-2"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-[#475d4e] mb-1">
                          {dc.desk.payDate}
                        </label>
                        <input
                          type="date"
                          value={paymentDate}
                          onChange={(e) => setPaymentDate(e.target.value)}
                          className="w-full rounded-xl border border-[#cfdcd1] px-3 py-2 tabular-nums"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-[#475d4e] mb-1">
                          {dc.desk.payNotes}
                        </label>
                        <input
                          type="text"
                          value={payNotes}
                          onChange={(e) => setPayNotes(e.target.value)}
                          className="w-full rounded-xl border border-[#cfdcd1] px-3 py-2"
                        />
                      </div>
                    </div>

                    <label className="flex items-start gap-2 text-xs font-semibold text-[#2a4433] cursor-pointer">
                      <input
                        type="checkbox"
                        data-testid="pay-confirm-checkbox"
                        checked={payConfirmed}
                        onChange={(e) => setPayConfirmed(e.target.checked)}
                        className="mt-0.5"
                      />
                      <span>{dc.desk.confirmCheckbox}</span>
                    </label>

                    <p className="text-[11px] text-[#5c7263]">{mc.payments.demoNote}</p>

                    {payMsg && (
                      <div
                        data-testid="pay-message"
                        className={`rounded-xl px-3.5 py-2.5 text-xs font-semibold ${
                          payMsg.kind === 'ok'
                            ? 'bg-[#e6f4ea] text-[#14532d]'
                            : 'bg-[#fee2e2] text-[#991b1b]'
                        }`}
                      >
                        {payMsg.text}
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={payBusy || !payConfirmed}
                      data-testid="record-payment-btn"
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#1d6338] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#17512d] disabled:opacity-45 cursor-pointer"
                    >
                      <ReceiptIndianRupee className="w-4 h-4" />
                      {dc.desk.recordPaymentBtn}
                    </button>
                  </form>
                )}
              </div>
            </div>
          )}
        </section>
      )}

      {/* TAB 5: BOOKINGS QUEUE */}
      {activeTab === 'bookings' && (
        <section className="space-y-3">
          <h2 className="text-lg font-bold text-[#16241b]">{dc.bookingsTab.title}</h2>
          <div className="rounded-2xl border border-[#dce6de] bg-white overflow-x-auto">
            {bookings.length === 0 ? (
              <p className="p-6 text-sm text-[#566c5d]">{dc.bookingsTab.empty}</p>
            ) : (
              <table className="w-full text-sm text-left">
                <thead className="bg-[#f4f8f4] text-xs font-semibold text-[#3f5445] border-b border-[#e1eae2]">
                  <tr>
                    <th className="px-4 py-3">{dc.bookingsTab.colTicket}</th>
                    <th className="px-4 py-3">{dc.bookingsTab.colFarmer}</th>
                    <th className="px-4 py-3">{dc.bookingsTab.colCropQty}</th>
                    <th className="px-4 py-3">{dc.bookingsTab.colSlot}</th>
                    <th className="px-4 py-3">{dc.bookingsTab.colInspection}</th>
                    <th className="px-4 py-3">{dc.bookingsTab.colPayment}</th>
                    <th className="px-4 py-3 text-right">{dc.bookingsTab.colAction}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#edf2ee]">
                  {bookings.map((b) => {
                    const dateLabel = b.slotDate ? formatSlotDate(b.slotDate, lang).fullLabel : '';
                    const timeLabel = b.timeWindow ? formatTimeWindow(b.timeWindow, lang) : '';
                    return (
                      <tr key={b.id}>
                        <td className="px-4 py-3 font-bold text-[#0f3d21] tabular-nums">
                          {b.bookingCode}
                        </td>
                        <td className="px-4 py-3">
                          {localizeUserName(b.farmerName || '', lang)}
                        </td>
                        <td className="px-4 py-3 tabular-nums">
                          {cropLabelForSlug(b.cropSlug)} · {fmtKg(b.quantityKg ?? b.quantityQtl * 100)}{' '}
                          {kgUnit}
                        </td>
                        <td className="px-4 py-3 text-xs tabular-nums">
                          {dateLabel} · {timeLabel}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${inspectionTone(
                              b.inspectionStatus
                            )}`}
                          >
                            {localizeInspectionStatus(b.inspectionStatus, lang)}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${paymentTone(
                              b.paymentStatus
                            )}`}
                          >
                            {localizePaymentStatus(b.paymentStatus, lang)}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => handleLookup(b.bookingCode, true)}
                            className="rounded-lg border border-[#1d6338]/40 bg-[#f4faf5] px-3 py-1.5 text-xs font-bold text-[#1d6338] hover:bg-[#e5f2e7] cursor-pointer"
                          >
                            {dc.bookingsTab.openDesk}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </section>
      )}

      {/* TAB 6: REPORTS & HISTORY */}
      {activeTab === 'reports' && (
        <section className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-[#16241b]">{dc.reportsTab.title}</h2>
              <p className="text-xs text-[#54685a] mt-0.5">{dc.reportsTab.subtitle}</p>
            </div>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#1d6338] bg-white px-4 py-2 text-xs font-bold text-[#1d6338] hover:bg-[#eef6f0] cursor-pointer print:hidden"
            >
              <Printer className="w-4 h-4" />
              {dc.reportsTab.printReport}
            </button>
          </div>

          <div className="rounded-2xl border border-[#dce6de] bg-white p-5 space-y-3 overflow-x-auto">
            <h3 className="text-base font-bold text-[#16241b]">{dc.reportsTab.cropSummary}</h3>
            <table className="w-full text-sm text-left">
              <thead className="bg-[#f4f8f4] text-xs font-semibold text-[#3f5445] border-b border-[#e1eae2]">
                <tr>
                  <th className="px-4 py-2.5">{mc.capacity.cropLabel}</th>
                  <th className="px-4 py-2.5 text-right">{mc.capacity.alreadyReceived}</th>
                  <th className="px-4 py-2.5 text-right">{mc.capacity.alreadyBooked}</th>
                  <th className="px-4 py-2.5 text-right">{mc.capacity.expectedTarget}</th>
                  <th className="px-4 py-2.5 text-right">{mc.capacity.maxDaily}</th>
                  <th className="px-4 py-2.5 text-right">{mc.capacity.remainingTotal}</th>
                  <th className="px-4 py-2.5">{t.bookings.status}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#edf2ee]">
                {capacities.map((c) => (
                  <tr key={c.cropSlug}>
                    <td className="px-4 py-2.5 font-semibold">{cropLabelForSlug(c.cropSlug)}</td>
                    <td className="px-4 py-2.5 text-right tabular-nums">
                      {fmtKg(c.actualReceivedKg)} {kgUnit}
                    </td>
                    <td className="px-4 py-2.5 text-right tabular-nums">
                      {fmtKg(c.alreadyBookedKg)} {kgUnit}
                    </td>
                    <td className="px-4 py-2.5 text-right tabular-nums">
                      {fmtKg(c.expectedDailyTargetKg)} {kgUnit}
                    </td>
                    <td className="px-4 py-2.5 text-right tabular-nums">
                      {fmtKg(c.maxDailyCapacityKg)} {kgUnit}
                    </td>
                    <td className="px-4 py-2.5 text-right tabular-nums font-bold text-[#1d6338]">
                      {fmtKg(c.remainingTotalCapacityKg)} {kgUnit}
                    </td>
                    <td className="px-4 py-2.5">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${statusTone(
                          c.dailyOperationalStatus
                        )}`}
                      >
                        {localizeCapacityStatus(c.dailyOperationalStatus || 'available', lang)}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="rounded-2xl border border-[#dce6de] bg-white p-5 space-y-3 overflow-x-auto">
            <h3 className="text-base font-bold text-[#16241b]">{dc.reportsTab.paymentHistory}</h3>
            {centrePayments.length === 0 ? (
              <p className="text-sm text-[#566c5d]">{dc.reportsTab.noPayments}</p>
            ) : (
              <table className="w-full text-sm text-left">
                <thead className="bg-[#f4f8f4] text-xs font-semibold text-[#3f5445] border-b border-[#e1eae2]">
                  <tr>
                    <th className="px-4 py-2.5">{mc.payments.paymentId}</th>
                    <th className="px-4 py-2.5">{mc.payments.bookingId}</th>
                    <th className="px-4 py-2.5">{mc.payments.farmerName}</th>
                    <th className="px-4 py-2.5">{mc.payments.cropName}</th>
                    <th className="px-4 py-2.5 text-right">{mc.payments.acceptedQty}</th>
                    <th className="px-4 py-2.5 text-right">{mc.payments.totalAmount}</th>
                    <th className="px-4 py-2.5">{mc.payments.method}</th>
                    <th className="px-4 py-2.5 text-right print:hidden">{dc.bookingsTab.colAction}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#edf2ee]">
                  {centrePayments.map((p) => (
                    <tr key={p.id}>
                      <td className="px-4 py-2.5 font-bold text-[#0f3d21] tabular-nums">
                        {p.paymentCode}
                      </td>
                      <td className="px-4 py-2.5 tabular-nums">{p.bookingCode}</td>
                      <td className="px-4 py-2.5">{localizeUserName(p.farmerName, lang)}</td>
                      <td className="px-4 py-2.5">{localizeCropField(p, lang)}</td>
                      <td className="px-4 py-2.5 text-right tabular-nums">
                        {fmtKg(p.acceptedWeightKg)} {kgUnit}
                      </td>
                      <td className="px-4 py-2.5 text-right font-bold tabular-nums text-[#14532d]">
                        {fmtInr(p.totalAmount)}
                      </td>
                      <td className="px-4 py-2.5">{localizePaymentMethod(p.paymentMethod, lang)}</td>
                      <td className="px-4 py-2.5 text-right print:hidden">
                        <button
                          type="button"
                          onClick={() => setActiveReceipt(p)}
                          className="rounded-lg border border-[#1d6338]/40 bg-[#f4faf5] px-2.5 py-1 text-xs font-bold text-[#1d6338] hover:bg-[#e5f2e7] cursor-pointer"
                        >
                          {mc.payments.viewReceipt}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </section>
      )}

      {activeReceipt && (
        <PaymentReceiptModal
          receipt={activeReceipt}
          lang={lang}
          onClose={() => setActiveReceipt(null)}
        />
      )}
    </div>
  );
}
