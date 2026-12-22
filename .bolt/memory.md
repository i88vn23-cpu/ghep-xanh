# Project memory

## Product intent & audience

- Mobile-first marketing/booking site (Vite + React) for an electric-vehicle ride service, focused on airport/point-to-point transfers (Hanoi area: Nội Bài, Mỹ Đình, Cầu Giấy…).
- Content in Vietnamese; targets passengers valuing comfort, punctuality, and safety ("5-star ride experience").

## Brand personality & voice

- Modern, premium yet friendly; short punchy headlines paired with concise benefit descriptions (e.g., "Xe điện êm ái – Không mùi, thư thái").

## Visual design & UX direction

- Feature highlight sections compact for mobile: prefer 2-column grids (grid-cols-2, gap-2, p-2.5) over vertical stacks.
- Card pattern: white/light-green background, rounded corners, circular icon above bold short title + one-line description.
- Avoid sparse vertical layouts and overly airy text on mobile.

## Decisions, constraints & rationale

- Replaced the old illustrative SVG map with a real map using `maplibre-gl` rendering Goong Map Tiles. Note: `@goongmaps/goong-js` was never actually installed; removal was unnecessary.
- Map integration details:
  - Goong Map Tiles key stored in `src/lib/quote.ts` config alongside place coordinates (key must remain in config, not hardcoded in components; never commit/echo the key value).
  - `PLACES` data and a `getPlace` helper moved from `MapView` into `src/lib/quote.ts` for shared use.
  - MapView uses only named imports (maplibre-gl v6 has no default export) and cleans up existing markers before drawing new ones to avoid marker duplication on slow tile loads.
  - Map wrapped in an ErrorBoundary: on failure shows a small "Không tải được bản đồ" notice instead of breaking the page — booking flow still works.
  - Custom marker styles added; familiar destinations show colored pins; unknown addresses use Goong address suggestions as before.
- Typecheck and build verified passing after map rework.
- Earlier: redesigned "TRẢI NGHIỆM CHUYẾN ĐI 5 SAO" block into a side-by-side 2-card grid to save vertical space on phones.

## Open questions & assumptions

- Exact brand colors/typography not yet fixed beyond light-green/white palette hints.
- Whether the 2-column card pattern should apply site-wide.
- Map tiles key currently lives in client-side config (`src/lib/quote.ts`); consider whether it should move to env/secure storage for production.