-- V2 Migration: Menu & Ordering System
-- Run this in the Supabase SQL Editor

-- 1. New columns on operators
ALTER TABLE operators
  ADD COLUMN IF NOT EXISTS ordering_enabled boolean DEFAULT false,
  ADD COLUMN IF NOT EXISTS delivery_enabled boolean DEFAULT false,
  ADD COLUMN IF NOT EXISTS delivery_fee numeric(10,2) DEFAULT 0.00,
  ADD COLUMN IF NOT EXISTS pickup_enabled boolean DEFAULT true,
  ADD COLUMN IF NOT EXISTS minimum_lead_time_hours integer DEFAULT 24,
  ADD COLUMN IF NOT EXISTS order_notes_placeholder text DEFAULT 'Any allergies or special requests?';

-- 2. New columns on menu_items
ALTER TABLE menu_items
  ADD COLUMN IF NOT EXISTS description text,
  ADD COLUMN IF NOT EXISTS photo_url text,
  ADD COLUMN IF NOT EXISTS photo_path text,
  ADD COLUMN IF NOT EXISTS sort_order integer DEFAULT 0,
  ADD COLUMN IF NOT EXISTS available boolean DEFAULT true;

-- 3. Create order_status enum
DO $$ BEGIN
  CREATE TYPE order_status AS ENUM ('pending_payment', 'confirmed', 'fulfilled', 'cancelled');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- 4. Create fulfillment_method enum
DO $$ BEGIN
  CREATE TYPE fulfillment_method AS ENUM ('pickup', 'delivery');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- 5. Create orders table
CREATE TABLE IF NOT EXISTS orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  operator_id uuid NOT NULL REFERENCES operators(id),
  client_id uuid REFERENCES clients(id),
  order_number text NOT NULL,
  status order_status NOT NULL DEFAULT 'pending_payment',
  fulfillment_method fulfillment_method NOT NULL DEFAULT 'pickup',
  fulfillment_date date NOT NULL,
  delivery_address text,
  customer_name text NOT NULL,
  customer_email text NOT NULL,
  customer_phone text NOT NULL,
  subtotal numeric(10,2) NOT NULL DEFAULT 0,
  delivery_fee numeric(10,2) NOT NULL DEFAULT 0,
  total numeric(10,2) NOT NULL DEFAULT 0,
  stripe_checkout_session_id text,
  stripe_payment_intent_id text,
  notes text,
  cancelled_at timestamptz,
  cancelled_reason text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(operator_id, order_number)
);

-- 6. Create order_items table
CREATE TABLE IF NOT EXISTS order_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  menu_item_id uuid REFERENCES menu_items(id),
  name text NOT NULL,
  unit_price numeric(10,2) NOT NULL,
  quantity integer NOT NULL DEFAULT 1,
  line_total numeric(10,2) NOT NULL
);

-- 7. Generate order number function
CREATE OR REPLACE FUNCTION generate_order_number(p_operator_id uuid, p_prefix text)
RETURNS text
LANGUAGE plpgsql
AS $$
DECLARE
  v_next integer;
  v_order_number text;
BEGIN
  SELECT COALESCE(MAX(
    CASE
      WHEN order_number ~ ('^' || p_prefix || '-[0-9]+$')
      THEN CAST(SUBSTRING(order_number FROM '[0-9]+$') AS integer)
      ELSE 0
    END
  ), 0) + 1
  INTO v_next
  FROM orders
  WHERE operator_id = p_operator_id;

  v_order_number := p_prefix || '-' || LPAD(v_next::text, 4, '0');
  RETURN v_order_number;
END;
$$;

-- 8. RLS policies for orders
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Operators can view own orders"
  ON orders FOR SELECT
  USING (operator_id = auth.uid());

CREATE POLICY "Operators can update own orders"
  ON orders FOR UPDATE
  USING (operator_id = auth.uid());

CREATE POLICY "Anyone can insert orders"
  ON orders FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Anyone can view orders by id"
  ON orders FOR SELECT
  USING (true);

-- 9. RLS policies for order_items
ALTER TABLE order_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view order items"
  ON order_items FOR SELECT
  USING (true);

CREATE POLICY "Anyone can insert order items"
  ON order_items FOR INSERT
  WITH CHECK (true);

-- 10. Add order_id to payments table if it exists
DO $$ BEGIN
  ALTER TABLE payments ADD COLUMN IF NOT EXISTS order_id uuid REFERENCES orders(id);
EXCEPTION WHEN undefined_table THEN NULL;
END $$;

-- 11. Index for faster order lookups
CREATE INDEX IF NOT EXISTS idx_orders_operator_status ON orders(operator_id, status);
CREATE INDEX IF NOT EXISTS idx_orders_operator_date ON orders(operator_id, fulfillment_date);
CREATE INDEX IF NOT EXISTS idx_order_items_order_id ON order_items(order_id);
