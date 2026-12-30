import { useMemo, useState } from 'react';
import {
  Search,
  MapPin,
  Phone,
  Clock,
  Navigation,
  CalendarCheck2,
  LocateFixed,
} from 'lucide-react';
import type { AppLang, CentreItem, CropItem } from '../types';
import { getCropLabel, type Translations } from '../i18n/translations';
import {
  formatOpeningHours,
  formatSingleTime,
  getCentreName,
  getCentreTypeLabel,
  localizePlace,
  localizeStatus,
  localizeUnit,
} from '../i18n/localize';
import { CentresMap } from './CentresMap';
import { computeIntakeForecast, haversineKm } from '../utils/agro';

interface CentresDiscoveryViewProps {
  mode: 'procurement' | 'marketplace';
  lang: AppLang;
  t: Translations;
  centres: CentreItem[];
  crops: CropItem[];
  mapsFailed: boolean;
  onBookCentre: (centreId: number, cropSlug?: string) => void;
}

export function CentresDiscoveryView({
  mode,
  lang,
  t,
  centres,
  crops,
  mapsFailed,
  onBookCentre,
}: CentresDiscoveryViewProps) {
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [cropFilter, setCropFilter] = useState('');
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [showMap, setShowMap] = useState(true);
  const [userCoords, setUserCoords] = useState<{ lat: number; lng: number } | null>(null);

  const cropMap = useMemo(() => new Map(crops.map((c) => [c.slug, c])), [crops]);

  const channelCentres = useMemo(
    () => centres.filter((c) => c.channelKind === mode),
    [centres, mode]
  );

  const typeOptions = useMemo(
    () => Array.from(new Set(channelCentres.map((c) => c.type))),
    [channelCentres]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    let list = channelCentres.map((c) => ({
      ...c,
      distanceKm: userCoords ? haversineKm(userCoords.lat, userCoords.lng, c.lat, c.lng) : c.distanceKm,
    }));

    if (typeFilter) list = list.filter((c) => c.type === typeFilter);
    if (cropFilter) list = list.filter((c) => c.acceptedCrops.some((a) => a.cropSlug === cropFilter));
    if (q) {
      list = list.filter(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          (c.nameTe || '').toLowerCase().includes(q) ||
          c.village.toLowerCase().includes(q) ||
          c.district.toLowerCase().includes(q) ||
          c.pincode.toLowerCase().includes(q) ||
          c.address.toLowerCase().includes(q)
      );
    }

    if (userCoords) {
      list.sort((a, b) => (a.distanceKm ?? 9999) - (b.distanceKm ?? 9999));
    }
    return list;
  }, [channelCentres, search, typeFilter, cropFilter, userCoords]);

  const handleLocate = () => {
    if (!navigator.geolocation) {
      setUserCoords({ lat: 16.99, lng: 81.78 });
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => setUserCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      () => setUserCoords({ lat: 16.99, lng: 81.78 }),
      { timeout: 6000 }
    );
  };

  const qtlUnit = localizeUnit('qtl', lang);
  const kmLabel = lang === 'te' ? 'కి.మీ.' : lang === 'hi' ? 'किमी' : 'km';

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#16241b]">
            {mode === 'procurement' ? t.centres.procurementTitle : t.centres.marketplaceTitle}
          </h1>
          <p className="text-sm text-[#54685a] mt-1">
            {mode === 'procurement' ? t.centres.procurementSubtitle : t.centres.marketplaceSubtitle}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleLocate}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#cfdcd1] bg-white px-3 py-2 text-xs font-semibold text-[#1d6338] hover:bg-[#f0f6f1] cursor-pointer"
          >
            <LocateFixed className="w-4 h-4" />
            {t.centres.useMyLocation}
          </button>
          <button
            type="button"
            onClick={() => setShowMap((v) => !v)}
            className="rounded-xl border border-[#cfdcd1] bg-white px-3 py-2 text-xs font-semibold text-[#2a4232] hover:bg-[#f0f6f1] cursor-pointer"
          >
            {showMap ? t.centres.listView : t.centres.mapView}
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="rounded-2xl border border-[#dce6de] bg-white p-4 flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#6d8273] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t.centres.searchPlaceholder}
            className="w-full rounded-xl border border-[#d2dfd4] pl-9 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1d6338]/30"
          />
        </div>
        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          aria-label={t.centres.allTypes}
          className="rounded-xl border border-[#d2dfd4] px-3 py-2 text-sm bg-white"
        >
          <option value="">{t.centres.allTypes}</option>
          {typeOptions.map((tp) => (
            <option key={tp} value={tp}>
              {getCentreTypeLabel(tp, lang)}
            </option>
          ))}
        </select>
        <select
          value={cropFilter}
          onChange={(e) => setCropFilter(e.target.value)}
          aria-label={t.centres.allCrops}
          className="rounded-xl border border-[#d2dfd4] px-3 py-2 text-sm bg-white"
        >
          <option value="">{t.centres.allCrops}</option>
          {crops.map((crop) => (
            <option key={crop.slug} value={crop.slug}>
              {getCropLabel(crop, lang)}
            </option>
          ))}
        </select>
      </div>

      {showMap && (
        <CentresMap
          centres={filtered}
          selectedId={selectedId}
          onSelect={(id) => setSelectedId(id || null)}
          fallbackNotice={t.centres.fallbackNotice}
          mapsFailed={mapsFailed}
          lang={lang}
          directionsLabel={t.centres.directions}
        />
      )}

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-[#dce6de] bg-white p-8 text-center text-sm text-[#596e5f]">
          {t.centres.noResults}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {filtered.map((centre) => {
            const fc = computeIntakeForecast(
              centre.dailyCapacityQtl,
              centre.availableCapacityQtl,
              centre.openingHours,
              centre.acceptedCrops.length || 1,
              0
            );
            const expectedTime = formatSingleTime(fc.expectedFillHour, fc.expectedFillMinute, lang);

            return (
              <article
                key={centre.id}
                className={`rounded-2xl border bg-white p-5 space-y-4 transition ${
                  selectedId === centre.id ? 'border-[#1d6338] shadow-sm' : 'border-[#dce6de]'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="text-base font-bold text-[#16241b]">
                      {getCentreName(centre, lang)}
                    </h2>
                    <p className="text-xs font-semibold text-[#1d6338] mt-0.5">
                      {getCentreTypeLabel(centre.type, lang)}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="text-xs font-bold text-[#2d5a3b]">
                      {localizeStatus(centre.status, lang)}
                    </span>
                    {centre.distanceKm != null && (
                      <p className="text-xs text-[#5d7163] tabular-nums">
                        {centre.distanceKm} {kmLabel}
                      </p>
                    )}
                  </div>
                </div>

                <div className="text-xs text-[#4b6052] space-y-1">
                  <p className="flex items-start gap-2">
                    <MapPin className="w-3.5 h-3.5 mt-0.5 shrink-0 text-[#667d6d]" />
                    <span>
                      {localizePlace(centre.village, lang)}, {localizePlace(centre.district, lang)} —{' '}
                      {centre.pincode}
                    </span>
                  </p>
                  <p className="flex flex-wrap items-center gap-x-4 gap-y-1">
                    <span className="inline-flex items-center gap-1.5 tabular-nums">
                      <Phone className="w-3.5 h-3.5 text-[#667d6d]" /> {centre.phone}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-[#667d6d]" />{' '}
                      {formatOpeningHours(centre.openingHours, lang)}
                    </span>
                  </p>
                </div>

                {/* Daily Intake Limit Summary */}
                <div className="rounded-xl bg-[#f3f8f4] border border-[#dce8de] p-3.5 space-y-2.5">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                    <div>
                      <p className="text-[11px] text-[#54685a]">{t.centres.dailyLimit}</p>
                      <p className="font-bold text-[#16241b] tabular-nums">
                        {fc.dailyLimitQtl} {qtlUnit}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] text-[#54685a]">{t.centres.takenToday}</p>
                      <p className="font-bold text-[#9a5800] tabular-nums">
                        {fc.takenTodayQtl} {qtlUnit}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] text-[#1d6338] font-semibold">{t.centres.leftToday}</p>
                      <p className="font-bold text-[#14532d] tabular-nums">
                        {fc.remainingQtl} {qtlUnit}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] text-[#54685a]">{t.centres.expectedFillBy}</p>
                      <p className="font-bold text-[#16241b] tabular-nums">{expectedTime}</p>
                    </div>
                  </div>
                  <div className="h-2 w-full rounded-full bg-[#dde8df] overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        fc.fillPercent >= 75 ? 'bg-[#d97706]' : 'bg-[#1d6338]'
                      }`}
                      style={{ width: `${fc.fillPercent}%` }}
                    />
                  </div>
                </div>

                {/* Item-wise daily limits */}
                <div className="space-y-2">
                  <p className="text-xs font-bold text-[#2d4534]">{t.centres.cropIntakeTitle}</p>
                  <div className="space-y-1.5">
                    {centre.acceptedCrops.map((ac, idx) => {
                      const crop = cropMap.get(ac.cropSlug);
                      const cf = computeIntakeForecast(
                        centre.dailyCapacityQtl,
                        centre.availableCapacityQtl,
                        centre.openingHours,
                        centre.acceptedCrops.length || 1,
                        idx
                      );
                      return (
                        <div
                          key={ac.cropSlug}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#e3ece5] bg-[#fafcfa] px-3 py-2 text-xs"
                        >
                          <span className="font-semibold text-[#16241b]">
                            {crop ? getCropLabel(crop, lang) : ac.cropSlug}
                            {ac.pricePerQtl ? ` · ₹${ac.pricePerQtl}/${qtlUnit}` : ''}
                          </span>
                          <span className="text-[#405747] tabular-nums">
                            {t.centres.leftToday}:{' '}
                            <strong className="text-[#14532d]">
                              {cf.cropRemainingQtl}/{cf.cropDailyLimitQtl} {qtlUnit}
                            </strong>{' '}
                            · {t.centres.perFarmerCap}: {cf.maxPerFarmerQtl} {qtlUnit}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => onBookCentre(centre.id, centre.acceptedCrops[0]?.cropSlug)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#1d6338] px-4 py-2 text-xs font-semibold text-white hover:bg-[#17512d] cursor-pointer"
                  >
                    <CalendarCheck2 className="w-3.5 h-3.5" />
                    {t.centres.bookSlot}
                  </button>
                  <a
                    href={`https://www.google.com/maps/dir/?api=1&destination=${centre.lat},${centre.lng}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#cfdcd1] px-4 py-2 text-xs font-semibold text-[#1d6338] hover:bg-[#f2f7f3]"
                  >
                    <Navigation className="w-3.5 h-3.5" />
                    {t.centres.directions}
                  </a>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
