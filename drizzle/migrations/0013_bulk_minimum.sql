ALTER TABLE public.app_settings ADD COLUMN bulk_minimum integer NOT NULL DEFAULT 5 CHECK (bulk_minimum BETWEEN 4 AND 15000);
UPDATE public.app_settings SET bulk_discount=25, updated_at=now() WHERE id=true;
