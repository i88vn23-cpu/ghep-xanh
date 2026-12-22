# Project memory

## Product intent & audience

- Mobile-first marketing/booking site (Vite + React) for an electric-vehicle ride service, focused on airport/point-to-point transfers (Hanoi area: Nội Bài, Mỹ Đình, Cầu Giấy…; default map area Bình Xuyên, Vĩnh Phúc).
- Content in Vietnamese; targets passengers valuing comfort, punctuality, and safety ("5-star ride experience").

## Brand personality & voice

- Modern, premium yet friendly; short punchy headlines paired with concise benefit descriptions (e.g., "Xe điện êm ái – Không mùi, thư thái").

## Visual design & UX direction

- Mobile-compact patterns: prefer 2-column grids (grid-cols-2, gap-2, p-2.5) over vertical stacks; avoid sparse/airy layouts on phones.
- Card pattern: white/light-green background, rounded corners, circular icon above bold short title + one-line description.
- Header slogan sized ~10px so it doesn't clip on small screens.
- Map is a lightweight `<img>` Goong Static Map (no JS map library): green pin for pickup, red pin for destination, yellow pins for stops, route line between points; graceful gray fallback when map can't load — booking flow must still work.
- Prominent "BÁO GIÁ TRỌN GÓI" quote card (km, ETA, price) sits directly above the phone-number input; hidden until route is computable.
- Validation errors shown as clear red inline messages; booking success uses a confirmation modal with a quick Zalo contact button (0969.868.120).

## Decisions, constraints & rationale

- User explicitly wants a lightweight UI: no maplibre-gl / @goongmaps/goong-js installed (removed prior maplibre implementation after it caused "Worker failed to load" and performance issues). Map rendering is purely static image based.
- Goong API layer lives in `src/lib/goong.ts` (Geocode for typed addresses, Place Detail, Direction API returning km, duration, overview_polyline). API keys/config live in `src/lib/quote.ts` — keep keys in config, never hardcode in components or commit/echo values.
- `PLACES` data and `getPlace` helper live in `src/lib/quote.ts` for shared use.
- Address suggestion lists use `onPointerDown` with `e.preventDefault()` for responsive touch selection (applies to PlaceInput and StopsEditor).
- "Đặt Xe Ngay" validates pickup, destination, and phone (≥10 digits) before saving trips to localStorage ("Chuyến của tôi" tab) and showing the success modal.
- Route distance/ETA auto-computed when both endpoints are set (including stops); quote card hides if Goong can't resolve an address.
- Typecheck and build verified passing after the static-map rework.

## Open questions & assumptions

- Exact brand colors/typography not yet fixed beyond light-green/white palette hints.
- Whether the 2-column card pattern should apply site-wide.
- Goong API key sits in client-side config (`src/lib/quote.ts`); consider env/secure handling for production.
- Fallback behavior when Goong geocoding fails (quote hidden) — may need user-facing messaging later.