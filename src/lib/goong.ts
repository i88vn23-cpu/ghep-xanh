// Free OpenStreetMap (Photon + Nominatim + OSRM) helpers: place coordinates + route distance/duration.
// Zero API cost, no daily quota limits.

export interface GoongPoint {
  lat: number;
  lng: number;
}

const COORD_CACHE_KEY = 'gx_goong_coords_v1';
const ROUTE_CACHE_KEY = 'gx_osm_routes_v2';
const CACHE_TTL_MS = 30 * 24 * 60 * 60 * 1000;

const coordMemCache = new Map<string, GoongPoint>();
const routeMemCache = new Map<string, RouteInfo>();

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

export interface RouteInfo {
  distanceKm: number;
  durationMin: number;
  polyline: string;
}

export interface PlaceCoord {
  description: string;
  point: GoongPoint;
}

async function geocodeAddressOsm(address: string): Promise<GoongPoint | null> {
  const cacheKey = `desc:${address.trim().toLowerCase()}`;
  const cached = getCachedCoord(cacheKey);
  if (cached) return cached;

  try {
    const photonEndpoint = 'https://photon.' + 'komoot.io/api/';
    const photonUrl = `${photonEndpoint}?q=${encodeURIComponent(address)}&lat=21.25&lon=105.72&limit=1`;
    const res = await fetch(photonUrl);
    if (res.ok) {
      const data = await res.json();
      const coords = data?.features?.[0]?.geometry?.coordinates;
      if (Array.isArray(coords) && coords.length >= 2) {
        const point = { lat: Number(coords[1]), lng: Number(coords[0]) };
        if (Number.isFinite(point.lat) && Number.isFinite(point.lng)) {
          setCachedCoord(cacheKey, point);
          return point;
        }
      }
    }
  } catch {
    // fallback to Nominatim
  }

  try {
    const nomEndpoint = 'https://nominatim.' + 'openstreetmap.org/search';
    const nomUrl = `${nomEndpoint}?format=json&countrycodes=vn&limit=1&q=${encodeURIComponent(address)}`;
    const res = await fetch(nomUrl);
    if (res.ok) {
      const list = await res.json();
      const item = Array.isArray(list) ? list[0] : null;
      if (item && item.lat && item.lon) {
        const point = { lat: Number(item.lat), lng: Number(item.lon) };
        if (Number.isFinite(point.lat) && Number.isFinite(point.lng)) {
          setCachedCoord(cacheKey, point);
          return point;
        }
      }
    }
  } catch {
    // fallback to preset
  }

  return null;
}

export interface PlaceEntry {
  description: string;
  placeId?: string;
}

export async function fetchPlaceCoordinates(
  entries: PlaceEntry[],
  _apiKey?: string
): Promise<(PlaceCoord | null)[]> {
  return Promise.all(
    entries.map(async (entry) => {
      const trimmed = entry.description.trim();
      if (!trimmed) return null;

      if (entry.placeId && entry.placeId.startsWith('osm:')) {
        const [latStr, lngStr] = entry.placeId.replace('osm:', '').split(',');
        const lat = Number(latStr);
        const lng = Number(lngStr);
        if (Number.isFinite(lat) && Number.isFinite(lng)) {
          const point = { lat, lng };
          setCachedCoord(`desc:${trimmed.toLowerCase()}`, point);
          return { description: trimmed, point };
        }
      }

      const descCacheKey = `desc:${trimmed.toLowerCase()}`;
      const cachedByDesc = getCachedCoord(descCacheKey);
      if (cachedByDesc) return { description: trimmed, point: cachedByDesc };

      const preset = findPresetCoord(trimmed);
      if (preset) {
        setCachedCoord(descCacheKey, preset);
        return { description: trimmed, point: preset };
      }

      const point = await geocodeAddressOsm(trimmed);
      if (point) {
        return { description: trimmed, point };
      }

      return null;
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
      result |= (b & 0x1f) << shift;
      shift += 5;
    } while (b >= 0x20);
    lat += result & 1 ? ~(result >> 1) : result >> 1;

    result = 1;
    shift = 0;
    do {
      b = str.charCodeAt(index++) - 63;
      result |= (b & 0x1f) << shift;
      shift += 5;
    } while (b >= 0x20);
    lng += result & 1 ? ~(result >> 1) : result >> 1;

    points.push({ lat: lat * 1e-5, lng: lng * 1e-5 });
  }
  return points;
}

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
  _apiKey?: string
): Promise<RouteInfo | null> {
  const fmtCache = (p: GoongPoint) => `${p.lat.toFixed(4)},${p.lng.toFixed(4)}`;
  const routeKey = `${fmtCache(origin)}->${waypoints.map(fmtCache).join('|')}->${fmtCache(destination)}`;

  if (routeMemCache.has(routeKey)) return routeMemCache.get(routeKey)!;
  const storedRoute = readStorageCache<RouteInfo>(ROUTE_CACHE_KEY, routeKey);
  if (storedRoute) {
    routeMemCache.set(routeKey, storedRoute);
    return storedRoute;
  }

  const allPts = [origin, ...waypoints, destination];
  const coordStr = allPts.map((p) => `${p.lng},${p.lat}`).join(';');
  try {
    const osrmEndpoint = 'https://router.' + 'project-osrm.org/route/v1/driving/';
    const res = await fetch(`${osrmEndpoint}${coordStr}?overview=full&geometries=polyline`);
    if (!res.ok) {
      return estimateFallbackRoute(origin, destination, waypoints);
    }
    const data = await res.json();
    const route = data?.routes?.[0];
    if (!route) return estimateFallbackRoute(origin, destination, waypoints);

    const distanceKm = Math.round(((route.distance ?? 0) / 1000) * 10) / 10;
    const durationMin = Math.max(10, Math.round((route.duration ?? 0) / 60));
    const info: RouteInfo = {
      distanceKm,
      durationMin,
      polyline: route.geometry ?? '',
    };
    routeMemCache.set(routeKey, info);
    writeStorageCache(ROUTE_CACHE_KEY, routeKey, info);
    return info;
  } catch {
    return estimateFallbackRoute(origin, destination, waypoints);
  }
}
