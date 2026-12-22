import { useEffect, useState } from 'react';
import { Download, Share2, PlusSquare, X } from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export function useInstallPrompt() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isIos, setIsIos] = useState(false);

  useEffect(() => {
    const ua = navigator.userAgent.toLowerCase();
    const ios = /iphone|ipad|ipod/.test(ua);
    setIsIos(ios);

    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const canInstall = Boolean(deferredPrompt);
  const alreadyStandalone =
    typeof window !== 'undefined' &&
    (window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true);

  const triggerInstall = async () => {
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      await deferredPrompt.userChoice;
      setDeferredPrompt(null);
    }
  };

  return { canInstall, isIos, alreadyStandalone, triggerInstall };
}

interface InstallBannerProps {
  onOpenIosGuide: () => void;
  onTriggerInstall: () => void;
  canInstall: boolean;
}

export function InstallBanner({ onOpenIosGuide, onTriggerInstall, canInstall }: InstallBannerProps) {
  const [dismissed, setDismissed] = useState(() => {
    return localStorage.getItem('ghepxanh_install_dismissed') === '1';
  });

  if (dismissed || canInstall === null) return null;

  return (
    <div className="fixed bottom-[76px] left-0 right-0 z-30 px-4">
      <div className="max-w-md mx-auto bg-white rounded-2xl shadow-xl border border-sky-100 p-3.5 flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-sky-500 to-cyan-500 flex items-center justify-center shrink-0">
          <Download className="w-5 h-5 text-white" />
        </div>
        <p className="flex-1 text-[12px] text-slate-600 leading-snug">
          Cài đặt <span className="font-bold text-slate-800">GHÉP XANH</span> ra màn hình chính để
          đặt xe nhanh hơn &amp; nhận ưu đãi khách quen
        </p>
        <button
          onClick={() => {
            if (canInstall) onTriggerInstall();
            else onOpenIosGuide();
          }}
          className="shrink-0 px-3.5 py-2 rounded-xl bg-sky-500 text-white text-[12px] font-bold hover:bg-sky-600 active:scale-95 transition"
        >
          Tải App
        </button>
        <button
          onClick={() => {
            localStorage.setItem('ghepxanh_install_dismissed', '1');
            setDismissed(true);
          }}
          className="shrink-0 text-slate-300 hover:text-slate-500"
          aria-label="Đóng gợi ý"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

interface IosGuideModalProps {
  open: boolean;
  onClose: () => void;
}

export function IosGuideModal({ open, onClose }: IosGuideModalProps) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
      <div className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full sm:max-w-sm bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl p-6 pb-8">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 hover:bg-slate-200"
        >
          <X className="w-4 h-4" />
        </button>
        <h2 className="font-extrabold text-slate-800 text-lg mb-1">Cài GHÉP XANH lên iPhone</h2>
        <p className="text-[12px] text-slate-400 mb-5">Chỉ 2 bước, dùng Safari:</p>
        <div className="space-y-4">
          <div className="flex gap-3 items-start">
            <div className="w-9 h-9 rounded-full bg-sky-100 text-sky-600 font-extrabold flex items-center justify-center shrink-0">
              1
            </div>
            <div className="flex-1">
              <p className="text-sm font-semibold text-slate-700 flex items-center gap-1.5">
                Bấm biểu tượng <Share2 className="w-4 h-4 text-sky-500" /> Chia sẻ
              </p>
              <p className="text-[12px] text-slate-400 mt-0.5">Trên thanh công cụ phía dưới Safari</p>
            </div>
          </div>
          <div className="flex gap-3 items-start">
            <div className="w-9 h-9 rounded-full bg-amber-100 text-amber-600 font-extrabold flex items-center justify-center shrink-0">
              2
            </div>
            <div className="flex-1">
              <p className="text-sm font-semibold text-slate-700 flex items-center gap-1.5">
                Chọn <PlusSquare className="w-4 h-4 text-amber-500" /> "Thêm vào Màn hình chính"
              </p>
              <p className="text-[12px] text-slate-400 mt-0.5">
                Cuộn xuống nếu chưa thấy, rồi bấm "Thêm" ở góc trên
              </p>
            </div>
          </div>
        </div>
        <button
          onClick={onClose}
          className="mt-6 w-full py-3 rounded-xl font-bold text-sm text-white bg-gradient-to-r from-sky-500 to-sky-600 shadow-lg shadow-sky-500/30 active:scale-[0.98] transition"
        >
          Đã hiểu
        </button>
      </div>
    </div>
  );
}
