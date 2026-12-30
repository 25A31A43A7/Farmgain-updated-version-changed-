import { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from 'recharts';
import { Calculator } from 'lucide-react';
import type { AppLang, CropItem, MarketPriceItem } from '../types';
import { getCropLabel, type Translations } from '../i18n/translations';
import { localizePlace, localizeSourceLabel } from '../i18n/localize';
import { convertAllUnits, type WeightUnit } from '../utils/agro';

interface PricesAndConverterViewProps {
  lang: AppLang;
  t: Translations;
  prices: MarketPriceItem[];
  crops: CropItem[];
}

export function PricesAndConverterView({ lang, t, prices, crops }: PricesAndConverterViewProps) {
  const [unitMode, setUnitMode] = useState<'qtl' | 'kg'>('qtl');
  const [districtFilter, setDistrictFilter] = useState('');
  const [cropFilter, setCropFilter] = useState('');
  const [convValue, setConvValue] = useState('5');
  const [convUnit, setConvUnit] = useState<WeightUnit>('quintal');

  const cropMap = useMemo(() => new Map(crops.map((c) => [c.slug, c])), [crops]);

  const getCropName = (slug: string, fallback?: string) => {
    const c = cropMap.get(slug);
    return c ? getCropLabel(c, lang) : fallback || slug;
  };

  const localizeMarketName = (marketName: string, district: string) => {
    if (lang === 'en') return marketName;
    const locDist = localizePlace(district, lang);
    if (lang === 'te') {
      if (marketName.toLowerCase().includes('rythu bazaar')) return `${locDist} రైతు బజార్`;
      if (marketName.toLowerCase().includes('wholesale')) return `${locDist} హోల్‌సేల్ మార్కెట్`;
      if (marketName.toLowerCase().includes('rbk')) return `${locDist} రైతు భరోసా కేంద్రం`;
      if (marketName.toLowerCase().includes('mill')) return `${locDist} మిల్లు`;
      return `${locDist} మార్కెట్`;
    }
    if (marketName.toLowerCase().includes('rythu bazaar')) return `${locDist} रैतू बाज़ार`;
    if (marketName.toLowerCase().includes('wholesale')) return `${locDist} थोक मंडी`;
    if (marketName.toLowerCase().includes('rbk')) return `${locDist} रैतू भरोसा केंद्र`;
    if (marketName.toLowerCase().includes('mill')) return `${locDist} मिल`;
    return `${locDist} बाज़ार`;
  };

  const districts = useMemo(
    () => Array.from(new Set(prices.map((p) => p.district))).sort(),
    [prices]
  );

  const cropOptions = useMemo(
    () =>
      Array.from(
        new Map(prices.map((p) => [p.cropSlug, getCropName(p.cropSlug, p.cropNameEn)])).entries()
      ),
    [prices, cropMap, lang]
  );

  const filtered = useMemo(
    () =>
      prices.filter((p) => {
        if (districtFilter && p.district !== districtFilter) return false;
        if (cropFilter && p.cropSlug !== cropFilter) return false;
        return true;
      }),
    [prices, districtFilter, cropFilter]
  );

  const scale = (val: number | null) => {
    if (val == null) return null;
    return unitMode === 'kg' ? Math.round((val / 100) * 100) / 100 : val;
  };

  const chartData = useMemo(
    () =>
      filtered.slice(0, 8).map((p) => ({
        name: getCropName(p.cropSlug, p.cropNameEn),
        msp: scale(p.mspPerQtl) ?? 0,
        wholesale: scale(p.wholesalePerQtl) ?? 0,
        privateBuyer: scale(p.privateBuyerPerQtl) ?? 0,
      })),
    [filtered, unitMode, cropMap, lang]
  );

  const converted = useMemo(() => {
    const num = Number(convValue);
    return convertAllUnits(Number.isFinite(num) && num >= 0 ? num : 0, convUnit);
  }, [convValue, convUnit]);

  const unitLabel = unitMode === 'kg' ? t.prices.perKg : t.prices.perQuintal;
  const locale = lang === 'te' ? 'te-IN' : lang === 'hi' ? 'hi-IN' : 'en-IN';

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#16241b]">{t.prices.title}</h1>
          <p className="text-sm text-[#54685a] mt-1">{t.prices.subtitle}</p>
        </div>
        <div className="inline-flex rounded-xl border border-[#cfdcd1] bg-white p-1">
          <button
            type="button"
            onClick={() => setUnitMode('qtl')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
              unitMode === 'qtl' ? 'bg-[#1d6338] text-white' : 'text-[#3a5040]'
            }`}
          >
            {t.prices.perQuintal}
          </button>
          <button
            type="button"
            onClick={() => setUnitMode('kg')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
              unitMode === 'kg' ? 'bg-[#1d6338] text-white' : 'text-[#3a5040]'
            }`}
          >
            {t.prices.perKg}
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <select
          value={districtFilter}
          onChange={(e) => setDistrictFilter(e.target.value)}
          aria-label={t.prices.allDistricts}
          className="rounded-xl border border-[#d2dfd4] bg-white px-3 py-2 text-sm"
        >
          <option value="">{t.prices.allDistricts}</option>
          {districts.map((d) => (
            <option key={d} value={d}>
              {localizePlace(d, lang)}
            </option>
          ))}
        </select>
        <select
          value={cropFilter}
          onChange={(e) => setCropFilter(e.target.value)}
          aria-label={t.prices.allCrops}
          className="rounded-xl border border-[#d2dfd4] bg-white px-3 py-2 text-sm"
        >
          <option value="">{t.prices.allCrops}</option>
          {cropOptions.map(([slug, label]) => (
            <option key={slug} value={slug}>
              {label}
            </option>
          ))}
        </select>
      </div>

      {/* Recharts Comparison */}
      <div className="rounded-2xl border border-[#dce6de] bg-white p-5">
        <p className="text-xs text-[#5d7163] mb-4">{t.prices.sourceNote}</p>
        <div className="h-[300px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 8, right: 16, left: 0, bottom: 8 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e4ece5" />
              <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#3f5445' }} />
              <YAxis tick={{ fontSize: 12, fill: '#3f5445' }} />
              <Tooltip
                formatter={(value: unknown) =>
                  `₹${Number(value ?? 0).toLocaleString(locale)} (${unitLabel})`
                }
              />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Bar dataKey="msp" name={t.prices.msp} fill="#1d6338" radius={[4, 4, 0, 0]} />
              <Bar
                dataKey="wholesale"
                name={t.prices.wholesale}
                fill="#ca8a04"
                radius={[4, 4, 0, 0]}
              />
              <Bar
                dataKey="privateBuyer"
                name={t.prices.privateBuyer}
                fill="#2563eb"
                radius={[4, 4, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Price Table */}
      <div className="rounded-2xl border border-[#dce6de] bg-white overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-[#f4f8f4] text-xs font-semibold text-[#3f5445] border-b border-[#e1eae2]">
            <tr>
              <th className="px-4 py-3">{t.prices.cropCol}</th>
              <th className="px-4 py-3">{t.prices.marketCol}</th>
              <th className="px-4 py-3 text-right">{t.prices.msp}</th>
              <th className="px-4 py-3 text-right">{t.prices.procurement}</th>
              <th className="px-4 py-3 text-right">{t.prices.wholesale}</th>
              <th className="px-4 py-3 text-right">{t.prices.privateBuyer}</th>
              <th className="px-4 py-3">{t.prices.sourceCol}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#edf2ee]">
            {filtered.map((row) => (
              <tr key={row.id} className="hover:bg-[#fafcfa]">
                <td className="px-4 py-3 font-semibold text-[#16241b]">
                  {getCropName(row.cropSlug, row.cropNameEn)}
                </td>
                <td className="px-4 py-3 text-[#4b6052]">
                  {localizeMarketName(row.marketName, row.district)}
                  <div className="text-xs text-[#6d8273]">
                    {localizePlace(row.district, lang)} · {row.recordedDate}
                  </div>
                </td>
                <td className="px-4 py-3 text-right tabular-nums text-[#165b33] font-medium">
                  {row.mspPerQtl != null ? `₹${scale(row.mspPerQtl)}` : '—'}
                </td>
                <td className="px-4 py-3 text-right tabular-nums">
                  {row.procurementPerQtl != null ? `₹${scale(row.procurementPerQtl)}` : '—'}
                </td>
                <td className="px-4 py-3 text-right tabular-nums">
                  {row.wholesalePerQtl != null ? `₹${scale(row.wholesalePerQtl)}` : '—'}
                </td>
                <td className="px-4 py-3 text-right tabular-nums">
                  {row.privateBuyerPerQtl != null ? `₹${scale(row.privateBuyerPerQtl)}` : '—'}
                </td>
                <td className="px-4 py-3 text-xs text-[#596e5f]">
                  {localizeSourceLabel(row.sourceLabel, lang)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Agricultural Unit Converter */}
      <section className="rounded-2xl border border-[#dce6de] bg-white p-5 space-y-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#ebf3ec] flex items-center justify-center text-[#1d6338] shrink-0">
            <Calculator className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-[#16241b]">{t.prices.converterTitle}</h2>
            <p className="text-xs text-[#54685a] mt-0.5">{t.prices.converterSubtitle}</p>
          </div>
        </div>
        <div className="flex flex-col sm:flex-row gap-3 max-w-md">
          <input
            type="number"
            min="0"
            step="any"
            value={convValue}
            onChange={(e) => setConvValue(e.target.value)}
            aria-label={t.prices.converterTitle}
            className="flex-1 rounded-xl border border-[#cfdcd1] px-3 py-2 text-sm tabular-nums"
          />
          <select
            value={convUnit}
            onChange={(e) => setConvUnit(e.target.value as WeightUnit)}
            aria-label={t.advice.unit}
            className="rounded-xl border border-[#cfdcd1] bg-white px-3 py-2 text-sm"
          >
            <option value="gram">{t.prices.grams}</option>
            <option value="kg">{t.prices.kg}</option>
            <option value="quintal">{t.prices.quintals}</option>
            <option value="tonne">{t.prices.tonnes}</option>
          </select>
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="rounded-xl bg-[#f5f9f6] border border-[#e3ece5] p-3">
            <p className="text-xs text-[#596e5f]">{t.prices.grams}</p>
            <p className="text-xl font-bold text-[#16241b] tabular-nums mt-0.5">
              {converted.gram.toLocaleString(locale, { maximumFractionDigits: 2 })}
            </p>
          </div>
          <div className="rounded-xl bg-[#f5f9f6] border border-[#e3ece5] p-3">
            <p className="text-xs text-[#596e5f]">{t.prices.kg}</p>
            <p className="text-xl font-bold text-[#16241b] tabular-nums mt-0.5">
              {converted.kg.toLocaleString(locale, { maximumFractionDigits: 3 })}
            </p>
          </div>
          <div className="rounded-xl bg-[#f5f9f6] border border-[#e3ece5] p-3">
            <p className="text-xs text-[#596e5f]">{t.prices.quintals}</p>
            <p className="text-xl font-bold text-[#16241b] tabular-nums mt-0.5">
              {converted.quintal.toLocaleString(locale, { maximumFractionDigits: 4 })}
            </p>
          </div>
          <div className="rounded-xl bg-[#f5f9f6] border border-[#e3ece5] p-3">
            <p className="text-xs text-[#596e5f]">{t.prices.tonnes}</p>
            <p className="text-xl font-bold text-[#16241b] tabular-nums mt-0.5">
              {converted.tonne.toLocaleString(locale, { maximumFractionDigits: 5 })}
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
