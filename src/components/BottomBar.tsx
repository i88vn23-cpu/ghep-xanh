import { Route, Clock, Plane, Users, Car, Package, Phone, Send, Loader2, CheckCircle2, StickyNote } from 'lucide-react';
import { useState } from 'react';
import { formatDuration, type Quote, type Need } from '../lib/quote';

interface BottomBarProps {
  need?: Need;
  phone: string;
  onPhoneChange: (v: string) => void;
  rideNote: string;
  onNoteChange: (v: string) => void;
  submitting: boolean;
  submitted: boolean;
  onBook: () => void;
  onZalo: () => void;
  ready: boolean;
  routeReady: boolean;
}

export default function BottomBar({
  need = 'full',
  phone,
  onPhoneChange,
  rideNote,
  onNoteChange,
  submitting,
  submitted,
  onBook,
  onZalo,
  ready,
  routeReady,
}: BottomBarProps) {
  const [notice, setNotice] = useState('');
  const isGoods = need === 'goods';

  const requireRoute = () => {
    if (routeReady) return true;
    setNotice(
      isGoods
        ? 'Vui lòng chọn Điểm lấy hàng và Điểm giao hàng trước khi đặt đơn'
        : 'Vui lòng chọn Điểm đón và Điểm đến trước khi đặt xe'
    );
    document
      .querySelector('[data-route-card]')
      ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    return false;
  };

  return (
    <div className="px-3 mt-4">
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-md p-3 space-y-2.5">
        <div>
          <p className="text-[10px] font-bold text-slate-700 uppercase tracking-wide mb-1">
            {isGoods ? 'Ghi chú hàng hóa' : 'Ghi chú yêu cầu'}
          </p>
          <div className="flex items-start gap-2 bg-white rounded-xl px-3 py-2 border border-slate-300 focus-within:border-[#00A859] focus-within:ring-2 focus-within:ring-[#00A859]/20 transition-colors">
            <StickyNote className="w-4 h-4 text-slate-500 shrink-0 mt-2" />
            <textarea
              value={rideNote}
              onChange={(e) => onNoteChange(e.target.value)}
              placeholder={
                isGoods
                  ? 'Ghi chú hàng hóa (VD: bọc vải 8kg, giấy tờ, tiền thu hộ COD, đón ngõ nhỏ...)'
                  : 'Ghi chú thêm cho tài xế (VD: Có trẻ nhỏ, nhiều hành lý, đón ngõ nhỏ...)'
              }
              rows={2}
              className="w-full bg-transparent outline-none text-[13px] font-medium text-slate-800 placeholder:text-slate-600 placeholder:font-medium resize-none"
            />
          </div>
        </div>
        <div className="flex items-center gap-2 bg-white rounded-xl px-3 py-2 border border-slate-300 focus-within:border-[#00A859] focus-within:ring-2 focus-within:ring-[#00A859]/20 transition-colors">
          <Phone className="w-4 h-4 text-sky-600 shrink-0" />
          <input
            type="tel"
            inputMode="tel"
            value={phone}
            onChange={(e) => onPhoneChange(e.target.value.replace(/[^\d+ ]/g, ''))}
            placeholder="Số điện thoại của bạn"
            className="w-full bg-transparent outline-none text-sm font-medium text-slate-800 placeholder:text-slate-600 placeholder:font-medium"
          />
        </div>
        {notice && (
          <p className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-[12px] font-semibold text-amber-700">
            {notice}
          </p>
        )}
        <div className="flex gap-2.5">
          <button
            onClick={() => {
              if (!requireRoute()) return;
              setNotice('');
              onBook();
            }}
            disabled={submitting}
            className="flex-1 h-12 rounded-xl font-bold text-sm text-white bg-[#00A859] hover:bg-[#008f4c] shadow-lg shadow-emerald-500/40 flex items-center justify-center gap-2 transition active:scale-[0.98] disabled:opacity-70"
          >
            {submitting ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : submitted ? (
              <CheckCircle2 className="w-5 h-5" />
            ) : isGoods ? (
              <Package className="w-5 h-5" />
            ) : (
              <Car className="w-5 h-5" />
            )}
            {submitting
              ? 'Đang gửi...'
              : submitted
                ? 'Đã gửi!'
                : isGoods
                  ? 'Đặt Gửi Hàng Ngay'
                  : 'Đặt Xe Ngay'}
          </button>
          <button
            onClick={() => {
              if (!requireRoute()) return;
              setNotice('');
              onZalo();
            }}
            className="flex-1 h-12 rounded-xl font-bold text-sm text-white bg-[#0068FF] hover:bg-[#0056d6] shadow-lg shadow-blue-500/40 flex items-center justify-center gap-2 transition active:scale-[0.98]"
          >
            <Send className="w-4.5 h-4.5" />
            Gửi Qua Zalo
          </button>
        </div>
        {!ready && (
          <p className="text-[11px] font-medium text-slate-600 text-center">
            <Route className="w-3 h-3 inline mr-1 -mt-0.5" />
            {isGoods
              ? 'Nhập đủ Điểm lấy hàng, Điểm giao hàng và Số điện thoại (10 số) để đặt đơn'
              : 'Nhập đủ Điểm đón, Điểm đến và Số điện thoại (10 số) để đặt xe'}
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
