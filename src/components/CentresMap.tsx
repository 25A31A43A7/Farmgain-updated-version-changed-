import { useState, useEffect } from 'react';
import {
  APIProvider,
  Map as GoogleMap,
  AdvancedMarker,
  Pin,
  InfoWindow,
} from '@vis.gl/react-google-maps';
import { MapPin, Navigation, Phone } from 'lucide-react';
import type { AppLang, CentreItem } from '../types';
import { getCentreName, getCentreTypeLabel, localizePlace } from '../i18n/localize';
import { ErrorBoundary } from './ErrorBoundary';

interface CentresMapProps {
  lang: AppLang;
  centres: CentreItem[];
  selectedId: number | null;
  onSelect: (id: number) => void;
  fallbackNotice: string;
  directionsLabel: string;
  mapsFailed: boolean;
}

export function CentresMap({
  lang,
  centres,
  selectedId,
  onSelect,
  fallbackNotice,
  directionsLabel,
  mapsFailed,
}: CentresMapProps) {
  const mapsApiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '';
  const hasKey = Boolean(mapsApiKey);
  const [errorState, setErrorState] = useState(mapsFailed || !hasKey);

  useEffect(() => {
    if (mapsFailed) setErrorState(true);
  }, [mapsFailed]);

  const validCentres = centres.filter(
    (c) => Number.isFinite(c.lat) && Number.isFinite(c.lng)
  );
  const selectedCentre = validCentres.find((c) => c.id === selectedId) || null;
  const centerLat = validCentres.length
    ? validCentres.reduce((sum, c) => sum + c.lat, 0) / validCentres.length
    : 16.95;
  const centerLng = validCentres.length
    ? validCentres.reduce((sum, c) => sum + c.lng, 0) / validCentres.length
    : 81.75;

  const kmUnit = lang === 'te' ? 'కి.మీ.' : lang === 'hi' ? 'किमी' : 'km';

  const fallbackView = (
    <div className="rounded-2xl border border-[#d6e2d8] bg-[#f1f6f2] p-5">
      <div className="flex items-start gap-3 mb-4">
        <MapPin className="w-5 h-5 text-[#22623a] shrink-0 mt-0.5" />
        <p className="text-sm text-[#2d4534]">{fallbackNotice}</p>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {centres.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => onSelect(c.id)}
            className={`text-left rounded-xl border p-3 transition ${
              selectedId === c.id
                ? 'border-[#1d6338] bg-white shadow-sm'
                : 'border-[#dde7df] bg-white/80 hover:bg-white'
            }`}
          >
            <p className="text-sm font-semibold text-[#16241b] line-clamp-1">
              {getCentreName(c, lang)}
            </p>
            <p className="text-xs text-[#54685a] mt-0.5">
              {localizePlace(c.village, lang)}, {localizePlace(c.district, lang)} · {c.pincode}
            </p>
            <div className="flex items-center justify-between mt-2">
              <span className="text-xs font-medium text-[#1d6338]">
                {c.distanceKm != null
                  ? `${c.distanceKm} ${kmUnit}`
                  : getCentreTypeLabel(c.type, lang)}
              </span>
              <a
                href={`https://www.google.com/maps/dir/?api=1&destination=${c.lat},${c.lng}`}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#1d6338] hover:underline"
              >
                <Navigation className="w-3 h-3" />
                {directionsLabel}
              </a>
            </div>
          </button>
        ))}
      </div>
    </div>
  );

  if (errorState || !hasKey) {
    return fallbackView;
  }

  return (
    <ErrorBoundary fallback={fallbackView} onError={() => setErrorState(true)}>
      <APIProvider apiKey={mapsApiKey} onError={() => setErrorState(true)}>
        <div className="h-[380px] w-full rounded-2xl overflow-hidden border border-[#d6e2d8] bg-[#e9f0ea]">
          <GoogleMap
            defaultCenter={{ lat: centerLat, lng: centerLng }}
            defaultZoom={9}
            mapId="DEMO_MAP_ID"
            internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
            gestureHandling="cooperative"
            disableDefaultUI={false}
            style={{ width: '100%', height: '100%' }}
          >
            {validCentres.map((c) => (
              <AdvancedMarker
                key={c.id}
                position={{ lat: c.lat, lng: c.lng }}
                onClick={() => onSelect(c.id)}
                title={getCentreName(c, lang)}
              >
                <Pin
                  background={c.channelKind === 'procurement' ? '#1d6338' : '#b45309'}
                  borderColor="#ffffff"
                  glyphColor="#ffffff"
                />
              </AdvancedMarker>
            ))}

            {selectedCentre && (
              <InfoWindow
                position={{ lat: selectedCentre.lat, lng: selectedCentre.lng }}
                onCloseClick={() => onSelect(0)}
              >
                <div className="max-w-[240px] p-1 text-[#16241b]">
                  <p className="font-semibold text-sm">{getCentreName(selectedCentre, lang)}</p>
                  <p className="text-xs text-[#4f6456] mt-0.5">
                    {getCentreTypeLabel(selectedCentre.type, lang)}
                  </p>
                  <p className="text-xs text-[#4f6456] mt-1">
                    {localizePlace(selectedCentre.village, lang)},{' '}
                    {localizePlace(selectedCentre.district, lang)} · {selectedCentre.pincode}
                  </p>
                  <div className="flex items-center gap-3 mt-2 text-xs">
                    <span className="inline-flex items-center gap-1 text-[#3a4d3f] tabular-nums">
                      <Phone className="w-3 h-3" /> {selectedCentre.phone}
                    </span>
                    <a
                      href={`https://www.google.com/maps/dir/?api=1&destination=${selectedCentre.lat},${selectedCentre.lng}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-semibold text-[#1d6338] hover:underline"
                    >
                      <Navigation className="w-3 h-3" /> {directionsLabel}
                    </a>
                  </div>
                </div>
              </InfoWindow>
            )}
          </GoogleMap>
        </div>
      </APIProvider>
    </ErrorBoundary>
  );
}
