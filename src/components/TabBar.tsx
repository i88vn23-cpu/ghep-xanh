import { Car, History, Ticket } from 'lucide-react';

export type Tab = 'book' | 'trips' | 'rewards';

interface TabBarProps {
  active: Tab;
  tripCount: number;
  phone: string;
  onChange: (t: Tab) => void;
}

export default function TabBar({ active, tripCount, phone, onChange }: TabBarProps) {
  const tabs: { id: Tab; label: string; icon: typeof Car; badge?: string | number }[] = [
    { id: 'book', label: 'Đặt xe', icon: Car },
    { id: 'trips', label: 'Chuyến của tôi', icon: History, badge: tripCount > 0 ? tripCount : undefined },
    { id: 'rewards', label: 'Ưu đãi', icon: Ticket, badge: phone ? '★' : undefined },
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 bg-white border-t border-slate-200 pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_16px_rgba(15,60,100,0.06)]">
      <div className="max-w-md mx-auto grid grid-cols-3">
        {tabs.map(({ id, label, icon: Icon, badge }) => {
          const isActive = active === id;
          return (
            <button
              key={id}
              onClick={() => onChange(id)}
              className="relative flex flex-col items-center gap-0.5 py-2.5 transition-colors"
            >
              <span className="relative">
                <Icon
                  className={`w-5 h-5 transition-colors ${isActive ? 'text-sky-600' : 'text-slate-400'}`}
                />
                {badge !== undefined && (
                  <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-4 px-1 rounded-full bg-rose-500 text-white text-[9px] font-bold flex items-center justify-center">
                    {badge}
                  </span>
                )}
              </span>
              <span
                className={`text-[10px] font-semibold transition-colors ${
                  isActive ? 'text-sky-600' : 'text-slate-400'
                }`}
              >
                {label}
              </span>
              {isActive && (
                <span className="absolute top-0 left-1/2 -translate-x-1/2 w-8 h-0.5 rounded-full bg-sky-500" />
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
}
