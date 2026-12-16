GRANT DELETE ON public.document_orders TO authenticated;
CREATE POLICY "admin delete" ON public.document_orders FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'::app_role));