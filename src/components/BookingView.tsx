import { useEffect, useMemo, useState } from 'react';
import {
  CalendarCheck2,
  XCircle,
  RefreshCw,
  CheckCircle2,
  Clock,
  Scale,
  AlertTriangle,
  Ticket,
  ReceiptIndianRupee,
} from 'lucide-react';
import type {
  AppLang,
  BookingItem,
  BookingTicket,
  CentreItem,
  CropItem,
  SlotItem,
  UserProfile,
} from '../types';
import { UPGRADE_COPY } from '../i18n/upgradeCopy';
import { getMasterCopy } from '../i18n/masterCopy';
import { getCropLabel, type Translations } from '../i18n/translations';
import {
  formatSlotDate,
  formatTimeWindow,
  getCentreName,
  localizeCapacityStatus,
  localizeInspectionStatus,
  localizePaymentStatus,
  localizePlace,
  localizeStatus,
  localizeUnit,
} from '../i18n/localize';
import {
  convertWeight,
  groupSlotsByDate,
  type WeightUnit,
} from '../utils/agro';

interface BookingViewProps {
  lang: AppLang;
  t: Translations;
  user: UserProfile | null;
  centres: CentreItem[];
  crops: CropItem[];
  bookings: BookingItem[];
  initialCentreId: number | null;
  initialCropSlug: string;
  getToken: () => Promise<string | null>;
  onRefreshBookings: () => Promise<void>;
  onSignIn: () => void;
  onOpenTicket: (ticket: BookingTicket) => void;
  onOpenTicketByCode: (bookingCode: string) => void;
  onOpenReceiptByCode?: (paymentCode: string) => void;
}

export function BookingView({
  lang,
  t,
  user,
  centres,
  crops,
  bookings,
  initialCentreId,
  initialCropSlug,
  getToken,
  onRefreshBookings,
  onSignIn,
  onOpenTicket,
  onOpenTicketByCode,
  onOpenReceiptByCode,
}: BookingViewProps) {
  const tc = UPGRADE_COPY[lang].ticket;
  const sc = UPGRADE_COPY[lang].sms;
  const mc = getMasterCopy(lang);
  const [centreId, setCentreId] = useState<number>(initialCentreId || centres[0]?.id || 1);
  const [cropSlug, setCropSlug] = useState<string>(initialCropSlug || '');
  const [slots, setSlots] = useState<SlotItem[]>([]);
  const [selectedDate, setSelectedDate] = useState<string>('');
  const [slotId, setSlotId] = useState<number | null>(null);
  const [quantity, setQuantity] = useState('5');
  const [unit, setUnit] = useState<WeightUnit>('quintal');
  const [optInEarlier, setOptInEarlier] = useState(true);
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [rescheduleBookingId, setRescheduleBookingId] = useState<number | null>(null);
  const [rescheduleSlots, setRescheduleSlots] = useState<SlotItem[]>([]);

  const selectedCentre = useMemo(
    () => centres.find((c) => c.id === centreId) || centres[0],
    [centres, centreId]
  );

  const cropMap = useMemo(() => new Map(crops.map((c) => [c.slug, c])), [crops]);

  useEffect(() => {
    if (initialCentreId) setCentreId(initialCentreId);
  }, [initialCentreId]);

  useEffect(() => {
    if (!selectedCentre) return;
    const accepted = selectedCentre.acceptedCrops.map((a) => a.cropSlug);
    if (initialCropSlug && accepted.includes(initialCropSlug)) {
      setCropSlug(initialCropSlug);
    } else if (!accepted.includes(cropSlug)) {
      setCropSlug(accepted[0] || '');
    }
  }, [selectedCentre, initialCropSlug]);

  const groupedDates = useMemo(() => groupSlotsByDate(slots), [slots]);

  const activeDaySlots = useMemo(
    () => groupedDates.find((g) => g.date === selectedDate)?.slots || [],
    [groupedDates, selectedDate]
  );

  useEffect(() => {
    if (!selectedCentre) return;
    getToken().then((token) =>
      fetch(`/api/centres/${selectedCentre.id}/slots`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      })
        .then((r) => r.json())
        .then((d) => {
          const list: SlotItem[] = d.slots || [];
          setSlots(list);
          const grouped = groupSlotsByDate(list);
          const firstDayWithOpen =
            grouped.find((g) =>
              g.slots.some(
                (s) =>
                  s.status === 'open' &&
                  !s.expired &&
                  s.effectiveStatus !== 'full' &&
                  s.effectiveStatus !== 'closed' &&
                  s.capacityQtl > s.bookedQtl
              )
            ) || grouped[0];
          if (firstDayWithOpen) {
            setSelectedDate(firstDayWithOpen.date);
            const firstOpen = firstDayWithOpen.slots.find(
              (s) =>
                s.status === 'open' &&
                !s.expired &&
                s.effectiveStatus !== 'full' &&
                s.effectiveStatus !== 'closed' &&
                s.capacityQtl > s.bookedQtl
            );
            setSlotId(firstOpen?.id ?? null);
          } else {
            setSelectedDate('');
            setSlotId(null);
          }
        })
        .catch(() => {
          setSlots([]);
          setSelectedDate('');
          setSlotId(null);
        })
    );
  }, [selectedCentre?.id]);

  // Keep selected slot valid when user changes date
  const handleSelectDate = (date: string) => {
    setSelectedDate(date);
    setReviewOpen(false);
    const dayGroup = groupedDates.find((g) => g.date === date);
    const firstOpen = dayGroup?.slots.find(
      (s) =>
        s.status === 'open' &&
        !s.expired &&
        s.effectiveStatus !== 'full' &&
        s.effectiveStatus !== 'closed' &&
        s.capacityQtl > s.bookedQtl
    );
    setSlotId(firstOpen?.id ?? null);
  };

  const convertedQtl = useMemo(() => {
    const num = Number(quantity);
    return Number.isFinite(num) && num > 0 ? convertWeight(num, unit, 'quintal') : 0;
  }, [quantity, unit]);

  const convertedKg = useMemo(() => {
    const num = Number(quantity);
    return Number.isFinite(num) && num > 0 ? Math.round(convertWeight(num, unit, 'kg') * 100) / 100 : 0;
  }, [quantity, unit]);

  const activeCropCapacity = useMemo(() => {
    if (!selectedCentre) return null;
    return selectedCentre.acceptedCrops.find((a) => a.cropSlug === cropSlug) || null;
  }, [selectedCentre, cropSlug]);

  const selectedSlot = useMemo(
    () => activeDaySlots.find((s) => s.id === slotId) || null,
    [activeDaySlots, slotId]
  );

  const selectedSlotFree = selectedSlot
    ? Math.max(0, Math.round((selectedSlot.capacityQtl - selectedSlot.bookedQtl) * 10) / 10)
    : 0;

  const capacityStatusStyle = (status?: string) => {
    if (status === 'procurement_closed' || status === 'capacity_reached') {
      return 'bg-[#fee2e2] text-[#991b1b] border-[#fca5a5]';
    }
    if (status === 'almost_full' || status === 'limited_availability') {
      return 'bg-[#fef3c7] text-[#92400e] border-[#fcd34d]';
    }
    return 'bg-[#dcfce7] text-[#166534] border-[#86efac]';
  };

  const validateBeforeReview = () => {
    if (!slotId || !cropSlug || !selectedCentre) {
      setFeedback({ kind: 'err', text: t.bookings.selectSlotPrompt });
      return false;
    }
    if (convertedQtl <= 0) {
      setFeedback({ kind: 'err', text: t.advice.invalidQty });
      return false;
    }
    if (selectedSlot?.expired) {
      setFeedback({ kind: 'err', text: mc.capacity.expiredSlot });
      return false;
    }
    if (activeCropCapacity?.dailyOperationalStatus === 'procurement_closed') {
      setFeedback({ kind: 'err', text: mc.capacity.procurement_closed });
      return false;
    }
    if (
      activeCropCapacity?.remainingBookableKg !== undefined &&
      convertedKg > activeCropCapacity.remainingBookableKg
    ) {
      setFeedback({
        kind: 'err',
        text: `${mc.capacity.remainingBookable}: ${activeCropCapacity.remainingBookableKg} ${mc.capacity.kgUnit}`,
      });
      return false;
    }
    if (convertedQtl > selectedSlotFree) {
      setFeedback({
        kind: 'err',
        text: t.bookings.cannotExceedSlot
          .replace('{need}', convertedQtl.toFixed(2))
          .replace('{left}', selectedSlotFree.toFixed(1)),
      });
      return false;
    }
    return true;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      onSignIn();
      return;
    }
    if (!validateBeforeReview()) return;
    if (!reviewOpen) {
      setFeedback(null);
      setReviewOpen(true);
      return;
    }
    setSubmitting(true);
    setFeedback(null);
    try {
      const token = await getToken();
      const res = await fetch('/api/bookings', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          centreId: selectedCentre!.id,
          slotId,
          cropSlug,
          quantityInput: Number(quantity),
          unitInput: unit,
          optInEarlier,
          notes,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || t.bookings.selectSlotPrompt);
      setFeedback({
        kind: 'ok',
        text: `${t.bookings.bookingConfirmedPrefix} ${data.booking.bookingCode} · ${data.smsNotice || sc.sentAlertBanner}`,
      });
      setNotes('');
      setReviewOpen(false);
      if (data.ticket) {
        onOpenTicket(data.ticket);
      }
      await onRefreshBookings();
      const refreshed = await fetch(`/api/centres/${selectedCentre!.id}/slots`, {
        headers: { Authorization: `Bearer ${token}` },
      }).then((r) => r.json());
      setSlots(refreshed.slots || []);
    } catch (err: unknown) {
      setFeedback({ kind: 'err', text: err instanceof Error ? err.message : t.bookings.selectSlotPrompt });
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancel = async (id: number) => {
    const token = await getToken();
    const res = await fetch(`/api/bookings/${id}/cancel`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      setFeedback({ kind: 'ok', text: t.bookings.bookingCancelledMsg });
      await onRefreshBookings();
    }
  };

  const openReschedule = async (b: BookingItem) => {
    setRescheduleBookingId(b.id);
    const token = await getToken();
    const data = await fetch(`/api/centres/${b.centreId}/slots`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    }).then((r) => r.json());
    const openSlots = ((data.slots || []) as SlotItem[]).filter(
      (s) => s.status === 'open' && s.id !== b.slotId && s.capacityQtl > s.bookedQtl
    );
    const grouped = groupSlotsByDate<SlotItem>(openSlots);
    setRescheduleSlots(grouped.flatMap((g) => g.slots).slice(0, 8));
  };

  const confirmReschedule = async (bookingId: number, newSlotId: number) => {
    const token = await getToken();
    const res = await fetch(`/api/bookings/${bookingId}/reschedule`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ newSlotId }),
    });
    const data = await res.json();
    if (res.ok) {
      setRescheduleBookingId(null);
      setFeedback({ kind: 'ok', text: t.bookings.bookingRescheduledMsg });
      await onRefreshBookings();
    } else {
      setFeedback({ kind: 'err', text: data.error || t.bookings.selectSlotPrompt });
    }
  };

  const respondOffer = async (bookingId: number, accept: boolean) => {
    const token = await getToken();
    const res = await fetch(`/api/bookings/${bookingId}/respond-offer`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ accept }),
    });
    if (res.ok) {
      setFeedback({
        kind: 'ok',
        text: accept ? t.bookings.earlierAcceptedMsg : t.bookings.earlierDeclinedMsg,
      });
      await onRefreshBookings();
    }
  };

  const selectedCropObj = cropMap.get(cropSlug);
  const selectedCropLabel = selectedCropObj ? getCropLabel(selectedCropObj, lang) : cropSlug;
  const qtlUnit = localizeUnit('qtl', lang);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#16241b]">{t.bookings.title}</h1>
        <p className="text-sm text-[#54685a] mt-1">{t.bookings.subtitle}</p>
      </div>

      {feedback && (
        <div
          className={`rounded-xl px-4 py-3 text-sm font-medium ${
            feedback.kind === 'ok'
              ? 'bg-[#e6f4ea] text-[#14532d]'
              : 'bg-[#fee2e2] text-[#991b1b]'
          }`}
        >
          {feedback.text}
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-[#dce6de] bg-white p-5 sm:p-6 space-y-6"
      >
        <h2 className="text-base font-bold text-[#16241b] flex items-center gap-2">
          <CalendarCheck2 className="w-5 h-5 text-[#1d6338]" />
          {t.bookings.newBooking}
        </h2>

        {/* Steps 1 & 2: Centre + Crop */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-[#2d4534] mb-1.5">
              {t.bookings.selectCentre}
            </label>
            <select
              value={centreId}
              onChange={(e) => setCentreId(Number(e.target.value))}
              className="w-full rounded-xl border border-[#cfdcd1] bg-white px-3.5 py-2.5 text-sm font-medium"
            >
              {centres.map((c) => (
                <option key={c.id} value={c.id}>
                  {getCentreName(c, lang)} ({localizePlace(c.district, lang)})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold text-[#2d4534] mb-1.5">
              {t.bookings.selectCrop}
            </label>
            <select
              value={cropSlug}
              onChange={(e) => setCropSlug(e.target.value)}
              className="w-full rounded-xl border border-[#cfdcd1] bg-white px-3.5 py-2.5 text-sm font-medium"
            >
              {(selectedCentre?.acceptedCrops || []).map((ac) => {
                const c = cropMap.get(ac.cropSlug);
                return (
                  <option key={ac.cropSlug} value={ac.cropSlug}>
                    {c ? getCropLabel(c, lang) : ac.cropSlug}
                  </option>
                );
              })}
            </select>
          </div>
        </div>

        {/* Real DB Crop-wise Daily Intake Capacity Card */}
        {activeCropCapacity && selectedCentre && (
          <div
            data-testid="crop-capacity-card"
            className="rounded-2xl border border-[#cfe0d2] bg-[#f3f8f4] p-4 sm:p-5 space-y-4"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Scale className="w-5 h-5 text-[#1d6338]" />
                <div>
                  <h3 className="text-sm font-bold text-[#16241b]">
                    {mc.capacity.title} — {selectedCropLabel}
                  </h3>
                  <p className="text-[11px] text-[#54685a]">{mc.capacity.subtitle}</p>
                </div>
              </div>
              <span
                className={`inline-flex w-fit rounded-full border px-3 py-1 text-xs font-bold ${capacityStatusStyle(
                  activeCropCapacity.dailyOperationalStatus
                )}`}
              >
                {localizeCapacityStatus(activeCropCapacity.dailyOperationalStatus || 'available', lang)}
              </span>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-2.5">
              <CapMetric label={mc.capacity.maxDaily} value={`${(activeCropCapacity.maxDailyCapacityKg || 0).toLocaleString('en-IN')} ${mc.capacity.kgUnit}`} />
              <CapMetric label={mc.capacity.expectedTarget} value={`${(activeCropCapacity.expectedDailyTargetKg || 0).toLocaleString('en-IN')} ${mc.capacity.kgUnit}`} />
              <CapMetric label={mc.capacity.alreadyReceived} value={`${(activeCropCapacity.actualReceivedKg || 0).toLocaleString('en-IN')} ${mc.capacity.kgUnit}`} accent="text-[#166534]" />
              <CapMetric label={mc.capacity.alreadyBooked} value={`${(activeCropCapacity.alreadyBookedKg || 0).toLocaleString('en-IN')} ${mc.capacity.kgUnit}`} accent="text-[#92400e]" />
              <CapMetric label={mc.capacity.remainingTarget} value={`${(activeCropCapacity.remainingTargetKg ?? 0).toLocaleString('en-IN')} ${mc.capacity.kgUnit}`} />
              <CapMetric label={mc.capacity.remainingTotal} value={`${(activeCropCapacity.remainingTotalCapacityKg ?? 0).toLocaleString('en-IN')} ${mc.capacity.kgUnit}`} highlight />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
              <div className="space-y-1">
                <div className="flex justify-between text-[11px] text-[#476050] tabular-nums">
                  <span>{mc.capacity.expectedTarget}</span>
                  <span className="font-bold text-[#1d6338]">{activeCropCapacity.targetProgressPercent ?? 0}%</span>
                </div>
                <div className="h-2 w-full rounded-full bg-[#dce8de] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#1d6338] transition-all"
                    style={{ width: `${Math.min(100, activeCropCapacity.targetProgressPercent ?? 0)}%` }}
                  />
                </div>
              </div>
              <div className="space-y-1">
                <div className="flex justify-between text-[11px] text-[#476050] tabular-nums">
                  <span>{mc.capacity.maxDaily}</span>
                  <span className="font-bold text-[#16241b]">{activeCropCapacity.utilizationPercent ?? 0}%</span>
                </div>
                <div className="h-2 w-full rounded-full bg-[#dce8de] overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${
                      (activeCropCapacity.utilizationPercent ?? 0) >= 85
                        ? 'bg-[#b91c1c]'
                        : (activeCropCapacity.utilizationPercent ?? 0) >= 70
                          ? 'bg-[#d97706]'
                          : 'bg-[#1d6338]'
                    }`}
                    style={{ width: `${Math.min(100, activeCropCapacity.utilizationPercent ?? 0)}%` }}
                  />
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs text-[#314738] border-t border-[#dce8de] pt-2.5 tabular-nums">
              <span className="flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 text-[#1d6338]" />
                {mc.capacity.openingTime}: <strong>{activeCropCapacity.openingTime || '09:00'}</strong> –{' '}
                <strong>{activeCropCapacity.closingTime || '17:00'}</strong>
              </span>
              <span>
                {mc.capacity.lastSlot}:{' '}
                <strong>
                  {activeCropCapacity.lastAvailableSlot
                    ? formatTimeWindow(activeCropCapacity.lastAvailableSlot, lang)
                    : mc.capacity.noSlotsLeft}
                </strong>
              </span>
              <span>
                {mc.capacity.minPerFarmer}: <strong>{activeCropCapacity.minQtyKg} {mc.capacity.kgUnit}</strong>
              </span>
              <span>
                {mc.capacity.maxPerFarmer}: <strong>{(activeCropCapacity.maxFarmerQtyKg || 10000).toLocaleString('en-IN')} {mc.capacity.kgUnit}</strong>
              </span>
              <span className="text-[#1d6338] font-bold">
                {mc.capacity.remainingBookable}: {(activeCropCapacity.remainingBookableKg ?? 0).toLocaleString('en-IN')} {mc.capacity.kgUnit}
              </span>
            </div>
          </div>
        )}

        {/* Quantity Input */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
          <div>
            <label className="block text-xs font-bold text-[#2d4534] mb-1.5">
              {t.bookings.quantity}
            </label>
            <input
              type="number"
              min="0.1"
              step="any"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              className="w-full rounded-xl border border-[#cfdcd1] px-3.5 py-2.5 text-sm tabular-nums font-medium"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-[#2d4534] mb-1.5">
              {t.bookings.unit}
            </label>
            <select
              value={unit}
              onChange={(e) => setUnit(e.target.value as WeightUnit)}
              className="w-full rounded-xl border border-[#cfdcd1] bg-white px-3.5 py-2.5 text-sm"
            >
              <option value="gram">{t.prices.grams}</option>
              <option value="kg">{t.prices.kg}</option>
              <option value="quintal">{t.prices.quintals}</option>
              <option value="tonne">{t.prices.tonnes}</option>
            </select>
          </div>
          <div className="rounded-xl bg-[#f4f8f4] border border-[#e0ebe2] px-4 py-2.5 text-xs text-[#2d4534] tabular-nums">
            {t.bookings.normalizedLoad}:{' '}
            <strong className="text-[#16241b]">
              {convertedQtl.toFixed(2)} {qtlUnit}
            </strong>{' '}
            ({(convertedQtl * 100).toFixed(0)} {localizeUnit('kg', lang)})
          </div>
        </div>

        {/* Step 3: Clean Chronological Date Picker Row */}
        <div className="space-y-2.5">
          <label className="block text-xs font-bold text-[#2d4534]">
            {t.bookings.chooseDate}
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
            {groupedDates.map((group) => {
              const { shortDay, fullLabel } = formatSlotDate(group.date, lang);
              const totalFree = Math.round(
                group.slots.reduce(
                  (sum, s) => sum + Math.max(0, s.capacityQtl - s.bookedQtl),
                  0
                )
              );
              const active = selectedDate === group.date;
              return (
                <button
                  key={group.date}
                  type="button"
                  onClick={() => handleSelectDate(group.date)}
                  className={`rounded-xl border p-3 text-center transition cursor-pointer ${
                    active
                      ? 'border-[#1d6338] bg-[#1d6338] text-white shadow-xs'
                      : 'border-[#d6e2d8] bg-white text-[#16241b] hover:border-[#1d6338]'
                  }`}
                >
                  <p className={`text-xs font-semibold ${active ? 'text-[#ddf1e2]' : 'text-[#5b7061]'}`}>
                    {shortDay}
                  </p>
                  <p className="text-sm font-bold mt-0.5 tabular-nums">{fullLabel}</p>
                  <p className={`text-[11px] mt-1 tabular-nums ${active ? 'text-white' : 'text-[#1d6338]'}`}>
                    {t.bookings.slotsFreeCount.replace('{qtl}', String(totalFree))}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Step 4: Properly Ordered Time Windows for Selected Date */}
        <div className="space-y-2.5">
          <label className="block text-xs font-bold text-[#2d4534]">
            {t.bookings.chooseTime}
          </label>
          {activeDaySlots.length === 0 ? (
            <p className="text-sm text-[#596e5f]">{t.bookings.noOpenSlotsDay}</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {activeDaySlots.map((s) => {
                const rem = Math.max(0, Math.round((s.capacityQtl - s.bookedQtl) * 10) / 10);
                const pct =
                  s.capacityQtl > 0
                    ? Math.min(100, Math.round((s.bookedQtl / s.capacityQtl) * 100))
                    : 0;
                const tooSmall = convertedQtl > 0 && rem < convertedQtl;
                const isExpired = Boolean(s.expired || s.effectiveStatus === 'expired');
                const isClosed = s.effectiveStatus === 'closed';
                const isFull = s.status !== 'open' || s.effectiveStatus === 'full' || rem <= 0;
                const disabled = isFull || isExpired || isClosed;
                const active = slotId === s.id;
                const badgeText = isExpired
                  ? mc.capacity.expiredSlot
                  : isClosed
                    ? mc.capacity.holidayClosed
                    : isFull
                      ? mc.capacity.fullSlot
                      : pct >= 75
                        ? t.bookings.almostFull
                        : pct >= 45
                          ? t.bookings.fillingFast
                          : t.bookings.openLabel;

                return (
                  <button
                    key={s.id}
                    type="button"
                    disabled={disabled}
                    onClick={() => {
                      setSlotId(s.id);
                      setReviewOpen(false);
                    }}
                    className={`text-left rounded-2xl border p-4 transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                      active
                        ? 'border-2 border-[#1d6338] bg-[#eef7f0]'
                        : tooSmall
                          ? 'border-[#e5cf9c] bg-[#fffaf0]'
                          : 'border-[#d6e2d8] bg-white hover:border-[#1d6338]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-sm font-bold text-[#16241b]">
                        {formatTimeWindow(s.timeWindow, lang)}
                      </span>
                      <span
                        className={`text-[11px] font-bold shrink-0 ${
                          isFull || isClosed
                            ? 'text-[#b91c1c]'
                            : isExpired
                              ? 'text-[#64748b]'
                              : pct >= 75
                                ? 'text-[#b45309]'
                                : 'text-[#165b33]'
                        }`}
                      >
                        {badgeText}
                      </span>
                    </div>

                    <div className="h-2 w-full rounded-full bg-[#e4eee6] mt-3 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          pct >= 75 ? 'bg-[#d97706]' : 'bg-[#1d6338]'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>

                    <div className="flex items-center justify-between text-xs mt-2 tabular-nums">
                      <span className="text-[#4f6456]">
                        {Math.round(s.bookedQtl)} / {Math.round(s.capacityQtl)} {qtlUnit}
                      </span>
                      <span className="font-bold text-[#165b33]">
                        {rem} {qtlUnit} {t.bookings.freeLabel}
                      </span>
                    </div>
                    {typeof s.farmersRemaining === 'number' && !disabled && (
                      <p className="mt-1 text-[11px] text-[#54685a] tabular-nums">
                        {mc.capacity.farmersLeft.replace('{n}', String(s.farmersRemaining))}
                      </p>
                    )}

                    {tooSmall && !disabled && (
                      <p className="mt-2 flex items-center gap-1 text-[11px] text-[#92400e]">
                        <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                        {t.bookings.slotCapacityShort.replace('{qty}', convertedQtl.toFixed(1))}
                      </p>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <label className="flex items-start gap-2.5 text-xs text-[#314738] cursor-pointer">
          <input
            type="checkbox"
            checked={optInEarlier}
            onChange={(e) => setOptInEarlier(e.target.checked)}
            className="mt-0.5 rounded border-[#b8cabd] text-[#1d6338]"
          />
          <span>{t.bookings.optInEarlier}</span>
        </label>

        <input
          type="text"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder={t.bookings.notes}
          className="w-full rounded-xl border border-[#cfdcd1] px-3.5 py-2.5 text-sm"
        />

        {reviewOpen && selectedCentre && selectedSlot && (
          <div
            data-testid="booking-summary-box"
            className="rounded-2xl border-2 border-[#1d6338] bg-[#eef7f0] p-4 space-y-3"
          >
            <h3 className="text-sm font-extrabold text-[#0f3d21]">{mc.capacity.summaryTitle}</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 text-xs">
              <div><span className="text-[#476050]">{mc.capacity.centreLabel}: </span><strong>{getCentreName(selectedCentre, lang)}</strong></div>
              <div><span className="text-[#476050]">{mc.capacity.cropLabel}: </span><strong>{selectedCropLabel}</strong></div>
              <div><span className="text-[#476050]">{mc.capacity.dateLabel}: </span><strong>{selectedDate}</strong></div>
              <div><span className="text-[#476050]">{mc.capacity.timeSlotLabel}: </span><strong>{formatTimeWindow(selectedSlot.timeWindow, lang)}</strong></div>
              <div><span className="text-[#476050]">{mc.capacity.quantityLabel}: </span><strong>{convertedKg.toLocaleString('en-IN')} {mc.capacity.kgUnit} ({convertedQtl.toFixed(2)} {qtlUnit})</strong></div>
              {activeCropCapacity && (
                <div>
                  <span className="text-[#476050]">{mc.capacity.estValueLabel}: </span>
                  <strong>₹{Math.round(convertedKg * (activeCropCapacity.pricePerKg ?? 0)).toLocaleString('en-IN')}</strong>
                </div>
              )}
            </div>
            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="submit"
                disabled={submitting}
                data-testid="confirm-booking-final-btn"
                className="rounded-xl bg-[#1d6338] px-6 py-2.5 text-sm font-bold text-white hover:bg-[#17512d] disabled:opacity-60 cursor-pointer"
              >
                {submitting ? t.bookings.bookingBusy : mc.capacity.confirmNow}
              </button>
              <button
                type="button"
                onClick={() => setReviewOpen(false)}
                className="rounded-xl border border-[#cfdcd1] bg-white px-4 py-2.5 text-sm font-semibold text-[#314738] hover:bg-[#f4f8f4] cursor-pointer"
              >
                {mc.capacity.editSelection}
              </button>
            </div>
          </div>
        )}

        {!reviewOpen && (
          <button
            type="submit"
            disabled={submitting}
            data-testid="review-booking-btn"
            className="rounded-xl bg-[#1d6338] px-6 py-3 text-sm font-bold text-white hover:bg-[#17512d] disabled:opacity-60 cursor-pointer"
          >
            {submitting ? t.bookings.bookingBusy : mc.capacity.reviewSummary}
          </button>
        )}
      </form>

      {/* Booking History */}
      <section className="rounded-2xl border border-[#dce6de] bg-white p-5 space-y-4">
        <h2 className="text-base font-bold text-[#16241b]">{t.bookings.historyTitle}</h2>
        {bookings.length === 0 ? (
          <p className="text-sm text-[#596e5f]">{t.bookings.noBookings}</p>
        ) : (
          <div className="space-y-3">
            {bookings.map((b) => {
              const centreObj = centres.find((c) => c.id === b.centreId);
              const cropObj = cropMap.get(b.cropSlug);
              const displayCentre = centreObj ? getCentreName(centreObj, lang) : b.centreName || '';
              const displayCrop = cropObj ? getCropLabel(cropObj, lang) : b.cropName || b.cropSlug;
              const dateInfo = b.slotDate ? formatSlotDate(b.slotDate, lang) : null;

              return (
                <div key={b.id} className="rounded-xl border border-[#e0eae2] p-4 space-y-2">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <p className="text-sm font-bold text-[#16241b]">{b.bookingCode}</p>
                      <p className="text-xs text-[#4b6052]">
                        {displayCentre} · {displayCrop} · {b.quantityQtl.toFixed(2)} {qtlUnit}
                      </p>
                      <p className="text-xs text-[#607567] tabular-nums">
                        {dateInfo ? `${dateInfo.shortDay}, ${dateInfo.fullLabel}` : b.slotDate} (
                        {formatTimeWindow(b.timeWindow || '', lang)})
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="rounded-full bg-[#e8f4eb] px-2.5 py-0.5 text-[11px] font-bold text-[#1d6338]">
                        {localizeStatus(b.status, lang)}
                      </span>
                      {b.status !== 'cancelled' && (
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                            b.inspectionStatus === 'accepted'
                              ? 'bg-[#dcfce7] text-[#166534]'
                              : b.inspectionStatus === 'rejected'
                                ? 'bg-[#fee2e2] text-[#991b1b]'
                                : 'bg-[#f1f5f9] text-[#475569]'
                          }`}
                        >
                          {localizeInspectionStatus(b.inspectionStatus, lang)}
                        </span>
                      )}
                      {b.inspectionStatus === 'accepted' && (
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                            b.paymentStatus === 'paid'
                              ? 'bg-[#dbeafe] text-[#1e40af]'
                              : 'bg-[#fef3c7] text-[#92400e]'
                          }`}
                        >
                          {localizePaymentStatus(b.paymentStatus, lang)}
                        </span>
                      )}
                    </div>
                  </div>

                  {b.inspectionStatus === 'rejected' && b.rejectionReason && (
                    <div className="rounded-lg border border-[#fca5a5] bg-[#fef2f2] px-3 py-2 text-xs text-[#991b1b]">
                      <strong>{mc.inspection.rejectionReasonLabel}:</strong> {b.rejectionReason}
                    </div>
                  )}

                  {b.inspectionStatus === 'accepted' && (b.acceptedWeightKg ?? 0) > 0 && (
                    <p className="text-xs text-[#166534] font-semibold tabular-nums">
                      {mc.inspection.acceptedWeightLabel}: {b.acceptedWeightKg} {mc.capacity.kgUnit}
                      {b.totalAmount ? ` · ₹${b.totalAmount.toFixed(2)}` : ''}
                    </p>
                  )}

                  {b.proposedSlotId && b.status === 'confirmed' && (
                    <div className="rounded-lg bg-[#fef3c7] border border-[#f5d06c] p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <p className="text-xs text-[#92400e]">{b.proposedNote}</p>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => respondOffer(b.id, true)}
                          className="inline-flex items-center gap-1 rounded-lg bg-[#1d6338] px-3 py-1.5 text-xs font-semibold text-white cursor-pointer"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" /> {t.bookings.acceptEarlier}
                        </button>
                        <button
                          type="button"
                          onClick={() => respondOffer(b.id, false)}
                          className="rounded-lg bg-white border border-[#d6c28f] px-3 py-1.5 text-xs font-semibold text-[#78350f] cursor-pointer"
                        >
                          {t.bookings.declineEarlier}
                        </button>
                      </div>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    {b.status !== 'cancelled' && (
                      <button
                        type="button"
                        data-testid={`view-ticket-${b.bookingCode}`}
                        onClick={() => onOpenTicketByCode(b.bookingCode)}
                        className="inline-flex items-center gap-1 rounded-lg bg-[#1d6338] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#17512d] cursor-pointer"
                      >
                        <Ticket className="w-3.5 h-3.5" /> {tc.viewBtn}
                      </button>
                    )}
                    {b.paymentCode && onOpenReceiptByCode && (
                      <button
                        type="button"
                        data-testid={`view-receipt-${b.bookingCode}`}
                        onClick={() => onOpenReceiptByCode(b.paymentCode!)}
                        className="inline-flex items-center gap-1 rounded-lg bg-[#1e40af] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#1e3a8a] cursor-pointer"
                      >
                        <ReceiptIndianRupee className="w-3.5 h-3.5" /> {mc.payments.viewReceipt}
                      </button>
                    )}
                    {b.status === 'confirmed' && b.inspectionStatus !== 'accepted' && (
                      <>
                        <button
                          type="button"
                          onClick={() => openReschedule(b)}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#cfdcd1] px-3 py-1.5 text-xs font-semibold text-[#1d6338] hover:bg-[#f2f7f3] cursor-pointer"
                        >
                          <RefreshCw className="w-3.5 h-3.5" /> {t.bookings.reschedule}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleCancel(b.id)}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#f0c9c9] px-3 py-1.5 text-xs font-semibold text-[#b91c1c] hover:bg-[#fef2f2] cursor-pointer"
                        >
                          <XCircle className="w-3.5 h-3.5" /> {t.bookings.cancel}
                        </button>
                      </>
                    )}
                  </div>

                  {rescheduleBookingId === b.id && (
                    <div className="pt-2 border-t border-[#ebf1ec] space-y-2">
                      <p className="text-xs font-semibold text-[#2d4534]">{t.bookings.selectNewSlot}</p>
                      <div className="flex flex-wrap gap-2">
                        {rescheduleSlots.map((s) => {
                          const d = formatSlotDate(s.slotDate, lang);
                          return (
                            <button
                              key={s.id}
                              type="button"
                              onClick={() => confirmReschedule(b.id, s.id)}
                              className="rounded-lg border border-[#1d6338]/40 bg-[#f4f9f5] px-3 py-1.5 text-xs text-[#16241b] hover:bg-[#e5f1e7] cursor-pointer"
                            >
                              {d.fullLabel} · {formatTimeWindow(s.timeWindow, lang)}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

function CapMetric({
  label,
  value,
  accent,
  highlight,
}: {
  label: string;
  value: string;
  accent?: string;
  highlight?: boolean;
}) {
  return (
    <div
      className={`rounded-xl border p-2.5 ${
        highlight ? 'border-[#86efac] bg-white' : 'border-[#dde8df] bg-white'
      }`}
    >
      <p className="text-[11px] text-[#54685a] leading-tight">{label}</p>
      <p className={`mt-1 text-sm font-extrabold tabular-nums ${accent || (highlight ? 'text-[#0f3d21]' : 'text-[#16241b]')}`}>
        {value}
      </p>
    </div>
  );
}
