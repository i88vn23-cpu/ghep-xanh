import { Phone, MessageCircle, Mail, Globe, Leaf } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="mt-6 bg-slate-900 text-slate-300">
      <div className="max-w-md mx-auto px-4 py-8 pb-20">
        <div className="md:grid md:grid-cols-[1.2fr_1fr] md:gap-8 space-y-6 md:space-y-0">
          <div>
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl overflow-hidden shrink-0 bg-white ring-1 ring-[#00A859]/40">
                <img
                  src="/ghep-xanh-khong-nen.png"
                  alt="Logo GHÉP XANH"
                  className="w-full h-full object-cover"
                />
              </div>
              <div>
                <p className="font-extrabold text-white text-lg leading-none tracking-tight">
                  GHÉP <span className="text-[#00A859]">XANH</span>
                </p>
                <p className="text-[11px] text-slate-400 mt-1">Ghép ghế bao xe – Chở che hàng hóa</p>
              </div>
            </div>
            <p className="mt-4 text-[12px] leading-relaxed text-slate-400">
              Sở hữu đội xe điện VinFast Limo Green chủ lực cùng mạng lưới nhà xe liên kết phủ sóng
              rộng khắp Vĩnh Phúc, Phú Thọ, Hà Nội và các tỉnh lân cận. Bạn muốn đi xe điện hay xe
              xăng, đặt là có xe ngay – Cam kết đón trả tận nơi, an toàn, đúng giờ và chuẩn lộ trình.
            </p>
          </div>

          <div className="md:pt-1 md:min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 mb-3">
              Liên hệ nhanh
            </p>
            <div className="grid grid-cols-2 gap-2 md:flex md:flex-col md:gap-2.5 md:w-full md:max-w-[240px]">
              <a
                href="tel:0969868120"
                className="flex items-center justify-center gap-1.5 h-11 px-3.5 rounded-xl bg-[#00A859] text-white font-bold text-[12px] whitespace-nowrap shadow-md shadow-[#00A859]/25 hover:brightness-110 active:scale-[0.98] transition"
              >
                <Phone className="w-4 h-4 shrink-0" /> Gọi 0969.868.120
              </a>
              <a
                href="https://zalo.me/0969868120"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-1.5 h-11 px-3.5 rounded-xl bg-sky-500 text-white font-bold text-[12px] whitespace-nowrap shadow-md shadow-sky-500/25 hover:bg-sky-400 active:scale-[0.98] transition"
              >
                <MessageCircle className="w-4 h-4 shrink-0" /> Chat Zalo 24/7
              </a>
            </div>
            <a
              href="mailto:ghepxanh@gmail.com"
              className="mt-3 flex items-center gap-2 text-[12px] text-slate-300 hover:text-white transition"
            >
              <Mail className="w-4 h-4 text-[#00A859] shrink-0" /> ghepxanh@gmail.com
            </a>
            <a
              href="https://ghepxevinhphuc.com"
              target="_blank"
              rel="noreferrer"
              className="mt-2 flex items-start gap-2 text-[12px] text-slate-300 hover:text-white transition"
            >
              <Globe className="w-4 h-4 text-[#00A859] shrink-0 mt-0.5" />
              Xem tin tức &amp; bảng giá tại ghepxevinhphuc.com
            </a>
          </div>
        </div>

        <div className="mt-8 pt-4 border-t border-slate-800 flex items-center justify-center gap-1.5">
          <Leaf className="w-3.5 h-3.5 text-[#00A859]" />
          <p className="text-[11px] text-slate-500 text-center">
            © 2026 GHÉP XANH (ghepxanh.com). Phục vụ 24/7.
          </p>
        </div>
      </div>
    </footer>
  );
}
