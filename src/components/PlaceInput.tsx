import { useEffect, useRef, useState } from 'react';
import { MapPin, ArrowUpDown, X, Loader2 } from 'lucide-react';

export interface Suggestion {
  description: string;
  mainText: string;
  secondaryText: string;
  placeId: string;
}

interface PlaceInputProps {
  label: string;
  value: string;
  onChange: (v: string, placeId?: string) => void;
  placeholder: string;
  dotColor: string;
  apiKey: string;
  icon: 'pickup' | 'dropoff';
}

export default function PlaceInput({
  label,
  value,
  onChange,
  placeholder,
  dotColor,
  apiKey,
  icon,
}: PlaceInputProps) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [localSuggestions, setLocalSuggestions] = useState<Suggestion[]>([]);
  const [dropdownStyle, setDropdownStyle] = useState<React.CSSProperties>({});
  const boxRef = useRef<HTMLDivElement>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout>>();

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  useEffect(() => {
    if (!open) return;

    const updateDropdownPosition = () => {
      const inputRect = boxRef.current?.getBoundingClientRect();
      const routeCard = boxRef.current?.closest('[data-route-card]') as HTMLElement | null;
      if (!inputRect) return;
      const cardRect = routeCard?.getBoundingClientRect();
      setDropdownStyle({
        top: inputRect.bottom + 6,
        left: cardRect?.left ?? inputRect.left,
        width: cardRect?.width ?? inputRect.width,
      });
    };

    updateDropdownPosition();
    window.addEventListener('resize', updateDropdownPosition);
    window.addEventListener('scroll', updateDropdownPosition, true);
    return () => {
      window.removeEventListener('resize', updateDropdownPosition);
      window.removeEventListener('scroll', updateDropdownPosition, true);
    };
  }, [open, suggestions.length, localSuggestions.length]);

  const fetchGoong = (text: string) => {
    if (!text.trim()) {
      setSuggestions([]);
      return;
    }
    setLoading(true);
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(async () => {
      try {
        const url = `https://rsapi.goong.io/Place/AutoComplete?api_key=${encodeURIComponent(
          apiKey
        )}&input=${encodeURIComponent(text)}`;
        const res = await fetch(url);
        const data = await res.json();
        const predictions = Array.isArray(data?.predictions) ? data.predictions : [];
        setSuggestions(
          predictions.slice(0, 6).map(
            (p: {
              description?: string;
              structured_formatting?: { main_text?: string; secondary_text?: string };
            }): Suggestion => {
              const description = p.description || '';
              const parts = description.split(',');
              return {
                description,
                mainText: p.structured_formatting?.main_text || parts[0]?.trim() || description,
                secondaryText:
                  p.structured_formatting?.secondary_text || parts.slice(1).join(',').trim() || 'Địa chỉ theo Goong Maps',
                placeId: (p as { place_id?: string }).place_id || '',
              };
            }
          )
        );
      } catch {
        setSuggestions([]);
      } finally {
        setLoading(false);
      }
    }, 350);
  };

  const handleChange = (v: string) => {
    onChange(v);
    setOpen(true);
    if (apiKey.trim()) {
      fetchGoong(v);
    } else {
      const text = v.trim().toLowerCase();
      if (text) {
        import('./samplePlaces').then(({ SAMPLE_PLACES }) => {
          setLocalSuggestions(
            SAMPLE_PLACES.filter((place) => place.toLowerCase().includes(text))
              .slice(0, 6)
              .map((place) => ({
                description: place,
                mainText: place,
                secondaryText: 'Địa danh mẫu khu vực Vĩnh Phúc – Hà Nội',
                placeId: '',
              }))
          );
        });
      } else {
        setLocalSuggestions([]);
      }
    }
  };

  const pick = (suggestion: Suggestion) => {
    onChange(suggestion.description, suggestion.placeId || undefined);
    setOpen(false);
    setSuggestions([]);
    setLocalSuggestions([]);
  };

  const visibleSuggestions = apiKey.trim() ? suggestions : localSuggestions;
  const shouldShow = open && (loading || visibleSuggestions.length > 0);

  return (
    <div ref={boxRef} className="relative flex-1 min-w-0">
      <div
        className={`flex items-center gap-2.5 bg-slate-100 rounded-xl px-3 py-2 border-2 transition-colors ${
          open ? 'border-sky-400 bg-white' : 'border-transparent'
        }`}
        onClick={() => setOpen(true)}
      >
        {icon === 'pickup' ? (
          <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${dotColor}`} />
        ) : (
          <MapPin className={`w-4 h-4 shrink-0 ${dotColor}`} />
        )}
        <div className="min-w-0 flex-1">
          <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wide leading-none mb-0.5">
            {label}
          </p>
          <input
            value={value}
            onChange={(e) => handleChange(e.target.value)}
            onFocus={() => setOpen(true)}
            placeholder={placeholder}
            className="w-full bg-transparent outline-none text-sm font-medium text-slate-800 placeholder:text-slate-400 placeholder:font-normal"
          />
        </div>
        {value && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              pick({ description: '', mainText: '', secondaryText: '', placeId: '' });
            }}
            className="shrink-0 text-slate-400 hover:text-slate-600"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {shouldShow && (
        <div
          className="fixed z-[60] bg-white rounded-xl shadow-2xl border border-slate-200 overflow-hidden"
          style={dropdownStyle}
        >
          {loading && (
            <div className="flex items-center gap-2 px-3 py-2.5 text-xs text-slate-400">
              <Loader2 className="w-3.5 h-3.5 animate-spin" /> Đang tìm địa chỉ...
            </div>
          )}
          {visibleSuggestions.map((suggestion) => (
            <button
              key={suggestion.description}
              onPointerDown={(e) => {
                e.preventDefault();
                pick(suggestion);
              }}
              className="w-full flex items-start gap-2.5 px-3.5 py-3 text-left border-b border-slate-100 last:border-b-0 hover:bg-sky-50 active:bg-sky-100"
            >
              <MapPin className="w-4 h-4 text-sky-500 shrink-0 mt-0.5" />
              <span className="min-w-0 whitespace-normal break-words">
                <span className="block text-[13px] font-bold leading-snug text-slate-800">
                  {suggestion.mainText}
                </span>
                <span className="block mt-0.5 text-[11px] font-normal leading-relaxed text-slate-500 whitespace-normal break-words">
                  {suggestion.secondaryText}
                </span>
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export function SwapButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="shrink-0 self-center w-9 h-9 rounded-full bg-white border border-slate-200 shadow-sm flex items-center justify-center text-sky-600 hover:bg-sky-50 active:scale-95 transition-transform"
      aria-label="Đảo chiều đón/trả"
    >
      <ArrowUpDown className="w-4 h-4" />
    </button>
  );
}
