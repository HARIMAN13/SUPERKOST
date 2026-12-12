-- Migration 20261212000001: Grant service_role privileges & restore Platform Admin RLS
-- Dijalankan setelah 20250101000007_rls_policies.sql & 20250101000010_seed_data.sql

-- 1. Hak akses schema & tabel PostgreSQL (penting untuk service_role API & CLI seeder)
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

-- 2. Pastikan fungsi is_platform_admin() aktif sebelum membuat policy
CREATE OR REPLACE FUNCTION public.is_platform_admin() RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND is_platform_admin = true
  );
$$;

-- 3. Pulihkan policy SELECT Platform Admin (tetap menjaga privasi PII tabel tenants)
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
  USING (public.is_property_member(id) OR public.is_platform_admin());

DROP POLICY IF EXISTS property_members_select ON public.property_members;
CREATE POLICY property_members_select ON public.property_members FOR SELECT TO authenticated
  USING (public.is_property_member(property_id) OR public.is_platform_admin());

DROP POLICY IF EXISTS rooms_select ON public.rooms;
CREATE POLICY rooms_select ON public.rooms FOR SELECT TO authenticated
  USING (public.is_property_member(property_id) OR public.is_platform_admin());

DROP POLICY IF EXISTS wa_outbox_insert ON public.wa_outbox;
CREATE POLICY wa_outbox_insert ON public.wa_outbox FOR INSERT TO authenticated
  WITH CHECK (public.is_property_member(property_id));

-- 4. Lengkapi metadata profil usaha untuk properti demo awal
UPDATE public.properties
SET
  kos_type = COALESCE(NULLIF(kos_type, ''), 'Campur'),
  address = COALESCE(NULLIF(address, ''), area),
  billing_cycle = COALESCE(NULLIF(billing_cycle, ''), 'monthly'),
  business_description = COALESCE(
    NULLIF(business_description, ''),
    CASE
      WHEN slug = 'mulyorejo' THEN 'Kos 3 lantai modern area UNAIR C dengan manajemen deposit escrow & tagihan 4 rekening bank.'
      ELSE 'Kos strategis Surabaya Pusat dengan penagihan WhatsApp otomatis & buku kas transparan.'
    END
  )
WHERE slug IN ('mulyorejo', 'dharmawangsa');

-- Pastikan setiap properti memiliki baris langganan default
INSERT INTO public.subscriptions(property_id, plan_code, status, price_amount, trial_ends_at, current_period_end)
SELECT id, 'trial', 'trialing', 0, CURRENT_DATE + 14, CURRENT_DATE + 14
FROM public.properties
ON CONFLICT (property_id) DO NOTHING;

-- 5. Tegakkan isolasi peran ketat (HANYA admin@superkost.id sebagai Platform Admin)
UPDATE public.profiles
SET is_platform_admin = false
WHERE lower(COALESCE(email, '')) <> 'admin@superkost.id';

UPDATE public.profiles
SET is_platform_admin = true,
    full_name = COALESCE(NULLIF(full_name, 'Pengguna'), 'Tim Pengelola SUPERKOST HQ')
WHERE lower(COALESCE(email, '')) = 'admin@superkost.id';

UPDATE public.profiles
SET role = 'staff'::public.user_role,
    is_platform_admin = false
WHERE lower(COALESCE(email, '')) = 'darto.staf@superkost.id';

UPDATE public.profiles
SET role = 'owner'::public.user_role,
    is_platform_admin = false
WHERE lower(COALESCE(email, '')) IN ('maulana@superkost.id', 'pemula@superkost.id');
