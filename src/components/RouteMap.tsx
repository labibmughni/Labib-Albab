import React, {useEffect, useMemo, useRef} from 'react';
import L from 'leaflet';
import {LocateFixed, MapPinOff, WifiOff} from 'lucide-react';
import type {RoutePoint} from '../types/activity';
import {getPublicSafeRoutePoints} from '../utils/geo';

interface RouteMapProps {
  routePoints: readonly RoutePoint[];
  currentPosition?: RoutePoint | null;
  heightClass?: string;
  hideEndpoints?: boolean;
  isOnline?: boolean;
  interactive?: boolean;
}

function buildSvgFallbackPath(points: readonly RoutePoint[]): string {
  if (points.length < 2) return '';
  let minLat = Infinity;
  let maxLat = -Infinity;
  let minLon = Infinity;
  let maxLon = -Infinity;

  for (const pt of points) {
    if (pt.latitude < minLat) minLat = pt.latitude;
    if (pt.latitude > maxLat) maxLat = pt.latitude;
    if (pt.longitude < minLon) minLon = pt.longitude;
    if (pt.longitude > maxLon) maxLon = pt.longitude;
  }

  const latSpan = Math.max(0.0005, maxLat - minLat);
  const lonSpan = Math.max(0.0005, maxLon - minLon);

  return points
    .map((pt, idx) => {
      const x = 24 + ((pt.longitude - minLon) / lonSpan) * 272;
      const y = 156 - ((pt.latitude - minLat) / latSpan) * 132;
      return `${idx === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
    })
    .join(' ');
}

export const RouteMap: React.FC<RouteMapProps> = ({
  routePoints,
  currentPosition = null,
  heightClass = 'h-64 sm:h-72',
  hideEndpoints = false,
  isOnline = true,
  interactive = true,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const polylineRef = useRef<L.Polyline | null>(null);
  const startMarkerRef = useRef<L.CircleMarker | null>(null);
  const endMarkerRef = useRef<L.CircleMarker | null>(null);
  const currentMarkerRef = useRef<L.CircleMarker | null>(null);

  // Only apply endpoint trimming when explicitly rendering for external/public viewers
  const displayedPoints = useMemo(
    () =>
      hideEndpoints ? getPublicSafeRoutePoints(routePoints) : routePoints,
    [hideEndpoints, routePoints],
  );

  const svgFallbackPath = useMemo(
    () => buildSvgFallbackPath(displayedPoints),
    [displayedPoints],
  );

  useEffect(() => {
    const el = containerRef.current;
    if (!el || mapRef.current) return;

    const initialCenter: [number, number] = currentPosition
      ? [currentPosition.latitude, currentPosition.longitude]
      : displayedPoints.length > 0
        ? [displayedPoints[0].latitude, displayedPoints[0].longitude]
        : [-6.2, 106.816666];

    const map = L.map(el, {
      center: initialCenter,
      zoom: displayedPoints.length > 0 || currentPosition ? 16 : 12,
      zoomControl: false,
      attributionControl: true,
      dragging: interactive,
      scrollWheelZoom: interactive,
      doubleClickZoom: interactive,
      touchZoom: interactive,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap',
    }).addTo(map);

    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      polylineRef.current = null;
      startMarkerRef.current = null;
      endMarkerRef.current = null;
      currentMarkerRef.current = null;
    };
  }, [interactive]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    // Clear existing layers before redrawing
    polylineRef.current?.remove();
    startMarkerRef.current?.remove();
    endMarkerRef.current?.remove();
    currentMarkerRef.current?.remove();

    const latLngs: [number, number][] = displayedPoints.map((pt) => [
      pt.latitude,
      pt.longitude,
    ]);

    if (latLngs.length >= 2) {
      polylineRef.current = L.polyline(latLngs, {
        color: '#FF7139',
        weight: 4.5,
        opacity: 0.95,
        lineJoin: 'round',
        lineCap: 'round',
      }).addTo(map);

      if (!hideEndpoints) {
        startMarkerRef.current = L.circleMarker(latLngs[0], {
          radius: 6,
          color: '#0B1220',
          weight: 2,
          fillColor: '#52D6A1',
          fillOpacity: 1,
        }).addTo(map);

        if (!currentPosition) {
          endMarkerRef.current = L.circleMarker(latLngs[latLngs.length - 1], {
            radius: 6,
            color: '#0B1220',
            weight: 2,
            fillColor: '#FF7139',
            fillOpacity: 1,
          }).addTo(map);
        }
      }
    }

    if (currentPosition) {
      const pos: [number, number] = [
        currentPosition.latitude,
        currentPosition.longitude,
      ];
      currentMarkerRef.current = L.circleMarker(pos, {
        radius: 8,
        color: '#F5F7FB',
        weight: 2.5,
        fillColor: '#FF7139',
        fillOpacity: 1,
      }).addTo(map);

      if (latLngs.length < 2) {
        map.setView(pos, Math.max(map.getZoom(), 16), {animate: true});
      } else {
        map.panTo(pos, {animate: true});
      }
    } else if (latLngs.length >= 2 && polylineRef.current) {
      map.fitBounds(polylineRef.current.getBounds(), {
        padding: [28, 28],
        maxZoom: 17,
      });
    } else if (latLngs.length === 1) {
      map.setView(latLngs[0], 16);
    }
  }, [currentPosition, displayedPoints, hideEndpoints]);

  const handleRecenter = () => {
    const map = mapRef.current;
    if (!map) return;
    if (currentPosition) {
      map.setView(
        [currentPosition.latitude, currentPosition.longitude],
        16,
        {animate: true},
      );
    } else if (polylineRef.current) {
      map.fitBounds(polylineRef.current.getBounds(), {
        padding: [28, 28],
        maxZoom: 17,
      });
    } else if (displayedPoints.length > 0) {
      map.setView(
        [displayedPoints[0].latitude, displayedPoints[0].longitude],
        16,
      );
    }
  };

  const hasAnyGeo = Boolean(currentPosition) || displayedPoints.length > 0;

  return (
    <div
      className={`relative w-full ${heightClass} rounded-2xl overflow-hidden bg-[#0B1220] border border-white/[0.08] paceup-leaflet`}
    >
      <div ref={containerRef} className="w-full h-full z-0" />

      {!isOnline && (
        <div className="absolute inset-0 z-10 pointer-events-none flex flex-col justify-between bg-[#0B1220]/85 p-3">
          <div className="inline-flex items-center gap-1.5 self-start text-xs text-[#93A2B7] bg-[#141F30]/95 border border-white/10 rounded-lg px-2.5 py-1">
            <WifiOff className="w-3.5 h-3.5 text-[#FF7139]" aria-hidden="true" />
            <span>Peta offline — jalur GPS tetap direkam lokal</span>
          </div>
          {svgFallbackPath ? (
            <svg
              viewBox="0 0 320 180"
              className="w-full h-full max-h-40"
              aria-label="Pratinjau jalur rute GPS offline"
            >
              <path
                d={svgFallbackPath}
                fill="none"
                stroke="#FF7139"
                strokeWidth="4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          ) : (
            <div className="flex-1 flex items-center justify-center text-xs text-[#93A2B7]">
              Menunggu koordinat GPS...
            </div>
          )}
        </div>
      )}

      {isOnline && !hasAnyGeo && (
        <div className="absolute inset-0 z-10 pointer-events-none flex flex-col items-center justify-center bg-[#0B1220]/70 px-4 text-center">
          <MapPinOff
            className="w-6 h-6 text-[#93A2B7] mb-2"
            aria-hidden="true"
          />
          <p className="text-xs sm:text-sm font-medium text-[#F5F7FB]">
            Lokasi GPS belum terkunci
          </p>
          <p className="text-xs text-[#93A2B7] mt-1 max-w-xs">
            Ketuk Cek GPS atau Start untuk meminta izin lokasi perangkat Anda.
          </p>
        </div>
      )}

      {hasAnyGeo && (
        <button
          type="button"
          onClick={handleRecenter}
          aria-label="Pusatkan peta ke lokasi rute"
          className="absolute bottom-3 right-3 z-20 min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-[#141F30]/95 border border-white/15 text-[#F5F7FB] hover:bg-[#1B293D] shadow-lg transition-colors"
        >
          <LocateFixed className="w-4 h-4 text-[#FF7139]" aria-hidden="true" />
        </button>
      )}
    </div>
  );
};
