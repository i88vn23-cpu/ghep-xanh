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
- Address suggestion dropdown: max-h-[45vh] with overflow-y-auto and overscroll-contain so scrolling stays inside the list; selecting a suggestion must not misfire when the user drags to scroll. Selection uses click-style commit (or <10px movement check); on touch scroll the input blurs to hide the keyboard while keeping the list open.
- Validation errors shown as clear red inline messages; booking success uses a confirmation modal with a quick Zalo contact button (0969.868.120).

## Decisions, constraints & rationale

- User explicitly wants a lightweight UI: no maplibre-gl / @goongmaps/goong-js installed (removed prior maplibre implementation after "Worker failed to load" and performance issues). Map rendering is purely static image based.
- Touch-scroll misfires on suggestion lists were a reported pain point; fixed by replacing onMouseDown/onTouchStart selection with click + swipe-distance threshold, and blur-on-touchmove to hide the keyboard without closing the list. The shared suggestion component applies this to pickup, destination, and stop fields.
- Goong API layer lives in `src/lib/goong.ts` (Geocode, Place Detail, Direction returning km, duration, overview_polyline) plus the address autocomplete; autocomplete calls bias results with center location (21.2985,105.6669) and radius 80000 so Vĩnh Phúc / Phú Thọ / Bình Xuyên / Hà Nội places (e.g., KCN Thăng Long Vĩnh Phúc / Thăng Long 3) rank first for short keywords like "thăng lo" or "kcn".
- API keys/config live in `src/lib/quote.ts` — keep keys in config, never hardcode in components or commit/echo values. `PLACES` data and `getPlace` helper also live in `src/lib/quote.ts`.
- Address suggestion lists use `onPointerDown` with `e.preventDefault()` for touch handling; selection itself commits on click with a swipe-distance check.
- "Đặt Xe Ngay" validates pickup, destination, and phone (≥10 digits) before saving trips to localStorage ("Chuyến của tôi" tab) and showing the success modal.
- Route distance/ETA auto-computed when both endpoints are set (including stops); quote card hides if Goong can't resolve an address.
- Typecheck and build verified passing after the autocomplete touch fix and static-map rework.

## Open questions & assumptions

- Exact brand colors/typography not yet fixed beyond light-green/white palette hints.
- Whether the 2-column card pattern should apply site-wide.
- Goong API key sits in client-side config (`src/lib/quote.ts`); consider env/secure handling for production.
- Fallback behavior when Goong geocoding fails (quote hidden) — may need user-facing messaging later.
- Autocomplete bias center/radius values are hardcoded constants; may need to become configurable if the service area changes.