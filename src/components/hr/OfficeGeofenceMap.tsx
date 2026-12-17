import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AdvancedMarker,
  APILoadingStatus,
  APIProvider,
  InfoWindow,
  Map as GoogleMapView,
  Pin,
  useAdvancedMarkerRef,
  useApiLoadingStatus,
  useMap,
} from '@vis.gl/react-google-maps';
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  Compass,
  LocateFixed,
  MapPin,
  Navigation,
  Pause,
  Play,
  Radio,
} from 'lucide-react';
import { t } from '../../i18n/dictionary';
import { calculateDistanceMeters, OFFICE_BRANCHES } from '../../services/hr';
import { BranchOffice, Language } from '../../types';

const MAPS_API_KEY = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined) ?? '';

type MapFocusTarget = 'BOTH' | 'VTE_HQ' | 'HONGSA_FAB' | 'USER';

interface LiveCoordinateState {
  lat: number;
  lng: number;
  accuracyMeters: number | null;
  source: 'LIVE_GPS' | 'SIMULATED';
  updatedAt: string;
}

interface OfficeGeofenceMapProps {
  lang: Language;
  selectedBranchCode?: 'VTE_HQ' | 'HONGSA_FAB';
  onSelectBranch?: (code: 'VTE_HQ' | 'HONGSA_FAB') => void;
  onLiveDistanceChange?: (branchCode: 'VTE_HQ' | 'HONGSA_FAB', distanceMeters: number) => void;
  compact?: boolean;
}

// Imperative Geo-fence Circles (150 m & 200 m) and Distance Line managed in useRef
const OfficeGeofenceOverlays: React.FC<{
  offices: BranchOffice[];
  activeBranchCode: 'VTE_HQ' | 'HONGSA_FAB';
  livePosition: LiveCoordinateState;
  distancesByCode: Record<string, number>;
}> = ({ offices, activeBranchCode, livePosition, distancesByCode }) => {
  const map = useMap();
  const circlesRef = useRef<google.maps.Circle[]>([]);
  const polylineRef = useRef<google.maps.Polyline | null>(null);

  useEffect(() => {
    if (!map) return;

    // Clear previous circles cleanly before redrawing
    circlesRef.current.forEach((circle) => circle.setMap(null));
    circlesRef.current = [];

    offices.forEach((office) => {
      const isSelected = office.code === activeBranchCode;
      const dist = distancesByCode[office.code] ?? 999999;
      const inside = dist <= office.radiusMeters;
      const strokeColor = inside ? '#2E9E5B' : isSelected ? '#0F7C80' : '#0B2A4A';
      const fillColor = inside ? '#2E9E5B' : isSelected ? '#0F7C80' : '#3B82F6';

      const circle = new google.maps.Circle({
        map,
        center: { lat: office.lat, lng: office.lng },
        radius: office.radiusMeters,
        strokeColor,
        strokeOpacity: 0.9,
        strokeWeight: isSelected ? 2.5 : 1.75,
        fillColor,
        fillOpacity: isSelected ? 0.22 : 0.14,
        clickable: false,
      });
      circlesRef.current.push(circle);
    });

    const activeOffice = offices.find((o) => o.code === activeBranchCode) ?? offices[0];
    if (polylineRef.current) {
      polylineRef.current.setMap(null);
      polylineRef.current = null;
    }

    if (activeOffice) {
      const distToActive = distancesByCode[activeOffice.code] ?? 999999;
      // Draw short distance tether when within 50 km for clean visual clarity
      if (distToActive <= 50_000) {
        polylineRef.current = new google.maps.Polyline({
          map,
          path: [
            { lat: livePosition.lat, lng: livePosition.lng },
            { lat: activeOffice.lat, lng: activeOffice.lng },
          ],
          geodesic: true,
          strokeColor: distToActive <= activeOffice.radiusMeters ? '#2E9E5B' : '#B7791F',
          strokeOpacity: 0.85,
          strokeWeight: 2,
        });
      }
    }

    return () => {
      circlesRef.current.forEach((circle) => circle.setMap(null));
      circlesRef.current = [];
      if (polylineRef.current) {
        polylineRef.current.setMap(null);
        polylineRef.current = null;
      }
    };
  }, [
    map,
    offices,
    activeBranchCode,
    livePosition.lat,
    livePosition.lng,
    distancesByCode,
  ]);

  return null;
};

// Camera synchronization helper using useMap()
const OfficeCameraController: React.FC<{
  focusTarget: MapFocusTarget;
  focusSeq: number;
  offices: BranchOffice[];
  liveLat: number;
  liveLng: number;
}> = ({ focusTarget, focusSeq, offices, liveLat, liveLng }) => {
  const map = useMap();

  useEffect(() => {
    if (!map) return;

    if (focusTarget === 'BOTH') {
      const bounds = new google.maps.LatLngBounds();
      offices.forEach((o) => bounds.extend({ lat: o.lat, lng: o.lng }));
      map.fitBounds(bounds, { top: 56, right: 48, bottom: 48, left: 48 });
      return;
    }

    if (focusTarget === 'USER') {
      map.panTo({ lat: liveLat, lng: liveLng });
      map.setZoom(17);
      return;
    }

    const targetOffice = offices.find((o) => o.code === focusTarget);
    if (targetOffice) {
      map.panTo({ lat: targetOffice.lat, lng: targetOffice.lng });
      map.setZoom(targetOffice.radiusMeters >= 200 ? 16 : 17);
    }
  }, [map, focusTarget, focusSeq, offices, liveLat, liveLng]);

  return null;
};

// Clickable Office Marker + Anchored InfoWindow
const OfficeMarkerPin: React.FC<{
  office: BranchOffice;
  lang: Language;
  isSelected: boolean;
  distanceMeters: number;
  isOpen: boolean;
  onOpen: () => void;
  onClose: () => void;
}> = ({ office, lang, isSelected, distanceMeters, isOpen, onOpen, onClose }) => {
  const [markerRef, marker] = useAdvancedMarkerRef();
  const inside = distanceMeters <= office.radiusMeters;

  return (
    <>
      <AdvancedMarker
        ref={markerRef}
        position={{ lat: office.lat, lng: office.lng }}
        title={lang === 'lo' ? office.nameLo : office.nameEn}
        onClick={onOpen}
      >
        <Pin
          background={inside ? '#2E9E5B' : isSelected ? '#0F7C80' : '#0B2A4A'}
          borderColor="#ffffff"
          glyphColor="#ffffff"
          scale={isSelected ? 1.2 : 1.05}
        />
      </AdvancedMarker>

      {isOpen && marker && (
        <InfoWindow anchor={marker} maxWidth={270} onCloseClick={onClose}>
          <div className="p-1 space-y-1 text-slate-800">
            <p className="text-xs font-bold text-[#0B2A4A] lao-prose">
              {lang === 'lo' ? office.nameLo : office.nameEn}
            </p>
            <p className="text-[11px] text-slate-600 lao-prose">
              {lang === 'lo' ? office.provinceLo : office.provinceEn} · {office.radiusMeters} m
            </p>
            <p
              className={`text-[11px] font-semibold tabular-nums ${
                inside ? 'text-[#2E9E5B]' : 'text-[#B7791F]'
              }`}
            >
              {t(lang, 'officeMapDistanceLabel')}: {distanceMeters.toLocaleString('en-US')} m (
              {inside ? t(lang, 'geofenceInsideLabel') : t(lang, 'geofenceOutsideLabel')})
            </p>
            <p className="text-[10px] font-mono-num text-slate-400">
              {office.lat.toFixed(4)}, {office.lng.toFixed(4)}
            </p>
          </div>
        </InfoWindow>
      )}
    </>
  );
};

// Inner Map View consuming useApiLoadingStatus inside APIProvider
const OfficeGoogleMapCanvas: React.FC<{
  lang: Language;
  activeBranchCode: 'VTE_HQ' | 'HONGSA_FAB';
  livePosition: LiveCoordinateState;
  distancesByCode: Record<string, number>;
  focusTarget: MapFocusTarget;
  focusSeq: number;
  openInfoOffice: string | null;
  onOpenInfo: (code: string | null) => void;
  onSelectBranch: (code: 'VTE_HQ' | 'HONGSA_FAB') => void;
  compact?: boolean;
}> = ({
  lang,
  activeBranchCode,
  livePosition,
  distancesByCode,
  focusTarget,
  focusSeq,
  openInfoOffice,
  onOpenInfo,
  onSelectBranch,
  compact,
}) => {
  const status = useApiLoadingStatus();

  if (status === APILoadingStatus.FAILED || status === APILoadingStatus.AUTH_FAILURE) {
    return (
      <div className="h-[340px] flex flex-col items-center justify-center p-6 text-center bg-slate-50 border border-slate-200 rounded-lg space-y-2">
        <AlertTriangle className="w-6 h-6 text-[#B7791F]" />
        <p className="text-sm font-semibold text-[#0B2A4A] lao-prose">
          {t(lang, 'officeMapMissingKeyTitle')}
        </p>
        <p className="text-xs text-slate-600 max-w-md lao-prose">
          {t(lang, 'officeMapMissingKeyDesc')}
        </p>
      </div>
    );
  }

  return (
    <div
      className={`w-full rounded-lg overflow-hidden border border-slate-200 ${
        compact ? 'h-[340px]' : 'h-[430px]'
      }`}
    >
      <GoogleMapView
        mapId="DEMO_MAP_ID"
        defaultCenter={{ lat: 18.85, lng: 101.98 }}
        defaultZoom={7}
        gestureHandling="greedy"
        mapTypeControl={true}
        streetViewControl={false}
        fullscreenControl={true}
        internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
        className="w-full h-full"
      >
        <OfficeCameraController
          focusTarget={focusTarget}
          focusSeq={focusSeq}
          offices={OFFICE_BRANCHES}
          liveLat={livePosition.lat}
          liveLng={livePosition.lng}
        />

        <OfficeGeofenceOverlays
          offices={OFFICE_BRANCHES}
          activeBranchCode={activeBranchCode}
          livePosition={livePosition}
          distancesByCode={distancesByCode}
        />

        {OFFICE_BRANCHES.map((office) => (
          <OfficeMarkerPin
            key={office.code}
            office={office}
            lang={lang}
            isSelected={activeBranchCode === office.code}
            distanceMeters={distancesByCode[office.code] ?? 0}
            isOpen={openInfoOffice === office.code}
            onOpen={() => {
              onSelectBranch(office.code);
              onOpenInfo(office.code);
            }}
            onClose={() => onOpenInfo(null)}
          />
        ))}

        {/* Live Employee Position Marker */}
        <AdvancedMarker
          position={{ lat: livePosition.lat, lng: livePosition.lng }}
          title={t(lang, 'officeMapYourLocation')}
        >
          <div className="relative flex items-center justify-center">
            <span className="w-7 h-7 rounded-full bg-[#0F7C80]/25 border border-[#0F7C80]/40 motion-safe:animate-ping absolute" />
            <span className="relative w-4 h-4 rounded-full bg-[#0F7C80] border-2 border-white shadow-md" />
          </div>
        </AdvancedMarker>
      </GoogleMapView>
    </div>
  );
};

export const OfficeGeofenceMap: React.FC<OfficeGeofenceMapProps> = ({
  lang,
  selectedBranchCode,
  onSelectBranch,
  onLiveDistanceChange,
  compact = false,
}) => {
  const [internalBranch, setInternalBranch] = useState<'VTE_HQ' | 'HONGSA_FAB'>(
    selectedBranchCode ?? 'VTE_HQ'
  );
  const activeBranchCode = selectedBranchCode ?? internalBranch;

  const [focusTarget, setFocusTarget] = useState<MapFocusTarget>('BOTH');
  const [focusSeq, setFocusSeq] = useState(0);
  const [openInfoOffice, setOpenInfoOffice] = useState<string | null>(null);
  const [realtimeEnabled, setRealtimeEnabled] = useState(true);

  const [livePosition, setLivePosition] = useState<LiveCoordinateState>(() => ({
    // Default near Vientiane HQ (within 150m perimeter for immediate verification)
    lat: 17.97595,
    lng: 102.63325,
    accuracyMeters: 12,
    source: 'SIMULATED',
    updatedAt: new Date().toTimeString().slice(0, 8),
  }));

  const distancesByCode = useMemo(() => {
    const out: Record<string, number> = {};
    OFFICE_BRANCHES.forEach((office) => {
      out[office.code] = calculateDistanceMeters(
        livePosition.lat,
        livePosition.lng,
        office.lat,
        office.lng
      );
    });
    return out;
  }, [livePosition.lat, livePosition.lng]);

  // Keep parent attendance screen synchronized with real-time distance
  useEffect(() => {
    if (onLiveDistanceChange) {
      const dist = distancesByCode[activeBranchCode] ?? 0;
      onLiveDistanceChange(activeBranchCode, dist);
    }
  }, [activeBranchCode, distancesByCode, onLiveDistanceChange]);

  // Real-time browser geolocation watchPosition listener
  useEffect(() => {
    if (!realtimeEnabled || !navigator.geolocation) return;

    const watchId = navigator.geolocation.watchPosition(
      (pos) => {
        setLivePosition({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          accuracyMeters: Math.round(pos.coords.accuracy),
          source: 'LIVE_GPS',
          updatedAt: new Date().toTimeString().slice(0, 8),
        });
      },
      () => {
        // Keep simulated coordinates when preview environment blocks browser geolocation
      },
      {
        enableHighAccuracy: true,
        maximumAge: 3000,
        timeout: 6000,
      }
    );

    return () => {
      navigator.geolocation.clearWatch(watchId);
    };
  }, [realtimeEnabled]);

  // Update timestamp heartbeat in simulation mode so real-time status stays current
  useEffect(() => {
    if (!realtimeEnabled) return;
    const timer = setInterval(() => {
      setLivePosition((prev) =>
        prev.source === 'SIMULATED'
          ? { ...prev, updatedAt: new Date().toTimeString().slice(0, 8) }
          : prev
      );
    }, 3000);
    return () => clearInterval(timer);
  }, [realtimeEnabled]);

  const handleSelectBranch = useCallback(
    (code: 'VTE_HQ' | 'HONGSA_FAB') => {
      setInternalBranch(code);
      if (onSelectBranch) onSelectBranch(code);
      setFocusTarget(code);
      setFocusSeq((n) => n + 1);
      setOpenInfoOffice(code);
    },
    [onSelectBranch]
  );

  const handleFocus = (target: MapFocusTarget) => {
    setFocusTarget(target);
    setFocusSeq((n) => n + 1);
  };

  const simulatePositionAtOffice = (officeCode: 'VTE_HQ' | 'HONGSA_FAB', inside: boolean) => {
    const office = OFFICE_BRANCHES.find((o) => o.code === officeCode) ?? OFFICE_BRANCHES[0];
    // ~38 m offset if inside, ~420 m offset if outside
    const latOffset = inside ? 0.00025 : 0.0038;
    const lngOffset = inside ? 0.00022 : 0.0002;
    setInternalBranch(officeCode);
    if (onSelectBranch) onSelectBranch(officeCode);
    setLivePosition({
      lat: office.lat + latOffset,
      lng: office.lng + lngOffset,
      accuracyMeters: 10,
      source: 'SIMULATED',
      updatedAt: new Date().toTimeString().slice(0, 8),
    });
    handleFocus(officeCode);
  };

  const nearestOffice = useMemo(() => {
    let best = OFFICE_BRANCHES[0];
    let bestDist = distancesByCode[best.code] ?? Infinity;
    OFFICE_BRANCHES.forEach((o) => {
      const d = distancesByCode[o.code] ?? Infinity;
      if (d < bestDist) {
        best = o;
        bestDist = d;
      }
    });
    return { office: best, distance: bestDist };
  }, [distancesByCode]);

  return (
    <div className="bg-white border border-slate-200 rounded-lg p-4 sm:p-5 space-y-4">
      {/* Header & Real-Time Tracking Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="space-y-0.5">
          <div className="flex flex-wrap items-center gap-2">
            <Compass className="w-4 h-4 text-[#0F7C80] shrink-0" />
            <h2 className="text-sm sm:text-base font-bold text-[#0B2A4A] lao-prose">
              {t(lang, 'officeMapHeading')}
            </h2>
            <span
              className={`inline-flex items-center gap-1.5 text-xs font-semibold tabular-nums ${
                realtimeEnabled ? 'text-[#2E9E5B]' : 'text-slate-500'
              }`}
            >
              <Radio
                className={`w-3.5 h-3.5 ${realtimeEnabled ? 'motion-safe:animate-pulse' : ''}`}
              />
              <span>
                {realtimeEnabled
                  ? t(lang, 'officeMapRealtimeActive')
                  : t(lang, 'officeMapRealtimePaused')}
              </span>
            </span>
          </div>
          <p className="text-xs text-slate-500 lao-prose">{t(lang, 'officeMapSubheading')}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setRealtimeEnabled((v) => !v)}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md border inline-flex items-center gap-1.5 whitespace-nowrap ${
              realtimeEnabled
                ? 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                : 'border-[#0F7C80] bg-[#0F7C80] text-white hover:bg-[#0c6569]'
            }`}
          >
            {realtimeEnabled ? (
              <>
                <Pause className="w-3.5 h-3.5" />
                <span>{t(lang, 'officeMapStopRealtime')}</span>
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5" />
                <span>{t(lang, 'officeMapStartRealtime')}</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => handleFocus('BOTH')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md border inline-flex items-center gap-1.5 whitespace-nowrap ${
              focusTarget === 'BOTH'
                ? 'border-[#0F7C80] bg-[#0F7C80]/10 text-[#0F7C80] font-semibold'
                : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            <Navigation className="w-3.5 h-3.5" />
            <span>{t(lang, 'officeMapFitBothOffices')}</span>
          </button>

          <button
            type="button"
            onClick={() => handleFocus('USER')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md border inline-flex items-center gap-1.5 whitespace-nowrap ${
              focusTarget === 'USER'
                ? 'border-[#0F7C80] bg-[#0F7C80]/10 text-[#0F7C80] font-semibold'
                : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            <LocateFixed className="w-3.5 h-3.5" />
            <span>{t(lang, 'officeMapYourLocation')}</span>
          </button>
        </div>
      </div>

      {/* Office Geo-fence Telemetry Cards (Vientiane 150m & Hongsa 200m) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {OFFICE_BRANCHES.map((office) => {
          const dist = distancesByCode[office.code] ?? 0;
          const inside = dist <= office.radiusMeters;
          const selected = activeBranchCode === office.code;

          return (
            <button
              key={office.code}
              type="button"
              onClick={() => handleSelectBranch(office.code)}
              className={`text-left rounded-lg border p-3.5 transition-colors space-y-2 ${
                selected
                  ? 'border-[#0F7C80] bg-teal-50/35 ring-1 ring-[#0F7C80]/25'
                  : 'border-slate-200 bg-slate-50/50 hover:border-slate-300'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-start gap-2 min-w-0">
                  <Building2
                    className={`w-4 h-4 mt-0.5 shrink-0 ${
                      selected ? 'text-[#0F7C80]' : 'text-[#0B2A4A]'
                    }`}
                  />
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-[#0B2A4A] lao-prose">
                      {lang === 'lo' ? office.nameLo : office.nameEn}
                    </p>
                    <p className="text-xs text-slate-600 lao-prose mt-0.5 tabular-nums">
                      {lang === 'lo' ? office.provinceLo : office.provinceEn} · {office.radiusMeters}{' '}
                      m
                    </p>
                  </div>
                </div>

                <span
                  className={`inline-flex items-center gap-1 text-xs font-semibold tabular-nums shrink-0 ${
                    inside ? 'text-[#2E9E5B]' : 'text-[#B7791F]'
                  }`}
                >
                  {inside ? (
                    <CheckCircle2 className="w-3.5 h-3.5" />
                  ) : (
                    <MapPin className="w-3.5 h-3.5" />
                  )}
                  <span>{dist.toLocaleString('en-US')} m</span>
                </span>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-200/70 text-[11px] text-slate-500">
                <span className="font-mono-num">
                  {office.lat.toFixed(4)}, {office.lng.toFixed(4)}
                </span>
                <span className={inside ? 'text-[#2E9E5B] font-semibold' : 'text-slate-600'}>
                  {inside
                    ? t(lang, 'geofenceInsideLabel')
                    : `${t(lang, 'geofenceOutsideLabel')} (${office.radiusMeters} m)`}
                </span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Interactive Google Map with AdvancedMarkers & Geo-fence Radius Circles */}
      {MAPS_API_KEY ? (
        <APIProvider
          apiKey={MAPS_API_KEY}
          libraries={['marker']}
          language={lang === 'lo' ? 'lo' : 'en'}
          region="LA"
        >
          <OfficeGoogleMapCanvas
            lang={lang}
            activeBranchCode={activeBranchCode}
            livePosition={livePosition}
            distancesByCode={distancesByCode}
            focusTarget={focusTarget}
            focusSeq={focusSeq}
            openInfoOffice={openInfoOffice}
            onOpenInfo={setOpenInfoOffice}
            onSelectBranch={handleSelectBranch}
            compact={compact}
          />
        </APIProvider>
      ) : (
        <div className="h-[260px] flex flex-col items-center justify-center p-6 text-center bg-slate-50 border border-slate-200 rounded-lg space-y-2">
          <AlertTriangle className="w-6 h-6 text-[#B7791F]" />
          <p className="text-sm font-semibold text-[#0B2A4A] lao-prose">
            {t(lang, 'officeMapMissingKeyTitle')}
          </p>
          <p className="text-xs text-slate-600 max-w-md lao-prose">
            {t(lang, 'officeMapMissingKeyDesc')}
          </p>
        </div>
      )}

      {/* Live Telemetry Footer & Simulation Shortcuts */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pt-1 border-t border-slate-100 text-xs">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-slate-600 tabular-nums">
          <span>
            {t(lang, 'officeMapCoordinatesLabel')}:{' '}
            <strong className="font-mono-num text-[#0B2A4A]">
              {livePosition.lat.toFixed(5)}, {livePosition.lng.toFixed(5)}
            </strong>
          </span>
          <span>
            {t(lang, 'officeMapNearestOffice')}:{' '}
            <strong className="text-[#0F7C80] lao-prose">
              {lang === 'lo' ? nearestOffice.office.nameLo : nearestOffice.office.nameEn}
            </strong>{' '}
            ({nearestOffice.distance.toLocaleString('en-US')} m)
          </span>
          <span>
            {t(lang, 'officeMapLastUpdated')}:{' '}
            <strong className="font-mono-num text-slate-800">{livePosition.updatedAt}</strong>
          </span>
          {livePosition.accuracyMeters !== null && (
            <span>
              {t(lang, 'officeMapAccuracyLabel')}: ±{livePosition.accuracyMeters} m
            </span>
          )}
          <span className="text-slate-500">
            {livePosition.source === 'LIVE_GPS'
              ? t(lang, 'officeMapGpsSourceLive')
              : t(lang, 'officeMapGpsSourceSim')}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => simulatePositionAtOffice(activeBranchCode, true)}
            className="px-2.5 py-1 rounded border border-emerald-200 bg-emerald-50 text-[#2E9E5B] font-medium hover:bg-emerald-100/60 whitespace-nowrap"
          >
            {t(lang, 'officeMapSimulateAtOffice')}
          </button>
          <button
            type="button"
            onClick={() => simulatePositionAtOffice(activeBranchCode, false)}
            className="px-2.5 py-1 rounded border border-amber-200 bg-amber-50 text-[#B7791F] font-medium hover:bg-amber-100/60 whitespace-nowrap"
          >
            {t(lang, 'officeMapSimulateOutside')}
          </button>
        </div>
      </div>
    </div>
  );
};
