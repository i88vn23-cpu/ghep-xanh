import { useCallback, useEffect, useMemo, useState } from 'react';
import { Settings as SettingsIcon, Sparkles, Star, Download, Car, MapPin, CheckCircle2, Phone, Send } from 'lucide-react';
import LeafletMapView from './components/LeafletMapView';
import { fetchPlaceCoordinates, fetchRoute, type GoongPoint } from './lib/goong';
import { getPlace, GOONG_MAP_TILES_KEY, GOONG_REST_API_KEY, FORMSPREE_ENDPOINT } from './lib/quote';
import PlaceInput, { SwapButton } from './components/PlaceInput';
import StopsEditor from './components/StopsEditor';
import SettingsModal from './components/SettingsModal';
import BottomBar, { QuoteBadge } from './components/BottomBar';
import DateTimePicker from './components/DateTimePicker';
import MyTrips from './components/MyTrips';
import Footer from './components/Footer';
import Rewards from './components/Rewards';
import TabBar, { type Tab } from './components/TabBar';
import { InstallBanner, IosGuideModal, useInstallPrompt } from './components/InstallPrompt';
import {
  loadSettings,
  saveSettings,
  calcQuote,
  seatsFromNeed,
  formatVnd,
  formatDateTimeVi,
  todayLocalStr,
  type Settings,
  type Need,
} from './lib/quote';
import {
  loadSavedPhone,
  savePhone,
  loadTrips,
  addTrip,
  clearTrips,
  loadFavorites,
  addFavorite,
  removeFavorite,
  type TripRecord,
  type FavoriteAddress,
} from './lib/local';

type FavoriteLabel = 'Nhà riêng' | 'Cơ quan' | 'Khác';

type CarType = 'Xe 4 chỗ' | 'Xe 7 chỗ' | 'Xe 9 chỗ';
const CAR_TYPES: CarType[] = ['Xe 4 chỗ', 'Xe 7 chỗ', 'Xe 9 chỗ'];
const ZALO_PHONE = '0969868120';

const NEED_OPTIONS: { value: Need; label: string; icon: string }[] = [
  { value: '1', label: '1 ghế', icon: '🪑' },
  { value: '2', label: '2 ghế', icon: '👥' },
  { value: 'full', label: 'Bao xe', icon: '🚗' },
  { value: 'goods', label: 'Gửi hàng', icon: '📦' },
];

export default function App() {
  const [settings, setSettings] = useState<Settings>({ apiKey: '', mapKey: '' });
  const [showSettings, setShowSettings] = useState(false);
  const [pickup, setPickup] = useState('');
  const [dropoff, setDropoff] = useState('');
  const [stops, setStops] = useState<string[]>([]);
  const [pickupPlaceId, setPickupPlaceId] = useState('');
  const [dropoffPlaceId, setDropoffPlaceId] = useState('');
  const [stopPlaceIds, setStopPlaceIds] = useState<string[]>([]);
  const [pickupDate, setPickupDate] = useState('');
  const [pickupTime, setPickupTime] = useState('');
  const [need, setNeed] = useState<Need>('1');
  const [carType, setCarType] = useState<CarType>('Xe 4 chỗ');
  const [rideNote, setRideNote] = useState('');
  const [goodsNote, setGoodsNote] = useState('');
  const [phone, setPhone] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [bookError, setBookError] = useState('');
  const [showQuote, setShowQuote] = useState(false);
  const [tab, setTab] = useState<Tab>('book');
  const [trips, setTrips] = useState<TripRecord[]>([]);
  const [favorites, setFavorites] = useState<FavoriteAddress[]>([]);
  const [showIosGuide, setShowIosGuide] = useState(false);
  const [showFavBar, setShowFavBar] = useState(false);
  const [favSaved, setFavSaved] = useState(false);
  const [pickupPoint, setPickupPoint] = useState<GoongPoint | null>(null);
  const [dropoffPoint, setDropoffPoint] = useState<GoongPoint | null>(null);
  const [stopPoints, setStopPoints] = useState<GoongPoint[]>([]);
  const [routePolyline, setRoutePolyline] = useState('');
  const [routeLoading, setRouteLoading] = useState(false);
  const [goongRoute, setGoongRoute] = useState<{ distanceKm: number; durationMin: number } | null>(null);
  const [showSuccess, setShowSuccess] = useState(false);
  const [lastSummary, setLastSummary] = useState('');
  const [showZaloGuide, setShowZaloGuide] = useState(false);
  const [zaloMsg, setZaloMsg] = useState('');
  const { canInstall, isIos, alreadyStandalone, triggerInstall } = useInstallPrompt();

  useEffect(() => {
    setSettings(loadSettings());
    setPhone(loadSavedPhone());
    setTrips(loadTrips());
    setFavorites(loadFavorites());
  }, []);

  useEffect(() => {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => {});
    }
  }, []);

  const from = getPlace(pickup);
  const to = getPlace(dropoff);
  const filledStops = stops.filter((s) => s.trim());
  const involvesNoiBai =
    pickup === 'Sân bay Nội Bài' ||
    dropoff === 'Sân bay Nội Bài' ||
    filledStops.includes('Sân bay Nội Bài');

  const apiKey = settings.apiKey || GOONG_REST_API_KEY;

  // Fetch real coordinates + route from Goong whenever both endpoints change
  useEffect(() => {
    const p = pickup.trim();
    const d = dropoff.trim();
    if (!p || !d || !apiKey) {
      setPickupPoint(null);
      setDropoffPoint(null);
      setStopPoints([]);
      setRoutePolyline('');
      setGoongRoute(null);
      return;
    }
    let cancelled = false;
    setRouteLoading(true);
    (async () => {
      const descs = [p, ...filledStops, d];
      const entries = descs.map((description, i) => ({
        description,
        placeId: [pickupPlaceId, ...stopPlaceIds, dropoffPlaceId][i] || undefined,
      }));
      const coords = await fetchPlaceCoordinates(entries, apiKey);
      if (cancelled) return;
      const pickupCoord = coords[0];
      const dropoffCoord = coords[coords.length - 1];
      const stopCoords = coords.slice(1, -1);
      setPickupPoint(pickupCoord?.point ?? null);
      setDropoffPoint(dropoffCoord?.point ?? null);
      setStopPoints(stopCoords.map((c) => c!.point).filter(Boolean));
      if (pickupCoord && dropoffCoord) {
        const route = await fetchRoute(
          pickupCoord.point,
          dropoffCoord.point,
          stopCoords.map((c) => c!.point),
          apiKey
        );
        if (cancelled) return;
        if (route) {
          setRoutePolyline(route.polyline);
          setGoongRoute({ distanceKm: route.distanceKm, durationMin: route.durationMin });
        } else {
          setRoutePolyline('');
          setGoongRoute(null);
        }
      } else {
        setRoutePolyline('');
        setGoongRoute(null);
      }
      setRouteLoading(false);
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pickup, dropoff, JSON.stringify(filledStops), pickupPlaceId, dropoffPlaceId, JSON.stringify(stopPlaceIds), apiKey]);

  const distanceKm = goongRoute?.distanceKm ?? null;
  const durationMin = goongRoute?.durationMin ?? null;

  const quote = useMemo(() => {
    if (distanceKm === null) return null;
    return calcQuote({ distanceKm, need, involvesNoiBai, stopCount: filledStops.length });
  }, [distanceKm, need, involvesNoiBai, filledStops.length]);

  const phoneDigits = phone.replace(/\D/g, '');

  useEffect(() => {
    if (quote && pickup.trim() && dropoff.trim()) {
      const t = setTimeout(() => setShowQuote(true), 250);
      return () => clearTimeout(t);
    }
    setShowQuote(false);
  }, [quote, pickup, dropoff]);

  const handleSwap = useCallback(() => {
    setPickup(dropoff);
    setDropoff(pickup);
    setPickupPlaceId(dropoffPlaceId);
    setDropoffPlaceId(pickupPlaceId);
  }, [pickup, dropoff, pickupPlaceId, dropoffPlaceId]);

  const addStop = () => {
    setStops((s) => [...s, '']);
    setStopPlaceIds((s) => [...s, '']);
  };
  const removeStop = (i: number) => {
    setStops((s) => s.filter((_, idx) => idx !== i));
    setStopPlaceIds((s) => s.filter((_, idx) => idx !== i));
  };
  const changeStop = (i: number, v: string, placeId?: string) => {
    setStops((s) => s.map((old, idx) => (idx === i ? v : old)));
    setStopPlaceIds((s) => s.map((old, idx) => (idx === i ? placeId || '' : old)));
  };

  const changePickup = (v: string, placeId?: string) => {
    setPickup(v);
    setPickupPlaceId(placeId || '');
  };
  const changeDropoff = (v: string, placeId?: string) => {
    setDropoff(v);
    setDropoffPlaceId(placeId || '');
  };

  const handleSaveSettings = (s: Settings) => {
    setSettings(s);
    saveSettings(s);
    setShowSettings(false);
  };

  const ready = Boolean(pickup.trim() && dropoff.trim() && phoneDigits.length >= 10);

  const priceLabel = () => {
    if (!quote) return '';
    if (need === 'full') return formatVnd(quote.privatePrice);
    if (need === 'goods')
      return `${formatVnd(quote.goodsMin)} - ${formatVnd(quote.goodsMax)}/kiện`;
    return quote.sharedMin === quote.sharedMax
      ? formatVnd(quote.sharedMin)
      : `${formatVnd(quote.sharedMin)} - ${formatVnd(quote.sharedMax)}`;
  };

  const buildSummary = () => {
    const pkg =
      need === 'full'
        ? `Bao xe riêng (${carType})`
        : need === 'goods'
          ? 'Gửi hàng (Ship hỏa tốc 2h)'
          : 'Đi ghép xe';
    return (
      `XIN CHÀO GHÉP XANH, TÔI MUỐN ĐẶT XE:\n` +
      `• Gói dịch vụ: ${pkg}\n` +
      `• Loại xe: ${need === 'full' ? carType : 'Xe ghép 4-16 chỗ'}\n` +
      `• Điểm đón: ${pickup.trim()}\n` +
      (filledStops.length > 0
        ? filledStops.map((s, i) => `• Điểm dừng ${i + 1}: ${s}\n`).join('')
        : '') +
      `• Điểm đến: ${dropoff.trim()}\n` +
      `• Ngày giờ đón: ${formatDateTimeVi(pickupDate, pickupTime) || 'Ngay bây giờ'}\n` +
      `• SĐT khách: ${phone.trim()}\n` +
      (rideNote.trim() ? `• Ghi chú: ${rideNote.trim()}\n` : '') +
      (distanceKm !== null ? `• Quãng đường: ~${Math.round(distanceKm)} km\n` : '') +
      (quote ? `• Giá cước dự kiến: ${priceLabel()}\n` : '')
    );
  };

  const buildZaloMessage = () => {
    const serviceName =
      need === 'full'
        ? `Bao xe riêng ${carType}`
        : need === 'goods'
          ? 'Gửi hàng (Ship hỏa tốc 2h)'
          : `Đi ghép ${need === '2' ? '2 ghế' : '1 ghế'}`;
    const when = formatDateTimeVi(pickupDate, pickupTime) || 'Ngay bây giờ';
    return (
      `Đặt xe: ${serviceName}` +
      ` | Đón: ${pickup.trim()}` +
      (filledStops.length > 0 ? ` (dừng qua: ${filledStops.join(', ')})` : '') +
      ` | Đến: ${dropoff.trim()}` +
      ` | Giờ: ${when}` +
      ` | SĐT: ${phone.trim()}` +
      (quote ? ` | Giá: ${priceLabel()}` : '') +
      (rideNote.trim() || goodsNote.trim()
        ? ` | Ghi chú: ${[rideNote.trim(), goodsNote.trim()].filter(Boolean).join(' | ')}`
        : '')
    );
  };

  const book = async () => {
    setBookError('');
    if (!pickup.trim()) {
      setBookError('Vui lòng nhập Điểm đón trước khi đặt xe.');
      return;
    }
    if (!dropoff.trim()) {
      setBookError('Vui lòng nhập Điểm đến trước khi đặt xe.');
      return;
    }
    if (phoneDigits.length < 10) {
      setBookError('Số điện thoại chưa đúng (cần đủ 10 số).');
      return;
    }
    if (!quote || distanceKm === null) return;
    setSubmitting(true);
    setBookError('');
    const summary = buildSummary();
    try {
      const serviceName =
        need === 'full'
          ? `Bao xe riêng (${carType})`
          : need === 'goods'
            ? 'Gửi hàng (Ship hỏa tốc 2h)'
            : 'Đi ghép xe';
      const noteText =
        [rideNote.trim(), goodsNote.trim()].filter(Boolean).join(' | ') || '(không có)';
      const fd = new FormData();
      fd.append('email', 'donhang@ghepxanh.com');
      fd.append('_subject', `Đơn mới: ${phone.trim()} - ${serviceName}`);
      fd.append('So_dien_thoai', phone.trim());
      fd.append('Dich_vu', serviceName);
      fd.append('Diem_don', pickup.trim());
      fd.append('Diem_dung', filledStops.length > 0 ? filledStops.join(' | ') : '(không có)');
      fd.append('Diem_den', dropoff.trim());
      fd.append('Thoi_gian', `${pickupDate || todayLocalStr()} lúc ${pickupTime || 'Ngay bây giờ'}`);
      fd.append('Quang_duong', `${Math.round(distanceKm)} km`);
      fd.append('Gia_cuoc', priceLabel());
      fd.append('Ghi_chu', noteText);
      const res = await fetch(FORMSPREE_ENDPOINT, {
        method: 'POST',
        headers: {
          Accept: 'application/json',
        },
        body: fd,
      });
      if (!res.ok) throw new Error(`Formspree ${res.status}`);
      savePhone(phone.trim());
      setLastSummary(summary);
      setShowSuccess(true);
      const record: TripRecord = {
        id: crypto.randomUUID(),
        pickup: pickup.trim(),
        dropoff: dropoff.trim(),
        stops: filledStops,
        pickupDate,
        pickupTime,
        need,
        distanceKm,
        priceLabel: priceLabel(),
        createdAt: new Date().toISOString(),
      };
      addTrip(record);
      setTrips(loadTrips());
      setFavSaved(false);
      setSubmitted(true);
      setTimeout(() => setSubmitted(false), 3000);
    } catch {
      setBookError('Không gửi được đơn. Vui lòng thử lại hoặc gửi qua Zalo.');
    } finally {
      setSubmitting(false);
    }
  };

  const openZalo = async () => {
    const message = buildZaloMessage();
    try {
      await navigator.clipboard.writeText(message);
    } catch {
      // clipboard unavailable (older browsers) — modal still shows the text to copy manually
    }
    setZaloMsg(message);
    setShowZaloGuide(true);
  };

  const memberCode = phoneDigits
    ? 'GX' + phoneDigits.slice(-8).padStart(8, '0')
    : '';

  const zaloConfirmUrl = `https://zalo.me/${ZALO_PHONE}`;

  const saveAsFavorite = (label: FavoriteLabel) => {
    if (!pickup.trim() || !dropoff.trim()) return;
    addFavorite({
      id: crypto.randomUUID(),
      label,
      pickup: pickup.trim(),
      dropoff: dropoff.trim(),
      stops: filledStops,
    });
    setFavorites(loadFavorites());
    setFavSaved(true);
    setShowFavBar(false);
    setTimeout(() => setFavSaved(false), 3000);
  };

  const applyFavorite = (fav: FavoriteAddress) => {
    setPickup(fav.pickup);
    setDropoff(fav.dropoff);
    setPickupPlaceId('');
    setDropoffPlaceId('');
    setStops(fav.stops.length > 0 ? fav.stops : []);
    setStopPlaceIds(fav.stops.map(() => ''));
    setTab('book');
  };

  const rebookTrip = (trip: TripRecord) => {
    setPickup(trip.pickup);
    setDropoff(trip.dropoff);
    setPickupPlaceId('');
    setDropoffPlaceId('');
    setStops(trip.stops);
    setStopPlaceIds(trip.stops.map(() => ''));
    setNeed(trip.need);
    setPickupDate(trip.pickupDate || '');
    setPickupTime('');
    setTab('book');
  };

  return (
    <div className="min-h-screen bg-slate-100 font-sans">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-gradient-to-r from-sky-500 via-sky-500 to-cyan-500 text-white shadow-lg shadow-sky-500/25">
        <div className="max-w-md mx-auto px-2.5 md:px-4 py-3 flex items-center justify-between gap-1.5 md:gap-3">
          <div className="flex items-center gap-1.5 md:gap-2.5 min-w-0">
            <div className="w-10 h-10 md:w-12 md:h-12 rounded-xl overflow-hidden shrink-0 border border-white/40 shadow-sm bg-white">
              <img
                src="/ghep-xanh-khong-nen.png"
                alt="Logo GHÉP XANH"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="min-w-0">
              <h1 className="font-extrabold text-lg leading-none tracking-tight">
                GHÉP <span className="text-amber-300">XANH</span>
              </h1>
              <p className="text-[10px] leading-tight tracking-tighter text-white/90 mt-1 whitespace-nowrap">
                Ghép ghế bao xe – Chở che hàng hóa
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5 md:gap-2">
            <button
              onClick={() => {
                if (canInstall) triggerInstall();
                else setShowIosGuide(true);
              }}
              className="flex items-center gap-1 px-2 py-1 h-9 whitespace-nowrap rounded-full bg-white/15 backdrop-blur border border-white/25 text-[11px] font-bold text-white hover:bg-white/25 active:scale-95 transition md:gap-1.5 md:px-2.5 md:py-1.5 md:text-xs"
            >
              <Download className="w-3.5 h-3.5" /> Tải App
            </button>
            <button
              onClick={() => setShowSettings(true)}
              className="w-9 h-9 p-1.5 rounded-full bg-white/15 backdrop-blur border border-white/25 flex items-center justify-center hover:bg-white/25 active:scale-95 transition"
              aria-label="Cài đặt Goong API"
            >
              <SettingsIcon className="w-4.5 h-4.5 text-white" />
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-md mx-auto pb-[90px]">
        {tab === 'book' && (
          <>
            {/* Map */}
            <section className="relative h-[38vh] min-h-[240px] max-h-[340px] shadow-md">
              <LeafletMapView
                pickupPoint={pickupPoint}
                dropoffPoint={dropoffPoint}
                stopPoints={stopPoints}
                polyline={routePolyline}
              />
              {routeLoading && (
                <div className="absolute bottom-2 left-2 bg-white/90 text-[10px] font-medium text-sky-600 px-2 py-1 rounded-full shadow-sm border border-sky-200 z-10">
                  Đang tính khoảng cách...
                </div>
              )}
            </section>

        {/* Route card */}
        <section className="relative z-10 -mt-6 px-3">
          <div
            data-route-card
            className="bg-white rounded-2xl shadow-xl shadow-slate-300/40 border border-slate-100 p-4 space-y-3"
          >
            <div className="flex gap-2">
              <PlaceInput
                label="Điểm đón"
                icon="pickup"
                value={pickup}
                onChange={changePickup}
                placeholder="Chọn điểm đón"
                dotColor="bg-sky-500"
                apiKey={settings.apiKey}
              />
              <SwapButton onClick={handleSwap} />
              <PlaceInput
                label="Điểm đến"
                icon="dropoff"
                value={dropoff}
                onChange={changeDropoff}
                placeholder="Chọn điểm đến"
                dotColor="text-rose-500"
                apiKey={settings.apiKey}
              />
            </div>

            <StopsEditor
              stops={stops}
              max={4}
              apiKey={settings.apiKey}
              onAdd={addStop}
              onRemove={removeStop}
              onChange={changeStop}
            />

            {/* pickup date & time (24h, 15-min slots) */}
            <DateTimePicker
              date={pickupDate}
              time={pickupTime}
              onDateChange={setPickupDate}
              onTimeChange={setPickupTime}
            />

            {/* need options */}
            <div>
              <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wide mb-1.5">
                Nhu cầu
              </p>
              <div className="grid grid-cols-4 gap-1.5">
                {NEED_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    onClick={() => setNeed(opt.value)}
                    className={`rounded-xl py-2 px-1 text-center transition-all border-2 ${
                      need === opt.value
                        ? 'border-sky-500 bg-sky-50 shadow-sm'
                        : 'border-transparent bg-slate-100 hover:bg-slate-200'
                    }`}
                  >
                    <span className="block text-base leading-tight">{opt.icon}</span>
                    <span
                      className={`block text-[11px] font-semibold mt-0.5 ${
                        need === opt.value ? 'text-sky-700' : 'text-slate-500'
                      }`}
                    >
                      {opt.label}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Quote panel */}
        {quote && distanceKm !== null && durationMin !== null && showQuote && (
          <section className="px-3 mt-4 space-y-3">
            <div className="flex items-center justify-between px-1">
              <h2 className="flex items-center gap-1.5 text-[13px] font-bold text-slate-700">
                <Sparkles className="w-4 h-4 text-amber-500" /> Báo giá tự động
              </h2>
              <QuoteBadge quote={quote} distanceKm={distanceKm} durationMin={durationMin} need={need} carType={carType} />
            </div>

            {/* Package 1: shared ride (1-2 seats) — only when a shared option is selected */}
            {(need === '1' || need === '2') && (
            <button
              onClick={() => setNeed('1')}
              className={`w-full text-left rounded-2xl p-4 border-2 border-sky-500 bg-gradient-to-br from-sky-50 to-white shadow-sky-200/60 transition-all shadow-sm`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div
                    className="w-10 h-10 rounded-xl flex items-center justify-center text-lg bg-sky-500 text-white"
                  >
                    👥
                  </div>
                  <div>
                    <p className="font-bold text-sm text-slate-800">Đi Ghép Xe</p>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      Đón trả tận nơi · Xe đời mới êm ái
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-[10px] text-slate-400 font-medium">Giá / ghế</p>
                  <p className="font-bold text-sky-600 text-base leading-tight">
                    {quote.sharedMin === quote.sharedMax
                      ? formatVnd(quote.sharedMin)
                      : `${formatVnd(quote.sharedMin)} - ${formatVnd(quote.sharedMax)}`}
                  </p>
                  {quote.stopFee > 0 && (
                    <p className="text-[10px] text-amber-600 font-medium mt-0.5">
                      Đã bao gồm phụ phí {formatVnd(quote.stopFee)}
                    </p>
                  )}
                </div>
              </div>
            </button>
            )}

            {/* Package 2: private car */}
            {need === 'full' && (
            <button
              onClick={() => setNeed('full')}
              className="w-full text-left rounded-2xl p-4 border-2 border-amber-500 bg-gradient-to-br from-amber-50 to-white shadow-sm shadow-amber-200/60"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-xl flex items-center justify-center text-lg bg-amber-500 text-white">
                    🚗
                  </div>
                  <div>
                    <p className="font-bold text-sm text-slate-800">Bao Xe Riêng 4-7 chỗ</p>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      {distanceKm <= 30
                        ? 'Giá trọn gói dưới 30 km'
                        : `Trên 30 km: +10.000đ/km (đang ${Math.round(distanceKm)} km)`}
                    </p>
                    <p className="text-[11px] text-emerald-600 font-medium mt-1 leading-snug">
                      Phù hợp nhóm 3-7 người, đón trả tận nơi không chờ đợi — Giảm 20-30% khứ hồi
                      trong ngày
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-[10px] text-slate-400 font-medium">Giá / xe</p>
                  <p className="font-bold text-amber-600 text-base leading-tight">
                    {formatVnd(quote.privatePrice)}
                  </p>
                </div>
              </div>
            </button>
            )}

            {/* Package 3: goods delivery */}
            {need === 'goods' && (
            <div className="rounded-2xl p-4 border-2 border-emerald-500 bg-gradient-to-br from-emerald-50 to-white shadow-sm shadow-emerald-200/60">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-xl flex items-center justify-center text-lg bg-emerald-500 text-white">
                    📦
                  </div>
                  <div>
                    <p className="font-bold text-sm text-slate-800">Ship hỏa tốc 2h</p>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      Gửi hàng liên tỉnh · Tùy kích thước &amp; quãng đường
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-[10px] text-slate-400 font-medium">Giá / kiện</p>
                  <p className="font-bold text-emerald-600 text-base leading-tight">
                    {formatVnd(quote.goodsMin)} - {formatVnd(quote.goodsMax)}
                  </p>
                </div>
              </div>
              <input
                value={goodsNote}
                onChange={(e) => setGoodsNote(e.target.value)}
                placeholder="Ghi chú loại hàng hóa (VD: giấy tờ, đồ ăn, linh kiện...)"
                className="mt-3 w-full bg-white border border-emerald-200 rounded-xl px-3 py-2.5 text-[13px] text-slate-800 placeholder:text-slate-400 outline-none focus:border-emerald-400 transition-colors"
              />
            </div>
            )}

            {/* car type quick-pick for private car package */}
            {need === 'full' && (
              <div>
                <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wide mb-1.5">
                  Loại xe (bao riêng)
                </p>
                <div className="grid grid-cols-3 gap-1.5">
                  {CAR_TYPES.map((ct) => (
                    <button
                      key={ct}
                      onClick={() => setCarType(ct)}
                      className={`rounded-xl py-2 px-1 text-center text-[12px] font-semibold transition-all border-2 ${
                        carType === ct
                          ? 'border-amber-500 bg-amber-50 text-amber-700 shadow-sm'
                          : 'border-transparent bg-slate-100 text-slate-500 hover:bg-slate-200'
                      }`}
                    >
                      {ct}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {filledStops.length > 0 && (
              <div className="flex items-center gap-2 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2.5">
                <span>📍</span>
                <p className="text-[12px] text-amber-700 font-medium">
                  Lộ trình {filledStops.length + 2} điểm ({Math.round(distanceKm)} km) — Gói đi ghép
                  đã bao gồm phụ phí rẽ thêm điểm ({formatVnd(quote.stopFee)}/điểm dừng)
                </p>
              </div>
            )}

            {involvesNoiBai && (
              <div className="flex items-center gap-2 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2.5">
                <span>✈️</span>
                <p className="text-[12px] text-rose-600 font-medium">
                  Tuyến Sân bay Nội Bài: giá đi ghép cố định 200.000đ/ghế
                </p>
              </div>
            )}

            {bookError && (
              <div className="bg-rose-50 border border-rose-200 rounded-xl px-3 py-2.5 text-[12px] text-rose-600 font-medium">
                {bookError}
              </div>
            )}
          </section>
        )}

        {/* booking action card (in scroll flow, below quote) */}
        <BottomBar
          phone={phone}
          onPhoneChange={(v) => {
            setPhone(v);
            if (v.trim().length >= 9) savePhone(v.trim());
          }}
          rideNote={rideNote}
          onNoteChange={setRideNote}
          submitting={submitting}
          submitted={submitted}
          onBook={book}
          onZalo={openZalo}
          ready={ready}
        />

        {/* favorite-address star bar */}
        {quote && pickup.trim() && dropoff.trim() && (
          <div className="px-3 mt-3">
            {showFavBar ? (
              <div className="bg-white rounded-2xl border border-amber-100 shadow-sm p-3 flex flex-wrap items-center gap-2">
                <span className="text-[12px] font-semibold text-slate-600 w-full mb-0.5">Lưu làm địa chỉ quen:</span>
                {(['Nhà riêng', 'Cơ quan', 'Khác'] as FavoriteLabel[]).map((label) => (
                  <button
                    key={label}
                    onClick={() => saveAsFavorite(label)}
                    className="px-3 py-1.5 rounded-full bg-amber-50 border border-amber-200 text-[12px] font-semibold text-amber-700 hover:bg-amber-100 active:scale-95 transition"
                  >
                    {label}
                  </button>
                ))}
                <button
                  onClick={() => setShowFavBar(false)}
                  className="px-2 py-1.5 text-[11px] font-semibold text-slate-400 hover:text-slate-600"
                >
                  Bỏ qua
                </button>
              </div>
            ) : (
              <div className="flex items-center justify-between">
                <button
                  onClick={() => setShowFavBar(true)}
                  disabled={favSaved}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-slate-200 text-[12px] font-semibold text-amber-600 hover:border-amber-300 active:scale-95 transition disabled:opacity-70"
                >
                  <Star className={`w-4 h-4 ${favSaved ? 'fill-amber-400 text-amber-400' : ''}`} />
                  {favSaved ? 'Đã lưu địa chỉ quen!' : 'Lưu địa chỉ quen thuộc'}
                </button>
              </div>
            )}
          </div>
        )}

        {/* saved favorites quick-fill */}
        {tab === 'book' && favorites.length > 0 && (
          <section className="px-3 mt-3">
            <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wide mb-2 px-1">
              Địa chỉ yêu thích
            </p>
            <div className="flex flex-wrap gap-1.5">
              {favorites.map((fav) => (
                <span
                  key={fav.id}
                  className="inline-flex items-center gap-1 pl-3 pr-1 py-1 rounded-full bg-white border border-amber-200 text-[12px] font-medium text-slate-600"
                >
                  <button onClick={() => applyFavorite(fav)} className="flex items-center gap-1 hover:text-amber-600 transition">
                    <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                    <span>{fav.label}</span>
                    <span className="text-slate-300">·</span>
                    <span className="text-slate-400 max-w-[110px] truncate">{fav.pickup} → {fav.dropoff}</span>
                  </button>
                  <button
                    onClick={() => {
                      removeFavorite(fav.id);
                      setFavorites(loadFavorites());
                    }}
                    className="w-5 h-5 rounded-full flex items-center justify-center text-slate-300 hover:text-rose-500"
                    aria-label={`Xóa ${fav.label}`}
                  >
                    ✕
                  </button>
                </span>
              ))}
            </div>
          </section>
        )}

        {/* premium experience card */}
        <section className="px-3 mt-4">
          <div className="relative overflow-hidden rounded-2xl border border-sky-100 bg-gradient-to-br from-white via-sky-50 to-cyan-50 p-2.5 shadow-sm">
            <div className="absolute -right-8 -top-8 h-20 w-20 rounded-full bg-sky-100/70" />
            <div className="relative">
              <h2 className="text-center text-[13px] font-extrabold tracking-tight text-slate-800">
                TRẢI NGHIỆM CHUYẾN ĐI 5 SAO
              </h2>
              <div className="mt-2 grid grid-cols-2 gap-2">
                <div className="rounded-xl bg-white p-2.5 text-center shadow-sm ring-1 ring-emerald-100/80">
                  <span className="mx-auto flex h-8 w-8 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
                    <Car className="h-4 w-4" />
                  </span>
                  <p className="mt-1.5 text-[12px] font-bold leading-tight text-slate-800">Xe đời mới êm ái</p>
                  <p className="mt-0.5 text-[11px] leading-tight text-slate-500">Sạch sẽ, thư thái</p>
                </div>
                <div className="rounded-xl bg-white p-2.5 text-center shadow-sm ring-1 ring-sky-100/80">
                  <span className="mx-auto flex h-8 w-8 items-center justify-center rounded-full bg-sky-50 text-sky-600">
                    <MapPin className="h-4 w-4" />
                  </span>
                  <p className="mt-1.5 text-[12px] font-bold leading-tight text-slate-800">Đón trả tận nơi</p>
                  <p className="mt-0.5 text-[11px] leading-tight text-slate-500">Đúng giờ, an toàn</p>
                </div>
              </div>
            </div>
          </div>
        </section>
        </>
        )}

        {tab === 'trips' && (
          <MyTrips
            trips={trips}
            onRebook={rebookTrip}
            onClear={() => {
              clearTrips();
              setTrips([]);
            }}
            onGoBook={() => setTab('book')}
          />
        )}

        {tab === 'rewards' && (
          <Rewards
            phone={phone}
            totalTrips={trips.length}
            monthTrips={trips.filter((t) => {
              const d = new Date(t.createdAt);
              const now = new Date();
              return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
            }).length}
          />
        )}
      </main>

      <Footer />

      <TabBar
        active={tab}
        tripCount={trips.length}
        phone={phone}
        onChange={setTab}
      />

      {!alreadyStandalone && (
        <InstallBanner
          canInstall={canInstall}
          onTriggerInstall={triggerInstall}
          onOpenIosGuide={() => setShowIosGuide(true)}
        />
      )}

      <IosGuideModal open={showIosGuide} onClose={() => setShowIosGuide(false)} />

      {showZaloGuide && (
        <div className="fixed inset-0 z-[75] flex items-center justify-center bg-slate-900/50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl p-5 max-w-sm w-full space-y-3 border border-sky-100">
            <div className="flex items-start gap-2 bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2.5">
              <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0 mt-0.5" />
              <p className="text-[12px] text-emerald-700 font-medium leading-relaxed">
                Đã sao chép sẵn nội dung đặt xe! Bạn chỉ cần bấm nút bên dưới để mở Zalo và nhấn Dán (Paste) gửi cho nhà xe
              </p>
            </div>
            <div className="bg-slate-50 rounded-xl border border-slate-100 p-3 text-[12px] text-slate-600 whitespace-pre-line leading-snug max-h-52 overflow-y-auto">
              {zaloMsg}
            </div>
            <a
              href={`https://zalo.me/${ZALO_PHONE}`}
              target="_blank"
              rel="noreferrer"
              className="flex items-center justify-center gap-2 w-full h-12 rounded-xl bg-gradient-to-r from-sky-500 to-sky-600 text-white font-bold text-sm shadow-lg shadow-sky-500/40 hover:from-sky-600 hover:to-sky-700 active:scale-[0.98] transition"
            >
              <Send className="w-4.5 h-4.5" /> Mở ứng dụng Zalo ngay
            </a>
            <button
              onClick={() => setShowZaloGuide(false)}
              className="w-full h-11 rounded-xl bg-slate-100 text-slate-600 font-semibold text-sm hover:bg-slate-200 active:scale-[0.98] transition"
            >
              Đóng
            </button>
          </div>
        </div>
      )}

      {showSuccess && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-900/50 p-4">
          <div className="bg-gradient-to-br from-emerald-50 to-white rounded-2xl shadow-2xl p-5 max-w-sm w-full text-center space-y-3 border border-emerald-200">
            <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto" />
            <h3 className="text-lg font-extrabold text-slate-800">Đặt xe thành công!</h3>
            <p className="text-[13px] text-emerald-700 font-medium leading-relaxed">
              Ghép Xanh sẽ gọi xác nhận sau 2 phút.
            </p>
            <div className="text-left bg-white rounded-xl border border-slate-100 p-3 text-[12px] text-slate-600 space-y-1 whitespace-pre-line leading-snug">
              {lastSummary}
            </div>
            <a
              href={zaloConfirmUrl}
              target="_blank"
              rel="noreferrer"
              onClick={(e) => {
                e.preventDefault();
                openZalo();
              }}
              className="flex items-center justify-center gap-2 w-full h-12 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 text-slate-900 font-bold text-sm shadow-lg shadow-amber-400/40 active:scale-[0.98] transition"
            >
              <Phone className="w-4.5 h-4.5" /> Nhắn tin ngay qua Zalo (0969.868.120)
            </a>
            <button
              onClick={() => setShowSuccess(false)}
              className="w-full h-11 rounded-xl bg-slate-100 text-slate-600 font-semibold text-sm hover:bg-slate-200 active:scale-[0.98] transition"
            >
              Đóng
            </button>
          </div>
        </div>
      )}

      <SettingsModal
        open={showSettings}
        settings={settings}
        onSave={handleSaveSettings}
        onClose={() => setShowSettings(false)}
      />
    </div>
  );
}
