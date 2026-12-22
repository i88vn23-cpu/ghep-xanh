import { Plus } from 'lucide-react';
import PlaceInput from './PlaceInput';

interface StopsEditorProps {
  stops: string[];
  max: number;
  apiKey: string;
  onAdd: () => void;
  onRemove: (index: number) => void;
  onChange: (index: number, value: string, placeId?: string) => void;
}

export default function StopsEditor({ stops, max, apiKey, onAdd, onRemove, onChange }: StopsEditorProps) {
  const canAdd = stops.length < max - 2;
  if (stops.length === 0 && !canAdd) return null;

  return (
    <div className="space-y-2">
      {stops.map((stop, i) => (
        <div key={i} className="flex items-center gap-2">
          <div className="flex-1 flex items-center gap-2">
            <span className="w-6 h-6 shrink-0 rounded-full bg-amber-100 text-amber-600 text-[11px] font-bold flex items-center justify-center">
              {i + 1}
            </span>
            <PlaceInput
              label={`Điểm dừng ${i + 1}`}
              icon="dropoff"
              value={stop}
              onChange={(v, placeId) => onChange(i, v, placeId)}
              placeholder="Thêm điểm dừng (đón/trả thêm)"
              dotColor="text-amber-500"
              apiKey={apiKey}
            />
          </div>
          <button
            onClick={() => onRemove(i)}
            className="shrink-0 w-9 h-9 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 hover:bg-rose-100 hover:text-rose-600 active:scale-95 transition"
            aria-label={`Xóa điểm dừng ${i + 1}`}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="w-4 h-4">
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>
        </div>
      ))}
      {canAdd && (
        <button
          onClick={onAdd}
          className="w-full flex items-center justify-center gap-1.5 py-2 rounded-xl border-2 border-dashed border-slate-200 text-[12px] font-semibold text-sky-600 hover:border-sky-300 hover:bg-sky-50 active:scale-[0.99] transition"
        >
          <Plus className="w-4 h-4" />
          Thêm điểm dừng (đón/trả thêm)
        </button>
      )}
    </div>
  );
}
