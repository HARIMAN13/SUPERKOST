-- ============================================================================
-- SUPERKOST — PATCH GRANT, WA_OUTBOX POLICY, SAAS BILLING & PUBLIC CHECKOUT RPC
-- Jalankan 1x di Supabase Dashboard -> SQL Editor -> New Query -> Run
-- Mengatasi "permission denied for table properties", mengaktifkan langganan SaaS,
-- serta membuka portal pembayaran publik (/pay) secara aman via SECURITY DEFINER RPC.
-- ============================================================================

-- 1. TABEL LANGGANAN SAAS & INVOICE LANGGANAN (Komersialisasi B2B SaaS)
CREATE TABLE IF NOT EXISTS public.subscriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  property_id uuid NOT NULL UNIQUE REFERENCES public.properties(id) ON DELETE CASCADE,
  plan_code varchar(30) NOT NULL DEFAULT 'trial' CHECK(plan_code IN ('trial','monthly','yearly')),
  status varchar(30) NOT NULL DEFAULT 'trialing' CHECK(status IN ('trialing','active','paused','past_due')),
  price_amount numeric(12,2) NOT NULL DEFAULT 0 CHECK(price_amount >= 0),
  trial_ends_at date NOT NULL DEFAULT (CURRENT_DATE + 14),
  current_period_end date NOT NULL DEFAULT (CURRENT_DATE + 14),
  payment_method varchar(50),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.saas_invoices (
  id varchar(50) PRIMARY KEY,
  property_id uuid NOT NULL REFERENCES public.properties(id) ON DELETE CASCADE,
  plan_code varchar(30) NOT NULL CHECK(plan_code IN ('monthly','yearly')),
  amount numeric(12,2) NOT NULL CHECK(amount >= 0),
  payment_method varchar(50) NOT NULL,
  gateway_ref varchar(100) NOT NULL,
  status varchar(20) NOT NULL DEFAULT 'paid' CHECK(status IN ('paid','pending')),
  paid_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.saas_invoices ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS subscriptions_select ON public.subscriptions;
DROP POLICY IF EXISTS subscriptions_write ON public.subscriptions;
CREATE POLICY subscriptions_select ON public.subscriptions FOR SELECT TO authenticated
  USING (public.is_property_member(property_id));
CREATE POLICY subscriptions_write ON public.subscriptions FOR ALL TO authenticated
  USING (public.is_property_owner(property_id))
  WITH CHECK (public.is_property_owner(property_id));

DROP POLICY IF EXISTS saas_invoices_select ON public.saas_invoices;
DROP POLICY IF EXISTS saas_invoices_write ON public.saas_invoices;
CREATE POLICY saas_invoices_select ON public.saas_invoices FOR SELECT TO authenticated
  USING (public.is_property_member(property_id));
CREATE POLICY saas_invoices_write ON public.saas_invoices FOR ALL TO authenticated
  USING (public.is_property_owner(property_id))
  WITH CHECK (public.is_property_owner(property_id));

-- Seed langganan trial 14 hari default untuk semua properti yang sudah ada
INSERT INTO public.subscriptions(property_id, plan_code, status, price_amount, trial_ends_at, current_period_end)
SELECT id, 'trial', 'trialing', 0, CURRENT_DATE + 14, CURRENT_DATE + 14
FROM public.properties
ON CONFLICT(property_id) DO NOTHING;

-- 2. IZINKAN ANGGOTA SATU PROPERTI MELIHAT PROFIL TIMNYA & MEMBER TULIS WA_OUTBOX
DROP POLICY IF EXISTS profiles_select ON public.profiles;
CREATE POLICY profiles_select ON public.profiles FOR SELECT TO authenticated
  USING (
    id = auth.uid()
    OR EXISTS (
      SELECT 1
      FROM public.property_members pm_self
      JOIN public.property_members pm_target ON pm_self.property_id = pm_target.property_id
      WHERE pm_self.user_id = auth.uid() AND pm_target.user_id = profiles.id
    )
  );

DROP POLICY IF EXISTS wa_outbox_insert ON public.wa_outbox;
CREATE POLICY wa_outbox_insert ON public.wa_outbox FOR INSERT TO authenticated
  WITH CHECK (public.is_property_member(property_id));

-- 3. HAK AKSES SCHEMA & TABEL POSTGRESQL
-- Role anon diblokir total dari semua tabel; authenticated disaring ketat oleh RLS
GRANT USAGE ON SCHEMA public TO anon, authenticated;
REVOKE ALL ON ALL TABLES IN SCHEMA public FROM anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO authenticated;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA public TO authenticated;

-- 4. PUBLIC TENANT PAYMENT CHECKOUT RPCs (Hanya buka 1 invoice spesifik tanpa buka akses tabel ke anon)
CREATE OR REPLACE FUNCTION public.get_public_invoice(p_invoice_id text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_row record;
  v_parts text[];
  v_masked text;
BEGIN
  SELECT
    i.id AS invoice_id,
    i.period,
    i.amount,
    i.status::text AS status,
    i.due_date,
    i.paid_on,
    i.payment_method,
    p.name AS property_name,
    p.area AS property_area,
    p.bank_account_info,
    r.room_no,
    r.type::text AS room_type,
    t.name AS tenant_name
  INTO v_row
  FROM public.invoices i
  JOIN public.properties p ON p.id = i.property_id
  LEFT JOIN public.rooms r ON r.id = i.room_id
  LEFT JOIN public.tenants t ON t.id = i.tenant_id
  WHERE i.id = p_invoice_id
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN NULL;
  END IF;

  v_parts := regexp_split_to_array(trim(COALESCE(v_row.tenant_name, 'Penghuni')), '\s+');
  IF array_length(v_parts, 1) >= 2 THEN
    v_masked := v_parts[1] || ' ' || left(v_parts[2], 1) || '.';
  ELSE
    v_masked := v_parts[1];
  END IF;

  RETURN jsonb_build_object(
    'invoice_id', v_row.invoice_id,
    'property_name', v_row.property_name,
    'property_area', COALESCE(v_row.property_area, 'Surabaya'),
    'bank_account_info', COALESCE(v_row.bank_account_info, 'BCA 1234567890 a/n Pengelola Kos'),
    'room_no', v_row.room_no,
    'room_type', COALESCE(v_row.room_type, 'Standard'),
    'tenant_name_masked', v_masked,
    'period', v_row.period,
    'amount', v_row.amount,
    'status', v_row.status,
    'due_date', v_row.due_date,
    'paid_on', v_row.paid_on,
    'payment_method', v_row.payment_method
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.submit_public_payment_sandbox(
  p_invoice_id text,
  p_method text,
  p_bank_ref text,
  p_mode text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_inv public.invoices%ROWTYPE;
  v_next_status public.invoice_status;
  v_tx_time text;
BEGIN
  SELECT * INTO v_inv FROM public.invoices WHERE id = p_invoice_id LIMIT 1;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Invoice tidak ditemukan');
  END IF;

  IF v_inv.status = 'void' THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Invoice sudah tidak berlaku (void)');
  END IF;

  v_tx_time := to_char(now() AT TIME ZONE 'Asia/Jakarta', 'HH24:MI');

  IF p_mode = 'instant_gateway' THEN
    v_next_status := 'paid'::public.invoice_status;
    UPDATE public.invoices
    SET status = v_next_status,
        paid_on = CURRENT_DATE,
        payment_method = COALESCE(NULLIF(trim(p_method), ''), 'QRIS Dinamis (Sandbox)'),
        overdue_days = 0
    WHERE id = p_invoice_id;

    IF v_inv.room_id IS NOT NULL THEN
      UPDATE public.rooms SET current_status = 'paid'::public.room_status WHERE id = v_inv.room_id;
    END IF;
  ELSE
    v_next_status := 'verify'::public.invoice_status;
    UPDATE public.invoices
    SET status = v_next_status,
        payment_method = COALESCE(NULLIF(trim(p_method), ''), 'Transfer Bank')
    WHERE id = p_invoice_id;

    IF v_inv.room_id IS NOT NULL THEN
      UPDATE public.rooms SET current_status = 'verify'::public.room_status WHERE id = v_inv.room_id;
    END IF;

    DELETE FROM public.payment_proofs WHERE invoice_id = p_invoice_id;
    INSERT INTO public.payment_proofs(invoice_id, image_url, tx_time, bank_ref_no)
    VALUES (
      p_invoice_id,
      'sandbox/uploaded-proof.png',
      v_tx_time,
      COALESCE(NULLIF(trim(p_bank_ref), ''), 'SBX-' || to_char(now(), 'YYMMDDHH24MISS'))
    );
  END IF;

  RETURN jsonb_build_object(
    'ok', true,
    'invoice_id', p_invoice_id,
    'status', v_next_status::text
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_public_invoice(text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.submit_public_payment_sandbox(text, text, text, text) TO anon, authenticated;

-- 5. AKTIFKAN SUPABASE REALTIME PADA TABEL INTI (idempotent & aman)
DO $$ DECLARE tbl text; BEGIN
  FOREACH tbl IN ARRAY ARRAY['rooms','invoices','service_tickets','staff_daily_tasks','expenses','wa_outbox','subscriptions','saas_invoices'] LOOP
    BEGIN
      EXECUTE format('ALTER PUBLICATION supabase_realtime ADD TABLE public.%I', tbl);
    EXCEPTION WHEN duplicate_object THEN NULL; WHEN undefined_object THEN NULL;
    END;
  END LOOP;
END $$;
