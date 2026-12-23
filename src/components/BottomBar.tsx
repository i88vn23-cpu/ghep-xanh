import { Route, Clock, Plane, Users, Car, Phone, Send, Loader2, CheckCircle2, StickyNote } from 'lucide-react';
import { formatDuration, type Quote, type Need } from '../lib/quote';

interface BottomBarProps {
  phone: string;
  onPhoneChange: (v: string) => void;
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
  rideNote,
  onNoteChange,
  submitting,
  submitted,
  onBook,
  onZalo,
  ready,
}: BottomBarProps) {
  return (
    <div className="px-3 mt-4">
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
