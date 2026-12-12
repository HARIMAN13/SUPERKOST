-- Migration 0001: Tambah kolom profil usaha kos untuk alur Pendaftaran & Onboarding
ALTER TABLE public.properties ADD COLUMN IF NOT EXISTS kos_type varchar(20) NOT NULL DEFAULT 'Campur';
ALTER TABLE public.properties ADD COLUMN IF NOT EXISTS address text;
ALTER TABLE public.properties ADD COLUMN IF NOT EXISTS billing_cycle varchar(20) NOT NULL DEFAULT 'monthly';
ALTER TABLE public.properties ADD COLUMN IF NOT EXISTS business_description text;
ALTER TABLE public.properties ADD COLUMN IF NOT EXISTS bank_accounts jsonb NOT NULL DEFAULT '[]'::jsonb;

-- Pastikan deskripsi properti awal Maulana terisi rapi jika masih kosong
UPDATE public.properties
SET
  kos_type = COALESCE(NULLIF(kos_type, ''), 'Campur'),
  address = COALESCE(NULLIF(address, ''), area),
  billing_cycle = COALESCE(NULLIF(billing_cycle, ''), 'monthly'),
  business_description = COALESCE(
    NULLIF(business_description, ''),
    'Kos modern area Surabaya Timur dengan manajemen deposit escrow & tagihan 4 bank.'
  )
WHERE slug IN ('mulyorejo', 'gubeng');
