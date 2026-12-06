-- V3 Migration: Services Flow + Calendar Availability
-- Run this in the Supabase SQL Editor

-- 1. Add service_category to inquiries (wedding, event, cooking_class)
ALTER TABLE inquiries ADD COLUMN IF NOT EXISTS service_category text;

-- 2. Add menu_type to inquiries (standard, customized) for wedding/event inquiries
ALTER TABLE inquiries ADD COLUMN IF NOT EXISTS menu_type text;

-- 3. Create blocked_dates table for calendar availability
CREATE TABLE IF NOT EXISTS blocked_dates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  operator_id uuid NOT NULL REFERENCES operators(id) ON DELETE CASCADE,
  blocked_date date NOT NULL,
  reason text,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(operator_id, blocked_date)
);

-- 4. RLS policies for blocked_dates
ALTER TABLE blocked_dates ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Operators can manage own blocked dates"
  ON blocked_dates FOR ALL
  USING (operator_id = auth.uid());

CREATE POLICY "Anyone can view blocked dates"
  ON blocked_dates FOR SELECT
  USING (true);

-- 5. Add event_guest_threshold to operators (default 50)
ALTER TABLE operators ADD COLUMN IF NOT EXISTS event_guest_threshold integer DEFAULT 50;

-- 6. Index for faster blocked date lookups
CREATE INDEX IF NOT EXISTS idx_blocked_dates_operator_date ON blocked_dates(operator_id, blocked_date);
