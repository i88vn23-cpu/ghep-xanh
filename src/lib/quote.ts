export interface Settings {
  apiKey: string;
  mapKey: string;
}

// MapTiles Key (Loại 2): chỉ dùng hiển thị bản đồ (Static Map / map view)
export const GOONG_MAP_TILES_KEY = 'GATheh36sM9WfrQuZL8f6VZ2ka2OU6atgZq5EZv0';
// REST API Key (Loại 1): Place Autocomplete, Place Detail, Geocode, Direction
export const GOONG_REST_API_KEY = 'rv0CEK9z5qAbrsNcUsZUiuew6CqVLQ1v10kdoeFC';

// Formspree endpoint that emails each new booking to Gmail.
// Replace the form id below with the one from your formspree.io dashboard.
export const FORMSPREE_ENDPOINT = 'https://formspree.io/f/mkjbpqga';

// Location bias for Place Autocomplete: center ~Bình Xuyên (Vĩnh Phúc), 80km radius
// so Vĩnh Phúc / Phú Thọ / Hà Nội places rank first for short keywords.
export const GOONG_AUTOCOMPLETE_LOCATION = '21.2985,105.6669';
export const GOONG_AUTOCOMPLETE_RADIUS = '80000';

export interface Place {
  name: string;
  shortName: string;
  lng: number;
  lat: number;
}

export const PLACES: Place[] = [
  { name: 'Bình Xuyên', shortName: 'Bình Xuyên', lng: 105.883, lat: 21.317 },
  { name: 'Vĩnh Yên', shortName: 'Vĩnh Yên', lng: 105.6, lat: 21.305 },
  { name: 'Phúc Yên', shortName: 'Phúc Yên', lng: 105.9083, lat: 21.3147 },
  { name: 'KCN Thăng Long 3', shortName: 'KCN Thăng Long 3', lng: 105.885, lat: 21.33 },
  { name: 'Sân bay Nội Bài', shortName: 'Nội Bài', lng: 105.7872, lat: 21.2212 },
  { name: 'Mỹ Đình', shortName: 'Mỹ Đình', lng: 105.7761, lat: 21.0128 },
  { name: 'Cầu Giấy', shortName: 'Cầu Giấy', lng: 105.783, lat: 21.0283 },
];

export function getPlace(name: string): Place | undefined {
  return PLACES.find((p) => p.name === name);
}

const STORAGE_KEY = 'ghepxanh_goong_settings';

export function loadSettings(): Settings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return { apiKey: parsed.apiKey || GOONG_REST_API_KEY, mapKey: parsed.mapKey || GOONG_MAP_TILES_KEY };
    }
  } catch {
    // corrupted storage falls through to defaults
  }
  return { apiKey: GOONG_REST_API_KEY, mapKey: GOONG_MAP_TILES_KEY };
}

export function saveSettings(settings: Settings) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
}

export type Need = '1' | '2' | 'full' | 'goods';
export type CarType = 'Xe 4 chỗ' | 'Xe 7 chỗ' | 'Xe 9 chỗ';

export interface QuoteInput {
  distanceKm: number;
  need: Need;
  carType: CarType;
  roundTrip: boolean;
  involvesNoiBai: boolean;
  stopCount: number;
}

export interface Quote {
  sharedMin: number;
  sharedMax: number;
  privatePrice: number;
  privateOneWayPrice: number;
  goodsMin: number;
  goodsMax: number;
  stopFee: number;
  roundTrip: boolean;
}

const SHARED_BASE_MIN = 150000;
const SHARED_BASE_MAX = 200000;
const SHARED_AIRPORT = 200000;
const STOP_FEE = 30000;
const GOODS_MIN = 100000;
const GOODS_MAX = 150000;

function roundToTenThousand(value: number): number {
  return Math.round(value / 10000) * 10000;
}

function calculatePrivateOneWayPrice(distanceKm: number, carType: CarType): number {
  if (distanceKm < 25) {
    const rates: Record<CarType, { minimum: number; perKm: number }> = {
      'Xe 4 chỗ': { minimum: 120000, perKm: 11000 },
      'Xe 7 chỗ': { minimum: 150000, perKm: 12500 },
      'Xe 9 chỗ': { minimum: 250000, perKm: 16000 },
    };
    const rate = rates[carType];
    return roundToTenThousand(Math.max(rate.minimum, distanceKm * rate.perKm));
  }

  if (carType === 'Xe 4 chỗ') {
    return distanceKm <= 35 ? 350000 : roundToTenThousand(350000 + (distanceKm - 30) * 9000);
  }
  if (carType === 'Xe 7 chỗ') {
    return distanceKm <= 35 ? 400000 : roundToTenThousand(400000 + (distanceKm - 30) * 9500);
  }
  return distanceKm <= 30 ? 600000 : roundToTenThousand(600000 + (distanceKm - 30) * 13000);
}

export function calcQuote({
  distanceKm,
  need,
  carType,
  roundTrip,
  involvesNoiBai,
  stopCount,
}: QuoteInput): Quote {
  const stopFee = Math.max(0, stopCount) * STOP_FEE;
  let sharedMin = SHARED_BASE_MIN;
  let sharedMax = SHARED_BASE_MAX;
  if (involvesNoiBai) {
    sharedMin = SHARED_AIRPORT;
    sharedMax = SHARED_AIRPORT;
  }
  sharedMin += stopFee;
  sharedMax += stopFee;

  const privateOneWayPrice = calculatePrivateOneWayPrice(distanceKm, carType) + stopFee;
  const privatePrice = roundTrip ? roundToTenThousand(privateOneWayPrice * 1.75) : privateOneWayPrice;
  const goodsMin = GOODS_MIN;
  const goodsMax = GOODS_MAX;

  return { sharedMin, sharedMax, privatePrice, privateOneWayPrice, goodsMin, goodsMax, stopFee, roundTrip };
}

export function seatsFromNeed(need: Need): string {
  switch (need) {
    case '1':
      return '1 ghế';
    case '2':
      return '2 ghế';
    case 'full':
      return 'Bao xe trọn gói (4-7 chỗ)';
    case 'goods':
      return 'Gửi hàng (Ship hỏa tốc 2h)';
  }
}

export function formatVnd(n: number): string {
  return n.toLocaleString('vi-VN') + 'đ';
}

export function formatDuration(min: number): string {
  if (min < 60) return `${min} phút`;
  const h = Math.floor(min / 60);
  const m = min % 60;
  return m === 0 ? `${h} giờ` : `${h} giờ ${m} phút`;
}

export function estimateDistanceKm(pickup: string, dropoff: string): number {
  const knownPairs: Record<string, number> = {
    'Bình Xuyên|Sân bay Nội Bài': 38,
    'Sân bay Nội Bài|Bình Xuyên': 38,
    'Vĩnh Yên|Sân bay Nội Bài': 46,
    'Sân bay Nội Bài|Vĩnh Yên': 46,
    'Phúc Yên|Sân bay Nội Bài': 26,
    'Sân bay Nội Bài|Phúc Yên': 26,
    'KCN Thăng Long 3|Sân bay Nội Bài': 30,
    'Sân bay Nội Bài|KCN Thăng Long 3': 30,
    'Mỹ Đình|Sân bay Nội Bài': 28,
    'Sân bay Nội Bài|Mỹ Đình': 28,
    'Cầu Giấy|Sân bay Nội Bài': 24,
    'Sân bay Nội Bài|Cầu Giấy': 24,
    'Vĩnh Yên|Mỹ Đình': 60,
    'Mỹ Đình|Vĩnh Yên': 60,
    'Vĩnh Yên|Cầu Giấy': 55,
    'Cầu Giấy|Vĩnh Yên': 55,
    'Bình Xuyên|Mỹ Đình': 66,
    'Mỹ Đình|Bình Xuyên': 66,
    'Bình Xuyên|Cầu Giấy': 62,
    'Cầu Giấy|Bình Xuyên': 62,
    'Phúc Yên|Mỹ Đình': 52,
    'Mỹ Đình|Phúc Yên': 52,
    'Phúc Yên|Cầu Giấy': 46,
    'Cầu Giấy|Phúc Yên': 46,
    'KCN Thăng Long 3|Mỹ Đình': 48,
    'Mỹ Đình|KCN Thăng Long 3': 48,
    'KCN Thăng Long 3|Cầu Giấy': 42,
    'Cầu Giấy|KCN Thăng Long 3': 42,
    'Bình Xuyên|Vĩnh Yên': 14,
    'Vĩnh Yên|Bình Xuyên': 14,
    'Bình Xuyên|Phúc Yên': 24,
    'Phúc Yên|Bình Xuyên': 24,
    'Vĩnh Yên|Phúc Yên': 22,
    'Phúc Yên|Vĩnh Yên': 22,
    'KCN Thăng Long 3|Bình Xuyên': 18,
    'Bình Xuyên|KCN Thăng Long 3': 18,
    'Vĩnh Yên|KCN Thăng Long 3': 20,
    'KCN Thăng Long 3|Vĩnh Yên': 20,
    'Phúc Yên|KCN Thăng Long 3': 10,
    'KCN Thăng Long 3|Phúc Yên': 10,
  };
  const key = `${pickup}|${dropoff}`;
  if (knownPairs[key]) return knownPairs[key];
  return 45;
}

export function estimateDurationMin(distanceKm: number): number {
  return Math.max(20, Math.round((distanceKm / 35) * 60 / 5) * 5);
}

export function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

export function todayLocalStr(): string {
  const d = new Date();
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

export function tomorrowLocalStr(): string {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

// "14:30 ngày 22/12/2026" from date (yyyy-mm-dd) + time (HH:mm)
export function formatDateTimeVi(dateStr: string, timeStr: string): string {
  if (!dateStr && !timeStr) return '';
  const [y, m, d] = (dateStr || '').split('-');
  const datePart = y && m && d ? `${d}/${m}/${y}` : '';
  const timePart = timeStr || '';
  if (datePart && timePart) return `${timePart} ngày ${datePart}`;
  return timePart || datePart;
}

export function estimateMultiStopDistanceKm(points: string[]): number | null {
  const valid = points.map((p) => p.trim()).filter(Boolean);
  if (valid.length < 2) return null;
  let total = 0;
  for (let i = 0; i < valid.length - 1; i++) {
    total += estimateDistanceKm(valid[i], valid[i + 1]);
  }
  return total;
}
