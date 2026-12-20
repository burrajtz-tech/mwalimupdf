ALTER TABLE public.app_settings ADD COLUMN IF NOT EXISTS bulk_discount smallint NOT NULL DEFAULT 0 CHECK (bulk_discount BETWEEN 0 AND 99);
