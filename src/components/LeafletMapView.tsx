import { useEffect, useMemo, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import { divIcon } from 'leaflet';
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

// Draws the route as a plain absolutely-positioned SVG stacked over the map
// (same HTML layering that already works for the pins), bypassing Leaflet's
// vector renderers entirely — map events move the SVG instead of Leaflet.
function RouteOverlay({ map, coords, debugLine }: { map: L.Map; coords: [number, number][]; debugLine: boolean }) {
  const [version, setVersion] = useState(0);

  useEffect(() => {
    const bump = () => setVersion((v) => v + 1);
    map.on('move zoom viewreset resize', bump);
    return () => {
      map.off('move zoom viewreset resize', bump);
    };
  }, [map]);

  const draw = debugLine && coords.length < 2
    ? ([[21.028, 105.834], [21.317, 105.883]] as [number, number][]) // Hà Nội – Vĩnh Phúc test line
    : coords;

  if (draw.length < 2) return null;

  const container = map.getContainer();
  const width = container.clientWidth;
  const height = container.clientHeight;

  // Project every coordinate into container pixels using the map's own projection.
  const projected = draw
    .map((c) => {
      try {
        return map.latLngToLayerPoint([c[0], c[1]]);
      } catch {
        return null;
      }
    })
    .filter((p): p is L.Point => p !== null);

  if (projected.length < 2) return null;

  // Layer point space → container space (map pane offset).
  const origin = map.containerPointToLayerPoint([0, 0]);
  const pathPoints = projected.map((p) => ({
    x: p.x - origin.x,
    y: p.y - origin.y,
  }));

  const d = pathPoints.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');

  return (
    <svg
      key={version}
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 650, overflow: 'visible' }}
    >
      <path d={d} fill="none" stroke="#059669" strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" opacity={1} />
    </svg>
  );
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
    <div className="relative w-full h-full">
      <MapContainer
        center={DEFAULT_CENTER}
        zoom={12}
        scrollWheelZoom={false}
        className="w-full h-full bg-slate-100 z-0"
        attributionControl={false}
      >
        <TileLayer
         url="https://mt1.google.com/vt/lyrs=m&x={x}&y={y}&z={z}" 
          maxZoom={19}
        />
        <FitBounds points={points} />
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
        <MapWithRoute coords={routeCoords} debugLine={points.length < 2} />
      </MapContainer>
    </div>
  );
}

// Captures the map instance once, then hosts the overlay SVG outside Leaflet panes.
function MapWithRoute({ coords, debugLine }: { coords: [number, number][]; debugLine: boolean }) {
  const map = useMap();
  const [ready, setReady] = useState(false);
  useEffect(() => {
    setReady(true);
  }, [map]);
  if (!ready) return null;
  return <RouteOverlay map={map} coords={coords} debugLine={debugLine} />;
}
