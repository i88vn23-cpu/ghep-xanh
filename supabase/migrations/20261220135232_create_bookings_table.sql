/*
# Create bookings table for GHÉP XANH ride requests

1. New Tables
- `bookings`: one row per customer booking request made from the mobile app.
  - `id` (uuid, primary key)
  - `phone` (text, customer phone number)
  - `pickup` (text, pickup point name)
  - `dropoff` (text, destination name)
  - `pickup_time` (timestamptz, requested pickup date & time)
  - `need` (text, seat demand: 1/2/3 seats or full car)
  - `package` (text, chosen package: shared or private)
  - `distance_km` (numeric, estimated route distance)
  - `duration_min` (int, estimated trip duration)
  - `price_low` (int, lowest quoted price in VND)
  - `price_high` (int, highest quoted price in VND)
  - `status` (text, defaults to 'new')
  - `created_at` (timestamptz)

2. Security
- Enable RLS on `bookings`.
- The app has no sign-in screen: customers are anonymous.
- Only INSERT is exposed to `anon`/`authenticated` (anyone can submit a booking),
  SELECT/UPDATE/DELETE are intentionally NOT granted so customer phone numbers
  and trip data can never be read or modified through the Data API.
  The operator reads bookings through the dashboard/service role only.
*/

CREATE TABLE IF NOT EXISTS bookings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  phone text NOT NULL,
  pickup text NOT NULL,
  dropoff text NOT NULL,
  pickup_time timestamptz NOT NULL,
  need text NOT NULL,
  package text NOT NULL,
  distance_km numeric NOT NULL,
  duration_min int,
  price_low int,
  price_high int,
  status text NOT NULL DEFAULT 'new',
  created_at timestamptz DEFAULT now()
);

ALTER TABLE bookings ENABLE ROW LEVEL SECURITY;

GRANT INSERT (phone, pickup, dropoff, pickup_time, need, package, distance_km, duration_min, price_low, price_high)
  ON bookings TO anon, authenticated;

DROP POLICY IF EXISTS "anon_insert_bookings" ON bookings;
CREATE POLICY "anon_insert_bookings" ON bookings
FOR INSERT
TO anon, authenticated
WITH CHECK (true);
