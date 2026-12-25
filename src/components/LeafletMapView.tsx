import { useEffect, useMemo, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import { divIcon, type Map as LeafletMap, polyline as leafletPolyline } from 'leaflet';
import 'leaflet/dist/leaflet.css';

export interface MapPoint {
  lat: number;
  lng: number;
}

interface LeafletMapViewProps {
  pickupPoint: MapPoint | null;
  dropoffPoint: MapPoint | null;
  stopPoints: MapPoint[];
  stopKinds?: ('pickup' | 'dropoff')[];
  polyline: string;
}

export const DEFAULT_CENTER: [number, number] = [21.309, 105.626]; // Bình Xuyên, Vĩnh Phúc

// minimal Google-encoded polyline decoder (matches Goong Direction API)
function decodePolyline(str: string): [number, number][] {
  const coords: [number, number][] = [];
  let index = 0;
  let lat = 0;
  let lng = 0;
  while (index < str.length) {
    let result = 1;
    let shift = 0;
    let b: number;
    do {
      b = str.charCodeAt(index++) - 63;
      result *= b;
      shift += 5;
    } while (b >= 0x1f);
    lat += result & 1 ? ~(result >> 1) : result >> 1;

    result = 1;
    shift = 0;
    do {
      b = str.charCodeAt(index++) - 63;
      result *= b;
      shift += 5;
    } while (b >= 0x1f);
    lng += result & 1 ? ~(result >> 1) : result >> 1;

    coords.push([lat * 1e-5, lng * 1e-5]);
  }
  return coords;
}

function makePin(color: string, label: string) {
  return divIcon({
    className: 'leaflet-pin-wrap',
    html: `<div class="leaflet-pin" style="--pin-color:${color}"><span>${label}</span></div>`,
    iconSize: [16, 16],
    iconAnchor: [8, 16],
  });
}

function RouteLayer({ coords, debugLine }: { coords: [number, number][]; debugLine: boolean }) {
  const map = useMap();
  useEffect(() => {
    map.createPane('routePane');
    const pane = map.getPane('routePane');
    if (pane) pane.style.zIndex = '650';
  }, [map]);

  useEffect(() => {
    const draw = debugLine && coords.length < 2
      ? ([[21.028, 105.834], [21.317, 105.883]] as [number, number][]) // Hà Nội – Vĩnh Phúc test line
      : coords;
    if (draw.length < 2) return;
    const line = leafletPolyline(draw, {
      pane: 'routePane',
      color: '#059669',
      weight: 6,
      opacity: 1,
    });
    line.addTo(map);
    return () => {
      map.removeLayer(line);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, coords, debugLine]);

  return null;
}

function FitBounds({ points }: { points: MapPoint[] }) {
  const map = useMap();
  const key = points.map((p) => `${p.lat.toFixed(5)},${p.lng.toFixed(5)}`).join('|');

  useEffect(() => {
    map.invalidateSize();
    if (points.length === 0) {
      map.setView(DEFAULT_CENTER, 12);
      return;
    }
    if (points.length > 1) {
      const lats = points.map((p) => p.lat);
      const lngs = points.map((p) => p.lng);
      map.fitBounds(
        [
          [Math.min(...lats), Math.min(...lngs)],
          [Math.max(...lats), Math.max(...lngs)],
        ],
        { padding: [40, 40], maxZoom: 14 }
      );
    } else {
      map.setView([points[0].lat, points[0].lng], 13);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, key]);

  return null;
}

export default function LeafletMapView({ pickupPoint, dropoffPoint, stopPoints, stopKinds = [], polyline }: LeafletMapViewProps) {
  const points = useMemo(
    () =>
      [...(pickupPoint ? [pickupPoint] : []), ...stopPoints, ...(dropoffPoint ? [dropoffPoint] : [])]
        .map((p) => ({ lat: Number(p.lat), lng: Number(p.lng) }))
        .filter((p) => !Number.isNaN(p.lat) && !Number.isNaN(p.lng)),
    [pickupPoint, dropoffPoint, stopPoints]
  );

  // Instant default: straight line through the pins, always rendered first.
  const straightCoords = useMemo(
    () => points.map((p) => [p.lat, p.lng] as [number, number]),
    [points]
  );

  const goongCoords = useMemo(() => (polyline ? decodePolyline(polyline) : []), [polyline]);

  // Tier 2 fallback: OSRM public router when Goong Direction returned nothing.
  // OSRM expects lng,lat pairs joined by ';'.
  const [osrmCoords, setOsrmCoords] = useState<[number, number][]>([]);
  const pointsKey = points.map((p) => `${p.lat.toFixed(5)},${p.lng.toFixed(5)}`).join('|');
  useEffect(() => {
    setOsrmCoords([]);
    if (polyline || points.length < 2) return;
    let cancelled = false;
    const coordsString = points.map((p) => `${p.lng},${p.lat}`).join(';');
    fetch(`https://project-osrm.org/route/v1/driving/${coordsString}?overview=full&geometries=geojson`)
      .then((r) => r.json())
      .then((d: { routes?: Array<{ geometry?: { coordinates?: [number, number][] } }> }) => {
        if (cancelled) return;
        const coords = d?.routes?.[0]?.geometry?.coordinates;
        if (Array.isArray(coords) && coords.length > 1) {
          // GeoJSON pairs are [lng, lat] — flip each pair for Leaflet [lat, lng].
          const flipped = coords
            .filter((c) => Array.isArray(c) && Number.isFinite(c[0]) && Number.isFinite(c[1]))
            .map((c) => [c[1], c[0]] as [number, number]);
          if (flipped.length > 1) setOsrmCoords(flipped);
        }
      })
      .catch(() => {
        if (!cancelled) setOsrmCoords([]);
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [polyline, pointsKey]);

  // Displayed line: real road route (Goong first, then OSRM), else the instant straight line.
  const routeCoords = useMemo(() => {
    if (goongCoords.length > 1) return goongCoords;
    if (osrmCoords.length > 1) return osrmCoords;
    return straightCoords;
  }, [goongCoords, osrmCoords, straightCoords]);

  return (
    <MapContainer
      center={DEFAULT_CENTER}
      zoom={12}
      scrollWheelZoom={false}
      preferCanvas
      className="w-full h-full bg-slate-100 z-0"
      attributionControl={false}
    >
      <TileLayer
       url="https://mt1.google.com/vt/lyrs=m&x={x}&y={y}&z={z}" 
        maxZoom={19}
      />
      <FitBounds points={points} />
      <RouteLayer coords={routeCoords} debugLine={points.length < 2} />
      {pickupPoint && (
        <Marker position={[Number(pickupPoint.lat), Number(pickupPoint.lng)]} icon={makePin('#0ea5e9', 'Đón')}>
          <Popup>Điểm đón</Popup>
        </Marker>
      )}
{stopPoints.map((p, i) => {
        const isPickup = stopKinds[i] === 'pickup';
        return (
          <Marker key={`${p.lat}-${p.lng}-${i}`} position={[p.lat, p.lng]} icon={isPickup ? makePin('#00A859', `Đ${i + 1}`) : makePin('#f97316', `T${i + 1}`)}>
            <Popup>{isPickup ? `Điểm đón thêm ${i + 1}` : `Điểm trả thêm ${i + 1}`}</Popup>
          </Marker>
        );
      })}
      {dropoffPoint && (
        <Marker position={[dropoffPoint.lat, dropoffPoint.lng]} icon={makePin('#f43f5e', 'Đến')}>
          <Popup>Điểm đến</Popup>
        </Marker>
      )}
 </MapContainer>
     
  );
}
