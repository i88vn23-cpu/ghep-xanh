// Goong REST API helpers: place coordinates + route distance/duration.
// Keys come from src/lib/quote.ts settings (never hardcoded in components).

export interface GoongPoint {
  lat: number;
  lng: number;
}

interface PlaceDetailResponse {
  result?: {
    geometry?: { location?: { lat: number; lng: number } };
  };
  status?: string;
}

const COORD_CACHE_KEY = 'gx_goong_coords_v1';
const ROUTE_CACHE_KEY = 'gx_goong_routes_v1';
const CACHE_TTL_MS = 30 * 24 * 60 * 60 * 1000; // Lưu nhớ 30 ngày

const coordMemCache = new Map<string, GoongPoint>();
const routeMemCache = new Map<string, RouteInfo>();

// Tọa độ dự phòng miễn phí (0đ API) cho các điểm phổ biến tuyến Vĩnh Phúc - Hà Nội - Nội Bài
const PRESET_COORDS: Record<string, GoongPoint> = {
  'sân bay nội bài': { lat: 21.2187, lng: 105.8042 },
  'nội bài': { lat: 21.2187, lng: 105.8042 },
  'kcn thăng long 3': { lat: 21.3095, lng: 105.6621 },
  'thiện kế': { lat: 21.3125, lng: 105.6650 },
  'bình xuyên': { lat: 21.2981, lng: 105.6562 },
  'vĩnh yên': { lat: 21.3089, lng: 105.5967 },
  'tp vĩnh yên': { lat: 21.3089, lng: 105.5967 },
  'phúc yên': { lat: 21.2367, lng: 105.7061 },
  'tp phúc yên': { lat: 21.2367, lng: 105.7061 },
  'yên lạc': { lat: 21.2333, lng: 105.5731 },
  'tam dương': { lat: 21.3667, lng: 105.5667 },
  'tam đảo': { lat: 21.4564, lng: 105.6436 },
  'bến xe mỹ đình': { lat: 21.0285, lng: 105.7782 },
  'mỹ đình': { lat: 21.0285, lng: 105.7782 },
  'cầu giấy': { lat: 21.0362, lng: 105.7906 },
  'bến xe giáp bát': { lat: 20.9803, lng: 105.8414 },
  'bến xe nước ngầm': { lat: 20.9658, lng: 105.8398 },
  'bệnh viện bạch mai': { lat: 21.0022, lng: 105.8412 },
  'bệnh viện việt đức': { lat: 21.0288, lng: 105.8468 },
  'bệnh viện k tân triều': { lat: 20.9661, lng: 105.7944 },
};

function readStorageCache<T>(storageKey: string, itemKey: string): T | null {
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Record<string, { ts: number; val: T }>;
    const entry = parsed[itemKey];
    if (entry && Date.now() - entry.ts < CACHE_TTL_MS) {
      return entry.val;
    }
  } catch {
    // ignore storage errors
  }
  return null;
}

function writeStorageCache<T>(storageKey: string, itemKey: string, val: T) {
  try {
    const raw = localStorage.getItem(storageKey);
    const parsed = raw ? (JSON.parse(raw) as Record<string, { ts: number; val: T }>) : {};
    const keys = Object.keys(parsed);
    if (keys.length > 150) {
      delete parsed[keys[0]];
    }
    parsed[itemKey] = { ts: Date.now(), val };
    localStorage.setItem(storageKey, JSON.stringify(parsed));
  } catch {
    // ignore storage errors
  }
}

function getCachedCoord(key: string): GoongPoint | null {
  const norm = key.trim().toLowerCase();
  if (coordMemCache.has(norm)) return coordMemCache.get(norm)!;
  const stored = readStorageCache<GoongPoint>(COORD_CACHE_KEY, norm);
  if (stored) {
    coordMemCache.set(norm, stored);
    return stored;
  }
  return null;
}

function setCachedCoord(key: string, point: GoongPoint) {
  const norm = key.trim().toLowerCase();
  coordMemCache.set(norm, point);
  writeStorageCache(COORD_CACHE_KEY, norm, point);
}

function findPresetCoord(description: string): GoongPoint | null {
  const norm = description.trim().toLowerCase();
  if (PRESET_COORDS[norm]) return PRESET_COORDS[norm];
  for (const [k, pt] of Object.entries(PRESET_COORDS)) {
    if (norm === k || norm.startsWith(k + ',') || norm.startsWith(k + ' -')) {
      return pt;
    }
  }
  return null;
}

async function placeDetail(placeId: string, apiKey: string): Promise<GoongPoint | null> {
  const cacheKey = `pid:${placeId}`;
  const cached = getCachedCoord(cacheKey);
  if (cached) return cached;

  const params = new URLSearchParams({ place_id: placeId, api_key: apiKey });
  const res = await fetch(`https://rsapi.goong.io/place/detail?${params.toString()}`);
  if (!res.ok) return null;
  const data: PlaceDetailResponse = await res.json();
  const loc = data?.result?.geometry?.location;
  if (!loc || typeof loc.lat !== 'number' || typeof loc.lng !== 'number') return null;
  const point = { lat: loc.lat, lng: loc.lng };
  setCachedCoord(cacheKey, point);
  return point;
}

interface DirectionResponse {
  routes?: Array<{
    overview_polyline?: { points?: string };
    legs?: Array<{
      distance?: { value?: number; text?: string };
      duration?: { value?: number; text?: string };
    }>;
  }>;
  status?: string;
}

export interface RouteInfo {
  distanceKm: number;
  durationMin: number;
  polyline: string;
}

export interface PlaceCoord {
  description: string;
  point: GoongPoint;
}

interface GeocodeResponse {
  results?: Array<{
    geometry?: { location?: { lat: number; lng: number } };
  }>;
  status?: string;
}

async function geocodeAddress(address: string, apiKey: string): Promise<GoongPoint | null> {
  const cacheKey = `geo:${address.trim().toLowerCase()}`;
  const cached = getCachedCoord(cacheKey);
  if (cached) return cached;

  const params = new URLSearchParams({
    address,
    api_key: apiKey,
  });
  const res = await fetch(`https://rsapi.goong.io/geocode?${params.toString()}`);
  if (!res.ok) return null;
  const data: GeocodeResponse = await res.json();
  const loc = data?.results?.[0]?.geometry?.location;
  if (!loc || typeof loc.lat !== 'number' || typeof loc.lng !== 'number') return null;
  const point = { lat: loc.lat, lng: loc.lng };
  setCachedCoord(cacheKey, point);
  return point;
}

export interface PlaceEntry {
  description: string;
  placeId?: string;
}

export async function fetchPlaceCoordinates(
  entries: PlaceEntry[],
  apiKey: string
): Promise<(PlaceCoord | null)[]> {
  return Promise.all(
    entries.map(async (entry) => {
      const trimmed = entry.description.trim();
      if (!trimmed) return null;

      // 1. Kiểm tra bộ nhớ đệm theo tên địa chỉ trước -> 0đ chi phí API
      const descCacheKey = `desc:${trimmed.toLowerCase()}`;
      const cachedByDesc = getCachedCoord(descCacheKey);
      if (cachedByDesc) return { description: trimmed, point: cachedByDesc };

      // 2. Kiểm tra địa danh phổ biến có sẵn (nếu không có placeId cụ thể)
      if (!entry.placeId) {
        const preset = findPresetCoord(trimmed);
        if (preset) {
          setCachedCoord(descCacheKey, preset);
          return { description: trimmed, point: preset };
        }
      }

      if (!apiKey) return findPresetCoord(trimmed) ? { description: trimmed, point: findPresetCoord(trimmed)! } : null;

      try {
        const point = entry.placeId
          ? (await placeDetail(entry.placeId, apiKey)) ?? (await geocodeAddress(trimmed, apiKey))
          : await geocodeAddress(trimmed, apiKey);

        if (point) {
          setCachedCoord(descCacheKey, point);
          return { description: trimmed, point };
        }

        // Dự phòng nếu Goong hết quota trong ngày
        const fallback = findPresetCoord(trimmed);
        return fallback ? { description: trimmed, point: fallback } : null;
      } catch {
        const fallback = findPresetCoord(trimmed);
        return fallback ? { description: trimmed, point: fallback } : null;
      }
    })
  );
}

export function decodePolyline(str: string): GoongPoint[] {
  const points: GoongPoint[] = [];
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

    points.push({ lat: lat * 1e-5, lng: lng * 1e-5 });
  }
  return points;
}

// Tính khoảng cách đường bộ ước tính (Haversine * 1.25) khi API Goong tạm hết hạn mức miễn phí
function estimateFallbackRoute(origin: GoongPoint, destination: GoongPoint, waypoints: GoongPoint[]): RouteInfo {
  const pts = [origin, ...waypoints, destination];
  let totalKm = 0;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i];
    const b = pts[i + 1];
    const dLat = toRad(b.lat - a.lat);
    const dLng = toRad(b.lng - a.lng);
    const h =
      Math.sin(dLat / 2) ** 2 +
      Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
    const straightKm = 2 * 6371 * Math.asin(Math.sqrt(h));
    totalKm += straightKm * 1.25;
  }
  const distanceKm = Math.round(totalKm * 10) / 10;
  const durationMin = Math.max(10, Math.round((distanceKm / 50) * 60));
  return { distanceKm, durationMin, polyline: '' };
}

export async function fetchRoute(
  origin: GoongPoint,
  destination: GoongPoint,
  waypoints: GoongPoint[],
  apiKey: string
): Promise<RouteInfo | null> {
  // Làm tròn tọa độ 4 chữ số thập phân (~11m) để gom các điểm gần nhau dùng chung cache
  const fmtCache = (p: GoongPoint) => `${p.lat.toFixed(4)},${p.lng.toFixed(4)}`;
  const routeKey = `${fmtCache(origin)}->${waypoints.map(fmtCache).join('|')}->${fmtCache(destination)}`;

  if (routeMemCache.has(routeKey)) return routeMemCache.get(routeKey)!;
  const storedRoute = readStorageCache<RouteInfo>(ROUTE_CACHE_KEY, routeKey);
  if (storedRoute) {
    routeMemCache.set(routeKey, storedRoute);
    return storedRoute;
  }

  if (!apiKey) return estimateFallbackRoute(origin, destination, waypoints);

  const fmt = (p: GoongPoint) => `${p.lat},${p.lng}`;
  const params = new URLSearchParams({
    origin: fmt(origin),
    destination: fmt(destination),
    vehicle: 'car',
    api_key: apiKey,
  });
  if (waypoints.length > 0) {
    params.set('waypoints', waypoints.map(fmt).join('|'));
  }
  try {
    const res = await fetch(`https://rsapi.goong.io/direction?${params.toString()}`);
    if (!res.ok) {
      return estimateFallbackRoute(origin, destination, waypoints);
    }
    const data: DirectionResponse = await res.json();
    const route = data?.routes?.[0];
    if (!route) return estimateFallbackRoute(origin, destination, waypoints);
    const leg = route.legs?.[0];
    const distanceKm = (leg?.distance?.value ?? 0) / 1000;
    const durationMin = Math.round((leg?.duration?.value ?? 0) / 60);
    const info: RouteInfo = {
      distanceKm,
      durationMin,
      polyline: route.overview_polyline?.points ?? '',
    };
    routeMemCache.set(routeKey, info);
    writeStorageCache(ROUTE_CACHE_KEY, routeKey, info);
    return info;
  } catch {
    return estimateFallbackRoute(origin, destination, waypoints);
  }
}
