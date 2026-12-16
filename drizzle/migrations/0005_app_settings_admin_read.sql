DROP POLICY IF EXISTS "public read" ON public.app_settings;
REVOKE SELECT ON public.app_settings FROM anon;
CREATE POLICY "admin read" ON public.app_settings FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));