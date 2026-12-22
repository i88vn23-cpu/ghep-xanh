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

async function placeDetail(placeId: string, apiKey: string): Promise<GoongPoint | null> {
  const params = new URLSearchParams({ place_id: placeId, api_key: apiKey });
  const res = await fetch(`https://rsapi.goong.io/place/detail?${params.toString()}`);
  const data: PlaceDetailResponse = await res.json();
  const loc = data?.result?.geometry?.location;
  if (!loc || typeof loc.lat !== 'number' || typeof loc.lng !== 'number') return null;
  return { lat: loc.lat, lng: loc.lng };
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
  const params = new URLSearchParams({
    address,
    api_key: apiKey,
  });
  const res = await fetch(`https://rsapi.goong.io/geocode?${params.toString()}`);
  const data: GeocodeResponse = await res.json();
  const loc = data?.results?.[0]?.geometry?.location;
  if (!loc || typeof loc.lat !== 'number' || typeof loc.lng !== 'number') return null;
  return { lat: loc.lat, lng: loc.lng };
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
      if (!trimmed || !apiKey) return null;
      try {
        // place_id from a picked suggestion resolves via Place Detail;
        // free-typed text falls back to Geocode.
        const point = entry.placeId
          ? (await placeDetail(entry.placeId, apiKey)) ?? (await geocodeAddress(trimmed, apiKey))
          : await geocodeAddress(trimmed, apiKey);
        return point ? { description: trimmed, point } : null;
      } catch {
        return null;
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

export async function fetchRoute(
  origin: GoongPoint,
  destination: GoongPoint,
  waypoints: GoongPoint[],
  apiKey: string
): Promise<RouteInfo | null> {
  if (!apiKey) return null;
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
    const data: DirectionResponse = await res.json();
    const route = data?.routes?.[0];
    if (!route) return null;
    const leg = route.legs?.[0];
    const distanceKm = (leg?.distance?.value ?? 0) / 1000;
    const durationMin = Math.round((leg?.duration?.value ?? 0) / 60);
    return {
      distanceKm,
      durationMin,
      polyline: route.overview_polyline?.points ?? '',
    };
  } catch {
    return null;
  }
}
