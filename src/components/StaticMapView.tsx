import { useEffect, useMemo, useState } from 'react';
import { MapPin, AlertTriangle } from 'lucide-react';
import { GOONG_MAP_TILES_KEY } from '../lib/quote';

interface StaticMapViewProps {
  pickupPoint: { lat: number; lng: number } | null;
  dropoffPoint: { lat: number; lng: number } | null;
  stopPoints: { lat: number; lng: number }[];
  polyline: string;
}

const DEFAULT_CENTER = { lat: 21.317, lng: 105.883 }; // Bình Xuyên, Vĩnh Phúc

const PICKUP_COLOR = '0x0ea5e9';
const DROP_COLOR = '0xf43f5e';
const STOP_COLOR = '0xf59e0b';
const PATH_COLOR = '0x10b981';

function buildStaticMapUrl(
  pickupPoint: StaticMapViewProps['pickupPoint'],
  dropoffPoint: StaticMapViewProps['dropoffPoint'],
  stopPoints: StaticMapViewProps['stopPoints'],
  polyline: string
): string {
  const params = new URLSearchParams();
  params.set('width', '640');
  params.set('height', '400');
  params.set('api_key', GOONG_MAP_TILES_KEY);

  const points = [...(pickupPoint ? [pickupPoint] : []), ...stopPoints, ...(dropoffPoint ? [dropoffPoint] : [])];

  if (points.length === 0) {
    params.set('center', `${DEFAULT_CENTER.lat},${DEFAULT_CENTER.lng}`);
    params.set('zoom', '13');
    return `https://repo.goong.io/static/map?${params.toString()}`;
  }

  // center on midpoint of bounding box, zoom from span
  const lats = points.map((p) => p.lat);
  const lngs = points.map((p) => p.lng);
  const span = Math.max(Math.max(...lats) - Math.min(...lats), Math.max(...lngs) - Math.min(...lngs));
  const centerLat = (Math.max(...lats) + Math.min(...lats)) / 2;
  const centerLng = (Math.max(...lngs) + Math.min(...lngs)) / 2;
  params.set('center', `${centerLat},${centerLng}`);
  params.set('zoom', String(span < 0.02 ? 14 : span < 0.05 ? 13 : span < 0.15 ? 11 : span < 0.6 ? 10 : span < 1.5 ? 9 : 7));

  const marker = (p: { lat: number; lng: number }, color: string) =>
    `markers=color:${color}%7C${p.lat},${p.lng}`;

  const parts: string[] = [];
  if (pickupPoint) parts.push(marker(pickupPoint, PICKUP_COLOR));
  stopPoints.forEach((p) => parts.push(marker(p, STOP_COLOR)));
  if (dropoffPoint) parts.push(marker(dropoffPoint, DROP_COLOR));
  if (polyline) {
    parts.push(`path=weight:4%7Ccolor:${PATH_COLOR}%7Cenc:${encodeURIComponent(polyline)}`);
  } else if (points.length > 1) {
    parts.push(`path=weight:4%7Ccolor:${PATH_COLOR}%7C${points.map((p) => `${p.lat},${p.lng}`).join('%7C')}`);
  }

  return `https://repo.goong.io/static/map?${params.toString()}${parts.map((p) => `&${p}`).join('')}`;
}

export default function StaticMapView({ pickupPoint, dropoffPoint, stopPoints, polyline }: StaticMapViewProps) {
  const [failed, setFailed] = useMemoStateGuard(pickupPoint, dropoffPoint, stopPoints, polyline);
  const src = useMemo(
    () => buildStaticMapUrl(pickupPoint, dropoffPoint, stopPoints, polyline),
    [pickupPoint, dropoffPoint, stopPoints, polyline]
  );

  return (
    <div className="relative w-full h-full bg-slate-100 overflow-hidden">
      {!failed ? (
        <img
          key={src}
          src={src}
          alt="Bản đồ lộ trình Goong"
          className="absolute inset-0 w-full h-full object-cover"
          onError={() => setFailed(true)}
          loading="lazy"
        />
      ) : (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-1.5 text-slate-400 bg-gradient-to-br from-slate-50 to-sky-50">
          <MapPin className="w-6 h-6 text-sky-400" />
          <p className="text-[11px] font-medium">Không tải được bản đồ</p>
        </div>
      )}
      <div className="absolute top-2 right-2 bg-white/90 backdrop-blur-sm text-[10px] font-medium text-slate-500 px-2 py-1 rounded-full shadow-sm border border-slate-200 pointer-events-none z-10">
        Goong Maps
      </div>
      {failed && (
        <div className="absolute bottom-2 left-2 flex items-center gap-1 bg-amber-50/95 text-amber-700 text-[10px] font-medium px-2 py-1 rounded-full border border-amber-200 z-10">
          <AlertTriangle className="w-3 h-3" /> Vẫn đặt xe được bình thường
        </div>
      )}
    </div>
  );
}

// keeps the failed flag reset when the map source changes
function useMemoStateGuard(
  pickupPoint: StaticMapViewProps['pickupPoint'],
  dropoffPoint: StaticMapViewProps['dropoffPoint'],
  stopPoints: StaticMapViewProps['stopPoints'],
  polyline: string
): [boolean, (v: boolean) => void] {
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    setFailed(false);
  }, [pickupPoint, dropoffPoint, stopPoints, polyline]);
  return [failed, setFailed];
}
