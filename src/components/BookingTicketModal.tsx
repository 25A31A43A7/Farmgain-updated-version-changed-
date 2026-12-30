import { useState } from 'react';
import {
  X,
  Printer,
  Download,
  Share2,
  Sprout,
  CheckCircle2,
  ShieldCheck,
  MapPin,
  CalendarClock,
  ReceiptIndianRupee,
} from 'lucide-react';
import type { AppLang, BookingTicket } from '../types';
import { UPGRADE_COPY } from '../i18n/upgradeCopy';
import { getMasterCopy } from '../i18n/masterCopy';
import {
  formatSlotDate,
  formatTimeWindow,
  localizeInspectionStatus,
  localizePaymentStatus,
  localizeStatus,
  localizeUnit,
  localizeUserName,
} from '../i18n/localize';

interface BookingTicketModalProps {
  ticket: BookingTicket | null;
  lang: AppLang;
  onClose: () => void;
  onOpenReceipt?: (paymentCode: string) => void;
}

function escapeHtml(s: string | number | null | undefined): string {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function BookingTicketModal({
  ticket,
  lang,
  onClose,
  onOpenReceipt,
}: BookingTicketModalProps) {
  const [shareMsg, setShareMsg] = useState('');
  if (!ticket) return null;

  const tc = UPGRADE_COPY[lang].ticket;
  const mc = getMasterCopy(lang);
  const te = mc.ticketExtra;
  const reportingDateInfo = ticket.reportingDate ? formatSlotDate(ticket.reportingDate, lang) : null;
  const reportingTime = ticket.reportingTimeWindow
    ? formatTimeWindow(ticket.reportingTimeWindow, lang)
    : '';
  const centreDisplay = lang === 'te' && ticket.centreNameTe ? ticket.centreNameTe : ticket.centreName;
  const farmerDisplay = localizeUserName(ticket.farmerName, lang);
  const unitDisplay = localizeUnit(ticket.unitInput, lang);
  const qtlDisplay = localizeUnit('qtl', lang);
  const kgDisplay = mc.capacity.kgUnit;
  const locale = lang === 'te' ? 'te-IN' : lang === 'hi' ? 'hi-IN' : 'en-IN';
  const fmtDateTime = (iso: string) => {
    try {
      return new Intl.DateTimeFormat(locale, {
        dateStyle: 'medium',
        timeStyle: 'short',
      }).format(new Date(iso));
    } catch {
      return iso;
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const handleDownload = () => {
    const html = `<!doctype html>
<html lang="${escapeHtml(lang)}">
<head>
<meta charset="utf-8" />
<title>farmgain — ${escapeHtml(ticket.bookingCode)}</title>
<style>
  body { font-family: Arial, sans-serif; background: #f4f8f4; padding: 24px; color: #16241b; }
  .card { max-width: 520px; margin: 0 auto; background: #fff; border: 2px solid #1d6338; border-radius: 16px; overflow: hidden; }
  .head { background: #1d6338; color: #fff; padding: 20px; display: flex; justify-content: space-between; align-items: center; }
  .body { padding: 20px; }
  .row { display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #e6eee8; font-size: 13px; }
  .label { color: #54685a; }
  .val { font-weight: bold; text-align: right; }
  .qr { text-align: center; padding: 16px 0; }
  .qr img { width: 170px; height: 170px; border: 1px solid #d4e2d6; border-radius: 10px; padding: 6px; }
  .note { background: #eff7f1; border-radius: 10px; padding: 12px; font-size: 12px; color: #16512c; margin-top: 12px; }
  @media print { body { background: #fff; padding: 0; } }
</style>
</head>
<body>
  <div class="card">
    <div class="head">
      <div><strong>farmgain</strong><br/><span style="font-size:12px;opacity:.9">${escapeHtml(tc.modalTitle)}</span></div>
      <div style="text-align:right;font-size:14px;font-weight:bold">${escapeHtml(ticket.bookingCode)}</div>
    </div>
    <div class="body">
      <div class="qr">
        <img src="${ticket.qrDataUrl}" alt="QR Code" />
        <div style="font-size:12px;margin-top:6px;letter-spacing:0.15em"><strong>${escapeHtml(ticket.verificationCode)}</strong></div>
      </div>
      <div class="row"><span class="label">${escapeHtml(tc.status)}</span><span class="val">${escapeHtml(localizeStatus(ticket.status, lang))}</span></div>
      <div class="row"><span class="label">${escapeHtml(te.inspectionStatus)}</span><span class="val">${escapeHtml(localizeInspectionStatus(ticket.inspectionStatus, lang))}</span></div>
      <div class="row"><span class="label">${escapeHtml(te.paymentStatus)}</span><span class="val">${escapeHtml(localizePaymentStatus(ticket.paymentStatus, lang))}</span></div>
      <div class="row"><span class="label">${escapeHtml(tc.farmerName)}</span><span class="val">${escapeHtml(farmerDisplay)}</span></div>
      <div class="row"><span class="label">${escapeHtml(tc.mobile)}</span><span class="val">${escapeHtml(ticket.maskedMobile)}</span></div>
      <div class="row"><span class="label">${escapeHtml(tc.crop)}</span><span class="val">${escapeHtml(ticket.cropName)}</span></div>
      <div class="row"><span class="label">${escapeHtml(tc.bookedQty)}</span><span class="val">${ticket.quantityInput} ${escapeHtml(unitDisplay)} (${ticket.quantityQtl.toFixed(2)} ${escapeHtml(qtlDisplay)})</span></div>
      ${ticket.acceptedWeightKg ? `<div class="row"><span class="label">${escapeHtml(te.acceptedQty)}</span><span class="val">${escapeHtml(ticket.acceptedWeightKg)} ${escapeHtml(kgDisplay)}</span></div>` : ''}
      ${ticket.rejectionReason ? `<div class="row"><span class="label">${escapeHtml(te.rejectionReason)}</span><span class="val">${escapeHtml(ticket.rejectionReason)}</span></div>` : ''}
      ${ticket.paymentCode ? `<div class="row"><span class="label">${escapeHtml(mc.payments.paymentId)}</span><span class="val">${escapeHtml(ticket.paymentCode)}</span></div>` : ''}
      <div class="row"><span class="label">${escapeHtml(tc.centre)}</span><span class="val">${escapeHtml(centreDisplay)}</span></div>
      <div class="row"><span class="label">${escapeHtml(tc.address)}</span><span class="val">${escapeHtml(ticket.centreAddress)}</span></div>
      <div class="row"><span class="label">${escapeHtml(tc.reportingSlot)}</span><span class="val">${escapeHtml(ticket.reportingDate)} · ${escapeHtml(reportingTime)}</span></div>
      <div class="row"><span class="label">${escapeHtml(tc.bookingDate)}</span><span class="val">${escapeHtml(fmtDateTime(ticket.bookingDate))}</span></div>
      <div class="row"><span class="label">${escapeHtml(tc.generatedAt)}</span><span class="val">${escapeHtml(fmtDateTime(ticket.ticketGeneratedAt))}</span></div>
      <div class="note"><strong>${escapeHtml(tc.showInstruction)}</strong><br/>${escapeHtml(tc.validityNote)}</div>
    </div>
  </div>
</body>
</html>`;
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `farmgain-ticket-${ticket.bookingCode}.html`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleShare = async () => {
    const shareText = `farmgain — ${ticket.bookingCode}\n${tc.farmerName}: ${farmerDisplay} (${ticket.maskedMobile})\n${tc.crop}: ${ticket.cropName} - ${ticket.quantityInput} ${unitDisplay}\n${tc.centre}: ${centreDisplay}\n${tc.reportingSlot}: ${ticket.reportingDate} (${reportingTime})\n${ticket.verificationCode}`;
    try {
      if (navigator.share) {
        await navigator.share({
          title: `farmgain — ${ticket.bookingCode}`,
          text: shareText,
        });
        return;
      }
      await navigator.clipboard.writeText(shareText);
      setShareMsg(tc.copiedMsg);
      setTimeout(() => setShareMsg(''), 3000);
    } catch {
      try {
        await navigator.clipboard.writeText(shareText);
        setShareMsg(tc.copiedMsg);
        setTimeout(() => setShareMsg(''), 3000);
      } catch {}
    }
  };

  const statusTone =
    ticket.status === 'completed'
      ? 'bg-[#dcfce7] text-[#14532d]'
      : ticket.status === 'arrived'
        ? 'bg-[#dbeafe] text-[#1e40af]'
        : ticket.status === 'cancelled'
          ? 'bg-[#fee2e2] text-[#991b1b]'
          : 'bg-[#e6f4ea] text-[#1d6338]';

  const inspectionTone =
    ticket.inspectionStatus === 'accepted'
      ? 'bg-[#dcfce7] text-[#14532d]'
      : ticket.inspectionStatus === 'rejected'
        ? 'bg-[#fee2e2] text-[#991b1b]'
        : 'bg-[#fef3c7] text-[#92400e]';

  const paymentTone =
    ticket.paymentStatus === 'paid'
      ? 'bg-[#dbeafe] text-[#1e40af]'
      : ticket.paymentStatus === 'pending'
        ? 'bg-[#fef3c7] text-[#92400e]'
        : 'bg-[#eef2ef] text-[#516558]';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 overflow-y-auto print:static print:bg-white print:p-0"
      role="dialog"
      aria-modal="true"
      aria-label={tc.modalTitle}
    >
      <div
        data-testid="booking-ticket-modal"
        className="w-full max-w-lg rounded-3xl bg-white shadow-2xl border border-[#cfe0d2] overflow-hidden print:shadow-none print:border-2 print:border-[#1d6338] print:max-w-full"
      >
        {/* Brand Header */}
        <div className="bg-[#1d6338] text-white px-6 py-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
              <Sprout className="w-5 h-5" />
            </div>
            <div>
              <p className="text-lg font-extrabold tracking-tight leading-none">farmgain</p>
              <p className="text-[11px] text-[#dff2e3] mt-0.5">{tc.modalTitle}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={tc.closeBtn}
            className="p-1.5 rounded-xl bg-white/15 hover:bg-white/25 transition cursor-pointer print:hidden"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 sm:p-6 space-y-5 max-h-[80vh] overflow-y-auto print:max-h-none">
          {/* Top ID + Status + QR */}
          <div className="flex flex-col sm:flex-row items-center gap-5 rounded-2xl border border-dashed border-[#1d6338]/40 bg-[#f4faf5] p-4">
            <div className="bg-white p-2 rounded-2xl border border-[#d4e3d7] shrink-0">
              <img
                src={ticket.qrDataUrl}
                alt={`QR ${ticket.bookingCode}`}
                data-testid="ticket-qr-image"
                className="w-32 h-32 block"
              />
            </div>
            <div className="text-center sm:text-left space-y-2 flex-1 min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#4b6553]">
                {tc.bookingId}
              </p>
              <p
                data-testid="ticket-booking-code"
                className="text-2xl font-extrabold text-[#0f3d21] tabular-nums break-all"
              >
                {ticket.bookingCode}
              </p>
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                <span className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-bold ${statusTone}`}>
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  {localizeStatus(ticket.status, lang)}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-white border border-[#cddccf] px-2.5 py-1 text-xs font-bold text-[#1d6338] tabular-nums">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  {ticket.verificationCode}
                </span>
              </div>
            </div>
          </div>

          {/* Inspection & Payment Status Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
            <div className="rounded-xl border border-[#e3ece5] p-3 flex items-center justify-between gap-2">
              <span className="text-[#5b7061] font-semibold">{te.inspectionStatus}</span>
              <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${inspectionTone}`}>
                {localizeInspectionStatus(ticket.inspectionStatus, lang)}
              </span>
            </div>
            <div className="rounded-xl border border-[#e3ece5] p-3 flex items-center justify-between gap-2">
              <span className="text-[#5b7061] font-semibold">{te.paymentStatus}</span>
              <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${paymentTone}`}>
                {localizePaymentStatus(ticket.paymentStatus, lang)}
              </span>
            </div>
            {ticket.acceptedWeightKg ? (
              <div className="sm:col-span-2 rounded-xl bg-[#f4faf5] border border-[#cfe0d2] px-3 py-2 flex items-center justify-between">
                <span className="text-[#4a6652] font-semibold">{te.acceptedQty}</span>
                <span className="font-bold text-[#0f3d21] tabular-nums">
                  {ticket.acceptedWeightKg} {kgDisplay}
                </span>
              </div>
            ) : null}
            {ticket.rejectionReason ? (
              <div className="sm:col-span-2 rounded-xl bg-[#fee2e2] border border-[#f5c2c2] px-3 py-2 text-[#991b1b]">
                <span className="font-bold">{te.rejectionReason}: </span>
                <span>{ticket.rejectionReason}</span>
              </div>
            ) : null}
          </div>

          {/* Ticket Details Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
            <div className="rounded-xl border border-[#e3ece5] p-3">
              <p className="text-[11px] text-[#5b7061]">{tc.farmerName}</p>
              <p className="font-bold text-[#16241b] mt-0.5">{farmerDisplay}</p>
              <p className="text-xs text-[#4b6052] tabular-nums mt-0.5">{ticket.maskedMobile}</p>
            </div>

            <div className="rounded-xl border border-[#e3ece5] p-3">
              <p className="text-[11px] text-[#5b7061]">{tc.crop}</p>
              <p className="font-bold text-[#16241b] mt-0.5">{ticket.cropName}</p>
              <p className="text-xs text-[#1d6338] font-semibold tabular-nums mt-0.5">
                {ticket.quantityInput} {unitDisplay} ({ticket.quantityQtl.toFixed(2)} {qtlDisplay})
              </p>
            </div>

            <div className="sm:col-span-2 rounded-xl border border-[#e3ece5] p-3 flex items-start gap-2.5">
              <MapPin className="w-4 h-4 text-[#1d6338] mt-0.5 shrink-0" />
              <div>
                <p className="text-[11px] text-[#5b7061]">{tc.centre}</p>
                <p className="font-bold text-[#16241b]">{centreDisplay}</p>
                <p className="text-xs text-[#4f6456] mt-0.5">{ticket.centreAddress}</p>
              </div>
            </div>

            <div className="sm:col-span-2 rounded-xl border border-[#b9d6be] bg-[#eef7f0] p-3.5 flex items-start gap-2.5">
              <CalendarClock className="w-5 h-5 text-[#1d6338] mt-0.5 shrink-0" />
              <div>
                <p className="text-[11px] font-semibold text-[#165b33]">{tc.reportingSlot}</p>
                <p className="text-base font-extrabold text-[#0f3d21] tabular-nums mt-0.5">
                  {reportingDateInfo
                    ? `${reportingDateInfo.shortDay}, ${reportingDateInfo.fullLabel}`
                    : ticket.reportingDate}{' '}
                  · {reportingTime}
                </p>
              </div>
            </div>
          </div>

          {/* Timestamps */}
          <div className="text-[11px] text-[#5a6f60] flex flex-wrap justify-between gap-2 border-t border-[#e7efe8] pt-3 tabular-nums">
            <span>
              {tc.bookingDate}: {fmtDateTime(ticket.bookingDate)}
            </span>
            <span>
              {tc.generatedAt}: {fmtDateTime(ticket.ticketGeneratedAt)}
            </span>
            {ticket.ticketVerifiedAt && (
              <span>
                {te.verifiedAt}: {fmtDateTime(ticket.ticketVerifiedAt)}
              </span>
            )}
            {ticket.arrivedAt && (
              <span>
                {tc.arrivedAt}: {fmtDateTime(ticket.arrivedAt)}
              </span>
            )}
            {ticket.completedAt && (
              <span>
                {tc.completedAt}: {fmtDateTime(ticket.completedAt)}
              </span>
            )}
          </div>

          {/* View Payment Receipt Button when paid */}
          {ticket.paymentCode && onOpenReceipt && (
            <button
              type="button"
              data-testid="ticket-view-receipt-btn"
              onClick={() => onOpenReceipt(ticket.paymentCode!)}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-[#1d6338] bg-[#eef7f0] px-4 py-2.5 text-sm font-bold text-[#0f3d21] hover:bg-[#e1f1e4] cursor-pointer print:hidden"
            >
              <ReceiptIndianRupee className="w-4 h-4 text-[#1d6338]" />
              {te.viewReceipt} ({ticket.paymentCode})
            </button>
          )}

          {/* Instructions & Validity */}
          <div className="rounded-xl bg-[#f4f8f4] border border-[#dce6de] p-3.5 text-xs text-[#1f3b28] space-y-1">
            <p className="font-bold">{tc.showInstruction}</p>
            <p className="text-[#4a6152]">{tc.validityNote}</p>
          </div>

          {shareMsg && (
            <div className="rounded-xl bg-[#e6f4ea] px-3 py-2 text-xs font-semibold text-[#14532d] text-center">
              {shareMsg}
            </div>
          )}

          {/* Action Buttons */}
          <div className="grid grid-cols-3 gap-2.5 print:hidden">
            <button
              type="button"
              onClick={handleDownload}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#1d6338] px-3 py-2.5 text-xs font-bold text-white hover:bg-[#17512d] transition cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>{tc.downloadBtn}</span>
            </button>
            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#c8d9cb] bg-white px-3 py-2.5 text-xs font-bold text-[#1d6338] hover:bg-[#eff6f0] transition cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>{tc.printBtn}</span>
            </button>
            <button
              type="button"
              onClick={handleShare}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#c8d9cb] bg-white px-3 py-2.5 text-xs font-bold text-[#1d6338] hover:bg-[#eff6f0] transition cursor-pointer"
            >
              <Share2 className="w-4 h-4" />
              <span>{tc.shareBtn}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
