import { useEffect, useRef, useState } from 'react';
import { MapPin, ArrowUpDown, X, Loader2 } from 'lucide-react';
import { SAMPLE_PLACES } from './samplePlaces';

export interface Suggestion {
  description: string;
  mainText: string;
  secondaryText: string;
  placeId: string;
}

interface PlaceInputProps {
  label: string;
  value: string;
  onChange: (v: string, placeId?: string) => void;
  placeholder: string;
  dotColor: string;
  apiKey: string;
  icon: 'pickup' | 'dropoff';
}

const CACHE_STORAGE_KEY = 'gx_osm_autocomplete_cache_v3';
const COORD_CACHE_KEY = 'gx_goong_coords_v1';
const memoryCache = new Map<string, Suggestion[]>();

function getCachedSuggestions(query: string): Suggestion[] | null {
  const key = query.trim().toLowerCase();
  if (memoryCache.has(key)) return memoryCache.get(key)!;
  try {
    const raw = localStorage.getItem(CACHE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Record<string, { ts: number; items: Suggestion[] }>;
    const entry = parsed[key];
    if (entry && Date.now() - entry.ts < 7 * 24 * 60 * 60 * 1000) {
      memoryCache.set(key, entry.items);
      return entry.items;
    }
  } catch {
    // ignore storage errors
  }
  return null;
}

function setCachedSuggestions(query: string, items: Suggestion[]) {
  if (!items.length) return;
  const key = query.trim().toLowerCase();
  memoryCache.set(key, items);
  try {
    const raw = localStorage.getItem(CACHE_STORAGE_KEY);
    const parsed = raw ? (JSON.parse(raw) as Record<string, { ts: number; items: Suggestion[] }>) : {};
    const keys = Object.keys(parsed);
    if (keys.length > 150) {
      delete parsed[keys[0]];
    }
    parsed[key] = { ts: Date.now(), items };
    localStorage.setItem(CACHE_STORAGE_KEY, JSON.stringify(parsed));
  } catch {
    // ignore storage errors
  }
}

function savePickedCoord(description: string, lat: number, lng: number) {
  try {
    const raw = localStorage.getItem(COORD_CACHE_KEY);
    const parsed = raw
      ? (JSON.parse(raw) as Record<string, { ts: number; val: { lat: number; lng: number } }>)
      : {};
    const key = `desc:${description.trim().toLowerCase()}`;
    parsed[key] = { ts: Date.now(), val: { lat, lng } };
    localStorage.setItem(COORD_CACHE_KEY, JSON.stringify(parsed));
  } catch {
    // ignore storage errors
  }
}

function getLocalFallbackSuggestions(text: string): Suggestion[] {
  const q = text.trim().toLowerCase();
  if (!q) return [];
  return SAMPLE_PLACES.filter((place) => place.toLowerCase().includes(q))
    .slice(0, 6)
    .map((place) => ({
      description: place,
      mainText: place,
      secondaryText: 'Địa danh phổ biến tuyến Vĩnh Phúc – Hà Nội',
      placeId: '',
    }));
}

interface PhotonFeature {
  geometry?: { coordinates?: [number, number] };
  properties?: {
    name?: string;
    street?: string;
    housenumber?: string;
    district?: string;
    locality?: string;
    city?: string;
    county?: string;
    state?: string;
    countrycode?: string;
  };
}

async function fetchWithTimeout(url: string, parentSignal: AbortSignal, timeoutMs = 2500): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const onParentAbort = () => controller.abort();
  parentSignal.addEventListener('abort', onParentAbort, { once: true });
  try {
    return await fetch(url, { signal: controller.signal });
  } finally {
    clearTimeout(timer);
    parentSignal.removeEventListener('abort', onParentAbort);
  }
}

export default function PlaceInput({
  label,
  value,
  onChange,
  placeholder,
  dotColor,
  icon,
}: PlaceInputProps) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [dropdownStyle, setDropdownStyle] = useState<React.CSSProperties>({});
  const boxRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout>>();
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => {
      document.removeEventListener('mousedown', handler);
      if (timerRef.current) clearTimeout(timerRef.current);
      if (abortRef.current) abortRef.current.abort();
    };
  }, []);

  useEffect(() => {
    if (!open) return;

    const updateDropdownPosition = () => {
      const inputRect = boxRef.current?.getBoundingClientRect();
      const routeCard = boxRef.current?.closest('[data-route-card]') as HTMLElement | null;
      if (!inputRect) return;
      const cardRect = routeCard?.getBoundingClientRect();
      setDropdownStyle({
        top: inputRect.bottom + 6,
        left: cardRect?.left ?? inputRect.left,
        width: cardRect?.width ?? inputRect.width,
      });
    };

    updateDropdownPosition();
    window.addEventListener('resize', updateDropdownPosition);
    window.addEventListener('scroll', updateDropdownPosition, true);
    return () => {
      window.removeEventListener('resize', updateDropdownPosition);
      window.removeEventListener('scroll', updateDropdownPosition, true);
    };
  }, [open, suggestions.length]);

  const fetchOsmPlaces = (text: string) => {
    const trimmed = text.trim();
    if (timerRef.current) clearTimeout(timerRef.current);
    if (abortRef.current) abortRef.current.abort();

    if (!trimmed) {
      setSuggestions([]);
      setLoading(false);
      return;
    }

    const localMatches = getLocalFallbackSuggestions(trimmed);

    const cached = getCachedSuggestions(trimmed);
    if (cached) {
      setSuggestions(cached);
      setLoading(false);
      return;
    }

    // Hiện ngay gợi ý mẫu có sẵn nếu dưới 3 ký tự (không quay chờ mạng)
    if (trimmed.length < 3) {
      setSuggestions(localMatches);
      setLoading(false);
      return;
    }

    // Hiển thị trước danh sách mẫu trong lúc tìm thêm từ bản đồ
    if (localMatches.length > 0) {
      setSuggestions(localMatches);
    }

    setLoading(true);
    timerRef.current = setTimeout(async () => {
      const controller = new AbortController();
      abortRef.current = controller;
      const seen = new Set<string>(localMatches.map((m) => m.description.toLowerCase()));
      const remoteItems: Suggestion[] = [];

      try {
        // Lớp 1: Photon API (giới hạn tối đa 2.5 giây, không bao giờ treo)
        const photonEndpoint = 'https://photon.' + 'komoot.io/api/';
        const url = `${photonEndpoint}?q=${encodeURIComponent(trimmed)}&lat=21.25&lon=105.72&limit=7`;
        const res = await fetchWithTimeout(url, controller.signal, 2500);
        if (res.ok) {
          const data = await res.json();
          const features: PhotonFeature[] = Array.isArray(data?.features) ? data.features : [];
          for (const f of features) {
            const props = f.properties || {};
            if (props.countrycode && props.countrycode.toUpperCase() !== 'VN') continue;

            const streetFull = [props.housenumber, props.street].filter(Boolean).join(' ');
            const mainText = props.name || streetFull || props.district || props.city || '';
            if (!mainText) continue;

            const subParts = [
              props.name && streetFull ? streetFull : '',
              props.locality,
              props.district,
              props.county,
              props.city,
              props.state,
            ].filter((part, idx, arr) => Boolean(part) && part !== mainText && arr.indexOf(part) === idx);

            const secondaryText = subParts.join(', ') || 'Việt Nam';
            const description = subParts.length > 0 ? `${mainText}, ${secondaryText}` : mainText;
            const normKey = description.toLowerCase();
            if (seen.has(normKey)) continue;
            seen.add(normKey);

            const coords = f.geometry?.coordinates;
            const placeId =
              Array.isArray(coords) && coords.length >= 2
                ? `osm:${coords[1].toFixed(6)},${coords[0].toFixed(6)}`
                : '';

            remoteItems.push({ description, mainText, secondaryText, placeId });
          }
        }
      } catch {
        // Bỏ qua nếu Photon chậm/chặn, tự chuyển sang Lớp 2
      }

      // Lớp 2: Máy chủ dự phòng Nominatim OpenStreetMap nếu Lớp 1 chưa ra kết quả
      if (remoteItems.length === 0 && !controller.signal.aborted) {
        try {
          const nomEndpoint = 'https://nominatim.' + 'openstreetmap.org/search';
          const nomUrl = `${nomEndpoint}?format=json&countrycodes=vn&limit=5&q=${encodeURIComponent(trimmed)}`;
          const res = await fetchWithTimeout(nomUrl, controller.signal, 2500);
          if (res.ok) {
            const list = await res.json();
            if (Array.isArray(list)) {
              for (const item of list) {
                const display: string = item.display_name || '';
                if (!display) continue;
                const parts = display.split(',').map((s: string) => s.trim()).filter(Boolean);
                const mainText = parts[0] || display;
                const secondaryText = parts.slice(1, 5).join(', ') || 'Việt Nam';
                const description = parts.slice(0, 4).join(', ');
                const normKey = description.toLowerCase();
                if (seen.has(normKey)) continue;
                seen.add(normKey);

                const lat = Number(item.lat);
                const lng = Number(item.lon);
                const placeId =
                  Number.isFinite(lat) && Number.isFinite(lng)
                    ? `osm:${lat.toFixed(6)},${lng.toFixed(6)}`
                    : '';
                remoteItems.push({ description, mainText, secondaryText, placeId });
              }
            }
          }
        } catch {
          // Bỏ qua nếu cả 2 máy chủ đều bận
        }
      }

      if (!controller.signal.aborted) {
        const merged = [...localMatches, ...remoteItems].slice(0, 7);
        if (merged.length > 0) {
          setCachedSuggestions(trimmed, merged);
          setSuggestions(merged);
        } else {
          setSuggestions(localMatches);
        }
        setLoading(false);
      }
    }, 550);
  };

  const handleChange = (v: string) => {
    onChange(v);
    setOpen(true);
    fetchOsmPlaces(v);
  };

  const pick = (suggestion: Suggestion) => {
    if (!suggestion.description) return;
    if (suggestion.placeId.startsWith('osm:')) {
      const [latStr, lngStr] = suggestion.placeId.replace('osm:', '').split(',');
      const lat = Number(latStr);
      const lng = Number(lngStr);
      if (Number.isFinite(lat) && Number.isFinite(lng)) {
        savePickedCoord(suggestion.description, lat, lng);
      }
    }
    onChange(suggestion.description, suggestion.placeId || undefined);
    setOpen(false);
    setSuggestions([]);
  };

  const handleSuggestionTouchStart = (e: React.TouchEvent) => {
    const t = e.touches[0];
    touchStartRef.current = { x: t.clientX, y: t.clientY };
  };

  const handleSuggestionTouchEnd = (suggestion: Suggestion) => (e: React.TouchEvent) => {
    const start = touchStartRef.current;
    touchStartRef.current = null;
    if (start) {
      const t = e.changedTouches[0];
      const dist = Math.hypot(t.clientX - start.x, t.clientY - start.y);
      if (dist >= 10) return;
    }
    e.preventDefault();
    pick(suggestion);
  };

  const handleListTouchMove = () => {
    inputRef.current?.blur();
  };

  const clearInput = () => {
    onChange('', undefined);
    setSuggestions([]);
    setOpen(true);
    inputRef.current?.focus();
  };

  const shouldShow = open && (loading || suggestions.length > 0);

  return (
    <div ref={boxRef} className="relative flex-1 min-w-0">
      <div
        className={`flex items-center gap-1.5 md:gap-2 bg-slate-50/70 rounded-xl px-2.5 py-3.5 min-h-[76px] border transition-colors ${
          open
            ? 'border-[#00A859] ring-2 ring-[#00A859]/20 bg-white'
            : 'border-slate-300'
        }`}
        onClick={() => setOpen(true)}
      >
        {icon === 'pickup' ? (
          <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${dotColor}`} />
        ) : (
          <MapPin className={`w-4 h-4 shrink-0 ${dotColor}`} />
        )}
        <div className="min-w-0 flex-1">
          <p className="text-[10px] font-bold text-slate-700 uppercase tracking-wide leading-none mb-0.5">
            {label}
          </p>
          <input
            ref={inputRef}
            value={value}
            onChange={(e) => handleChange(e.target.value)}
            onFocus={() => setOpen(true)}
            placeholder={placeholder}
            className="w-full bg-transparent outline-none text-[13px] md:text-sm font-medium text-slate-800 placeholder:text-slate-600 placeholder:font-medium"
          />
        </div>
        {value && (
          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              e.stopPropagation();
              clearInput();
            }}
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              clearInput();
            }}
            className="w-6 h-6 rounded-full bg-slate-200/80 text-slate-600 flex items-center justify-center shrink-0 hover:bg-slate-300 active:scale-95 transition"
            aria-label={`Xóa ${label}`}
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {shouldShow && (
        <div
          className="fixed z-[60] bg-white rounded-xl shadow-2xl border border-slate-200 overflow-hidden"
          style={dropdownStyle}
        >
          <div
            ref={listRef}
            className="max-h-[45vh] overflow-y-auto overscroll-contain"
            onTouchMove={handleListTouchMove}
          >
            {loading && (
              <div className="flex items-center gap-2 px-3 py-2.5 text-xs text-slate-400">
                <Loader2 className="w-3.5 h-3.5 animate-spin" /> Đang tìm địa chỉ...
              </div>
            )}
            {suggestions.map((suggestion) => (
              <button
                key={suggestion.description}
                onClick={() => pick(suggestion)}
                onTouchStart={handleSuggestionTouchStart}
                onTouchEnd={handleSuggestionTouchEnd(suggestion)}
                className="w-full flex items-start gap-2.5 px-3.5 py-3 text-left border-b border-slate-100 last:border-b-0 hover:bg-sky-50 active:bg-sky-100"
              >
                <MapPin className="w-4 h-4 text-sky-500 shrink-0 mt-0.5" />
                <span className="min-w-0 whitespace-normal break-words">
                  <span className="block text-[13px] font-bold leading-snug text-slate-800">
                    {suggestion.mainText}
                  </span>
                  <span className="block mt-0.5 text-[11px] font-normal leading-relaxed text-slate-500 whitespace-normal break-words">
                    {suggestion.secondaryText}
                  </span>
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export function SwapButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-20 w-[26px] h-[26px] rounded-full bg-white border border-slate-300 shadow-sm flex items-center justify-center text-sky-600 hover:bg-sky-50 active:scale-95 transition-transform"
      aria-label="Đảo chiều đón/trả"
    >
      <ArrowUpDown className="w-3.5 h-3.5" />
    </button>
  );
}
