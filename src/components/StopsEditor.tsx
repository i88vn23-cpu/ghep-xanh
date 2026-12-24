import { Plus, Trash2 } from 'lucide-react';
import PlaceInput from './PlaceInput';
import type { StopKind } from '../lib/quote';

interface StopsEditorProps {
  stops: string[];
  stopKinds: StopKind[];
  max: number;
  apiKey: string;
  onAdd: () => void;
  onRemove: (index: number) => void;
  onChange: (index: number, value: string, placeId?: string) => void;
  onKindChange: (index: number, kind: StopKind) => void;
}

export default function StopsEditor({ stops, stopKinds, max, apiKey, onAdd, onRemove, onChange, onKindChange }: StopsEditorProps) {
  const canAdd = stops.length < max - 2;
  if (stops.length === 0 && !canAdd) return null;

  return (
    <div className="space-y-2.5">
      {stops.map((stop, i) => {
        const kind = stopKinds[i] === 'pickup' ? 'pickup' : 'dropoff';
        return (
          <div key={i} className="rounded-xl border border-slate-200 bg-slate-50/60 p-2 space-y-1.5">
            <div className="flex items-center gap-2">
              <div className="flex-1 grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => onKindChange(i, 'pickup')}
                  className={`h-9 rounded-lg text-xs font-bold touch-manipulation transition ${
                    kind === 'pickup' ? 'bg-[#00A859] text-white shadow-sm' : 'bg-white border border-slate-300 text-slate-600'
                  }`}
                >
                  + Điểm đón thêm
                </button>
                <button
                  type="button"
                  onClick={() => onKindChange(i, 'dropoff')}
                  className={`h-9 rounded-lg text-xs font-bold touch-manipulation transition ${
                    kind === 'dropoff' ? 'bg-orange-500 text-white shadow-sm' : 'bg-white border border-slate-300 text-slate-600'
                  }`}
                >
                  + Điểm trả thêm
                </button>
              </div>
              <button
                onClick={() => onRemove(i)}
                className="shrink-0 w-8 h-8 rounded-full bg-slate-200/80 flex items-center justify-center text-slate-500 hover:bg-rose-100 hover:text-rose-600 active:scale-95 transition"
                aria-label={`Xóa điểm dừng ${i + 1}`}
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
            <PlaceInput
              label={kind === 'pickup' ? `Điểm đón thêm ${i + 1}` : `Điểm trả thêm ${i + 1}`}
              icon="dropoff"
              value={stop}
              onChange={(v, placeId) => onChange(i, v, placeId)}
              placeholder={kind === 'pickup' ? 'Nhập địa chỉ điểm đón thêm...' : 'Nhập địa chỉ điểm trả thêm...'}
              dotColor="text-amber-500"
              apiKey={apiKey}
            />
          </div>
        );
      })}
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
