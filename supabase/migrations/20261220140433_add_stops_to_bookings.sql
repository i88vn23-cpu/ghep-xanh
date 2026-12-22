/*
# Add stops column to bookings for multi-stop routes

1. Modified Tables
- `bookings`: add `stops` (text, nullable) — ordered list of intermediate stops
  separated by " | ", e.g. "Phúc Yên | KCN Thăng Long 3". Null for simple
  2-point routes. Also add `stop_count` (int, default 0) so the operator can
  see how many extra stops were charged.

2. Security
- Extend the existing column-specific INSERT grant to cover the new columns
  for `anon` and `authenticated`. RLS policy unchanged (insert-only exposure).
*/

ALTER TABLE bookings ADD COLUMN IF NOT EXISTS stops text;
ALTER TABLE bookings ADD COLUMN IF NOT EXISTS stop_count int NOT NULL DEFAULT 0;

GRANT INSERT (stops, stop_count) ON bookings TO anon, authenticated;
