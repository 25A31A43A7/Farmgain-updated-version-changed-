import { X, Printer, Download, CheckCircle2, ReceiptIndianRupee } from 'lucide-react';
import type { AppLang, PaymentReceipt } from '../types';
import { getMasterCopy } from '../i18n/masterCopy';
import {
  getCentreName,
  localizeCropField,
  localizePaymentMethod,
  localizePaymentStatus,
  localizeUserName,
} from '../i18n/localize';

interface PaymentReceiptModalProps {
  receipt: PaymentReceipt;
  lang: AppLang;
  onClose: () => void;
}

function escapeHtml(raw: string | number | null | undefined): string {
  return String(raw ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function buildPrintableReceiptHtml(receipt: PaymentReceipt, lang: AppLang): string {
  const m = getMasterCopy(lang).payments;
  const cropLabel = localizeCropField(receipt, lang);
  const centreLabel = getCentreName(
    { id: receipt.centreId, name: receipt.centreName, nameTe: receipt.centreNameTe },
    lang
  );
  const farmerLabel = localizeUserName(receipt.farmerName, lang);
  const methodLabel = localizePaymentMethod(receipt.paymentMethod, lang);
  const statusLabel = localizePaymentStatus('paid', lang);

  return `<!doctype html>
<html lang="${escapeHtml(lang)}">
<head>
<meta charset="utf-8" />
<title>farmgain — ${escapeHtml(receipt.paymentCode)}</title>
<style>
  body { font-family: system-ui, -apple-system, sans-serif; background: #f4f8f4; color: #16241b; margin: 0; padding: 24px; }
  .card { max-width: 640px; margin: 0 auto; background: #fff; border: 2px solid #1d6338; border-radius: 16px; overflow: hidden; }
  .hdr { background: #1d6338; color: #fff; padding: 20px 24px; display: flex; justify-content: space-between; align-items: center; }
  .hdr h1 { margin: 0; font-size: 20px; }
  .hdr small { opacity: 0.9; font-size: 12px; }
  .amt { background: #f0f9f2; padding: 18px 24px; border-bottom: 1px solid #dce6de; display: flex; justify-content: space-between; align-items: center; }
  .amt strong { font-size: 26px; color: #0f3d21; }
  .badge { background: #dcfce7; color: #166534; padding: 4px 12px; border-radius: 999px; font-weight: 700; font-size: 12px; }
  .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; padding: 20px 24px; font-size: 14px; }
  .lbl { font-size: 11px; color: #52685a; text-transform: uppercase; letter-spacing: 0.04em; margin-bottom: 2px; }
  .val { font-weight: 600; color: #16241b; }
  .note { background: #f8faf8; border-top: 1px solid #dce6de; padding: 14px 24px; font-size: 12px; color: #476050; }
  @media print { body { background: #fff; padding: 0; } .card { border-width: 1px; } }
</style>
</head>
<body>
  <div class="card">
    <div class="hdr">
      <div>
        <h1>farmgain</h1>
        <small>${escapeHtml(m.receiptTitle)}</small>
      </div>
      <div style="text-align:right">
        <div style="font-size:11px;opacity:.85">${escapeHtml(m.paymentId)}</div>
        <div style="font-weight:800;font-size:16px">${escapeHtml(receipt.paymentCode)}</div>
      </div>
    </div>
    <div class="amt">
      <div>
        <div class="lbl">${escapeHtml(m.totalAmount)}</div>
        <strong>₹${escapeHtml(receipt.totalAmount.toFixed(2))}</strong>
      </div>
      <span class="badge">${escapeHtml(statusLabel)}</span>
    </div>
    <div class="grid">
      <div><div class="lbl">${escapeHtml(m.bookingId)}</div><div class="val">${escapeHtml(receipt.bookingCode)}</div></div>
      <div><div class="lbl">${escapeHtml(m.paymentDate)}</div><div class="val">${escapeHtml(receipt.paymentDate)}</div></div>
      <div><div class="lbl">${escapeHtml(m.farmerName)}</div><div class="val">${escapeHtml(farmerLabel)}</div></div>
      <div><div class="lbl">${escapeHtml(m.centreName)}</div><div class="val">${escapeHtml(centreLabel)}</div></div>
      <div><div class="lbl">${escapeHtml(m.cropName)}</div><div class="val">${escapeHtml(cropLabel)}</div></div>
      <div><div class="lbl">${escapeHtml(m.acceptedQty)}</div><div class="val">${escapeHtml(receipt.acceptedWeightKg)} kg</div></div>
      <div><div class="lbl">${escapeHtml(m.approvedRate)}</div><div class="val">₹${escapeHtml(receipt.approvedPricePerKg.toFixed(2))} ${escapeHtml(m.perKg)}</div></div>
      <div><div class="lbl">${escapeHtml(m.method)}</div><div class="val">${escapeHtml(methodLabel)}</div></div>
      <div><div class="lbl">${escapeHtml(m.transactionRef)}</div><div class="val">${escapeHtml(receipt.transactionRef || '—')}</div></div>
      <div><div class="lbl">${escapeHtml(m.recordedBy)}</div><div class="val">${escapeHtml(receipt.confirmedByName || '—')}</div></div>
      ${receipt.inspectionGrade ? `<div><div class="lbl">${escapeHtml(m.grade)}</div><div class="val">${escapeHtml(receipt.inspectionGrade)}</div></div>` : ''}
      ${receipt.moisturePercent != null ? `<div><div class="lbl">${escapeHtml(m.moisture)}</div><div class="val">${escapeHtml(receipt.moisturePercent)}%</div></div>` : ''}
    </div>
    <div class="note">${escapeHtml(m.demoNote)}</div>
  </div>
</body>
</html>`;
}

export function PaymentReceiptModal({ receipt, lang, onClose }: PaymentReceiptModalProps) {
  const m = getMasterCopy(lang).payments;
  const cropLabel = localizeCropField(receipt, lang);
  const centreLabel = getCentreName(
    { id: receipt.centreId, name: receipt.centreName, nameTe: receipt.centreNameTe },
    lang
  );
  const farmerLabel = localizeUserName(receipt.farmerName, lang);
  const methodLabel = localizePaymentMethod(receipt.paymentMethod, lang);

  const handlePrint = () => {
    const html = buildPrintableReceiptHtml(receipt, lang);
    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    document.body.appendChild(iframe);
    const doc = iframe.contentDocument || iframe.contentWindow?.document;
    if (doc) {
      doc.open();
      doc.write(html);
      doc.close();
      setTimeout(() => {
        iframe.contentWindow?.focus();
        iframe.contentWindow?.print();
        setTimeout(() => iframe.remove(), 1000);
      }, 250);
    }
  };

  const handleDownload = () => {
    const html = buildPrintableReceiptHtml(receipt, lang);
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `farmgain-receipt-${receipt.paymentCode}.html`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
      <div className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-[#cfdcd1] bg-white shadow-2xl">
        <div className="flex items-center justify-between bg-[#1d6338] px-5 py-4 text-white">
          <div className="flex items-center gap-2.5">
            <ReceiptIndianRupee className="h-6 w-6 shrink-0" />
            <div>
              <h2 className="text-lg font-extrabold leading-tight">farmgain</h2>
              <p className="text-xs text-green-100">{m.receiptTitle}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={m.close}
            className="rounded-full p-1.5 text-white hover:bg-white/15"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#dce6de] bg-[#f4f8f4] px-5 py-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-[#476050]">{m.totalAmount}</p>
            <p className="text-2xl font-extrabold text-[#0f3d21]">
              ₹{receipt.totalAmount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </p>
          </div>
          <div className="text-right">
            <span className="inline-flex items-center gap-1 rounded-full bg-green-100 px-3 py-1 text-xs font-bold text-[#1d6338]">
              <CheckCircle2 className="h-3.5 w-3.5" />
              {localizePaymentStatus('paid', lang)}
            </span>
            <p className="mt-1 font-mono text-xs font-bold text-[#16241b]">{receipt.paymentCode}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 p-5 text-sm sm:grid-cols-2">
          <DetailRow label={m.bookingId} value={receipt.bookingCode} mono />
          <DetailRow label={m.paymentDate} value={receipt.paymentDate} />
          <DetailRow label={m.farmerName} value={farmerLabel} />
          <DetailRow label={m.centreName} value={centreLabel} />
          <DetailRow label={m.cropName} value={cropLabel} />
          <DetailRow label={m.acceptedQty} value={`${receipt.acceptedWeightKg.toLocaleString('en-IN')} kg`} />
          <DetailRow label={m.approvedRate} value={`₹${receipt.approvedPricePerKg.toFixed(2)} ${m.perKg}`} />
          <DetailRow label={m.method} value={methodLabel} />
          <DetailRow label={m.transactionRef} value={receipt.transactionRef || '—'} mono />
          <DetailRow label={m.recordedBy} value={localizeUserName(receipt.confirmedByName, lang) || '—'} />
          {receipt.inspectionGrade && <DetailRow label={m.grade} value={receipt.inspectionGrade} />}
          {receipt.moisturePercent != null && <DetailRow label={m.moisture} value={`${receipt.moisturePercent}%`} />}
          {receipt.notes && (
            <div className="sm:col-span-2">
              <DetailRow label={m.notes} value={receipt.notes} />
            </div>
          )}
        </div>

        <div className="border-t border-[#dce6de] bg-[#f8faf8] px-5 py-3 text-xs text-[#476050]">
          {m.demoNote}
        </div>

        <div className="flex flex-wrap justify-end gap-2 border-t border-[#dce6de] px-5 py-4">
          <button
            type="button"
            onClick={handleDownload}
            className="inline-flex items-center gap-2 rounded-xl border border-[#cfdcd1] bg-white px-4 py-2 text-sm font-bold text-[#16241b] hover:bg-[#f4f8f4]"
          >
            <Download className="h-4 w-4" />
            {m.downloadReceipt}
          </button>
          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex items-center gap-2 rounded-xl bg-[#1d6338] px-4 py-2 text-sm font-bold text-white hover:bg-[#17512d]"
          >
            <Printer className="h-4 w-4" />
            {m.printReceipt}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-[#cfdcd1] px-4 py-2 text-sm font-semibold text-[#476050] hover:bg-[#f4f8f4]"
          >
            {m.close}
          </button>
        </div>
      </div>
    </div>
  );
}

function DetailRow({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="rounded-xl border border-[#dce6de] bg-[#f8faf8] px-3 py-2">
      <p className="text-[11px] font-semibold uppercase tracking-wide text-[#52685a]">{label}</p>
      <p className={`mt-0.5 font-bold text-[#16241b] ${mono ? 'font-mono text-xs' : ''}`}>{value}</p>
    </div>
  );
}
