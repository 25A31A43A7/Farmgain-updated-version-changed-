import { useMemo, useState } from 'react';
import { Search, ArrowRight } from 'lucide-react';
import type { AppLang, CropCategory, CropItem } from '../types';
import { getCropLabel, getCropNote, type Translations } from '../i18n/translations';
import { getCentreTypeLabel, localizeSeason, localizeUnit } from '../i18n/localize';
import { AgroImage } from './AgroImage';

interface CropCatalogueViewProps {
  lang: AppLang;
  t: Translations;
  categories: CropCategory[];
  crops: CropItem[];
  onCheckAdvice: (cropSlug: string) => void;
}

export function CropCatalogueView({
  lang,
  t,
  categories,
  crops,
  onCheckAdvice,
}: CropCatalogueViewProps) {
  const [search, setSearch] = useState('');
  const [categorySlug, setCategorySlug] = useState('');
  const [procurementFilter, setProcurementFilter] = useState('');

  const catImageMap = useMemo(
    () => new Map(categories.map((c) => [c.slug, c.imageUrl])),
    [categories]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return crops.filter((c) => {
      if (categorySlug && c.categorySlug !== categorySlug) return false;
      if (procurementFilter && c.procurementType !== procurementFilter) return false;
      if (q) {
        return (
          c.nameEn.toLowerCase().includes(q) ||
          c.nameTe.toLowerCase().includes(q) ||
          c.nameHi.toLowerCase().includes(q) ||
          c.categorySlug.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [crops, search, categorySlug, procurementFilter]);

  const catLabel = (cat: CropCategory) =>
    lang === 'te' ? cat.nameTe : lang === 'hi' ? cat.nameHi : cat.nameEn;

  const typeLabel = (pType: string) => {
    if (pType === 'msp') return t.crops.mspEligible;
    if (pType === 'frp') return t.crops.frpSystem;
    return t.crops.marketplaceOnly;
  };

  const typeClass = (pType: string) => {
    if (pType === 'msp') return 'text-[#165b33]';
    if (pType === 'frp') return 'text-[#92400e]';
    return 'text-[#1e40af]';
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#16241b]">{t.crops.title}</h1>
        <p className="text-sm text-[#54685a] mt-1">{t.crops.subtitle}</p>
      </div>

      {/* Filters */}
      <div className="rounded-2xl border border-[#dce6de] bg-white p-4 flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#6d8273] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t.crops.searchPlaceholder}
            className="w-full rounded-xl border border-[#d2dfd4] pl-9 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1d6338]/30"
          />
        </div>
        <select
          value={categorySlug}
          onChange={(e) => setCategorySlug(e.target.value)}
          aria-label={t.crops.allCategories}
          className="rounded-xl border border-[#d2dfd4] px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#1d6338]/30"
        >
          <option value="">{t.crops.allCategories}</option>
          {categories.map((cat) => (
            <option key={cat.slug} value={cat.slug}>
              {catLabel(cat)}
            </option>
          ))}
        </select>
        <select
          value={procurementFilter}
          onChange={(e) => setProcurementFilter(e.target.value)}
          aria-label={t.crops.allTypes}
          className="rounded-xl border border-[#d2dfd4] px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#1d6338]/30"
        >
          <option value="">{t.crops.allTypes}</option>
          <option value="msp">{t.crops.mspEligible}</option>
          <option value="frp">{t.crops.frpSystem}</option>
          <option value="marketplace">{t.crops.marketplaceOnly}</option>
        </select>
      </div>

      {/* Category visual strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {categories.slice(0, 5).map((cat) => (
          <button
            key={cat.slug}
            type="button"
            onClick={() => setCategorySlug(cat.slug === categorySlug ? '' : cat.slug)}
            className={`group overflow-hidden rounded-xl border text-left transition cursor-pointer ${
              categorySlug === cat.slug ? 'border-[#1d6338] ring-2 ring-[#1d6338]/20' : 'border-[#dce6de] bg-white'
            }`}
          >
            <AgroImage
              src={cat.imageUrl}
              alt={catLabel(cat)}
              className="h-20 w-full object-cover group-hover:scale-105 transition duration-300"
            />
            <p className="p-2.5 text-xs font-semibold text-[#16241b] truncate">{catLabel(cat)}</p>
          </button>
        ))}
      </div>

      <p className="text-xs text-[#5d7062] tabular-nums">
        {t.crops.showingCount
          .replace('{shown}', String(filtered.length))
          .replace('{total}', String(crops.length))}
      </p>

      {/* Crop Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {filtered.map((crop) => (
          <article
            key={crop.slug}
            className="rounded-2xl border border-[#dce6de] bg-white overflow-hidden flex flex-col"
          >
            <AgroImage
              src={catImageMap.get(crop.categorySlug) || ''}
              alt={getCropLabel(crop, lang)}
              className="h-32 w-full object-cover"
            />
            <div className="p-4 flex-1 flex flex-col justify-between gap-3">
              <div className="space-y-1.5">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-base font-bold text-[#16241b]">{getCropLabel(crop, lang)}</h3>
                  <span className={`text-xs font-semibold shrink-0 ${typeClass(crop.procurementType)}`}>
                    {typeLabel(crop.procurementType)}
                  </span>
                </div>
                <p className="text-xs text-[#596e5f] leading-relaxed">{getCropNote(crop, lang)}</p>
                <div className="text-xs text-[#4b6052] pt-1 space-y-0.5">
                  <p>
                    <span className="font-semibold">{t.crops.season}:</span>{' '}
                    {localizeSeason(crop.season, lang)} ·{' '}
                    <span className="font-semibold">{t.crops.unit}:</span>{' '}
                    {localizeUnit(crop.defaultUnit, lang)}
                  </p>
                  <p>
                    <span className="font-semibold">{t.crops.channels}:</span>{' '}
                    {crop.sellingChannels.map((ch) => getCentreTypeLabel(ch, lang)).join(', ')}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onCheckAdvice(crop.slug)}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#eef5ef] px-3 py-2 text-xs font-semibold text-[#1d6338] hover:bg-[#dfeee1] transition cursor-pointer"
              >
                {t.crops.checkAdvice}
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
