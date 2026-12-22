import { History, RotateCcw, MapPin, Trash2 } from 'lucide-react';
import { seatsFromNeed, formatVnd, formatDuration, formatDateTimeVi } from '../lib/quote';
import type { TripRecord } from '../lib/local';
import type { Need } from '../lib/quote';

interface MyTripsProps {
  trips: TripRecord[];
  onRebook: (trip: TripRecord) => void;
  onClear: () => void;
  onGoBook: () => void;
}

export default function MyTrips({ trips, onRebook, onClear, onGoBook }: MyTripsProps) {
  if (trips.length === 0) {
    return (
      <div className="px-4 pt-10 text-center">
        <div className="w-16 h-16 rounded-full bg-sky-100 flex items-center justify-center mx-auto mb-4">
          <History className="w-8 h-8 text-sky-500" />
        </div>
        <h2 className="font-bold text-slate-700 mb-1">Chưa có chuyến nào</h2>
        <p className="text-[13px] text-slate-400 mb-6">
          Các chuyến bạn đặt trên máy này sẽ hiện tại đây,<br />kèm nút đặt lại chỉ với 1 chạm.
        </p>
        <button
          onClick={onGoBook}
          className="px-6 py-3 rounded-xl font-bold text-sm text-white bg-gradient-to-r from-sky-500 to-sky-600 shadow-lg shadow-sky-500/30 active:scale-[0.98] transition"
        >
          Đặt xe ngay
        </button>
      </div>
    );
  }

  return (
    <div className="px-3 pt-4 pb-44 space-y-3">
      <div className="flex items-center justify-between px-1">
        <h2 className="flex items-center gap-1.5 text-[13px] font-bold text-slate-700">
          <History className="w-4 h-4 text-sky-500" /> Chuyến của tôi ({trips.length})
        </h2>
        <button
          onClick={onClear}
          className="flex items-center gap-1 text-[11px] font-semibold text-slate-400 hover:text-rose-500 transition"
        >
          <Trash2 className="w-3.5 h-3.5" /> Xóa tất cả
        </button>
      </div>

      {trips.map((trip) => (
        <div key={trip.id} className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4">
          <div className="flex items-start gap-3">
            <div className="flex flex-col items-center pt-1 shrink-0">
              <span className="w-2.5 h-2.5 rounded-full bg-sky-500" />
              <span className="w-0.5 h-6 bg-slate-200 my-0.5" />
              {trip.stops.length > 0 && (
                <>
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
                  <span className="w-0.5 h-6 bg-slate-200 my-0.5" />
                </>
              )}
              <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-[13px] font-semibold text-slate-800 truncate">{trip.pickup}</p>
              {trip.stops.map((s, i) => (
                <p key={i} className="text-[12px] text-amber-600 truncate mt-0.5 flex items-center gap-1">
                  <MapPin className="w-3 h-3" /> Dừng {i + 1}: {s}
                </p>
              ))}
              <p className="text-[13px] font-semibold text-slate-800 truncate mt-0.5">{trip.dropoff}</p>
            </div>
            <div className="text-right shrink-0">
              <p className="text-[10px] text-slate-400">
                {formatDateTimeVi(trip.pickupDate, trip.pickupTime) ||
                  new Date(trip.createdAt).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' })}
              </p>
              <p className="text-[11px] text-slate-500 font-medium mt-0.5">{seatsFromNeed(trip.need)}</p>
              <p className="text-[12px] font-extrabold text-sky-600 mt-0.5">{trip.priceLabel}</p>
            </div>
          </div>
          <div className="flex items-center justify-between mt-3 pt-3 border-t border-slate-50">
            <p className="text-[11px] text-slate-400">
              ~{Math.round(trip.distanceKm)} km · ~{formatDuration(Math.round((trip.distanceKm / 35) * 60 / 5) * 5)}
            </p>
            <button
              onClick={() => onRebook(trip)}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-sky-50 text-sky-600 text-[12px] font-bold hover:bg-sky-100 active:scale-95 transition"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Đặt lại chuyến này
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}

export { formatVnd };
