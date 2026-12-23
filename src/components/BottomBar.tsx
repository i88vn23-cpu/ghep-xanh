import { Route, Clock, Plane, Users, Car, Phone, Send, Loader2, CheckCircle2, Sparkles, StickyNote } from 'lucide-react';
import { formatVnd, formatDuration, formatDateTimeVi, type Quote, type Need } from '../lib/quote';

interface BottomBarProps {
  phone: string;
  onPhoneChange: (v: string) => void;
  quote: Quote | null;
  distanceKm: number | null;
  durationMin: number | null;
  pickup: string;
  dropoff: string;
  stops: string[];
  pickupDate: string;
  pickupTime: string;
  need: Need;
  carType: string;
  goodsNote: string;
  rideNote: string;
  onNoteChange: (v: string) => void;
  submitting: boolean;
  submitted: boolean;
  onBook: () => void;
  onZalo: () => void;
  ready: boolean;
}

export default function BottomBar({
  phone,
  onPhoneChange,
  quote,
  distanceKm,
  durationMin,
  pickup,
  dropoff,
  stops,
  pickupDate,
  pickupTime,
  need,
  carType,
  goodsNote,
  rideNote,
  onNoteChange,
  submitting,
  submitted,
  onBook,
  onZalo,
  ready,
}: BottomBarProps) {
  const whenLabel = formatDateTimeVi(pickupDate, pickupTime);

  return (
    <div className="px-3 mt-4 space-y-3">
      {quote && distanceKm !== null && durationMin !== null && (
        <div className="rounded-2xl border-2 border-sky-500 bg-gradient-to-br from-sky-50 via-white to-cyan-50 shadow-lg shadow-sky-200/50 p-4">
          <div className="flex items-center justify-center gap-1.5">
            <Sparkles className="w-4 h-4 text-amber-500" />
            <h3 className="text-[13px] font-extrabold tracking-wide text-sky-700">BÁO GIÁ TRỌN GÓI</h3>
          </div>
          <div className="mt-2 grid grid-cols-3 gap-2 text-center">
            <div className="rounded-xl bg-white/80 py-2 ring-1 ring-sky-100">
              <p className="text-[10px] font-medium text-slate-400">Quãng đường</p>
              <p className="text-[13px] font-extrabold text-slate-800">{Math.round(distanceKm)} km</p>
            </div>
            <div className="rounded-xl bg-white/80 py-2 ring-1 ring-sky-100">
              <p className="text-[10px] font-medium text-slate-400">Thời gian</p>
              <p className="text-[13px] font-extrabold text-slate-800">~{formatDuration(durationMin)}</p>
            </div>
            <div className="rounded-xl bg-white/80 py-2 ring-1 ring-sky-100">
              <p className="text-[10px] font-medium text-slate-400">
                {need === 'full' ? 'Giá / xe' : need === 'goods' ? 'Giá / kiện' : 'Giá / ghế'}
              </p>
              <p className="text-[13px] font-extrabold text-sky-600 leading-tight">
                {need === 'full'
                  ? formatVnd(quote.privatePrice)
                  : need === 'goods'
                    ? `${formatVnd(quote.goodsMin)}+`
                    : quote.sharedMin === quote.sharedMax
                      ? formatVnd(quote.sharedMin)
                      : `${formatVnd(quote.sharedMin)}-${formatVnd(quote.sharedMax)}`}
              </p>
            </div>
          </div>
          <p className="mt-2 text-center text-[11px] font-medium text-slate-500">
            Gói đang chọn: <span className="text-slate-700 font-bold">
              {need === 'full'
                ? `Bao xe riêng ${carType}`
                : need === 'goods'
                  ? 'Gửi hàng (Ship hỏa tốc 2h)'
                  : `Đi ghép ${need === '2' ? '2 ghế' : '1 ghế'}`}
            </span>
            {quote.stopFee > 0 && need !== 'full' && need !== 'goods' && (
              <span className="text-amber-600"> · Đã gồm phụ phí {formatVnd(quote.stopFee)}/điểm dừng</span>
            )}
          </p>
        </div>
      )}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-3 space-y-2.5">
        <div>
          <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wide mb-1">Ghi chú yêu cầu</p>
          <div className="flex items-start gap-2 bg-slate-100 rounded-xl px-3 py-2 border-2 border-transparent focus-within:border-sky-400 focus-within:bg-white transition-colors">
            <StickyNote className="w-4 h-4 text-slate-400 shrink-0 mt-2" />
            <textarea
              value={rideNote}
              onChange={(e) => onNoteChange(e.target.value)}
              placeholder="Ghi chú thêm cho tài xế (VD: Có trẻ nhỏ, nhiều hành lý, đón ngõ nhỏ...)"
              rows={2}
              className="w-full bg-transparent outline-none text-[13px] font-medium text-slate-800 placeholder:text-slate-400 placeholder:font-normal resize-none"
            />
          </div>
        </div>
        <div className="flex items-center gap-2 bg-slate-100 rounded-xl px-3 py-2 border-2 border-transparent focus-within:border-sky-400 focus-within:bg-white transition-colors">
          <Phone className="w-4 h-4 text-sky-600 shrink-0" />
          <input
            type="tel"
            inputMode="tel"
            value={phone}
            onChange={(e) => onPhoneChange(e.target.value.replace(/[^\d+ ]/g, ''))}
            placeholder="Số điện thoại của bạn"
            className="w-full bg-transparent outline-none text-sm font-medium text-slate-800 placeholder:text-slate-400 placeholder:font-normal"
          />
        </div>
        <div className="flex gap-2.5">
          <button
            onClick={onBook}
            disabled={!ready || submitting}
            className={`flex-1 h-12 rounded-xl font-bold text-sm text-white flex items-center justify-center gap-2 transition ${
              ready && !submitting
                ? 'bg-gradient-to-r from-sky-500 to-sky-600 shadow-lg shadow-sky-500/40 hover:from-sky-600 hover:to-sky-700 active:scale-[0.98]'
                : 'bg-slate-300 cursor-not-allowed'
            }`}
          >
            {submitting ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : submitted ? (
              <CheckCircle2 className="w-5 h-5" />
            ) : (
              <Car className="w-5 h-5" />
            )}
            {submitting ? 'Đang gửi...' : submitted ? 'Đã gửi!' : 'Đặt Xe Ngay'}
          </button>
          <button
            onClick={onZalo}
            disabled={!ready}
            className={`flex-1 h-12 rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition ${
              ready
                ? 'bg-gradient-to-r from-amber-400 to-amber-500 text-slate-900 shadow-lg shadow-amber-400/40 hover:from-amber-500 hover:to-amber-600 active:scale-[0.98]'
                : 'bg-slate-200 text-slate-400 pointer-events-none'
            }`}
          >
            <Send className="w-4.5 h-4.5" />
            Gửi Qua Zalo
          </button>
        </div>
        {!ready && (
          <p className="text-[11px] text-slate-400 text-center">
            <Route className="w-3 h-3 inline mr-1 -mt-0.5" />
            Nhập đủ Điểm đón, Điểm đến và Số điện thoại (10 số) để đặt xe
          </p>
        )}
      </div>
    </div>
  );
}

export function QuoteBadge({ quote, distanceKm, durationMin, need, carType }: { quote: Quote; distanceKm: number; durationMin: number; need: Need; carType: string }) {
  const packageLabel =
    need === 'full'
      ? `Bao xe ${carType.replace('Xe ', '').replace(' chỗ', '')} chỗ`
      : need === 'goods'
        ? 'Gửi hàng'
        : `Đi ghép ${need === '2' ? '2 ghế' : '1 ghế'}`;
  return (
    <div className="flex items-center gap-3 text-[11px] text-slate-500">
      <span className="inline-flex items-center gap-1">
        <Route className="w-3.5 h-3.5 text-sky-500" />~{Math.round(distanceKm)} km
      </span>
      <span className="inline-flex items-center gap-1">
        <Clock className="w-3.5 h-3.5 text-sky-500" />~{formatDuration(durationMin)}
      </span>
      {need !== 'goods' && quote.sharedMin === quote.sharedMax ? (
        <span className="inline-flex items-center gap-1">
          <Plane className="w-3.5 h-3.5 text-rose-500" />Sân bay
        </span>
      ) : (
        <span className="inline-flex items-center gap-1 font-semibold text-slate-600">
          <Users className="w-3.5 h-3.5 text-amber-500" />{packageLabel}
        </span>
      )}
    </div>
  );
}
