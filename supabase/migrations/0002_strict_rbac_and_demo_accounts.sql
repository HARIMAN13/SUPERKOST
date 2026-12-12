-- Migration 0002: Isolasi ketat Role Owner/Pemula/Staf vs Admin Platform HQ
-- Cabut seluruh hak platform admin dari akun selain admin@superkost.id
UPDATE public.profiles
SET is_platform_admin = false
WHERE lower(COALESCE(email, '')) <> 'admin@superkost.id';

-- Berikan hak platform admin HANYA kepada admin@superkost.id
UPDATE public.profiles
SET is_platform_admin = true,
    full_name = COALESCE(NULLIF(full_name, 'Pengguna'), 'Tim Pengelola SUPERKOST HQ')
WHERE lower(COALESCE(email, '')) = 'admin@superkost.id';

-- Pastikan akun Staf & Owner Pemula tercatat dengan role yang benar
UPDATE public.profiles
SET role = 'staff'::public.user_role,
    is_platform_admin = false
WHERE lower(COALESCE(email, '')) = 'darto.staf@superkost.id';

UPDATE public.profiles
SET role = 'owner'::public.user_role,
    is_platform_admin = false
WHERE lower(COALESCE(email, '')) IN ('maulana@superkost.id', 'pemula@superkost.id');
