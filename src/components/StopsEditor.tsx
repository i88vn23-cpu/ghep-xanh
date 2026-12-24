import { Plus } from 'lucide-react';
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
    <div className="space-y-2">
      {stops.map((stop, i) => {
        const kind = stopKinds[i] === 'pickup' ? 'pickup' : 'dropoff';
        return (
          <div key={i} className="flex items-center gap-2">
            <div className="flex-1 min-w-0 flex items-center gap-2">
              <div className="shrink-0 flex flex-col rounded-lg overflow-hidden border border-slate-300 bg-white text-[10px] font-bold leading-none">
                <button
                  type="button"
                  onClick={() => onKindChange(i, 'pickup')}
                  className={`px-1.5 py-1 transition ${
                    kind === 'pickup' ? 'bg-[#00A859] text-white' : 'bg-white text-slate-500 hover:bg-slate-50'
                  }`}
                  aria-label="Điểm đón"
                >
                  Đón
                </button>
                <button
                  type="button"
                  onClick={() => onKindChange(i, 'dropoff')}
                  className={`px-1.5 py-1 border-t border-slate-200 transition ${
                    kind === 'dropoff' ? 'bg-orange-500 text-white' : 'bg-white text-slate-500 hover:bg-slate-50'
                  }`}
                  aria-label="Điểm trả"
                >
                  Trả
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
