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

const CACHE_STORAGE_KEY = 'gx_arcgis_suggest_v3';
const COORD_CACHE_KEY = 'gx_goong_coords_v2';
const memoryCache = new Map<string, Suggestion[]>();

const EXTRA_POPULAR_PLACES: { name: string; addr: string; lat?: number; lng?: number }[] = [
  { name: 'Trường Đại học Đại Nam', addr: 'Số 1 Phố Xốm, Phú Lãm, Hà Đông, Hà Nội', lat: 20.9469, lng: 105.7565 },
  { name: 'Đại học Quốc gia Hà Nội', addr: '144 Xuân Thủy, Cầu Giấy, Hà Nội', lat: 21.0369, lng: 105.7824 },
  { name: 'Đại học Bách khoa Hà Nội', addr: 'Số 1 Đại Cồ Việt, Hai Bà Trưng, Hà Nội', lat: 21.0046, lng: 105.8431 },
  { name: 'Đại học Thương mại', addr: '79 Hồ Tùng Mậu, Mai Dịch, Cầu Giấy, Hà Nội', lat: 21.0366, lng: 105.7748 },
  { name: 'Đại học Công nghiệp Hà Nội', addr: '298 Cầu Diễn, Bắc Từ Liêm, Hà Nội', lat: 21.0537, lng: 105.7351 },
  { name: 'Học viện Tài chính', addr: '58 Lê Văn Hiến, Đức Thắng, Bắc Từ Liêm, Hà Nội', lat: 21.0772, lng: 105.7742 },
  { name: 'Bệnh viện Bạch Mai', addr: '78 Giải Phóng, Phương Mai, Đống Đa, Hà Nội', lat: 21.0022, lng: 105.8412 },
  { name: 'Bệnh viện Việt Đức', addr: '40 Tràng Thi, Hàng Bông, Hoàn Kiếm, Hà Nội', lat: 21.0288, lng: 105.8468 },
  { name: 'Bệnh viện K Tân Triều', addr: '30 Cầu Bươu, Tân Triều, Thanh Trì, Hà Nội', lat: 20.9661, lng: 105.7944 },
  { name: 'Bệnh viện Nhi Trung ương', addr: '18/879 La Thành, Láng Thượng, Đống Đa, Hà Nội', lat: 21.0245, lng: 105.8087 },
  { name: 'Bến xe Mỹ Đình', addr: '20 Phạm Hùng, Mỹ Đình, Nam Từ Liêm, Hà Nội', lat: 21.0285, lng: 105.7782 },
  { name: 'Bến xe Giáp Bát', addr: 'Giải Phóng, Giáp Bát, Hoàng Mai, Hà Nội', lat: 20.9803, lng: 105.8414 },
  { name: 'Bến xe Nước Ngầm', addr: 'Số 1 Ngọc Hồi, Hoàng Liệt, Hoàng Mai, Hà Nội', lat: 20.9658, lng: 105.8398 },
  { name: 'Bến xe Yên Nghĩa', addr: 'Quốc lộ 6, Phú Lâm, Hà Đông, Hà Nội', lat: 20.9501, lng: 105.7478 },
  { name: 'Khu đô thị Ecopark', addr: 'Xuân Quan, Văn Giang, Hưng Yên', lat: 20.9565, lng: 105.9328 },
  { name: 'Vinhomes Ocean Park', addr: 'Đa Tốn, Gia Lâm, Hà Nội', lat: 20.9942, lng: 105.9445 },
  { name: 'Vinhomes Smart City', addr: 'Tây Mỗ, Nam Từ Liêm, Hà Nội', lat: 21.0056, lng: 105.7418 },
  { name: 'Aeon Mall Long Biên', addr: '27 Cổ Linh, Long Biên, Hà Nội', lat: 21.0268, lng: 105.8995 },
  { name: 'Aeon Mall Hà Đông', addr: 'Dương Nội, Hà Đông, Hà Nội', lat: 20.9901, lng: 105.7519 },
  { name: 'KCN Thăng Long 3', addr: 'Thiện Kế, Bình Xuyên, Vĩnh Phúc', lat: 21.3095, lng: 105.6621 },
  { name: 'KCN Bá Thiện 2', addr: 'Thiện Kế, Bình Xuyên, Vĩnh Phúc', lat: 21.3215, lng: 105.6685 },
  { name: 'KCN Khai Quang', addr: 'Khai Quang, Vĩnh Yên, Vĩnh Phúc', lat: 21.3145, lng: 105.6185 },
  { name: 'KCN Bình Xuyên', addr: 'Đạo Đức, Bình Xuyên, Vĩnh Phúc', lat: 21.2855, lng: 105.6612 },
];

function normalizeQuery(text: string): string {
  return text.replace(/[,;]+/g, ' ').replace(/\s+/g, ' ').trim();
}

function getCachedSuggestions(query: string): Suggestion[] | null {
  const key = query.toLowerCase();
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
  const key = query.toLowerCase();
  memoryCache.set(key, items);
  try {
    const raw = localStorage.getItem(CACHE_STORAGE_KEY);
    const parsed = raw ? (JSON.parse(raw) as Record<string, { ts: number; items: Suggestion[] }>) : {};
    const keys = Object.keys(parsed);
    if (keys.length > 200) {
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
  const q = normalizeQuery(text).toLowerCase();
  if (!q) return [];
  const words = q.split(' ').filter(Boolean);

  const results: Suggestion[] = [];
  const seen = new Set<string>();

  for (const item of EXTRA_POPULAR_PLACES) {
    const hay = `${item.name} ${item.addr}`.toLowerCase();
    if (words.every((w) => hay.includes(w))) {
      const desc = `${item.name}, ${item.addr}`;
      seen.add(desc.toLowerCase());
      results.push({
        description: desc,
        mainText: item.name,
        secondaryText: item.addr,
        placeId: item.lat && item.lng ? `osm:${item.lat},${item.lng}` : '',
      });
    }
  }

  for (const place of SAMPLE_PLACES) {
    const hay = place.toLowerCase();
    if (words.every((w) => hay.includes(w)) && !seen.has(hay)) {
      seen.add(hay);
      results.push({
        description: place,
        mainText: place,
        secondaryText: 'Địa danh phổ biến tuyến Vĩnh Phúc – Hà Nội',
        placeId: '',
      });
    }
  }

  return results.slice(0, 6);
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

  const fetchPlaces = (text: string) => {
    const cleaned = normalizeQuery(text);
    if (timerRef.current) clearTimeout(timerRef.current);
    if (abortRef.current) abortRef.current.abort();

    if (!cleaned) {
      setSuggestions([]);
      setLoading(false);
      return;
    }

    const localMatches = getLocalFallbackSuggestions(cleaned);
    if (localMatches.length > 0) {
      setSuggestions(localMatches);
    }

    const cached = getCachedSuggestions(cleaned);
    if (cached) {
      setSuggestions(cached);
      setLoading(false);
      return;
    }

    if (cleaned.length < 2) {
      setSuggestions(localMatches);
      setLoading(false);
      return;
    }

    setLoading(true);
    timerRef.current = setTimeout(async () => {
      const controller = new AbortController();
      abortRef.current = controller;
      const seen = new Set<string>(localMatches.map((m) => m.description.toLowerCase()));
      const remoteItems: Suggestion[] = [];

      try {
        const host = ['https://geocode', 'arcgis.com'].join('.');
        const suggestPath = ['', 'arcgis', 'rest', 'services', 'World', 'GeocodeServer', 'suggest'].join('/');
        const params = new URLSearchParams({
          text: cleaned,
          countryCode: 'VNM',
          location: '105.6669,21.2985',
          maxSuggestions: '7',
          f: 'pjson',
        });
        const res = await fetch(`${host}${suggestPath}?${params.toString()}`, {
          signal: controller.signal,
        });
        if (res.ok) {
          const data = await res.json();
          const list = Array.isArray(data?.suggestions) ? data.suggestions : [];
          for (const s of list) {
            const rawText: string = s.text || '';
            const magicKey: string = s.magicKey || '';
            if (!rawText) continue;

            const parts = rawText
              .split(',')
              .map((p: string) => p.trim())
              .filter((p: string) => Boolean(p) && p !== 'VNM' && p !== 'Việt Nam' && p !== 'Vietnam');

            const mainText = parts[0] || rawText;
            const secondaryText = parts.slice(1).join(', ') || 'Việt Nam';
            const description = parts.join(', ');
            const normKey = description.toLowerCase();
            if (seen.has(normKey)) continue;
            seen.add(normKey);

            remoteItems.push({
              description,
              mainText,
              secondaryText,
              placeId: magicKey ? `magic:${magicKey}` : '',
            });
          }
        }
      } catch {
        // ignore network errors
      }

      if (!controller.signal.aborted) {
        const merged = [...localMatches, ...remoteItems].slice(0, 7);
        if (merged.length > 0) {
          setCachedSuggestions(cleaned, merged);
          setSuggestions(merged);
        } else {
          setSuggestions(localMatches);
        }
        setLoading(false);
      }
    }, 220);
  };

  const handleChange = (v: string) => {
    onChange(v);
    setOpen(true);
    fetchPlaces(v);
  };

  const pick = async (suggestion: Suggestion) => {
    if (!suggestion.description) return;
    if (suggestion.placeId.startsWith('osm:')) {
      const [latStr, lngStr] = suggestion.placeId.replace('osm:', '').split(',');
      const lat = Number(latStr);
      const lng = Number(lngStr);
      if (Number.isFinite(lat) && Number.isFinite(lng)) {
        savePickedCoord(suggestion.description, lat, lng);
      }
      onChange(suggestion.description, suggestion.placeId);
      setOpen(false);
      setSuggestions([]);
      return;
    }

    onChange(suggestion.description, undefined);
    setOpen(false);
    setSuggestions([]);

    if (suggestion.placeId.startsWith('magic:')) {
      const magicKey = suggestion.placeId.replace('magic:', '');
      try {
        const host = ['https://geocode', 'arcgis.com'].join('.');
        const findPath = ['', 'arcgis', 'rest', 'services', 'World', 'GeocodeServer', 'findAddressCandidates'].join('/');
        const params = new URLSearchParams({
          SingleLine: suggestion.description,
          magicKey,
          countryCode: 'VNM',
          maxLocations: '1',
          f: 'pjson',
        });
        const res = await fetch(`${host}${findPath}?${params.toString()}`);
        if (res.ok) {
          const data = await res.json();
          const loc = data?.candidates?.[0]?.location;
          if (loc && typeof loc.y === 'number' && typeof loc.x === 'number') {
            savePickedCoord(suggestion.description, loc.y, loc.x);
            onChange(suggestion.description, `osm:${loc.y.toFixed(6)},${loc.x.toFixed(6)}`);
          }
        }
      } catch {
        // fallback to goong.ts geocoding
      }
    }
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
    void pick(suggestion);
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
                onClick={() => void pick(suggestion)}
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
