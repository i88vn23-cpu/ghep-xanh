import { useEffect, useRef } from 'react';
import { Map as MapLibreMap, Marker as MapLibreMarker, type LngLatBoundsLike } from 'maplibre-gl';
import { GOONG_MAP_STYLE_URL, getPlace } from '../lib/quote';
import 'maplibre-gl/dist/maplibre-gl.css';

interface MapViewProps {
  pickup: string;
  dropoff: string;
  stops: string[];
}

interface PinDef {
  lng: number;
  lat: number;
  color: string;
  label: string;
}

export default function MapView({ pickup, dropoff, stops }: MapViewProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const markersRef = useRef<MapLibreMarker[]>([]);

  const from = getPlace(pickup);
  const to = getPlace(dropoff);
  const stopPlaces = stops.map((s) => getPlace(s)).filter((p): p is NonNullable<ReturnType<typeof getPlace>> => Boolean(p));
  const points = [...(from ? [from] : []), ...stopPlaces, ...(to ? [to] : [])];

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;
    const map = new MapLibreMap({
      container: containerRef.current,
      style: GOONG_MAP_STYLE_URL,
      center: [105.78, 21.08],
      zoom: 10,
      attributionControl: false,
    });
    mapRef.current = map;
    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const placePins = (): PinDef[] =>
      points.map((p, i) => ({
        lng: p.lng,
        lat: p.lat,
        color:
          i === 0 ? '#0ea5e9' : i === points.length - 1 && from && to && from !== to ? '#f43f5e' : '#f59e0b',
        label: p.shortName,
      }));

    const apply = () => {
      markersRef.current.forEach((m) => m.remove());
      markersRef.current = [];
      const pins = placePins();
      pins.forEach((pin) => {
        const el = document.createElement('div');
        el.className = 'maplibre-pin';
        el.style.setProperty('--pin-color', pin.color);
        const span = document.createElement('span');
        span.textContent = pin.label;
        el.appendChild(span);
        markersRef.current.push(
          new MapLibreMarker({ element: el }).setLngLat([pin.lng, pin.lat]).addTo(map)
        );
      });

      if (pins.length > 1) {
        const bounds = pins.map((p) => [p.lng, p.lat]) as LngLatBoundsLike;
        map.fitBounds(bounds, { padding: 48, maxZoom: 14, duration: 600 });
      } else if (pins.length === 1) {
        map.flyTo({ center: [pins[0].lng, pins[0].lat], zoom: 13, duration: 600 });
      }
    };

    if (map.isStyleLoaded()) {
      apply();
      return;
    }
    map.once('load', () => {
      apply();
    });
  }, [from, to, stopPlaces, points]);

  return (
    <div className="relative w-full h-full bg-slate-100">
      <div ref={containerRef} className="absolute inset-0" />
      <div className="absolute top-2 right-2 bg-white/90 backdrop-blur-sm text-[10px] font-medium text-slate-500 px-2 py-1 rounded-full shadow-sm border border-slate-200 pointer-events-none z-10">
        Goong Maps
      </div>
    </div>
  );
}
