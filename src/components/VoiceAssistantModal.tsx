import { useEffect, useRef, useState } from 'react';
import {
  Mic,
  MicOff,
  Send,
  X,
  CheckCircle2,
  Ticket,
  CalendarClock,
  MapPin,
  RotateCcw,
  MessageSquare,
  ReceiptIndianRupee,
  Gauge,
} from 'lucide-react';
import type {
  AppLang,
  BookingItem,
  BookingTicket,
  CentreAcceptedCrop,
  PaymentReceipt,
  VoiceSummaryCard,
  VoiceTurnResponse,
} from '../types';
import { UPGRADE_COPY } from '../i18n/upgradeCopy';
import { getMasterCopy } from '../i18n/masterCopy';
import {
  formatSlotDate,
  formatTimeWindow,
  localizeCapacityStatus,
  localizeCropField,
  localizePaymentMethod,
  localizeUnit,
} from '../i18n/localize';
import { apiFetch } from '../lib/auth-client';

interface VoiceAssistantModalProps {
  open: boolean;
  onClose: () => void;
  lang: AppLang;
  onOpenTicket: (ticket: BookingTicket) => void;
  onOpenReceipt?: (receipt: PaymentReceipt) => void;
  onBookingCreated: () => Promise<void>;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'status';
  text: string;
  summary?: VoiceSummaryCard | null;
  ticket?: BookingTicket | null;
  tickets?: BookingItem[];
  receipt?: PaymentReceipt | null;
  centres?: VoiceTurnResponse['centres'];
  slots?: VoiceTurnResponse['slots'];
  capacities?: Array<CentreAcceptedCrop & { centreName?: string; cropName?: string }>;
  smsNotice?: string | null;
}

interface SpeechRecognitionInstance {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
}

type SpeechCtor = new () => SpeechRecognitionInstance;

function getSpeechCtor(): SpeechCtor | null {
  const w = window as unknown as {
    SpeechRecognition?: SpeechCtor;
    webkitSpeechRecognition?: SpeechCtor;
  };
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}

export function VoiceAssistantModal({
  open,
  onClose,
  lang,
  onOpenTicket,
  onOpenReceipt,
  onBookingCreated,
}: VoiceAssistantModalProps) {
  const vc = UPGRADE_COPY[lang].voice;
  const mc = getMasterCopy(lang);
  const ve = mc.voiceExtra;

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [convState, setConvState] = useState<Record<string, unknown>>({});
  const [inputText, setInputText] = useState('');
  const [sending, setSending] = useState(false);
  const [listening, setListening] = useState(false);
  const [userCoords, setUserCoords] = useState<{ lat: number; lng: number } | null>(null);

  const recRef = useRef<SpeechRecognitionInstance | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  const locale = lang === 'te' ? 'te-IN' : lang === 'hi' ? 'hi-IN' : 'en-IN';
  const fmtKg = (n: number | undefined | null) =>
    new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(Number(n || 0));
  const fmtInr = (n: number | undefined | null) =>
    new Intl.NumberFormat(locale, { style: 'currency', currency: 'INR', maximumFractionDigits: 2 }).format(
      Number(n || 0)
    );

  // Update welcome text when language changes if only welcome is shown
  useEffect(() => {
    setMessages((prev) =>
      prev.length === 1 && prev[0].id.startsWith('welcome')
        ? [{ id: prev[0].id, role: 'assistant', text: vc.welcomeMsg }]
        : prev
    );
  }, [lang, vc.welcomeMsg]);

  useEffect(() => {
    if (!open) {
      try {
        recRef.current?.stop();
      } catch {}
      setListening(false);
      return;
    }
    if (messages.length === 0) {
      setMessages([{ id: 'welcome', role: 'assistant', text: vc.welcomeMsg }]);
    }
    if (navigator.geolocation && !userCoords) {
      navigator.geolocation.getCurrentPosition(
        (pos) => setUserCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
        () => {}
      );
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages, sending]);

  const sendTurn = async (rawText: string) => {
    const text = rawText.trim();
    if (!text || sending) return;
    setInputText('');
    setSending(true);
    const userMsg: ChatMessage = { id: `u-${Date.now()}`, role: 'user', text };
    setMessages((prev) => [...prev, userMsg]);

    try {
      const res = await apiFetch('/api/assistant/turn', {
        method: 'POST',
        body: JSON.stringify({
          message: text,
          lang,
          state: convState,
          lat: userCoords?.lat,
          lng: userCoords?.lng,
        }),
      });
      const data = (await res.json()) as VoiceTurnResponse & { error?: string };
      if (!res.ok) {
        setMessages((prev) => [
          ...prev,
          { id: `e-${Date.now()}`, role: 'status', text: data.error || vc.micNoSupport },
        ]);
        return;
      }

      setConvState(data.state || {});
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          text: data.reply,
          summary: data.summary || null,
          ticket: data.ticket || null,
          tickets: data.tickets || undefined,
          receipt: data.receipt || null,
          centres: data.centres || undefined,
          slots: data.slots || undefined,
          capacities: data.capacities || undefined,
          smsNotice: data.smsNotice || null,
        },
      ]);

      if (data.action === 'booked') {
        await onBookingCreated();
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        { id: `err-${Date.now()}`, role: 'status', text: vc.micNoSupport },
      ]);
    } finally {
      setSending(false);
    }
  };

  const handleToggleMic = () => {
    if (listening) {
      try {
        recRef.current?.stop();
      } catch {}
      setListening(false);
      return;
    }

    const Ctor = getSpeechCtor();
    if (!Ctor) {
      setMessages((prev) => [...prev, { id: `mic-${Date.now()}`, role: 'status', text: vc.micNoSupport }]);
      return;
    }

    try {
      const rec = new Ctor();
      rec.lang = lang === 'te' ? 'te-IN' : lang === 'hi' ? 'hi-IN' : 'en-IN';
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      recRef.current = rec;

      rec.onresult = (event) => {
        const spoken = event.results?.[0]?.[0]?.transcript || '';
        setListening(false);
        if (spoken.trim()) {
          void sendTurn(spoken);
        }
      };
      rec.onerror = (event) => {
        setListening(false);
        setMessages((prev) => [
          ...prev,
          {
            id: `mic-err-${Date.now()}`,
            role: 'status',
            text: event.error === 'not-allowed' ? vc.micDenied : vc.micNoSupport,
          },
        ]);
      };
      rec.onend = () => setListening(false);

      setListening(true);
      rec.start();
    } catch {
      setListening(false);
      setMessages((prev) => [...prev, { id: `mic-e-${Date.now()}`, role: 'status', text: vc.micNoSupport }]);
    }
  };

  const handleReset = () => {
    setConvState({});
    setMessages([{ id: `welcome-${Date.now()}`, role: 'assistant', text: vc.welcomeMsg }]);
  };

  const handleSelectTicketCode = async (code: string) => {
    const cmd =
      lang === 'te'
        ? `టికెట్ చూపించు ${code}`
        : lang === 'hi'
          ? `टिकट दिखाओ ${code}`
          : `Show ticket ${code}`;
    await sendTurn(cmd);
  };

  if (!open) return null;

  const quickPrompts = [
    { label: ve.bookSample, query: vc.chipBookPaddy, testId: 'voice-chip-book' },
    { label: ve.checkCentres, query: ve.checkCentres, testId: 'voice-chip-centres' },
    { label: ve.checkSlots, query: ve.checkSlots, testId: 'voice-chip-slots' },
    { label: ve.checkCapacity, query: ve.checkCapacity, testId: 'voice-chip-capacity' },
    { label: ve.showTicket, query: vc.chipShowTicket, testId: 'voice-chip-ticket' },
    { label: ve.checkPayment, query: ve.checkPayment, testId: 'voice-chip-payment' },
    { label: ve.showReceipt, query: ve.showReceipt, testId: 'voice-chip-receipt' },
  ];

  const confirmCmd = lang === 'te' ? 'అవును' : lang === 'hi' ? 'हाँ' : 'Yes';
  const cancelCmd = lang === 'te' ? 'రద్దు' : lang === 'hi' ? 'रद्द करें' : 'Cancel';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={vc.title}
    >
      <div
        data-testid="voice-assistant-modal"
        className="w-full max-w-xl rounded-3xl bg-white shadow-2xl border border-[#cfe0d2] overflow-hidden flex flex-col max-h-[90vh]"
      >
        {/* Header */}
        <div className="flex items-start justify-between px-5 py-4 border-b border-[#e3ece5] bg-[#f3f8f4]">
          <div>
            <h2 className="text-lg font-extrabold text-[#16241b] flex items-center gap-2">
              <Mic className="w-5 h-5 text-[#1d6338]" />
              {vc.title}
            </h2>
            <p className="text-xs text-[#4f6456] mt-0.5">{vc.subtitle}</p>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleReset}
              title={vc.resetBtn}
              className="p-1.5 rounded-lg text-[#4f6456] hover:bg-[#e3ede5] cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label={mc.payments.close}
              className="p-1.5 rounded-lg text-[#4f6456] hover:bg-[#e3ede5] cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Quick Voice Action Chips */}
        <div className="px-4 py-2.5 border-b border-[#edf2ee] bg-white flex flex-wrap gap-1.5">
          {quickPrompts.map((chip) => (
            <button
              key={chip.testId}
              type="button"
              disabled={sending}
              data-testid={chip.testId}
              onClick={() => sendTurn(chip.query)}
              className="rounded-full border border-[#c7dacb] bg-[#f4f9f5] px-3 py-1 text-[11px] font-semibold text-[#1d6338] hover:bg-[#e6f2e8] cursor-pointer"
            >
              {chip.label}
            </button>
          ))}
        </div>

        {/* Conversation Feed */}
        <div
          ref={scrollRef}
          className="flex-1 overflow-y-auto p-4 space-y-3 bg-[#fbfdfb] min-h-[280px]"
        >
          {messages.map((m, idx) => {
            const isSummaryActive =
              Boolean(m.summary) && messages.slice(idx + 1).every((next) => next.role !== 'user');
            const tc = UPGRADE_COPY[lang].ticket;
            return (
              <div key={m.id} className="space-y-2">
                <div
                  className={`rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                    m.role === 'user'
                      ? 'bg-[#1d6338] text-white ml-10'
                      : m.role === 'status'
                        ? 'bg-[#fef3c7] border border-[#f2d06b] text-[#92400e]'
                        : 'bg-white border border-[#dce6de] text-[#16241b] mr-6'
                  }`}
                >
                  {m.text}
                </div>

                {/* Demo SMS Notice Badge */}
                {m.smsNotice && (
                  <div className="mr-6 rounded-xl bg-[#e7f4ea] border border-[#b9d9c0] px-3 py-2 text-xs font-semibold text-[#14532d] flex items-center gap-2">
                    <MessageSquare className="w-4 h-4 shrink-0" />
                    <span>{m.smsNotice}</span>
                  </div>
                )}

                {/* Booking Summary Confirmation Card */}
                {m.summary && (
                  <div
                    data-testid="voice-summary-card"
                    className="mr-4 rounded-2xl border-2 border-[#1d6338]/40 bg-[#f4faf5] p-4 space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-bold uppercase tracking-wide text-[#1d6338]">
                        {vc.summaryTitle}
                      </p>
                      {m.summary.isAlternative && (
                        <span className="rounded-full bg-[#fef3c7] px-2.5 py-0.5 text-[10px] font-bold text-[#92400e]">
                          {vc.alternativeTag}
                        </span>
                      )}
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div>
                        <p className="text-[#5a7061]">{tc.crop}</p>
                        <p className="font-bold text-[#16241b]">{m.summary.cropName}</p>
                      </div>
                      <div>
                        <p className="text-[#5a7061]">{tc.bookedQty}</p>
                        <p className="font-bold text-[#16241b] tabular-nums">
                          {m.summary.quantityInput} {localizeUnit(m.summary.unitInput, lang)} (
                          {m.summary.quantityQtl.toFixed(2)} {localizeUnit('qtl', lang)})
                        </p>
                      </div>
                      <div className="col-span-2 flex items-start gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-[#1d6338] mt-0.5 shrink-0" />
                        <div>
                          <p className="font-bold text-[#16241b]">
                            {lang === 'te' && m.summary.centreNameTe
                              ? m.summary.centreNameTe
                              : m.summary.centreName}
                          </p>
                          <p className="text-[#556b5c]">{m.summary.centreAddress}</p>
                        </div>
                      </div>
                      <div className="col-span-2 flex items-center gap-1.5">
                        <CalendarClock className="w-3.5 h-3.5 text-[#1d6338] shrink-0" />
                        <span className="font-bold text-[#0f3d21] tabular-nums">
                          {formatSlotDate(m.summary.slotDate, lang).fullLabel} ·{' '}
                          {formatTimeWindow(m.summary.timeWindow, lang)}
                        </span>
                      </div>
                    </div>

                    {isSummaryActive && (
                      <div className="flex flex-wrap gap-2 pt-1">
                        <button
                          type="button"
                          disabled={sending}
                          data-testid="voice-confirm-btn"
                          onClick={() => sendTurn(confirmCmd)}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-[#1d6338] px-4 py-2 text-xs font-bold text-white hover:bg-[#17512d] cursor-pointer"
                        >
                          <CheckCircle2 className="w-4 h-4" />
                          {vc.confirmBtn}
                        </button>
                        <button
                          type="button"
                          disabled={sending}
                          onClick={() => sendTurn(cancelCmd)}
                          className="rounded-xl border border-[#cddccf] bg-white px-3.5 py-2 text-xs font-semibold text-[#475d4e] hover:bg-[#f1f5f1] cursor-pointer"
                        >
                          {vc.cancelDraftBtn}
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {/* Active Centres Inline List */}
                {m.centres && m.centres.length > 0 && (
                  <div
                    data-testid="voice-centres-card"
                    className="mr-4 rounded-2xl border border-[#dce6de] bg-white p-3.5 space-y-2"
                  >
                    <p className="text-xs font-bold text-[#1d6338] flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5" />
                      {ve.availableCentresTitle}
                    </p>
                    <div className="divide-y divide-[#edf2ee]">
                      {m.centres.map((c) => (
                        <div key={c.id} className="py-2 flex items-center justify-between gap-2 text-xs">
                          <div className="min-w-0">
                            <p className="font-bold text-[#16241b] truncate">{c.name}</p>
                            <p className="text-[#5a7061]">{c.openingHours || ''}</p>
                          </div>
                          {typeof c.distanceKm === 'number' && (
                            <span className="rounded-full bg-[#eef7f0] px-2.5 py-0.5 text-[10px] font-bold text-[#1d6338] tabular-nums shrink-0">
                              {c.distanceKm.toFixed(1)} {ve.kmAway}
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Open Slots Inline List */}
                {m.slots && m.slots.length > 0 && (
                  <div
                    data-testid="voice-slots-card"
                    className="mr-4 rounded-2xl border border-[#dce6de] bg-white p-3.5 space-y-2"
                  >
                    <p className="text-xs font-bold text-[#1d6338] flex items-center gap-1.5">
                      <CalendarClock className="w-3.5 h-3.5" />
                      {ve.openSlotsTitle}
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {m.slots.map((s) => (
                        <div
                          key={s.id}
                          className="rounded-xl border border-[#e3ece5] bg-[#f8faf8] p-2.5 text-xs"
                        >
                          <p className="font-bold text-[#0f3d21] tabular-nums">
                            {formatTimeWindow(s.timeWindow, lang)}
                          </p>
                          <p className="text-[#556b5c] tabular-nums mt-0.5">
                            {mc.capacity.farmersLeft.replace('{n}', String(s.farmersRemaining ?? 0))}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Daily Crop Intake Capacity Inline Cards */}
                {m.capacities && m.capacities.length > 0 && (
                  <div
                    data-testid="voice-capacity-card"
                    className="mr-4 rounded-2xl border border-[#dce6de] bg-white p-3.5 space-y-2.5"
                  >
                    <p className="text-xs font-bold text-[#1d6338] flex items-center gap-1.5">
                      <Gauge className="w-3.5 h-3.5" />
                      {ve.capacityTitle}
                    </p>
                    {m.capacities.map((cap, i) => (
                      <div
                        key={`${cap.centreId}-${cap.cropSlug}-${i}`}
                        className="rounded-xl border border-[#e3ece5] bg-[#f8faf8] p-3 text-xs space-y-1.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <p className="font-bold text-[#16241b]">{cap.centreName || cap.cropName}</p>
                          <span className="rounded-full bg-[#dcfce7] px-2 py-0.5 text-[10px] font-bold text-[#14532d]">
                            {localizeCapacityStatus(cap.dailyOperationalStatus || 'available', lang)}
                          </span>
                        </div>
                        <p className="text-[#4b6052] tabular-nums">
                          {mc.capacity.maxDaily}: <strong>{fmtKg(cap.maxDailyCapacityKg)} {mc.capacity.kgUnit}</strong> ·{' '}
                          {mc.capacity.remainingTotal}: <strong>{fmtKg(cap.remainingTotalCapacityKg)} {mc.capacity.kgUnit}</strong>
                        </p>
                      </div>
                    ))}
                  </div>
                )}

                {/* Payment Receipt Inline Preview */}
                {m.receipt && (
                  <div
                    data-testid="voice-receipt-card"
                    className="mr-4 rounded-2xl border border-[#1d6338]/40 bg-[#f4faf5] p-4 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-extrabold text-[#0f3d21] tabular-nums flex items-center gap-1.5">
                        <ReceiptIndianRupee className="w-4 h-4 text-[#1d6338]" />
                        {m.receipt.paymentCode}
                      </p>
                      <span className="text-base font-extrabold text-[#14532d] tabular-nums">
                        {fmtInr(m.receipt.totalAmount)}
                      </span>
                    </div>
                    <p className="text-xs text-[#4b6052] tabular-nums">
                      {localizeCropField(m.receipt, lang)} · {fmtKg(m.receipt.acceptedWeightKg)}{' '}
                      {mc.capacity.kgUnit} · {localizePaymentMethod(m.receipt.paymentMethod, lang)}
                    </p>
                    {onOpenReceipt && (
                      <button
                        type="button"
                        data-testid="voice-open-receipt-btn"
                        onClick={() => onOpenReceipt(m.receipt!)}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#1d6338] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#17512d] cursor-pointer"
                      >
                        <ReceiptIndianRupee className="w-3.5 h-3.5" />
                        {ve.openReceiptBtn}
                      </button>
                    )}
                  </div>
                )}

                {/* Digital Ticket Inline Preview */}
                {m.ticket && (
                  <div
                    data-testid="voice-ticket-card"
                    className="mr-4 rounded-2xl border border-[#1d6338]/40 bg-white p-4 flex items-center gap-4"
                  >
                    <img
                      src={m.ticket.qrDataUrl}
                      alt={`QR ${m.ticket.bookingCode}`}
                      className="w-20 h-20 rounded-xl border border-[#dce6de] shrink-0"
                    />
                    <div className="flex-1 min-w-0 space-y-1">
                      <p className="text-sm font-extrabold text-[#0f3d21] tabular-nums">
                        {m.ticket.bookingCode}
                      </p>
                      <p className="text-xs text-[#4b6052] truncate">
                        {m.ticket.cropName} · {m.ticket.quantityInput}{' '}
                        {localizeUnit(m.ticket.unitInput, lang)}
                      </p>
                      <p className="text-[11px] text-[#5c7162] tabular-nums">
                        {m.ticket.reportingDate} · {formatTimeWindow(m.ticket.reportingTimeWindow, lang)}
                      </p>
                      <button
                        type="button"
                        data-testid="voice-open-ticket-btn"
                        onClick={() => onOpenTicket(m.ticket!)}
                        className="mt-1 inline-flex items-center gap-1.5 rounded-lg bg-[#1d6338] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#17512d] cursor-pointer"
                      >
                        <Ticket className="w-3.5 h-3.5" />
                        {vc.viewTicketBtn}
                      </button>
                    </div>
                  </div>
                )}

                {/* Multi-Ticket Choice List */}
                {m.tickets && m.tickets.length > 0 && (
                  <div className="mr-4 space-y-1.5">
                    <p className="text-xs font-bold text-[#2d4534]">{vc.chooseTicketTitle}</p>
                    {m.tickets.map((tk) => (
                      <button
                        key={tk.id}
                        type="button"
                        onClick={() => handleSelectTicketCode(tk.bookingCode)}
                        className="w-full text-left rounded-xl border border-[#cddccf] bg-white px-3.5 py-2.5 hover:border-[#1d6338] hover:bg-[#f2f8f3] transition cursor-pointer flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-[#0f3d21] tabular-nums">
                            {tk.bookingCode}
                          </p>
                          <p className="text-[11px] text-[#4f6456] truncate">
                            {tk.cropName} · {tk.slotDate} ({formatTimeWindow(tk.timeWindow || '', lang)})
                          </p>
                        </div>
                        <Ticket className="w-4 h-4 text-[#1d6338] shrink-0" />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
          {sending && (
            <div className="mr-12 rounded-2xl bg-white border border-[#dce6de] px-4 py-2.5 text-xs text-[#54685a]">
              ...
            </div>
          )}
        </div>

        {/* Bottom Input + Mic Bar */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void sendTurn(inputText);
          }}
          className="p-3.5 border-t border-[#e3ece5] bg-white flex items-center gap-2"
        >
          <button
            type="button"
            onClick={handleToggleMic}
            className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-3.5 py-2.5 text-xs font-bold transition cursor-pointer shrink-0 ${
              listening
                ? 'bg-[#b91c1c] text-white'
                : 'bg-[#e7f2e9] text-[#1d6338] hover:bg-[#d7ebd9]'
            }`}
          >
            {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
            <span className="hidden sm:inline">
              {listening ? vc.stopVoiceBtn : vc.startVoiceBtn}
            </span>
          </button>

          <input
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder={listening ? vc.listeningLabel : vc.typePh}
            data-testid="voice-text-input"
            className="flex-1 rounded-xl border border-[#cfdcd1] px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#1d6338]/30"
          />

          <button
            type="submit"
            disabled={sending || !inputText.trim()}
            data-testid="voice-send-btn"
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#1d6338] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#17512d] disabled:opacity-50 cursor-pointer shrink-0"
          >
            <Send className="w-4 h-4" />
            <span className="hidden sm:inline">{vc.sendBtn}</span>
          </button>
        </form>
      </div>
    </div>
  );
}
