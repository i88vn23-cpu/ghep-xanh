import { useEffect, useRef } from 'react';
import { X, KeyRound, ExternalLink, CheckCircle2 } from 'lucide-react';
import type { Settings } from '../lib/quote';

interface SettingsModalProps {
  open: boolean;
  settings: Settings;
  onSave: (s: Settings) => void;
  onClose: () => void;
}

export default function SettingsModal({ open, settings, onSave, onClose }: SettingsModalProps) {
  const apiKeyRef = useRef<HTMLInputElement>(null);
  const mapKeyRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    if (open) document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [open, onClose]);

  if (!open) return null;

  const submit = () => {
    onSave({
      apiKey: apiKeyRef.current?.value.trim() || '',
      mapKey: mapKeyRef.current?.value.trim() || '',
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
      <div className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white flex items-center justify-between px-5 pt-5 pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-full bg-sky-100 flex items-center justify-center">
              <KeyRound className="w-4.5 h-4.5 text-sky-600" />
            </div>
            <div>
              <h2 className="font-bold text-slate-800 text-[15px] leading-tight">Cài đặt Goong API</h2>
              <p className="text-[11px] text-slate-400">Dán API Key để kích hoạt bản đồ & gợi ý địa chỉ thật</p>
            </div>
          </div>
          <button onClick={onClose} className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 hover:bg-slate-200">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-5 py-4 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5">
              Goong API Key <span className="text-slate-400 font-normal">(Autocomplete & Direction)</span>
            </label>
            <input
              ref={apiKeyRef}
              defaultValue={settings.apiKey}
              type="text"
              placeholder="Dán Goong API Key vào đây..."
              className="w-full bg-slate-100 rounded-xl px-3.5 py-3 text-sm outline-none focus:ring-2 focus:ring-sky-400 border-2 border-transparent focus:border-sky-300 focus:bg-white"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5">
              Goong Map Key <span className="text-slate-400 font-normal">(Map Tile / JS SDK)</span>
            </label>
            <input
              ref={mapKeyRef}
              defaultValue={settings.mapKey}
              type="text"
              placeholder="Dán Goong Map Key vào đây..."
              className="w-full bg-slate-100 rounded-xl px-3.5 py-3 text-sm outline-none focus:ring-2 focus:ring-sky-400 border-2 border-transparent focus:border-sky-300 focus:bg-white"
            />
          </div>

          <div className="bg-sky-50 rounded-xl p-3.5 flex gap-2.5">
            <CheckCircle2 className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" />
            <p className="text-[12px] text-slate-600 leading-relaxed">
              Khi chưa có Key, ứng dụng dùng bản đồ minh họa và gợi ý địa danh mẫu. Sau khi dán Key,
              hệ thống tự động kết nối Goong Autocomplete và hiển thị lộ trình thực.
              Lấy Key tại{' '}
              <a
                href="https://account.goong.io"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-0.5 font-semibold text-sky-600 hover:underline"
              >
                account.goong.io <ExternalLink className="w-3 h-3" />
              </a>
            </p>
          </div>
        </div>

        <div className="sticky bottom-0 bg-white px-5 pb-5 pt-3 border-t border-slate-100 flex gap-3">
          <button
            onClick={onClose}
            className="flex-1 py-3 rounded-xl font-semibold text-sm text-slate-600 bg-slate-100 hover:bg-slate-200"
          >
            Đóng
          </button>
          <button
            onClick={submit}
            className="flex-1 py-3 rounded-xl font-bold text-sm text-white bg-gradient-to-r from-sky-500 to-sky-600 shadow-lg shadow-sky-500/30 hover:from-sky-600 hover:to-sky-700 active:scale-[0.98] transition"
          >
            Lưu Key
          </button>
        </div>
      </div>
    </div>
  );
}
