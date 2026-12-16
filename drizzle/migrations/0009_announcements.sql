CREATE TABLE public.announcements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  kind text NOT NULL CHECK (kind IN ('news','promo')),
  title_en text NOT NULL CHECK (char_length(btrim(title_en)) > 0 AND char_length(title_en) <= 120),
  body_en text NOT NULL CHECK (char_length(btrim(body_en)) > 0 AND char_length(body_en) <= 2500),
  title_sw text NOT NULL DEFAULT '' CHECK (char_length(title_sw) <= 120),
  body_sw text NOT NULL DEFAULT '' CHECK (char_length(body_sw) <= 2500),
  destination text NOT NULL DEFAULT '' CHECK (destination IN ('','tools','pricing','contact','recover','scheme-of-work','lesson-plan','logbook')),
  is_published boolean NOT NULL DEFAULT false,
  starts_on date,
  ends_on date,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (ends_on IS NULL OR starts_on IS NULL OR ends_on >= starts_on)
);

CREATE FUNCTION public.timestamp_announcement() RETURNS trigger LANGUAGE plpgsql SET search_path = '' AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;
CREATE TRIGGER announcement_edited BEFORE UPDATE ON public.announcements
FOR EACH ROW EXECUTE FUNCTION public.timestamp_announcement();

ALTER TABLE public.announcements ENABLE ROW LEVEL SECURITY;
GRANT SELECT ON public.announcements TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.announcements TO authenticated;
GRANT ALL ON public.announcements TO service_role;

CREATE POLICY "Published announcements" ON public.announcements FOR SELECT TO anon, authenticated USING (
  is_published AND
  (starts_on IS NULL OR starts_on <= (now() AT TIME ZONE 'Africa/Dar_es_Salaam')::date) AND
  (ends_on IS NULL OR ends_on >= (now() AT TIME ZONE 'Africa/Dar_es_Salaam')::date)
);
CREATE POLICY "Manage announcements" ON public.announcements FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));
