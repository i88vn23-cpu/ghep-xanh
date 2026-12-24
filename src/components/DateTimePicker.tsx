import { CalendarDays, Clock, ChevronDown, Pencil } from 'lucide-react';
import { todayLocalStr, tomorrowLocalStr, pad2 } from '../lib/quote';

interface DateTimePickerProps {
  date: string; // yyyy-mm-dd
  time: string; // HH:mm
  onDateChange: (v: string) => void;
  onTimeChange: (v: string) => void;
}

const CUSTOM_VALUE = '__custom__';
const TIME_SLOTS: string[] = Array.from({ length: 48 }, (_, i) => `${pad2(Math.floor(i / 2))}:${pad2((i % 2) * 30)}`);

function dayAfterTomorrowLocalStr(): string {
  const d = new Date();
  d.setDate(d.getDate() + 2);
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

export default function DateTimePicker({ date, time, onDateChange, onTimeChange }: DateTimePickerProps) {
  const isCustom = Boolean(time) && !TIME_SLOTS.includes(time);

  const selectValue = time === '' ? '' : isCustom ? CUSTOM_VALUE : time;

  const handleSelect = (v: string) => {
    if (v === CUSTOM_VALUE) {
      onTimeChange(isCustom ? time : '10:10');
      return;
    }
    onTimeChange(v);
  };

  return (
    <div className="space-y-2">
      <div className="flex gap-2">
        {/* date picker */}
        <div className="flex-1 min-w-0 bg-slate-50/70 rounded-xl px-3 py-1.5 border border-slate-300 focus-within:border-[#00A859] focus-within:ring-2 focus-within:ring-[#00A859]/20 focus-within:bg-white transition-colors">
          <p className="text-[10px] font-bold text-slate-700 uppercase tracking-wide leading-none mb-0.5 flex items-center gap-1">
            <CalendarDays className="w-3 h-3" /> Ngày đón
          </p>
          <input
            type="date"
            value={date}
            onChange={(e) => onDateChange(e.target.value)}
            className="w-full bg-transparent outline-none text-[13px] font-medium text-slate-800"
          />
        </div>

        {/* time picker (24h, 30-min quick slots + custom) */}
        <div className="flex-1 min-w-0 relative bg-slate-50/70 rounded-xl px-3 py-1.5 border border-slate-300 focus-within:border-[#00A859] focus-within:ring-2 focus-within:ring-[#00A859]/20 focus-within:bg-white transition-colors">
          <p className="text-[10px] font-bold text-slate-700 uppercase tracking-wide leading-none mb-0.5 flex items-center gap-1">
            <Clock className="w-3 h-3" /> Giờ đón (24h)
          </p>
          <select
            value={selectValue}
            onChange={(e) => handleSelect(e.target.value)}
            className={`w-full appearance-none bg-transparent outline-none text-[13px] font-medium pr-5 ${
              time ? 'text-slate-800' : 'text-slate-600 font-medium'
            }`}
          >
            <option value="">Chọn giờ...</option>
            {TIME_SLOTS.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
            <option value={CUSTOM_VALUE}>✏️ Tự nhập giờ cụ thể...</option>
          </select>
          <ChevronDown className="w-4 h-4 text-slate-400 absolute right-2.5 bottom-1.5 pointer-events-none" />
        </div>
      </div>

      {/* custom minute-precise picker */}
      {isCustom && (
        <div className="flex items-center gap-2 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
          <Pencil className="w-3.5 h-3.5 text-amber-600 shrink-0" />
          <select
            value={time.slice(0, 2)}
            onChange={(e) => onTimeChange(`${e.target.value}:${time.slice(3, 5)}`)}
            className="flex-1 min-w-0 appearance-none bg-white border border-amber-200 rounded-lg px-2 py-1.5 text-[13px] font-bold text-slate-800 outline-none focus:border-amber-400"
            aria-label="Chọn giờ"
          >
            {Array.from({ length: 24 }, (_, h) => (
              <option key={h} value={pad2(h)}>
                {pad2(h)} giờ
              </option>
            ))}
          </select>
          <span className="text-slate-400 font-bold">:</span>
          <select
            value={time.slice(3, 5)}
            onChange={(e) => onTimeChange(`${time.slice(0, 2)}:${e.target.value}`)}
            className="flex-1 min-w-0 appearance-none bg-white border border-amber-200 rounded-lg px-2 py-1.5 text-[13px] font-bold text-slate-800 outline-none focus:border-amber-400"
            aria-label="Chọn phút"
          >
            {Array.from({ length: 60 }, (_, m) => (
              <option key={m} value={pad2(m)}>
                {pad2(m)} phút
              </option>
            ))}
          </select>
          <span className="shrink-0 text-[13px] font-extrabold text-amber-700">{time}</span>
        </div>
      )}

      {/* quick date buttons */}
      <div>
        <p className="mb-1 text-[11px] font-bold text-slate-700">Chọn nhanh ngày đi:</p>
        <div className="flex gap-1.5">
        <button
          onClick={() => onDateChange(todayLocalStr())}
          className={`px-3 py-1 rounded-full text-[11px] font-semibold border transition active:scale-95 ${
            date === todayLocalStr()
              ? 'bg-sky-500 border-sky-500 text-white'
              : 'bg-white border-slate-300 text-slate-800 hover:border-sky-400 hover:text-sky-600'
          }`}
        >
          Hôm nay
        </button>
        <button
          onClick={() => onDateChange(tomorrowLocalStr())}
          className={`px-3 py-1 rounded-full text-[11px] font-semibold border transition active:scale-95 ${
            date === tomorrowLocalStr()
              ? 'bg-sky-500 border-sky-500 text-white'
              : 'bg-white border-slate-300 text-slate-800 hover:border-sky-400 hover:text-sky-600'
          }`}
        >
          Ngày mai
        </button>
        <button
          onClick={() => onDateChange(dayAfterTomorrowLocalStr())}
          className={`px-3 py-1 rounded-full text-[11px] font-semibold border transition active:scale-95 ${
            date === dayAfterTomorrowLocalStr()
              ? 'bg-sky-500 border-sky-500 text-white'
              : 'bg-white border-slate-300 text-slate-800 hover:border-sky-400 hover:text-sky-600'
          }`}
        >
          Ngày kia
        </button>
        {date && (
          <span className="ml-auto self-center text-[11px] font-semibold text-sky-600">
            {formatDateVi(date)}
            {time ? ` · ${time}` : ''}
          </span>
        )}
        </div>
      </div>
    </div>
  );
}

function formatDateVi(dateStr: string): string {
  const [y, m, d] = dateStr.split('-');
  if (!y || !m || !d) return '';
  return `${d}/${m}/${y}`;
}
