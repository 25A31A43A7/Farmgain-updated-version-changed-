import { useEffect, useState } from 'react';
import { Compass, AlertTriangle, Navigation, CalendarCheck2 } from 'lucide-react';
import type { AppLang, CentreItem, CropItem } from '../types';
import { getCropLabel, type Translations } from '../i18n/translations';
import {
  getCentreName,
  getCentreTypeLabel,
  localizePlace,
  localizeStatus,
  localizeUnit,
} from '../i18n/localize';
import type { WeightUnit } from '../utils/agro';
import { apiFetch } from '../lib/auth-client';

interface RecOption {
  id: number;
  name: string;
  type: string;
  channelKind: string;
  status: string;
  village: string;
  district: string;
  lat: number;
  lng: number;
  distanceKm: number;
  cropPricePerQtl: number | null;
  cropPricePerKg: number | null;
  cropPriceType: string;
  warnings: string[];
  matchReason: string;
}

interface RecResponse {
  crop: CropItem;
  quantityKg: number;
  primary: RecOption[];
  alternatives: RecOption[];
  summaryNote: string;
}

interface RecommendationViewProps {
  lang: AppLang;
  t: Translations;
  crops: CropItem[];
  centres: CentreItem[];
  initialCropSlug: string;
  onBookCentre: (centreId: number, cropSlug: string) => void;
}

export function RecommendationView({
  lang,
  t,
  crops,
  centres,
  initialCropSlug,
  onBookCentre,
}: RecommendationViewProps) {
  const [cropSlug, setCropSlug] = useState(initialCropSlug || 'curry-leaves');
  const [quantity, setQuantity] = useState('5');
  const [unit, setUnit] = useState<WeightUnit>('quintal');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<RecResponse | null>(null);
  const [error, setError] = useState('');

  const centreMap = new Map(centres.map((c) => [c.id, c]));
  const kmUnit = lang === 'te' ? 'కి.మీ.' : lang === 'hi' ? 'किमी' : 'km';
  const qtlUnit = localizeUnit('qtl', lang);
  const kgUnit = localizeUnit('kg', lang);

  useEffect(() => {
    if (initialCropSlug) setCropSlug(initialCropSlug);
  }, [initialCropSlug]);

  const fetchAdvice = async (slugToUse: string, qtyVal: string, unitVal: WeightUnit) => {
    const qty = Number(qtyVal);
    if (!Number.isFinite(qty) || qty <= 0) {
      setError(t.advice.invalidQty);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const res = await apiFetch('/api/recommendations', {
        method: 'POST',
        body: JSON.stringify({
          cropSlug: slugToUse,
          quantity: qty,
          unit: unitVal,
          lat: 16.99,
          lng: 81.78,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || t.advice.noMatches);
      setResult(data);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : t.advice.noMatches);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (crops.length > 0) {
      fetchAdvice(cropSlug, quantity, unit);
    }
  }, [crops.length]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchAdvice(cropSlug, quantity, unit);
  };

  const getLocalizedSummary = (crop: CropItem) => {
    if (crop.procurementType === 'msp') return t.advice.mspSummary;
    if (crop.procurementType === 'frp') return t.advice.frpSummary;
    return t.advice.marketplaceSummary;
  };

  const getLocalizedReason = (crop: CropItem) => {
    if (crop.procurementType === 'msp') return t.advice.mspReason;
    if (crop.procurementType === 'frp') return t.advice.frpReason;
    return t.advice.marketplaceReason;
  };

  const localizeWarning = (w: string) => {
    const low = w.toLowerCase();
    if (low.includes('minimum') || low.includes('lot')) return t.advice.minLotWarn;
    if (low.includes('capacity') || low.includes('low')) return t.advice.lowCapWarn;
    if (low.includes('paused') || low.includes('closed') || low.includes('inactive')) {
      return t.advice.inactiveWarn;
    }
    return w;
  };

  const renderCard = (opt: RecOption, crop: CropItem) => {
    const matched = centreMap.get(opt.id);
    const displayName = matched ? getCentreName(matched, lang) : opt.name;
    return (
      <div key={opt.id} className="rounded-2xl border border-[#dce6de] bg-white p-5 space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="text-base font-bold text-[#16241b]">{displayName}</h3>
            <p className="text-xs font-medium text-[#1d6338]">
              {getCentreTypeLabel(opt.type, lang)} · {localizePlace(opt.village, lang)},{' '}
              {localizePlace(opt.district, lang)}
            </p>
          </div>
          <span className="text-xs font-semibold text-[#3f5445] tabular-nums shrink-0">
            {opt.distanceKm} {kmUnit}
          </span>
        </div>
        <p className="text-xs text-[#4b6052]">{getLocalizedReason(crop)}</p>
        {opt.cropPricePerQtl != null && (
          <p className="text-sm font-semibold text-[#16241b] tabular-nums">
            {t.advice.price}: ₹{opt.cropPricePerQtl}/{qtlUnit} (₹{opt.cropPricePerKg}/{kgUnit}) ·{' '}
            <span className="text-xs font-normal text-[#5d7163]">
              {localizeStatus(opt.cropPriceType, lang)}
            </span>
          </p>
        )}
        {opt.warnings.map((w, idx) => (
          <p
            key={idx}
            className="flex items-center gap-1.5 text-xs text-[#92400e] bg-[#fef3c7] rounded-lg px-2.5 py-1.5"
          >
            <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
            {localizeWarning(w)}
          </p>
        ))}
        <div className="flex items-center gap-2 pt-1">
          <button
            type="button"
            onClick={() => onBookCentre(opt.id, cropSlug)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#1d6338] px-4 py-2 text-xs font-semibold text-white hover:bg-[#17512d] cursor-pointer"
          >
            <CalendarCheck2 className="w-3.5 h-3.5" />
            {t.advice.bookHere}
          </button>
          <a
            href={`https://www.google.com/maps/dir/?api=1&destination=${opt.lat},${opt.lng}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#cfdcd1] px-4 py-2 text-xs font-semibold text-[#1d6338] hover:bg-[#f2f7f3]"
          >
            <Navigation className="w-3.5 h-3.5" />
            {t.centres.directions}
          </a>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#16241b]">{t.advice.title}</h1>
        <p className="text-sm text-[#54685a] mt-1">{t.advice.subtitle}</p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-[#dce6de] bg-white p-5 grid grid-cols-1 md:grid-cols-4 gap-3 items-end"
      >
        <div className="md:col-span-2">
          <label className="block text-xs font-semibold text-[#3f5445] mb-1">
            {t.advice.selectCrop}
          </label>
          <select
            value={cropSlug}
            onChange={(e) => setCropSlug(e.target.value)}
            className="w-full rounded-xl border border-[#cfdcd1] bg-white px-3 py-2 text-sm"
          >
            {crops.map((c) => (
              <option key={c.slug} value={c.slug}>
                {getCropLabel(c, lang)} (
                {c.procurementType === 'msp'
                  ? t.crops.mspEligible
                  : c.procurementType === 'frp'
                    ? t.crops.frpSystem
                    : t.crops.marketplaceOnly}
                )
              </option>
            ))}
          </select>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="block text-xs font-semibold text-[#3f5445] mb-1">
              {t.advice.quantity}
            </label>
            <input
              type="number"
              min="0.1"
              step="any"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              className="w-full rounded-xl border border-[#cfdcd1] px-3 py-2 text-sm tabular-nums"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#3f5445] mb-1">
              {t.advice.unit}
            </label>
            <select
              value={unit}
              onChange={(e) => setUnit(e.target.value as WeightUnit)}
              className="w-full rounded-xl border border-[#cfdcd1] bg-white px-3 py-2 text-sm"
            >
              <option value="gram">{localizeUnit('gram', lang)}</option>
              <option value="kg">{localizeUnit('kg', lang)}</option>
              <option value="quintal">{localizeUnit('quintal', lang)}</option>
              <option value="tonne">{localizeUnit('tonne', lang)}</option>
            </select>
          </div>
        </div>
        <button
          type="submit"
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#1d6338] px-4 py-2 text-sm font-semibold text-white hover:bg-[#17512d] disabled:opacity-60 cursor-pointer"
        >
          <Compass className="w-4 h-4" />
          {loading ? t.advice.checking : t.advice.getAdvice}
        </button>
      </form>

      {error && (
        <div className="rounded-xl bg-[#fee2e2] text-[#991b1b] px-4 py-3 text-sm">{error}</div>
      )}

      {result && (
        <div className="space-y-5">
          <div className="rounded-2xl border border-[#cfe0d2] bg-[#f1f7f2] p-4 space-y-1">
            <p className="text-sm font-semibold text-[#16241b] tabular-nums">
              {getCropLabel(result.crop, lang)} · {result.quantityKg.toLocaleString()} {kgUnit} (
              {(result.quantityKg / 100).toFixed(2)} {qtlUnit})
            </p>
            <p className="text-sm text-[#2c4a35]">{getLocalizedSummary(result.crop)}</p>
          </div>

          <div className="space-y-3">
            <h2 className="text-base font-bold text-[#16241b]">{t.advice.primaryOptions}</h2>
            {result.primary.length === 0 ? (
              <p className="text-sm text-[#596e5f]">{t.advice.noMatches}</p>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {result.primary.map((opt) => renderCard(opt, result.crop))}
              </div>
            )}
          </div>

          {result.alternatives.length > 0 && (
            <div className="space-y-3">
              <h2 className="text-base font-bold text-[#16241b]">{t.advice.alternatives}</h2>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {result.alternatives.map((opt) => renderCard(opt, result.crop))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
