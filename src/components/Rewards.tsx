import { Crown, Ticket, CalendarClock, Phone, Copy, CheckCircle2 } from 'lucide-react';
import { useState } from 'react';

interface RewardsProps {
  phone: string;
  totalTrips: number;
  monthTrips: number;
}

export default function Rewards({ phone, totalTrips, monthTrips }: RewardsProps) {
  const [copied, setCopied] = useState('');

  const memberCode = phone
    ? 'GX' + phone.replace(/\D/g, '').slice(-8).padStart(8, '0')
    : '';

  const tier = totalTrips >= 10 ? 'BẠC' : totalTrips >= 5 ? 'VÀNG' : 'THÂN THIẾT';
  const tierColor =
    totalTrips >= 10
      ? 'from-slate-400 to-slate-500'
      : totalTrips >= 5
        ? 'from-amber-400 to-amber-500'
        : 'from-sky-400 to-cyan-500';

  const copy = (code: string) => {
    navigator.clipboard?.writeText(code).catch(() => {});
    setCopied(code);
    setTimeout(() => setCopied(''), 2000);
  };

  return (
    <div className="px-3 pt-4 pb-44 space-y-4">
      {/* membership card */}
      <div
        className={`relative overflow-hidden rounded-2xl bg-gradient-to-br ${tierColor} p-5 text-white shadow-lg`}
      >
        <div className="absolute -right-6 -top-6 w-28 h-28 rounded-full bg-white/15" />
        <div className="absolute -right-2 top-10 w-16 h-16 rounded-full bg-white/10" />
        <div className="relative">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-2">
              <Crown className="w-5 h-5 text-amber-200" />
              <span className="text-[11px] font-bold uppercase tracking-widest text-white/90">
                Thẻ khách quen · {tier}
              </span>
            </div>
            <span className="text-[11px] font-semibold bg-white/20 rounded-full px-2.5 py-1">
              {totalTrips} chuyến
            </span>
          </div>
          <p className="text-[11px] text-white/75">Mã thành viên</p>
          {phone ? (
            <p className="text-xl font-extrabold tracking-wider mt-0.5">{memberCode}</p>
          ) : (
            <p className="text-[13px] font-medium text-white/85 mt-0.5 flex items-center gap-1.5">
              <Phone className="w-3.5 h-3.5" /> Nhập SĐT ở tab Đặt xe để kích hoạt
            </p>
          )}
          <div className="flex items-end justify-between mt-5">
            <div>
              <p className="text-[10px] text-white/70">SĐT</p>
              <p className="text-sm font-bold">{phone || '—'}</p>
            </div>
            <div className="text-right">
              <p className="text-[10px] text-white/70">Chuyến tháng này</p>
              <p className="text-sm font-bold">{monthTrips} chuyến</p>
            </div>
          </div>
        </div>
      </div>

      <h3 className="flex items-center gap-1.5 text-[13px] font-bold text-slate-700 px-1 pt-1">
        <Ticket className="w-4 h-4 text-rose-500" /> Ưu đãi của bạn
      </h3>

      {/* voucher 1 */}
      <div className="bg-white rounded-2xl border border-rose-100 shadow-sm overflow-hidden flex">
        <div className="w-1.5 bg-gradient-to-b from-rose-400 to-rose-500 shrink-0" />
        <div className="flex-1 p-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="font-extrabold text-rose-500 text-base leading-tight">Giảm 20.000đ</p>
              <p className="text-[12px] text-slate-500 mt-1">Cho lần đặt xe tiếp theo</p>
              <p className="text-[11px] text-slate-400 mt-1">Áp dụng cho mọi tuyến khi khách quay lại</p>
            </div>
            <button
              onClick={() => copy('GX come BACK20')}
              disabled={!phone}
              className={`shrink-0 flex items-center gap-1 px-3 py-2 rounded-xl text-[11px] font-bold transition ${
                phone
                  ? 'bg-rose-50 text-rose-600 hover:bg-rose-100 active:scale-95'
                  : 'bg-slate-100 text-slate-400 cursor-not-allowed'
              }`}
            >
              {copied === 'GX come BACK20' ? (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5" /> Đã chép
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" /> GX come BACK20
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* voucher 2 */}
      <div className="bg-white rounded-2xl border border-amber-100 shadow-sm overflow-hidden flex">
        <div className="w-1.5 bg-gradient-to-b from-amber-400 to-amber-500 shrink-0" />
        <div className="flex-1 p-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="font-extrabold text-amber-600 text-base leading-tight">Giảm 20-30%</p>
              <p className="text-[12px] text-slate-500 mt-1 flex items-center gap-1.5">
                <CalendarClock className="w-3.5 h-3.5 text-amber-500" /> Xe khứ hồi trong ngày
              </p>
              <p className="text-[11px] text-slate-400 mt-1">
                Đi và về trong cùng ngày: giảm 20% (giảm 30% cho khách từ 5 chuyến)
              </p>
            </div>
            <button
              onClick={() => copy('GX KHUY HOI')}
              disabled={!phone}
              className={`shrink-0 flex items-center gap-1 px-3 py-2 rounded-xl text-[11px] font-bold transition ${
                phone
                  ? 'bg-amber-50 text-amber-600 hover:bg-amber-100 active:scale-95'
                  : 'bg-slate-100 text-slate-400 cursor-not-allowed'
              }`}
            >
              {copied === 'GX KHUY HOI' ? (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5" /> Đã chép
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" /> GX KHUY HOI
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      <p className="text-[11px] text-slate-400 text-center px-4">
        Mã ưu đãi được nhân viên xác nhận khi liên hệ đặt xe. Số chuyến đếm từ các đơn đã đặt trên
        máy này.
      </p>
    </div>
  );
}
