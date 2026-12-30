import { useEffect, useState } from 'react';
import { ReceiptIndianRupee, CheckCircle2, Clock, FileText } from 'lucide-react';
import type { AppLang, BookingItem, PaymentReceipt } from '../types';
import { getMasterCopy } from '../i18n/masterCopy';
import {
  getCentreName,
  localizeCropField,
  localizeInspectionStatus,
  localizePaymentMethod,
  localizePaymentStatus,
} from '../i18n/localize';
import { PaymentReceiptModal } from './PaymentReceiptModal';

interface PaymentsViewProps {
  payments: PaymentReceipt[];
  bookings: BookingItem[];
  lang: AppLang;
  onRefresh: () => void;
  initialReceiptCode?: string | null;
}

export function PaymentsView({
  payments,
  bookings,
  lang,
  onRefresh,
  initialReceiptCode,
}: PaymentsViewProps) {
  const m = getMasterCopy(lang);
  const [selectedReceipt, setSelectedReceipt] = useState<PaymentReceipt | null>(null);

  useEffect(() => {
    onRefresh();
  }, [onRefresh]);

  useEffect(() => {
    if (initialReceiptCode) {
      const found = payments.find((p) => p.paymentCode === initialReceiptCode);
      if (found) setSelectedReceipt(found);
    }
  }, [initialReceiptCode, payments]);

  const totalReceived = payments.reduce((sum, p) => sum + (p.totalAmount || 0), 0);
  const pendingBookings = bookings.filter(
    (b) => b.inspectionStatus === 'accepted' && b.paymentStatus !== 'paid' && b.status !== 'cancelled'
  );

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-[#cfdcd1] bg-white p-5 shadow-xs">
        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-green-100 text-[#1d6338]">
            <ReceiptIndianRupee className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-xl font-extrabold text-[#16241b] sm:text-2xl">{m.payments.title}</h1>
            <p className="mt-1 text-sm text-[#476050]">{m.payments.subtitle}</p>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-green-200 bg-green-50 p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-[#1d6338]">{m.payments.totalPaid}</p>
            <p className="mt-1 text-2xl font-extrabold text-[#0f3d21]">
              ₹{totalReceived.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </p>
          </div>
          <div className="rounded-xl border border-[#dce6de] bg-[#f8faf8] p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-[#476050]">{m.payments.completedCount}</p>
            <p className="mt-1 text-2xl font-extrabold text-[#16241b]">{payments.length}</p>
          </div>
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-[#92400e]">{m.payments.pendingSettlements}</p>
            <p className="mt-1 text-2xl font-extrabold text-[#92400e]">{pendingBookings.length}</p>
          </div>
        </div>
      </div>

      {pendingBookings.length > 0 && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-5">
          <h2 className="flex items-center gap-2 text-base font-extrabold text-[#92400e]">
            <Clock className="h-5 w-5" />
            {m.payments.pendingSettlements}
          </h2>
          <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
            {pendingBookings.map((b) => (
              <div key={b.id} className="rounded-xl border border-amber-200 bg-white p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-bold text-[#16241b]">{b.bookingCode}</span>
                  <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-bold text-[#92400e]">
                    {localizePaymentStatus('pending', lang)}
                  </span>
                </div>
                <p className="mt-1.5 text-sm font-bold text-[#16241b]">
                  {localizeCropField(b, lang)} · {b.acceptedWeightKg ?? b.quantityKg ?? b.quantityQtl * 100} {m.capacity.kgUnit}
                </p>
                <p className="mt-0.5 text-xs text-[#476050]">
                  {getCentreName({ id: b.centreId, name: b.centreName || '', nameTe: b.centreNameTe }, lang)}
                </p>
                <p className="mt-2 text-xs font-semibold text-[#1d6338]">
                  {m.inspection.statusLabel}: {localizeInspectionStatus(b.inspectionStatus, lang)}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="rounded-2xl border border-[#cfdcd1] bg-white p-5 shadow-xs">
        <h2 className="mb-4 flex items-center gap-2 text-lg font-extrabold text-[#16241b]">
          <FileText className="h-5 w-5 text-[#1d6338]" />
          {m.payments.title}
        </h2>
        {payments.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#cfdcd1] bg-[#f8faf8] p-8 text-center text-sm text-[#476050]">
            {m.payments.noPayments}
          </div>
        ) : (
          <div className="space-y-3">
            {payments.map((p) => (
              <div
                key={p.paymentCode}
                className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#dce6de] bg-[#f8faf8] p-4"
              >
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-extrabold text-[#0f3d21]">{p.paymentCode}</span>
                    <span className="font-mono text-xs text-[#476050]">({p.bookingCode})</span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-green-100 px-2.5 py-0.5 text-xs font-bold text-[#1d6338]">
                      <CheckCircle2 className="h-3 w-3" />
                      {localizePaymentStatus('paid', lang)}
                    </span>
                  </div>
                  <p className="text-sm font-bold text-[#16241b]">
                    {localizeCropField(p, lang)} · {p.acceptedWeightKg.toLocaleString('en-IN')} {m.capacity.kgUnit} × ₹{p.approvedPricePerKg.toFixed(2)}
                  </p>
                  <p className="text-xs text-[#476050]">
                    {getCentreName({ id: p.centreId, name: p.centreName, nameTe: p.centreNameTe }, lang)} ·{' '}
                    {localizePaymentMethod(p.paymentMethod, lang)} · {p.paymentDate}
                    {p.transactionRef ? ` · ${p.transactionRef}` : ''}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <p className="text-lg font-extrabold text-[#0f3d21]">
                    ₹{p.totalAmount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </p>
                  <button
                    type="button"
                    onClick={() => setSelectedReceipt(p)}
                    className="rounded-xl bg-[#1d6338] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#17512d]"
                  >
                    {m.payments.viewReceipt}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {selectedReceipt && (
        <PaymentReceiptModal
          receipt={selectedReceipt}
          lang={lang}
          onClose={() => setSelectedReceipt(null)}
        />
      )}
    </div>
  );
}
