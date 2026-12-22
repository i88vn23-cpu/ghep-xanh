import { useMemo } from 'react';

export interface Place {
  name: string;
  shortName: string;
  x: number; // 0-100 percentage position on the demo map
  y: number;
}

export const PLACES: Place[] = [
  { name: 'Bình Xuyên', shortName: 'Bình Xuyên', x: 30, y: 62 },
  { name: 'Vĩnh Yên', shortName: 'Vĩnh Yên', x: 24, y: 40 },
  { name: 'Phúc Yên', shortName: 'Phúc Yên', x: 38, y: 27 },
  { name: 'KCN Thăng Long 3', shortName: 'KCN Thăng Long 3', x: 47, y: 33 },
  { name: 'Sân bay Nội Bài', shortName: 'Nội Bài', x: 62, y: 20 },
  { name: 'Mỹ Đình', shortName: 'Mỹ Đình', x: 72, y: 66 },
  { name: 'Cầu Giấy', shortName: 'Cầu Giấy', x: 78, y: 52 },
];

export const PLACE_NAMES = PLACES.map((p) => p.name);

export function getPlace(name: string): Place | undefined {
  return PLACES.find((p) => p.name === name);
}

interface MapViewProps {
  pickup: string;
  dropoff: string;
  stops: string[];
}

export default function MapView({ pickup, dropoff, stops }: MapViewProps) {
  const from = getPlace(pickup);
  const to = getPlace(dropoff);
  const stopPlaces = stops.map((s) => getPlace(s)).filter((p): p is Place => Boolean(p));
  const hasRoute = Boolean(from && to && from !== to);

  const routePoints = useMemo(() => {
    if (!from || !to) return [];
    const all: Place[] = [from, ...stopPlaces, to];
    const pts: { x: number; y: number }[] = [];
    for (let i = 0; i < all.length - 1; i++) {
      const a = all[i];
      const b = all[i + 1];
      const mx = (a.x + b.x) / 2;
      const my = (a.y + b.y) / 2;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const len = Math.sqrt(dx * dx + dy * dy);
      const bend = Math.min(12, len * 0.3);
      const cx = mx - (dy / (len || 1)) * bend;
      const cy = my + (dx / (len || 1)) * bend;
      // sample the quadratic curve into points
      for (let t = 0; t <= 1; t += 0.1) {
        const u = 1 - t;
        pts.push({
          x: u * u * a.x + 2 * u * t * cx + t * t * b.x,
          y: u * u * a.y + 2 * u * t * cy + t * t * b.y,
        });
      }
    }
    return pts;
  }, [from, to, stopPlaces]);

  const path = useMemo(() => {
    if (routePoints.length === 0) return '';
    return routePoints.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
  }, [routePoints]);

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#DCEFE3]">
      {/* stylized demo map */}
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 w-full h-full">
        <rect width="100" height="100" fill="#E3F0E6" />
        {/* water */}
        <path d="M0 88 Q 25 82 45 88 T 100 90 L 100 100 L 0 100 Z" fill="#BAE0F2" />
        {/* green zones */}
        <ellipse cx="14" cy="20" rx="16" ry="12" fill="#CDE8CF" />
        <ellipse cx="90" cy="34" rx="14" ry="10" fill="#CDE8CF" />
        {/* road network */}
        <g stroke="#FFFFFF" strokeWidth="2.6" fill="none" opacity="0.9">
          <path d="M0 55 Q 30 48 55 54 T 100 50" />
          <path d="M20 100 Q 28 60 38 0" />
          <path d="M0 30 Q 40 36 70 20 T 100 12" />
          <path d="M60 100 Q 66 60 60 20" />
          <path d="M0 75 Q 40 68 100 78" />
        </g>
        <g stroke="#FBD98A" strokeWidth="3.4" fill="none">
          <path d="M0 55 Q 30 48 55 54 T 100 50" />
        </g>
      </svg>

      {hasRoute && path && (
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 w-full h-full pointer-events-none">
          <path d={path} fill="none" stroke="#0284C7" strokeWidth="3.2" strokeLinecap="round" strokeDasharray="6 3" className="route-dash" />
        </svg>
      )}

      {from && <MapPinMarker place={from} kind="pickup" />}
      {stopPlaces.map((p, i) => (
        <MapPinMarker key={`${p.name}-${i}`} place={p} kind="stop" index={i + 1} />
      ))}
      {to && <MapPinMarker place={to} kind="dropoff" />}

      {!hasRoute && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="bg-white/85 backdrop-blur-sm rounded-2xl px-4 py-3 text-center shadow-lg mx-4">
            <MapPinIcon className="w-7 h-7 text-sky-600 mx-auto mb-1" />
            <p className="text-[13px] font-medium text-slate-700 leading-snug">
              Chọn Điểm đón và Điểm đến<br />để xem lộ trình trên bản đồ
            </p>
          </div>
        </div>
      )}

      {/* demo-map notice */}
      <div className="absolute top-2 right-2 bg-white/90 backdrop-blur-sm text-[10px] font-medium text-slate-500 px-2 py-1 rounded-full shadow-sm border border-slate-200">
        Bản đồ minh họa
      </div>

      {/* compass */}
      <div className="absolute bottom-3 right-3 w-9 h-9 rounded-full bg-white/90 shadow-md flex items-center justify-center border border-slate-200">
        <NavigationIcon className="w-4 h-4 text-sky-600" />
      </div>
    </div>
  );
}

function MapPinMarker({ place, kind, index }: { place: Place; kind: 'pickup' | 'dropoff' | 'stop'; index?: number }) {
  const colorClass =
    kind === 'pickup' ? 'bg-sky-500' : kind === 'dropoff' ? 'bg-rose-500' : 'bg-amber-500';
  const labelClass =
    kind === 'pickup' ? 'bg-sky-600' : kind === 'dropoff' ? 'bg-rose-500' : 'bg-amber-500';
  return (
    <div
      className="absolute -translate-x-1/2 -translate-y-full flex flex-col items-center pointer-events-none transition-all duration-500"
      style={{ left: `${place.x}%`, top: `${place.y}%` }}
    >
      <span
        className={`mb-0.5 px-2 py-0.5 rounded-full text-[10px] font-bold whitespace-nowrap shadow ${labelClass} text-white`}
      >
        {kind === 'stop' ? `D${index}. ` : ''}{place.shortName}
      </span>
      <div
        className={`w-4 h-4 rounded-full border-[3px] border-white shadow-md ${colorClass}`}
      />
    </div>
  );
}

function MapPinIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
      <circle cx="12" cy="10" r="3" />
    </svg>
  );
}

function NavigationIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <polygon points="3 11 22 2 13 21 11 13 3 11" />
    </svg>
  );
}
