-- Migration 20261213000001: Fix properties INSERT RETURNING RLS (MVCC STABLE snapshot) & restore handle_new_user

-- 1. Pastikan INSERT ... RETURNING pada tabel properties langsung lulus policy SELECT
--    untuk pemilik baru (tanpa menunggu snapshot fungsi STABLE is_property_member).
DROP POLICY IF EXISTS properties_select ON public.properties;
CREATE POLICY properties_select ON public.properties FOR SELECT TO authenticated
  USING (
    owner_id = auth.uid()
    OR public.is_property_member(id)
    OR public.is_platform_admin()
  );

-- 2. Pulihkan fungsi handle_new_user() agar email dan role (owner/staff) tersimpan lengkap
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
    SET email = COALESCE(NULLIF(public.profiles.email, ''), EXCLUDED.email),
        full_name = COALESCE(NULLIF(public.profiles.full_name, ''), EXCLUDED.full_name);
  RETURN NEW;
END;
$$;

-- 3. Lengkapi email pada baris profiles yang masih NULL/kosong
UPDATE public.profiles p
SET email = u.email
FROM auth.users u
WHERE p.id = u.id AND (p.email IS NULL OR p.email = '');
