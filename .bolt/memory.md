# Project memory

## Product intent & audience

- Mobile-first marketing/booking site (Vite + React) for an electric-vehicle ride service, focused on airport/point-to-point transfers (Hanoi area: Nội Bài, Mỹ Đình, Cầu Giấy…; default map area Bình Xuyên, Vĩnh Phúc).
- Content in Vietnamese; targets passengers valuing comfort, punctuality, and safety ("5-star ride experience").
- Business priority: "Bao xe" (private full-car ride) is the primary conversion target; ride-sharing (ghép chuyến) is secondary.

## Brand personality & voice

- Modern, premium yet friendly; short punchy headlines paired with concise benefit descriptions (e.g., "Xe điện êm ái – Không mùi, thư thái").
- Commitment-style copy is used to reassure and convert: e.g., "Xe điện đời mới • Đi riêng 100% không ghép khách lạ • Đón trả tận cửa đúng giờ".

## Visual design & UX direction

- Mobile-compact patterns: prefer 2-column grids over vertical stacks; avoid sparse/airy layouts on phones.
- Pickup/destination fields: two horizontal side-by-side cells, deliberately maximized — tiny gap (gap-1.5 / 6px), reduced inner padding (px-2.5), taller cells (py-3.5, min-h-[76px]) for easy tapping. The swap (⇅) button is a mini round button (~26x26px, thin border, white bg) absolutely positioned over the junction between the two cells — no reserved spacer column.
- Card pattern: white/light-green background, rounded corners, circular icon above bold short title + one-line description.
- Header slogan sized ~10px so it doesn't clip on small screens.
- Map is a lightweight `<img>` Goong Static Map (no JS map library): green pin pickup, red pin destination, yellow pins stops, route line; graceful gray fallback when map can't load — booking flow must still work.
- Quote card "BÁO GIÁ TRỌN GÓI" (km, ETA, price) sits directly above the phone input; hidden until route is computable. When "Bao xe" selected, it shows a highlighted commitment line (light-green box, green border, bold text) below price/round-trip note.
- "NHU CẦU" need buttons ordered: Bao xe → 1 ghế → 2 ghế → Gửi hàng, each with a small sub-label beneath the name: "Đi riêng • Đón ngay" (dark green, Bao xe), "Đợi ghép chuyến" (gray, 1/2 ghế), "Giao hỏa tốc" (gray, Gửi hàng) — sub-labels psychologically segment instant-ride vs shared-ride customers.
- Address suggestion dropdown: max-h-[45vh], overflow-y-auto, overscroll-contain; selection commits via click with <10px swipe-distance check; blur-on-touchmove hides keyboard while keeping list open.
- Validation errors as red inline messages; booking success uses a confirmation modal with quick Zalo contact button.

## Decisions, constraints & rationale

- User explicitly wants a lightweight UI: no maplibre-gl / @goongmaps/goong-js (removed after "Worker failed to load" and perf issues). Map is purely static image.
- Default need selection is "Bao xe" (active on page load) with vehicle type "4 chỗ" default — deliberate funnel design so instant-ride customers don't mis-tap shared-ride options. Quote card shows private-car price from the start once both endpoints are set.
- Pickup/destination cell layout rework was an explicit user directive: maximize horizontal + vertical space of both cells, overlay mini swap button on the seam. Pricing formulas unchanged; typecheck and build verified passing.
- Touch-scroll misfires on suggestion lists were a past pain point; fixed via click + swipe-distance threshold and blur-on-touchmove, shared across pickup/destination/stop fields.
- Goong API layer in `src/lib/goong.ts` (Geocode, Place Detail, Direction with km/duration/overview_polyline) plus autocomplete biased to center (21.2985,105.6669), radius 80000 so Vĩnh Phúc/Phú Thọ/Bình Xuyên/Hà Nội places rank first for short keywords.
- API keys/config live in `src/lib/quote.ts` — keep keys in config, never hardcode in components or commit/echo values; `PLACES` data and `getPlace` helper also live there.
- "Đặt Xe Ngay" validates pickup, destination, phone (≥10 digits) before saving trips to localStorage ("Chuyến của tôi" tab) and showing success modal.

## Open questions & assumptions

- Exact brand colors/typography not yet fixed beyond light-green/white palette hints.
- Whether the 2-column card pattern should apply site-wide.
- Goong API key sits in client-side config (`src/lib/quote.ts`); consider env/secure handling for production.
- Fallback messaging when Goong geocoding fails (quote hidden) may need user-facing treatment later.
- Autocomplete bias center/radius are hardcoded constants; may need configurability if service area changes.
- Whether the sub-label/commitment pattern should extend to other pages or booking steps is unexplored.