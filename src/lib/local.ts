export interface TripRecord {
  id: string;
  pickup: string;
  dropoff: string;
  stops: string[];
  stopKinds?: ('pickup' | 'dropoff')[];
  pickupDate: string;
  pickupTime: string;
  need: '1' | '2' | 'full' | 'goods';
  roundTrip?: boolean;
  distanceKm: number;
  priceLabel: string;
  createdAt: string;
}

export interface FavoriteAddress {
  id: string;
  label: string;
  pickup: string;
  dropoff: string;
  stops: string[];
}

const PHONE_KEY = 'ghepxanh_profile_phone';
const TRIPS_KEY = 'ghepxanh_trips';
const FAVS_KEY = 'ghepxanh_fav_addresses';

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key: string, value: unknown) {
  localStorage.setItem(key, JSON.stringify(value));
}

export function loadSavedPhone(): string {
  return localStorage.getItem(PHONE_KEY) || '';
}

export function savePhone(phone: string) {
  localStorage.setItem(PHONE_KEY, phone);
}

export function loadTrips(): TripRecord[] {
  return readJson<TripRecord[]>(TRIPS_KEY, []);
}

export function addTrip(trip: TripRecord) {
  const trips = loadTrips();
  trips.unshift(trip);
  writeJson(TRIPS_KEY, trips.slice(0, 50));
}

export function clearTrips() {
  localStorage.removeItem(TRIPS_KEY);
}

export function loadFavorites(): FavoriteAddress[] {
  return readJson<FavoriteAddress[]>(FAVS_KEY, []);
}

export function addFavorite(fav: FavoriteAddress) {
  const favs = loadFavorites();
  const duplicate = favs.some((f) => f.pickup === fav.pickup && f.dropoff === fav.dropoff && f.stops.join('|') === fav.stops.join('|'));
  if (duplicate) return;
  favs.push(fav);
  writeJson(FAVS_KEY, favs.slice(0, 10));
}

export function removeFavorite(id: string) {
  const favs = loadFavorites().filter((f) => f.id !== id);
  writeJson(FAVS_KEY, favs);
}

export function tripCountThisMonth(): number {
  const trips = loadTrips();
  const now = new Date();
  return trips.filter((t) => {
    const d = new Date(t.createdAt);
    return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
  }).length;
}

