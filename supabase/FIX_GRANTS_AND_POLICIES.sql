-- ============================================================================
-- SUPERKOST — PATCH GRANT, HARDENING RLS, SAAS PLATFORM ADMIN & CHECKOUT RPCs
-- Jalankan 1x di Supabase Dashboard -> SQL Editor -> New Query -> Run
-- Idempotent & aman dijalankan ulang kapan saja.
-- ============================================================================

-- 1. IDENTITAS PLATFORM ADMIN & EMAIL PROFIL
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS is_platform_admin boolean NOT NULL DEFAULT false;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS email varchar(255);

-- Pastikan user Auth yang sudah dibuat di Supabase Dashboard memiliki baris profil lengkap
INSERT INTO public.profiles(id, full_name, role, email)
SELECT
  u.id,
  CASE
    WHEN lower(u.email) = 'admin@superkost.id' THEN 'Tim Pengelola SUPERKOST HQ'
    WHEN lower(u.email) = 'darto.staf@superkost.id' THEN 'Pak Darto (Penjaga Kost)'
    WHEN lower(u.email) = 'maulana@superkost.id' THEN 'Muhamad Maulana Rizki'
    ELSE COALESCE(u.raw_user_meta_data->>'full_name', split_part(COALESCE(u.email,''),'@',1), 'Pengguna')
  END,
  CASE
    WHEN lower(u.email) = 'darto.staf@superkost.id' THEN 'staff'::public.user_role
    ELSE 'owner'::public.user_role
  END,
  u.email
FROM auth.users u
ON CONFLICT (id) DO UPDATE
  SET email = COALESCE(public.profiles.email, EXCLUDED.email);

UPDATE public.profiles p
SET email = u.email
FROM auth.users u
WHERE p.id = u.id AND (p.email IS NULL OR p.email = '');

ALTER TABLE public.properties ADD COLUMN IF NOT EXISTS kos_type varchar(20) NOT NULL DEFAULT 'Campur';
ALTER TABLE public.properties ADD COLUMN IF NOT EXISTS address text;
ALTER TABLE public.properties ADD COLUMN IF NOT EXISTS billing_cycle varchar(20) NOT NULL DEFAULT 'monthly';
ALTER TABLE public.properties ADD COLUMN IF NOT EXISTS business_description text;
ALTER TABLE public.properties ADD COLUMN IF NOT EXISTS bank_accounts jsonb NOT NULL DEFAULT '[]'::jsonb;

-- Isolasi Ketat Role: HANYA admin@superkost.id yang menjadi Platform Admin
UPDATE public.profiles
SET is_platform_admin = false
WHERE lower(COALESCE(email, '')) <> 'admin@superkost.id';

UPDATE public.profiles
SET is_platform_admin = true,
    full_name = COALESCE(NULLIF(full_name, 'Pengguna'), 'Tim Pengelola SUPERKOST HQ')
WHERE lower(email) = 'admin@superkost.id';

UPDATE public.profiles
SET role = 'staff'::public.user_role,
    is_platform_admin = false
WHERE lower(email) = 'darto.staf@superkost.id';

UPDATE public.profiles
SET role = 'owner'::public.user_role,
    is_platform_admin = false
WHERE lower(email) IN ('maulana@superkost.id', 'pemula@superkost.id');

CREATE OR REPLACE FUNCTION public.is_platform_admin() RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND is_platform_admin = true
  );
$$;

CREATE OR REPLACE FUNCTION public.handle_new_user() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_role public.user_role;
BEGIN
  v_role := CASE
    WHEN lower(COALESCE(NEW.raw_user_meta_data->>'role', '')) = 'staff' THEN 'staff'::public.user_role
    ELSE 'owner'::public.user_role
  END;

  INSERT INTO public.profiles(id, full_name, phone, role, email)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(COALESCE(NEW.email,''),'@',1), 'Pengguna'),
    NULLIF(NEW.raw_user_meta_data->>'phone',''),
    v_role,
    NEW.email
  )
  ON CONFLICT (id) DO UPDATE
    SET email = COALESCE(public.profiles.email, EXCLUDED.email);
  RETURN NEW;
END;
$$;

-- 2. TABEL LANGGANAN SAAS & INVOICE LANGGANAN (Komersialisasi B2B SaaS)
CREATE TABLE IF NOT EXISTS public.subscriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  property_id uuid NOT NULL UNIQUE REFERENCES public.properties(id) ON DELETE CASCADE,
  plan_code varchar(30) NOT NULL DEFAULT 'trial' CHECK(plan_code IN ('trial','monthly','yearly')),
  status varchar(30) NOT NULL DEFAULT 'trialing',
  price_amount numeric(12,2) NOT NULL DEFAULT 0 CHECK(price_amount >= 0),
  trial_ends_at date NOT NULL DEFAULT (CURRENT_DATE + 14),
  current_period_end date NOT NULL DEFAULT (CURRENT_DATE + 14),
  payment_method varchar(50),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Pastikan CHECK constraint status mendukung 'suspended'
DO $$
DECLARE c record;
BEGIN
  FOR c IN
    SELECT conname FROM pg_constraint
    WHERE conrelid = 'public.subscriptions'::regclass
      AND contype = 'c'
      AND pg_get_constraintdef(oid) ILIKE '%status%'
  LOOP
    EXECUTE format('ALTER TABLE public.subscriptions DROP CONSTRAINT %I', c.conname);
  END LOOP;
  ALTER TABLE public.subscriptions
    ADD CONSTRAINT subscriptions_status_check
    CHECK (status IN ('trialing','active','paused','past_due','suspended'));
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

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

-- Auto-provisioning Trial 14 Hari setiap properti baru dibuat
CREATE OR REPLACE FUNCTION public.handle_property_created() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.subscriptions(property_id, plan_code, status, price_amount, trial_ends_at, current_period_end)
  VALUES (NEW.id, 'trial', 'trialing', 0, CURRENT_DATE + 14, CURRENT_DATE + 14)
  ON CONFLICT (property_id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_property_create_trial ON public.properties;
CREATE TRIGGER trg_property_create_trial
  AFTER INSERT ON public.properties
  FOR EACH ROW EXECUTE FUNCTION public.handle_property_created();

-- Seed langganan trial 14 hari default untuk properti yang sudah ada
INSERT INTO public.subscriptions(property_id, plan_code, status, price_amount, trial_ends_at, current_period_end)
SELECT id, 'trial', 'trialing', 0, CURRENT_DATE + 14, CURRENT_DATE + 14
FROM public.properties
ON CONFLICT(property_id) DO NOTHING;

-- 3. TABEL PLATFORM SAAS TAMBAHAN (Plans, Promos, Staff Invites, Support Tickets, Audit Logs)
CREATE TABLE IF NOT EXISTS public.subscription_plans (
  code varchar(30) PRIMARY KEY,
  name varchar(120) NOT NULL,
  price_amount numeric(12,2) NOT NULL CHECK(price_amount >= 0),
  billing_cycle_days int NOT NULL CHECK(billing_cycle_days > 0),
  is_active boolean NOT NULL DEFAULT true,
  updated_at timestamptz NOT NULL DEFAULT now()
);

INSERT INTO public.subscription_plans(code, name, price_amount, billing_cycle_days, is_active) VALUES
  ('monthly', 'Lisensi Bulanan — SUPERKOST Pro', 149000, 30, true),
  ('yearly', 'Lisensi 1 Tahun Penuh — SUPERKOST Pro', 1490000, 365, true)
ON CONFLICT(code) DO NOTHING;

CREATE TABLE IF NOT EXISTS public.promo_codes (
  code varchar(40) PRIMARY KEY,
  description text,
  discount_type varchar(15) NOT NULL CHECK(discount_type IN ('percent','fixed')),
  discount_value numeric(12,2) NOT NULL CHECK(discount_value >= 0),
  max_uses int NOT NULL DEFAULT 100,
  used_count int NOT NULL DEFAULT 0,
  valid_until date NOT NULL DEFAULT '2027-12-31',
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

INSERT INTO public.promo_codes(code, description, discount_type, discount_value, max_uses, valid_until, is_active) VALUES
  ('UNAIR2026', 'Diskon 20% Mitra Uji Coba Kampus & Komunitas', 'percent', 20, 100, '2027-12-31', true),
  ('EARLYBIRD50', 'Potongan Langsung Rp50.000 Pembayaran Pertama', 'fixed', 50000, 100, '2027-12-31', true)
ON CONFLICT(code) DO NOTHING;

CREATE TABLE IF NOT EXISTS public.staff_invitations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  property_id uuid NOT NULL REFERENCES public.properties(id) ON DELETE CASCADE,
  invite_code varchar(32) UNIQUE NOT NULL,
  invited_email varchar(255),
  role public.user_role NOT NULL DEFAULT 'staff' CHECK(role IN ('manager','staff')),
  status varchar(20) NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','accepted','revoked')),
  created_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.support_tickets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  property_id uuid REFERENCES public.properties(id) ON DELETE CASCADE,
  user_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  subject varchar(200) NOT NULL,
  category varchar(50) NOT NULL DEFAULT 'Billing',
  message text NOT NULL,
  priority varchar(20) NOT NULL DEFAULT 'normal' CHECK(priority IN ('normal','high','urgent')),
  status varchar(20) NOT NULL DEFAULT 'open' CHECK(status IN ('open','in_progress','resolved')),
  admin_reply text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.audit_logs (
  id bigserial PRIMARY KEY,
  actor_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  actor_email varchar(255),
  actor_role varchar(30),
  property_id uuid REFERENCES public.properties(id) ON DELETE SET NULL,
  action varchar(100) NOT NULL,
  target_table varchar(60),
  target_id text,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 4. ROW LEVEL SECURITY (HARDENING BILLING & PLATFORM ADMIN ACCESS)
ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.saas_invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subscription_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.promo_codes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.staff_invitations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.support_tickets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- Subscriptions & SaaS Invoices: SELECT untuk member/admin, WRITE HANYA Platform Admin / RPC / Service Role
DROP POLICY IF EXISTS subscriptions_select ON public.subscriptions;
DROP POLICY IF EXISTS subscriptions_write ON public.subscriptions;
CREATE POLICY subscriptions_select ON public.subscriptions FOR SELECT TO authenticated
  USING (public.is_property_member(property_id) OR public.is_platform_admin());
CREATE POLICY subscriptions_write ON public.subscriptions FOR ALL TO authenticated
  USING (public.is_platform_admin())
  WITH CHECK (public.is_platform_admin());

DROP POLICY IF EXISTS saas_invoices_select ON public.saas_invoices;
DROP POLICY IF EXISTS saas_invoices_write ON public.saas_invoices;
CREATE POLICY saas_invoices_select ON public.saas_invoices FOR SELECT TO authenticated
  USING (public.is_property_member(property_id) OR public.is_platform_admin());
CREATE POLICY saas_invoices_write ON public.saas_invoices FOR ALL TO authenticated
  USING (public.is_platform_admin())
  WITH CHECK (public.is_platform_admin());

-- Subscription Plans & Promo Codes
DROP POLICY IF EXISTS subscription_plans_select ON public.subscription_plans;
DROP POLICY IF EXISTS subscription_plans_write ON public.subscription_plans;
CREATE POLICY subscription_plans_select ON public.subscription_plans FOR SELECT TO authenticated USING (true);
CREATE POLICY subscription_plans_write ON public.subscription_plans FOR ALL TO authenticated
  USING (public.is_platform_admin()) WITH CHECK (public.is_platform_admin());

DROP POLICY IF EXISTS promo_codes_select ON public.promo_codes;
DROP POLICY IF EXISTS promo_codes_write ON public.promo_codes;
CREATE POLICY promo_codes_select ON public.promo_codes FOR SELECT TO authenticated USING (true);
CREATE POLICY promo_codes_write ON public.promo_codes FOR ALL TO authenticated
  USING (public.is_platform_admin()) WITH CHECK (public.is_platform_admin());

-- Staff Invitations
DROP POLICY IF EXISTS staff_invitations_select ON public.staff_invitations;
DROP POLICY IF EXISTS staff_invitations_write ON public.staff_invitations;
CREATE POLICY staff_invitations_select ON public.staff_invitations FOR SELECT TO authenticated
  USING (public.is_property_owner(property_id) OR public.is_platform_admin());
CREATE POLICY staff_invitations_write ON public.staff_invitations FOR ALL TO authenticated
  USING (public.is_property_owner(property_id) OR public.is_platform_admin())
  WITH CHECK (public.is_property_owner(property_id) OR public.is_platform_admin());

-- Support Tickets
DROP POLICY IF EXISTS support_tickets_select ON public.support_tickets;
DROP POLICY IF EXISTS support_tickets_insert ON public.support_tickets;
DROP POLICY IF EXISTS support_tickets_update ON public.support_tickets;
CREATE POLICY support_tickets_select ON public.support_tickets FOR SELECT TO authenticated
  USING (public.is_platform_admin() OR (property_id IS NOT NULL AND public.is_property_member(property_id)) OR user_id = auth.uid());
CREATE POLICY support_tickets_insert ON public.support_tickets FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid() AND (property_id IS NULL OR public.is_property_member(property_id)));
CREATE POLICY support_tickets_update ON public.support_tickets FOR UPDATE TO authenticated
  USING (public.is_platform_admin()) WITH CHECK (public.is_platform_admin());

-- Audit Logs
DROP POLICY IF EXISTS audit_logs_select ON public.audit_logs;
DROP POLICY IF EXISTS audit_logs_insert ON public.audit_logs;
CREATE POLICY audit_logs_select ON public.audit_logs FOR SELECT TO authenticated
  USING (public.is_platform_admin() OR (property_id IS NOT NULL AND public.is_property_owner(property_id)));
CREATE POLICY audit_logs_insert ON public.audit_logs FOR INSERT TO authenticated
  WITH CHECK (actor_id = auth.uid() OR actor_id IS NULL);

-- Perluas SELECT pada profiles, properties, property_members, rooms untuk Platform Admin (jaga privasi PII tenants)
DROP POLICY IF EXISTS profiles_select ON public.profiles;
CREATE POLICY profiles_select ON public.profiles FOR SELECT TO authenticated
  USING (
    id = auth.uid()
    OR public.is_platform_admin()
    OR EXISTS (
      SELECT 1
      FROM public.property_members pm_self
      JOIN public.property_members pm_target ON pm_self.property_id = pm_target.property_id
      WHERE pm_self.user_id = auth.uid() AND pm_target.user_id = profiles.id
    )
  );

DROP POLICY IF EXISTS properties_select ON public.properties;
CREATE POLICY properties_select ON public.properties FOR SELECT TO authenticated
  USING (owner_id = auth.uid() OR public.is_property_member(id) OR public.is_platform_admin());

DROP POLICY IF EXISTS property_members_select ON public.property_members;
CREATE POLICY property_members_select ON public.property_members FOR SELECT TO authenticated
  USING (public.is_property_member(property_id) OR public.is_platform_admin());

DROP POLICY IF EXISTS rooms_select ON public.rooms;
CREATE POLICY rooms_select ON public.rooms FOR SELECT TO authenticated
  USING (public.is_property_member(property_id) OR public.is_platform_admin());

DROP POLICY IF EXISTS wa_outbox_insert ON public.wa_outbox;
CREATE POLICY wa_outbox_insert ON public.wa_outbox FOR INSERT TO authenticated
  WITH CHECK (public.is_property_member(property_id));

-- 5. HAK AKSES SCHEMA & TABEL POSTGRESQL
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
REVOKE ALL ON ALL TABLES IN SCHEMA public FROM anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO authenticated;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA public TO authenticated;
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO service_role;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO service_role;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA public TO service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL PRIVILEGES ON TABLES TO service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL PRIVILEGES ON SEQUENCES TO service_role;

-- 6. RPC TERKONTROL: BILLING SAAS, ADMIN CONSOLE & STAFF INVITATION
CREATE OR REPLACE FUNCTION public.sandbox_upgrade_subscription(
  p_property_id uuid,
  p_plan_code text,
  p_payment_method text,
  p_promo_code text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_plan public.subscription_plans%ROWTYPE;
  v_promo public.promo_codes%ROWTYPE;
  v_amount numeric(12,2);
  v_discount numeric(12,2) := 0;
  v_next_end date;
  v_inv_id text;
  v_gw_ref text;
  v_actor_email text;
BEGIN
  IF NOT (public.is_property_owner(p_property_id) OR public.is_platform_admin()) THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Hanya Owner properti atau Admin Platform yang dapat memperpanjang langganan.');
  END IF;

  SELECT * INTO v_plan FROM public.subscription_plans WHERE code = p_plan_code AND is_active = true LIMIT 1;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Paket langganan tidak ditemukan atau tidak aktif.');
  END IF;

  v_amount := v_plan.price_amount;

  IF NULLIF(trim(COALESCE(p_promo_code, '')), '') IS NOT NULL THEN
    SELECT * INTO v_promo
    FROM public.promo_codes
    WHERE code = upper(trim(p_promo_code))
      AND is_active = true
      AND valid_until >= CURRENT_DATE
      AND used_count < max_uses
    LIMIT 1;
    IF FOUND THEN
      IF v_promo.discount_type = 'percent' THEN
        v_discount := round((v_amount * v_promo.discount_value) / 100.0);
      ELSE
        v_discount := v_promo.discount_value;
      END IF;
      v_amount := GREATEST(0, v_amount - v_discount);
      UPDATE public.promo_codes SET used_count = used_count + 1 WHERE code = v_promo.code;
    END IF;
  END IF;

  v_next_end := CURRENT_DATE + v_plan.billing_cycle_days;
  v_inv_id := 'SAAS/' || to_char(now(), 'YYMM') || '/' || floor(1000 + random() * 8999)::int;
  v_gw_ref := 'SBX-PG-' || floor(100000 + random() * 899999)::int;

  INSERT INTO public.subscriptions(property_id, plan_code, status, price_amount, current_period_end, payment_method, updated_at)
  VALUES (p_property_id, p_plan_code, 'active', v_amount, v_next_end, COALESCE(NULLIF(trim(p_payment_method),''), 'QRIS Dinamis (Sandbox Gateway)'), now())
  ON CONFLICT (property_id) DO UPDATE SET
    plan_code = EXCLUDED.plan_code,
    status = 'active',
    price_amount = EXCLUDED.price_amount,
    current_period_end = EXCLUDED.current_period_end,
    payment_method = EXCLUDED.payment_method,
    updated_at = now();

  INSERT INTO public.saas_invoices(id, property_id, plan_code, amount, payment_method, gateway_ref, status, paid_at)
  VALUES (v_inv_id, p_property_id, p_plan_code, v_amount, COALESCE(NULLIF(trim(p_payment_method),''), 'QRIS Dinamis (Sandbox Gateway)'), v_gw_ref, 'paid', now());

  SELECT email INTO v_actor_email FROM public.profiles WHERE id = auth.uid();
  INSERT INTO public.audit_logs(actor_id, actor_email, actor_role, property_id, action, target_table, target_id, metadata)
  VALUES (auth.uid(), v_actor_email, 'owner', p_property_id, 'saas_subscription_upgraded', 'subscriptions', p_property_id::text,
    jsonb_build_object('plan', p_plan_code, 'amount', v_amount, 'promo', p_promo_code, 'invoice_id', v_inv_id));

  RETURN jsonb_build_object(
    'ok', true,
    'invoice_id', v_inv_id,
    'amount', v_amount,
    'current_period_end', v_next_end,
    'gateway_ref', v_gw_ref
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.toggle_pause_subscription(p_property_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_sub public.subscriptions%ROWTYPE;
  v_next text;
  v_actor_email text;
BEGIN
  IF NOT (public.is_property_owner(p_property_id) OR public.is_platform_admin()) THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Akses ditolak');
  END IF;

  SELECT * INTO v_sub FROM public.subscriptions WHERE property_id = p_property_id LIMIT 1;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Data langganan tidak ditemukan');
  END IF;
  IF v_sub.status = 'suspended' THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Akun disuspend oleh Pengelola SUPERKOST. Hubungi support.');
  END IF;

  v_next := CASE WHEN v_sub.status = 'paused' THEN 'active' ELSE 'paused' END;
  UPDATE public.subscriptions SET status = v_next, updated_at = now() WHERE property_id = p_property_id;

  SELECT email INTO v_actor_email FROM public.profiles WHERE id = auth.uid();
  INSERT INTO public.audit_logs(actor_id, actor_email, actor_role, property_id, action, target_table, target_id, metadata)
  VALUES (auth.uid(), v_actor_email, 'owner', p_property_id, 'saas_subscription_pause_toggled', 'subscriptions', p_property_id::text,
    jsonb_build_object('status', v_next));

  RETURN jsonb_build_object('ok', true, 'status', v_next);
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_update_subscription(
  p_property_id uuid,
  p_action text,
  p_days int DEFAULT 7
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_sub public.subscriptions%ROWTYPE;
  v_actor_email text;
  v_inv_id text;
BEGIN
  IF NOT public.is_platform_admin() THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Akses ditolak: hanya Super Admin SUPERKOST.');
  END IF;

  SELECT * INTO v_sub FROM public.subscriptions WHERE property_id = p_property_id LIMIT 1;
  IF NOT FOUND THEN
    INSERT INTO public.subscriptions(property_id, plan_code, status, price_amount, trial_ends_at, current_period_end)
    VALUES (p_property_id, 'trial', 'trialing', 0, CURRENT_DATE + 14, CURRENT_DATE + 14)
    RETURNING * INTO v_sub;
  END IF;

  IF p_action = 'extend_trial' THEN
    UPDATE public.subscriptions
    SET status = 'trialing',
        plan_code = 'trial',
        trial_ends_at = GREATEST(v_sub.trial_ends_at, CURRENT_DATE) + GREATEST(1, p_days),
        current_period_end = GREATEST(v_sub.current_period_end, CURRENT_DATE) + GREATEST(1, p_days),
        updated_at = now()
    WHERE property_id = p_property_id;
  ELSIF p_action IN ('activate_monthly', 'activate_yearly') THEN
    v_inv_id := 'SAAS/ADM/' || floor(1000 + random() * 8999)::int;
    UPDATE public.subscriptions
    SET plan_code = CASE WHEN p_action = 'activate_yearly' THEN 'yearly' ELSE 'monthly' END,
        status = 'active',
        price_amount = CASE WHEN p_action = 'activate_yearly' THEN 1490000 ELSE 149000 END,
        current_period_end = CURRENT_DATE + CASE WHEN p_action = 'activate_yearly' THEN 365 ELSE 30 END,
        payment_method = 'Aktivasi Manual Admin HQ',
        updated_at = now()
    WHERE property_id = p_property_id;

    INSERT INTO public.saas_invoices(id, property_id, plan_code, amount, payment_method, gateway_ref, status)
    VALUES (
      v_inv_id,
      p_property_id,
      CASE WHEN p_action = 'activate_yearly' THEN 'yearly' ELSE 'monthly' END,
      CASE WHEN p_action = 'activate_yearly' THEN 1490000 ELSE 149000 END,
      'Aktivasi Manual Admin HQ',
      'ADM-MAN-' || to_char(now(), 'YYMMDDHH24MI'),
      'paid'
    );
  ELSIF p_action = 'pause' THEN
    UPDATE public.subscriptions SET status = 'paused', updated_at = now() WHERE property_id = p_property_id;
  ELSIF p_action = 'suspend' THEN
    UPDATE public.subscriptions SET status = 'suspended', updated_at = now() WHERE property_id = p_property_id;
  ELSIF p_action = 'unsuspend' THEN
    UPDATE public.subscriptions
    SET status = CASE WHEN v_sub.plan_code = 'trial' THEN 'trialing' ELSE 'active' END,
        updated_at = now()
    WHERE property_id = p_property_id;
  ELSE
    RETURN jsonb_build_object('ok', false, 'error', 'Aksi admin tidak dikenal');
  END IF;

  SELECT email INTO v_actor_email FROM public.profiles WHERE id = auth.uid();
  INSERT INTO public.audit_logs(actor_id, actor_email, actor_role, property_id, action, target_table, target_id, metadata)
  VALUES (auth.uid(), v_actor_email, 'super_admin', p_property_id, 'admin_' || p_action, 'subscriptions', p_property_id::text,
    jsonb_build_object('days', p_days, 'invoice_id', v_inv_id));

  RETURN jsonb_build_object('ok', true, 'action', p_action);
END;
$$;

CREATE OR REPLACE FUNCTION public.accept_staff_invite(p_code text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_inv public.staff_invitations%ROWTYPE;
  v_uid uuid := auth.uid();
  v_email text;
BEGIN
  IF v_uid IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Silakan login atau daftar terlebih dahulu.');
  END IF;

  SELECT * INTO v_inv
  FROM public.staff_invitations
  WHERE invite_code = upper(trim(COALESCE(p_code, '')))
    AND status = 'pending'
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Kode undangan tidak ditemukan atau sudah tidak berlaku.');
  END IF;

  INSERT INTO public.property_members(property_id, user_id, role)
  VALUES (v_inv.property_id, v_uid, v_inv.role)
  ON CONFLICT (property_id, user_id) DO UPDATE SET role = EXCLUDED.role;

  UPDATE public.staff_invitations SET status = 'accepted' WHERE id = v_inv.id;

  SELECT email INTO v_email FROM public.profiles WHERE id = v_uid;
  UPDATE public.profiles
  SET role = v_inv.role
  WHERE id = v_uid AND is_platform_admin = false;

  INSERT INTO public.audit_logs(actor_id, actor_email, actor_role, property_id, action, target_table, target_id, metadata)
  VALUES (v_uid, v_email, v_inv.role::text, v_inv.property_id, 'staff_invite_accepted', 'property_members', v_inv.invite_code,
    jsonb_build_object('role', v_inv.role::text));

  RETURN jsonb_build_object('ok', true, 'property_id', v_inv.property_id, 'role', v_inv.role::text);
END;
$$;

-- 7. PUBLIC TENANT PAYMENT CHECKOUT RPCs (Tanpa buka tabel ke anon)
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
GRANT EXECUTE ON FUNCTION public.sandbox_upgrade_subscription(uuid, text, text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.toggle_pause_subscription(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_update_subscription(uuid, text, int) TO authenticated;
GRANT EXECUTE ON FUNCTION public.accept_staff_invite(text) TO authenticated;

-- 8. AKTIFKAN SUPABASE REALTIME PADA TABEL INTI & PLATFORM
DO $$ DECLARE tbl text; BEGIN
  FOREACH tbl IN ARRAY ARRAY['rooms','invoices','service_tickets','staff_daily_tasks','expenses','wa_outbox','subscriptions','saas_invoices','staff_invitations','support_tickets','subscription_plans','promo_codes'] LOOP
    BEGIN
      EXECUTE format('ALTER PUBLICATION supabase_realtime ADD TABLE public.%I', tbl);
    EXCEPTION WHEN duplicate_object THEN NULL; WHEN undefined_object THEN NULL;
    END;
  END LOOP;
END $$;

-- 9. SEED DATA DEMO 4 AKTOR (STAF, BILLING HQ, UNDANGAN /join, TIKET BANTUAN & AUDIT LOG)
DO $$
DECLARE
  v_mulyorejo uuid;
  v_gubeng uuid;
  v_owner uuid;
  v_staff uuid;
BEGIN
  SELECT id INTO v_mulyorejo FROM public.properties WHERE slug = 'mulyorejo' LIMIT 1;
  SELECT id INTO v_gubeng FROM public.properties WHERE slug = 'gubeng' LIMIT 1;
  SELECT id INTO v_owner FROM public.profiles WHERE lower(email) = 'maulana@superkost.id' LIMIT 1;
  SELECT id INTO v_staff FROM public.profiles WHERE lower(email) = 'darto.staf@superkost.id' LIMIT 1;

  -- Tautkan Pak Darto (Staf) ke semua properti milik Owner demo
  IF v_staff IS NOT NULL THEN
    INSERT INTO public.property_members(property_id, user_id, role)
    SELECT p.id, v_staff, 'staff'::public.user_role
    FROM public.properties p
    WHERE v_owner IS NULL OR p.owner_id = v_owner
    ON CONFLICT (property_id, user_id) DO NOTHING;
  END IF;

  -- Kost Mulyorejo Asri -> Lisensi Tahunan Aktif + 1 Invoice SaaS
  IF v_mulyorejo IS NOT NULL THEN
    UPDATE public.subscriptions
    SET plan_code = 'yearly',
        status = 'active',
        price_amount = 1490000,
        current_period_end = CURRENT_DATE + 365,
        payment_method = COALESCE(payment_method, 'QRIS Dinamis (Sandbox Gateway)')
    WHERE property_id = v_mulyorejo AND plan_code = 'trial';

    INSERT INTO public.saas_invoices(id, property_id, plan_code, amount, payment_method, gateway_ref, status)
    VALUES (
      'SAAS/2612/1001',
      v_mulyorejo,
      'yearly',
      1490000,
      'QRIS Dinamis (Sandbox Gateway)',
      'SBX-PG-881204',
      'paid'
    )
    ON CONFLICT (id) DO NOTHING;

    INSERT INTO public.staff_invitations(property_id, invite_code, invited_email, role, status, created_by)
    VALUES (
      v_mulyorejo,
      'SK-DEMO26',
      'staf.baru@superkost.id',
      'staff'::public.user_role,
      'pending',
      v_owner
    )
    ON CONFLICT (invite_code) DO NOTHING;

    IF NOT EXISTS (
      SELECT 1 FROM public.support_tickets
      WHERE property_id = v_mulyorejo AND subject = 'Bantuan migrasi data 30 kamar & setting multi-bank'
    ) THEN
      INSERT INTO public.support_tickets(property_id, user_id, subject, category, message, priority, status)
      VALUES (
        v_mulyorejo,
        v_owner,
        'Bantuan migrasi data 30 kamar & setting multi-bank',
        'Onboarding',
        'Mohon verifikasi konfigurasi 4 rekening (BCA/Mandiri/BRI/BNI) serta template WA tagihan otomatis.',
        'high',
        'open'
      );
    END IF;
  END IF;

  -- Kost Gubeng Jaya -> Trial sisa 2 hari agar Radar Trial <= 3 Hari langsung menyala di /admin
  IF v_gubeng IS NOT NULL THEN
    UPDATE public.subscriptions
    SET plan_code = 'trial',
        status = 'trialing',
        price_amount = 0,
        trial_ends_at = CURRENT_DATE + 2,
        current_period_end = CURRENT_DATE + 2
    WHERE property_id = v_gubeng AND plan_code = 'trial';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM public.audit_logs LIMIT 1) THEN
    INSERT INTO public.audit_logs(actor_id, actor_email, actor_role, property_id, action, target_table, target_id, metadata)
    VALUES
      (v_owner, 'maulana@superkost.id', 'owner', v_mulyorejo, 'saas_subscription_upgraded', 'subscriptions', 'SAAS/2612/1001', '{"plan":"yearly","amount":1490000}'::jsonb),
      (NULL, 'admin@superkost.id', 'super_admin', v_gubeng, 'trial_monitoring_flagged', 'subscriptions', 'gubeng', '{"days_left":2}'::jsonb);
  END IF;
END $$;
