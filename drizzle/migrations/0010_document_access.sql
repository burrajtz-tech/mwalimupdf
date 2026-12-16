-- Only the administrator and the document service need complete workbook rows.
-- The generator uses a server projection of topic titles and period counts.
DROP POLICY IF EXISTS "public read" ON public.content_items;
REVOKE SELECT ON public.content_items FROM anon;

ALTER TABLE public.document_orders
  ADD COLUMN previewed_at timestamptz,
  ADD COLUMN checkout_at timestamptz,
  ADD COLUMN payment_submitted_at timestamptz,
  ADD COLUMN payment_reference text CHECK (char_length(payment_reference) BETWEEN 6 AND 32);

-- Keep the old test payment metadata for administrators, including its timestamp.
-- A test transaction is never evidence of a completed payment.
UPDATE public.document_orders SET status = 'pending'
WHERE provider = 'demo' AND status = 'paid';

ALTER TABLE public.document_orders ADD COLUMN latest_activity_at timestamptz
  GENERATED ALWAYS AS (greatest(created_at, previewed_at, checkout_at, payment_submitted_at)) STORED;
CREATE INDEX order_activity ON public.document_orders(latest_activity_at DESC);
-- A single mobile money receipt cannot pay for two separate documents.
CREATE UNIQUE INDEX paid_transaction_once ON public.document_orders(upper(payment_reference))
WHERE status = 'paid' AND payment_reference IS NOT NULL;
