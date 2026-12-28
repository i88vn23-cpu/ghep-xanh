import { useCallback, useEffect, useMemo, useState } from 'react';
import { Settings as SettingsIcon, Star, Download, Car, MapPin, CheckCircle2, Phone, Send, Copy, MessageCircle } from 'lucide-react';
import LeafletMapView from './components/LeafletMapView';
import { fetchPlaceCoordinates, fetchRoute, type GoongPoint } from './lib/goong';
import { getPlace, GOONG_MAP_TILES_KEY, GOONG_REST_API_KEY, FORMSPREE_ENDPOINT, type StopKind } from './lib/quote';
import PlaceInput, { SwapButton } from './components/PlaceInput';
import StopsEditor from './components/StopsEditor';
import SettingsModal from './components/SettingsModal';
import BottomBar from './components/BottomBar';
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
  formatVnd,
  formatDuration,
  formatDateTimeVi,
  todayLocalStr,
  type Settings,
  type CarType,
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
type GoodsSpeed = 'same_day' | 'express';
type GoodsVehicle = 'standard' | 'pickup_truck';

const CAR_TYPES: CarType[] = ['Xe 4 chỗ', 'Xe 7 chỗ', 'Xe 9 chỗ'];
const ZALO_PHONE = '0969868120';

const NEED_OPTIONS: { value: Need; label: string; icon: string; subLabel: string }[] = [
  { value: 'full', label: 'Bao xe', icon: '🚗', subLabel: 'Đi riêng • Đón ngay' },
  { value: '1', label: '1 ghế', icon: '🪑', subLabel: 'Đợi ghép chuyến' },
  { value: '2', label: '2 ghế', icon: '👥', subLabel: 'Đợi ghép chuyến' },
  { value: 'goods', label: 'Gửi hàng', icon: '📦', subLabel: 'Trong ngày / Hỏa tốc' },
];

export default function App() {
  const [settings, setSettings] = useState<Settings>({ apiKey: '', mapKey: '' });
  const [showSettings, setShowSettings] = useState(false);
  const [pickup, setPickup] = useState('');
  const [dropoff, setDropoff] = useState('');
  const [stops, setStops] = useState<string[]>([]);
  const [stopKinds, setStopKinds] = useState<StopKind[]>([]);
  const [pickupPlaceId, setPickupPlaceId] = useState('');
  const [dropoffPlaceId, setDropoffPlaceId] = useState('');
  const [stopPlaceIds, setStopPlaceIds] = useState<string[]>([]);
  const [pickupDate, setPickupDate] = useState('');
  const [pickupTime, setPickupTime] = useState('');
  const [need, setNeed] = useState<Need>('full');
  const [carType, setCarType] = useState<CarType>('Xe 4 chỗ');
  const [roundTrip, setRoundTrip] = useState(false);
  const [goodsSpeed, setGoodsSpeed] = useState<GoodsSpeed>('same_day');
  const [goodsVehicle, setGoodsVehicle] = useState<GoodsVehicle>('standard');
  const [goodsPickupTime, setGoodsPickupTime] = useState('');
  const [goodsDeliveryTime, setGoodsDeliveryTime] = useState('');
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
  const [stopPointKinds, setStopPointKinds] = useState<StopKind[]>([]);
  const [routePolyline, setRoutePolyline] = useState('');
  const [routeLoading, setRouteLoading] = useState(false);
  const [goongRoute, setGoongRoute] = useState<{ distanceKm: number; durationMin: number } | null>(null);
  const [showSuccess, setShowSuccess] = useState(false);
  const [lastSummary, setLastSummary] = useState('');
  const [showZaloGuide, setShowZaloGuide] = useState(false);
  const [zaloMsg, setZaloMsg] = useState('');
  const [tripCode, setTripCode] = useState('');
  const [copied, setCopied] = useState(false);
  const { canInstall, isIos, alreadyStandalone, triggerInstall } = useInstallPrompt();

  useEffect(() => {
    setSettings(loadSettings());
    setPhone(loadSavedPhone());
    setTrips(loadTrips());
    setFavorites(loadFavorites());
  }, []);

  const from = getPlace(pickup);
  const to = getPlace(dropoff);
  const filledStops = stops.filter((s) => s.trim());
  const filledStopKinds = stops
    .map((s, i) => ({ s, kind: stopKinds[i] === 'pickup' ? ('pickup' as const) : ('dropoff' as const) }))
    .filter((x) => x.s.trim())
    .map((x) => x.kind);
  const pickupExtraStops = filledStops.filter((_, i) => filledStopKinds[i] === 'pickup');
  const dropoffExtraStops = filledStops.filter((_, i) => filledStopKinds[i] === 'dropoff');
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
      setStopPointKinds([]);
      setRoutePolyline('');
      setGoongRoute(null);
      setRouteLoading(false);
      return;
    }
    let cancelled = false;
    setRouteLoading(true);
    (async () => {
      // Route order: extra pickups first, then origin, dropoffs, final destination
      const ordered = [...pickupExtraStops, p, ...dropoffExtraStops, d];
      const orderedKinds = [
        ...pickupExtraStops.map(() => 'pickup' as const),
        'pickup' as const,
        ...dropoffExtraStops.map(() => 'dropoff' as const),
        'dropoff' as const,
      ];
      const entries = ordered.map((description) => ({ description }));
      const coords = await fetchPlaceCoordinates(entries, apiKey);
      if (cancelled) return;
      const pickupCoord = coords[0];
      const dropoffCoord = coords[coords.length - 1];
      const middleCoords = coords.slice(1, -1);
      setPickupPoint(pickupCoord?.point ?? null);
      setDropoffPoint(dropoffCoord?.point ?? null);
      setStopPoints(middleCoords.map((c) => c!.point).filter(Boolean));
      setStopPointKinds(orderedKinds.slice(1, -1));
      if (pickupCoord && dropoffCoord) {
        const route = await fetchRoute(
          pickupCoord.point,
          dropoffCoord.point,
          middleCoords.map((c) => c!.point),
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
    return calcQuote({
      distanceKm,
      need,
      carType,
      roundTrip,
      involvesNoiBai,
      stopCount: filledStops.length,
    });
  }, [distanceKm, need, carType, roundTrip, involvesNoiBai, filledStops.length]);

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
    setStopKinds((k) => [...k, 'dropoff']);
    setStopPlaceIds((s) => [...s, '']);
  };
  const removeStop = (i: number) => {
    setStops((s) => s.filter((_, idx) => idx !== i));
    setStopKinds((k) => k.filter((_, idx) => idx !== i));
    setStopPlaceIds((s) => s.filter((_, idx) => idx !== i));
  };
  const changeStop = (i: number, v: string, placeId?: string) => {
    setStops((s) => s.map((old, idx) => (idx === i ? v : old)));
    setStopPlaceIds((s) => s.map((old, idx) => (idx === i ? placeId || '' : old)));
  };
  const changeStopKind = (i: number, kind: StopKind) => {
    setStopKinds((k) => k.map((old, idx) => (idx === i ? kind : old)));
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

  const goodsPriceLabel = () => {
    const km = distanceKm ?? 0;
    if (goodsVehicle === 'pickup_truck') {
      if (km <= 45) return 'Từ 350.000đ – 500.000đ';
      if (km <= 85) return 'Từ 750.000đ – 1.100.000đ';
      return 'Báo giá trực tiếp theo tuyến';
    }
    if (goodsSpeed === 'express') {
      if (km <= 45) return 'Từ 250.000đ – 350.000đ';
      if (km <= 85) return 'Từ 650.000đ – 850.000đ';
      return 'Từ 850.000đ+';
    }
    if (km <= 45) return 'Từ 100.000đ – 150.000đ';
    if (km <= 85) return 'Từ 250.000đ – 350.000đ';
    return 'Từ 350.000đ+';
  };

  const priceLabel = () => {
    if (!quote) return '';
    if (need === 'full') return formatVnd(quote.privatePrice);
    if (need === 'goods') return goodsPriceLabel();
    if (need === '1') return '200.000đ/ghế';
    return '300.000đ – 350.000đ/2 ghế';
  };

  const goodsSpeedText = goodsSpeed === 'express' ? 'Gửi hỏa tốc (Giao ngay)' : 'Ship trong ngày (Ghép chuyến)';
  const goodsVehicleText = goodsVehicle === 'pickup_truck' ? 'Xe bán tải / Xe tải nhỏ' : 'Xe thường (Ô tô 4–7 chỗ)';

  const stopSummaryLines = () => {
    let pickupNo = 0;
    let dropoffNo = 0;
    return filledStops.map((s, i) => {
      if (filledStopKinds[i] === 'pickup') {
        pickupNo += 1;
        return `Điểm đón ${pickupNo}: ${s}`;
      }
      dropoffNo += 1;
      return `Điểm trả ${dropoffNo}: ${s}`;
    });
  };

  const buildSummary = () => {
    if (need === 'goods') {
      const combinedNote = [goodsNote.trim(), rideNote.trim()].filter(Boolean).join(' | ');
      const takeTime = `${pickupDate ? pickupDate + ' ' : ''}${goodsPickupTime || pickupTime || 'Lấy ngay'}`.trim();
      const deliverTime = goodsDeliveryTime || (goodsSpeed === 'express' ? 'Giao hỏa tốc ngay' : 'Trong ngày');
      return (
        `XIN CHÀO GHÉP XANH, TÔI MUỐN ĐẶT GỬI HÀNG:\n` +
        `• Hình thức gửi: ${goodsSpeedText}\n` +
        `• Loại xe: ${goodsVehicleText}\n` +
        `• Điểm lấy hàng: ${pickup.trim()}\n` +
        (filledStops.length > 0
          ? stopSummaryLines().map((s) => `• ${s}\n`).join('')
          : '') +
        `• Điểm giao hàng: ${dropoff.trim()}\n` +
        `• Giờ lấy hàng: ${takeTime}\n` +
        `• Giờ nhận hàng: ${deliverTime}\n` +
        `• SĐT khách: ${phone.trim()}\n` +
        (combinedNote ? `• Ghi chú hàng hóa: ${combinedNote}\n` : '') +
        (distanceKm !== null ? `• Quãng đường: ~${Math.round(distanceKm)} km\n` : '') +
        (quote ? `• Giá cước dự kiến: ${priceLabel()}\n` : '')
      );
    }

    const pkg =
      need === 'full'
        ? `Bao xe riêng (${carType})${roundTrip ? ' - Khứ hồi trong ngày' : ''}`
        : `Đi ghép xe (${need === '2' ? '2 ghế' : '1 ghế'})`;
    return (
      `XIN CHÀO GHÉP XANH, TÔI MUỐN ĐẶT XE:\n` +
      `• Gói dịch vụ: ${pkg}\n` +
      `• Loại xe: ${need === 'full' ? carType : 'Xe ghép 4–9 chỗ'}\n` +
      `• Điểm đón: ${pickup.trim()}\n` +
      (filledStops.length > 0
        ? stopSummaryLines().map((s) => `• ${s}\n`).join('')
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
    if (need === 'goods') {
      const takeTime = `${pickupDate ? pickupDate + ' ' : ''}${goodsPickupTime || pickupTime || 'Lấy ngay'}`.trim();
      const deliverTime = goodsDeliveryTime || (goodsSpeed === 'express' ? 'Hỏa tốc ngay' : 'Trong ngày');
      return (
        `Gửi hàng: ${goodsSpeedText} (${goodsVehicleText})` +
        ` | Lấy: ${pickup.trim()}` +
        (filledStops.length > 0 ? ` (${stopSummaryLines().join(', ')})` : '') +
        ` | Giao: ${dropoff.trim()}` +
        ` | Giờ lấy: ${takeTime}` +
        ` | Giờ nhận: ${deliverTime}` +
        ` | SĐT: ${phone.trim()}` +
        (quote ? ` | Giá dự kiến: ${priceLabel()}` : '') +
        (rideNote.trim() || goodsNote.trim()
          ? ` | Ghi chú: ${[goodsNote.trim(), rideNote.trim()].filter(Boolean).join(' | ')}`
          : '')
      );
    }

    const serviceName =
      need === 'full'
        ? `Bao xe riêng ${carType}${roundTrip ? ' - Khứ hồi trong ngày' : ''}`
        : `Đi ghép ${need === '2' ? '2 ghế' : '1 ghế'}`;
    const when = formatDateTimeVi(pickupDate, pickupTime) || 'Ngay bây giờ';
    return (
      `Đặt xe: ${serviceName}` +
      ` | Đón: ${pickup.trim()}` +
      (filledStops.length > 0 ? ` (${stopSummaryLines().join(', ')})` : '') +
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
      setBookError(need === 'goods' ? 'Vui lòng nhập Điểm lấy hàng trước khi đặt đơn.' : 'Vui lòng nhập Điểm đón trước khi đặt xe.');
      return;
    }
    if (!dropoff.trim()) {
      setBookError(need === 'goods' ? 'Vui lòng nhập Điểm giao hàng trước khi đặt đơn.' : 'Vui lòng nhập Điểm đến trước khi đặt xe.');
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
          ? `Bao xe riêng (${carType})${roundTrip ? ' - Khứ hồi trong ngày' : ''}`
          : need === 'goods'
            ? `Gửi hàng: ${goodsSpeedText} - ${goodsVehicleText}`
            : `Đi ghép xe (${need === '2' ? '2 ghế' : '1 ghế'})`;
      const noteText =
        [goodsNote.trim(), rideNote.trim()].filter(Boolean).join(' | ') || '(không có)';
      const timeText =
        need === 'goods'
          ? `Lấy: ${pickupDate || todayLocalStr()} ${goodsPickupTime || pickupTime || 'Lấy ngay'} | Nhận: ${goodsDeliveryTime || (goodsSpeed === 'express' ? 'Hỏa tốc ngay' : 'Trong ngày')}`
          : `${pickupDate || todayLocalStr()} lúc ${pickupTime || 'Ngay bây giờ'}`;
      const fd = new FormData();
      fd.append('email', 'donhang@ghepxanh.com');
      fd.append('_subject', `Đơn mới: ${phone.trim()} - ${serviceName}`);
      fd.append('So_dien_thoai', phone.trim());
      fd.append('Dich_vu', serviceName);
      fd.append('Diem_don', pickup.trim());
      fd.append('Diem_dung', filledStops.length > 0 ? stopSummaryLines().join(' | ') : '(không có)');
      fd.append('Diem_den', dropoff.trim());
      fd.append('Thoi_gian', timeText);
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
      setTripCode(`GX-${Math.floor(1000 + Math.random() * 9000)}`);
      setShowSuccess(true);
      const record: TripRecord = {
        id: crypto.randomUUID(),
        pickup: pickup.trim(),
        dropoff: dropoff.trim(),
        stops: filledStops,
        stopKinds: filledStopKinds,
        pickupTime: need === 'goods' ? goodsPickupTime || pickupTime : pickupTime,
        pickupDate,
        need,
        roundTrip,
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
    setStopKinds(fav.stops.map(() => 'dropoff'));
    setStopPlaceIds(fav.stops.map(() => ''));
    setTab('book');
  };

  const rebookTrip = (trip: TripRecord) => {
    setPickup(trip.pickup);
    setDropoff(trip.dropoff);
    setPickupPlaceId('');
    setDropoffPlaceId('');
    setStops(trip.stops);
    setStopKinds(trip.stopKinds && trip.stopKinds.length === trip.stops.length ? trip.stopKinds : trip.stops.map(() => 'dropoff'));
    setStopPlaceIds(trip.stops.map(() => ''));
    setNeed(trip.need);
    setRoundTrip(trip.roundTrip ?? false);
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
                stopKinds={stopPointKinds}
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
            className="bg-white rounded-2xl shadow-xl shadow-slate-900/10 border border-slate-200/80 p-4 space-y-3"
          >
            <div className="relative flex gap-1.5">
              <PlaceInput
                label={need === 'goods' ? 'Điểm lấy hàng' : 'Điểm đón'}
                icon="pickup"
                value={pickup}
                onChange={changePickup}
                placeholder={need === 'goods' ? 'Chọn điểm lấy hàng' : 'Chọn điểm đón'}
                dotColor="bg-sky-500"
                apiKey={settings.apiKey}
              />
              <SwapButton onClick={handleSwap} />
              <PlaceInput
                label={need === 'goods' ? 'Điểm giao hàng' : 'Điểm đến'}
                icon="dropoff"
                value={dropoff}
                onChange={changeDropoff}
                placeholder={need === 'goods' ? 'Chọn điểm giao hàng' : 'Chọn điểm đến'}
                dotColor="text-rose-500"
                apiKey={settings.apiKey}
              />
            </div>

            <StopsEditor
              stops={stops}
              stopKinds={stopKinds}
              max={4}
              apiKey={settings.apiKey}
              onAdd={addStop}
              onRemove={removeStop}
              onChange={changeStop}
              onKindChange={changeStopKind}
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
              <p className="text-[10px] font-bold text-slate-700 uppercase tracking-wide mb-1.5">
                Nhu cầu
              </p>
              <div className="grid grid-cols-4 gap-1.5">
                {NEED_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    onClick={() => setNeed(opt.value)}
                    className={`rounded-xl py-2 px-1 text-center transition-all border ${
                      need === opt.value
                        ? 'border-sky-500 bg-sky-50 shadow-sm'
                        : 'border-slate-300 bg-white hover:bg-slate-50'
                    }`}
                  >
                    <span className="block text-base leading-tight">{opt.icon}</span>
                    <span
                      className={`block text-[11px] font-semibold mt-0.5 ${
                        need === opt.value ? 'text-sky-700' : 'text-slate-800'
                      }`}
                    >
                      {opt.label}
                    </span>
                    <span
                      className={`block text-[9px] leading-tight mt-0.5 ${
                        opt.value === 'full'
                          ? 'font-bold text-[#00A859]'
                          : 'font-medium text-slate-400'
                      }`}
                    >
                      {opt.subLabel}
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
            <div className="rounded-2xl border-2 border-[#00A859] bg-gradient-to-br from-emerald-50 via-white to-white p-4 shadow-lg shadow-emerald-200/40">
              <div className="text-center">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                  {need === 'full' ? 'Giá ước tính trọn gói' : 'Giá ước tính theo tuyến'}
                </p>
                <p className="mt-1 text-2xl font-extrabold leading-tight text-[#00A859]">
                  {priceLabel()}
                </p>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2 text-center">
                <div className="rounded-xl bg-white/80 py-2 ring-1 ring-emerald-100">
                  <p className="text-[10px] font-medium text-slate-400">Quãng đường</p>
                  <p className="text-[13px] font-extrabold text-slate-800">{Math.round(distanceKm)} km</p>
                </div>
                <div className="rounded-xl bg-white/80 py-2 ring-1 ring-emerald-100">
                  <p className="text-[10px] font-medium text-slate-400">Thời gian dự kiến</p>
                  <p className="text-[13px] font-extrabold text-slate-800">~{formatDuration(durationMin)}</p>
                </div>
              </div>
              <p className="mt-3 text-center text-[11px] font-semibold leading-relaxed text-emerald-700">
                {need === 'full'
                  ? 'Giá ước tính đã bao gồm xăng/điện, cước thực tế tùy thuộc số lượng người đi, hành lý và điểm đón/trả cụ thể. Đặt xe ngay để điều phối báo giá chuẩn sau 5 phút.'
                  : need === 'goods'
                    ? 'Giá ước tính đã tính theo khoảng cách thực tế, loại hình gửi và loại xe. Đặt đơn ngay để điều phối xác nhận giá chuẩn sau 5 phút.'
                    : need === '1'
                      ? '200k/ghế áp dụng cho khách lẻ đi 1 mình; ưu đãi còn 150k – 180k/ghế khi có 2 khách gần nhau cùng điểm đón. Đặt xe ngay để điều phối xác nhận giá chuẩn sau 5 phút.'
                      : 'Từ 150.000đ/ghế với điểm gần trục chính, điểm xa tính theo lộ trình thực tế. Mẹo: Chọn “Bao xe” đi riêng ngay lập tức chỉ nhỉnh hơn một chút!'}
              </p>
              {need === 'full' && roundTrip && (
                <p className="mt-1 text-center text-[11px] font-bold text-amber-600">
                  Đã áp dụng ưu đãi giảm 20% chiều về trong ngày
                </p>
              )}
              {need === 'full' && (
                <p className="mt-2 rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-2 text-center text-[11px] font-bold leading-relaxed text-[#00A859]">
                  Xe đời mới sạch đẹp • Đi riêng 100% không ghép khách lạ • Đón trả tận cửa đúng giờ
                </p>
              )}
            </div>

            {need === 'full' && (
              <div className="rounded-2xl border border-amber-200 bg-white p-3 shadow-sm">
                <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400 mb-1.5">
                  Loại xe (bao riêng)
                </p>
                <div className="grid grid-cols-3 gap-1.5">
                  {CAR_TYPES.map((ct) => {
                    const seatNote =
                      ct === 'Xe 4 chỗ'
                        ? 'Tối đa 4 khách'
                        : ct === 'Xe 7 chỗ'
                        ? 'Tối đa 6 khách'
                        : 'Tối đa 8 khách';
                    return (
                      <button
                        key={ct}
                        onClick={() => setCarType(ct)}
                        className={`rounded-xl py-2 px-1 text-center transition-all border-2 ${
                          carType === ct
                            ? 'border-amber-500 bg-amber-50 text-amber-700 shadow-sm'
                            : 'border-transparent bg-slate-100 text-slate-600 hover:bg-slate-200'
                        }`}
                      >
                        <div className="text-[12px] font-semibold leading-tight">{ct}</div>
                        <div className="text-[10px] font-normal opacity-80 mt-0.5">{seatNote}</div>
                      </button>
                    );
                  })}
                </div>

                <label className="mt-3 flex items-center gap-2 rounded-xl bg-amber-50 px-3 py-2.5 text-[12px] font-semibold text-amber-700">
                  <input
                    type="checkbox"
                    checked={roundTrip}
                    onChange={(e) => setRoundTrip(e.target.checked)}
                    className="h-4 w-4 accent-amber-500"
                  />
                  Khứ hồi trong ngày (2 chiều)
                </label>
              </div>
            )}

            {need === 'goods' && (
              <div className="rounded-2xl border border-emerald-200 bg-white p-3.5 shadow-sm space-y-3">
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400 mb-1.5">
                    Hình thức gửi hàng
                  </p>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => setGoodsSpeed('same_day')}
                      className={`rounded-xl py-2 px-2 text-center transition-all border-2 ${
                        goodsSpeed === 'same_day'
                          ? 'border-emerald-500 bg-emerald-50 text-emerald-700 shadow-sm'
                          : 'border-transparent bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      <div className="text-[12px] font-bold leading-tight">Ship trong ngày</div>
                      <div className="text-[10px] font-normal opacity-80 mt-0.5">Ghép chuyến • Tiết kiệm</div>
                    </button>
                    <button
                      type="button"
                      onClick={() => setGoodsSpeed('express')}
                      className={`rounded-xl py-2 px-2 text-center transition-all border-2 ${
                        goodsSpeed === 'express'
                          ? 'border-amber-500 bg-amber-50 text-amber-700 shadow-sm'
                          : 'border-transparent bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      <div className="text-[12px] font-bold leading-tight">Gửi hỏa tốc</div>
                      <div className="text-[10px] font-normal opacity-80 mt-0.5">Đi thẳng • Giao ngay</div>
                    </button>
                  </div>
                </div>

                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400 mb-1.5">
                    Loại xe vận chuyển
                  </p>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => setGoodsVehicle('standard')}
                      className={`rounded-xl py-2 px-2 text-center transition-all border-2 ${
                        goodsVehicle === 'standard'
                          ? 'border-sky-500 bg-sky-50 text-sky-700 shadow-sm'
                          : 'border-transparent bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      <div className="text-[12px] font-bold leading-tight">Xe thường</div>
                      <div className="text-[10px] font-normal opacity-80 mt-0.5">Ô tô 4–7 chỗ • Hàng gọn</div>
                    </button>
                    <button
                      type="button"
                      onClick={() => setGoodsVehicle('pickup_truck')}
                      className={`rounded-xl py-2 px-2 text-center transition-all border-2 ${
                        goodsVehicle === 'pickup_truck'
                          ? 'border-sky-500 bg-sky-50 text-sky-700 shadow-sm'
                          : 'border-transparent bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      <div className="text-[12px] font-bold leading-tight">Xe bán tải / Tải nhỏ</div>
                      <div className="text-[10px] font-normal opacity-80 mt-0.5">Hàng to • Cồng kềnh</div>
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[10px] font-semibold uppercase tracking-wide text-slate-400 mb-1">
                      Giờ lấy hàng
                    </label>
                    <input
                      type="text"
                      value={goodsPickupTime}
                      onChange={(e) => setGoodsPickupTime(e.target.value)}
                      placeholder="VD: Lấy ngay / 14h00"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2 text-[12px] text-slate-800 placeholder:text-slate-400 outline-none focus:border-emerald-400 focus:bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold uppercase tracking-wide text-slate-400 mb-1">
                      Giờ nhận hàng
                    </label>
                    <input
                      type="text"
                      value={goodsDeliveryTime}
                      onChange={(e) => setGoodsDeliveryTime(e.target.value)}
                      placeholder="VD: Trong ngày / Trước 17h"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2 text-[12px] text-slate-800 placeholder:text-slate-400 outline-none focus:border-emerald-400 focus:bg-white"
                    />
                  </div>
                </div>

                <input
                  value={goodsNote}
                  onChange={(e) => setGoodsNote(e.target.value)}
                  placeholder="Ghi chú hàng hóa (VD: bọc vải 8kg, giấy tờ, tiền thu hộ COD...)"
                  className="w-full rounded-xl border border-emerald-200 bg-white px-3 py-2.5 text-[13px] text-slate-800 placeholder:text-slate-400 outline-none transition-colors focus:border-emerald-400"
                />
              </div>
            )}

            {filledStops.length > 0 && (
              <div className="flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2.5">
                <span>📍</span>
                <p className="text-[12px] font-medium text-amber-700">
                  Đã cộng phụ thu {formatVnd(quote.stopFee)} cho {filledStops.length} điểm dừng trung gian.
                </p>
              </div>
            )}

            {involvesNoiBai && need !== 'full' && (
              <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5">
                <span>✈️</span>
                <p className="text-[12px] font-medium text-rose-600">
                  Tuyến Sân bay Nội Bài: điều phối sẽ xác nhận giá chuẩn theo tuyến.
                </p>
              </div>
            )}

            {bookError && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-[12px] font-medium text-rose-600">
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
          routeReady={Boolean(pickup.trim() && dropoff.trim())}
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
            <h3 className="text-lg font-extrabold text-slate-800">
              {need === 'goods' ? 'Đặt gửi hàng thành công!' : 'Đặt xe thành công!'}
            </h3>
            <p className="text-[13px] text-emerald-700 font-medium leading-relaxed">
              Ghép Xanh sẽ gọi xác nhận sau 2 phút.
            </p>
            {tripCode && (
              <div className="space-y-1">
                <span className="inline-block rounded-full bg-emerald-100 border border-emerald-200 px-3.5 py-1 text-[12px] font-bold text-emerald-700">
                  Mã đơn: #{tripCode}
                </span>
                <p className="text-[11px] text-slate-500 leading-snug">
                  Bạn có thể xem lại đơn bất cứ lúc nào tại mục Chuyến của tôi
                </p>
              </div>
            )}
            <div className="relative text-left bg-white rounded-xl border border-slate-100 p-3 pr-[76px] text-[12px] text-slate-600 space-y-1 leading-snug">
              <button
                type="button"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(lastSummary);
                  } catch {
                    // clipboard unavailable — ignore, user can still select the text
                  }
                  setCopied(true);
                  setTimeout(() => setCopied(false), 2000);
                }}
                className="absolute top-2 right-2 flex items-center gap-1 rounded-lg bg-emerald-50 border border-emerald-200 px-2 py-1 text-[10px] font-bold text-emerald-700 hover:bg-emerald-100 active:scale-95 transition"
              >
                {copied ? (
                  'Đã chép ✓'
                ) : (
                  <>
                    <Copy className="w-3 h-3" /> Sao chép
                  </>
                )}
              </button>
              {lastSummary.split('\n').filter(Boolean).map((line, i) => {
                const colonIdx = line.indexOf(':');
                if (line.startsWith('•') && colonIdx > -1) {
                  return (
                    <p key={i}>
                      <span className="font-bold text-slate-700">{line.slice(0, colonIdx + 1)}</span>
                      {line.slice(colonIdx + 1)}
                    </p>
                  );
                }
                return (
                  <p key={i} className="font-bold text-slate-800">{line}</p>
                );
              })}
            </div>
            <a
              href={zaloConfirmUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => {
                e.preventDefault();
                void (async () => {
                  try {
                    await navigator.clipboard.writeText(lastSummary);
                  } catch {
                    // clipboard unavailable — still open Zalo
                  }
                  window.open(zaloConfirmUrl, '_blank', 'noopener,noreferrer');
                })();
              }}
              className="flex items-center justify-center gap-2 w-full h-12 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 text-slate-900 font-bold text-sm shadow-lg shadow-amber-400/40 active:scale-[0.98] transition"
            >
              <MessageCircle className="w-4.5 h-4.5" /> Nhắn tin ngay qua Zalo (0969.868.120)
            </a>
            <div className="grid grid-cols-2 gap-2">
              <a
                href={`tel:${ZALO_PHONE}`}
                className="flex items-center justify-center gap-1.5 h-11 rounded-xl border-2 border-[#00A859] text-[#00A859] bg-white font-bold text-sm hover:bg-emerald-50 active:scale-[0.98] transition"
              >
                <Phone className="w-4 h-4" /> Gọi gấp
              </a>
              <button
                onClick={() => setShowSuccess(false)}
                className="h-11 rounded-xl bg-slate-100 text-slate-600 font-bold text-sm hover:bg-slate-200 active:scale-[0.98] transition"
              >
                Đóng
              </button>
            </div>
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
