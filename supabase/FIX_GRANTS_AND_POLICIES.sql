-- ============================================================================
-- SUPERKOST — PATCH GRANT, WA_OUTBOX INSERT POLICY & REALTIME PUBLICATION
-- Jalankan 1x di Supabase Dashboard -> SQL Editor -> New Query -> Run
-- Mengatasi: "permission denied for table properties" sekaligus menjaga role anon tetap terblokir.
-- ============================================================================

-- 1. Hak akses schema & tabel PostgreSQL (anon diblokir total, authenticated disaring ketat oleh RLS)
GRANT USAGE ON SCHEMA public TO anon, authenticated;
REVOKE ALL ON ALL TABLES IN SCHEMA public FROM anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO authenticated;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA public TO authenticated;

-- 2. Izinkan member properti (Owner/Staf terautentikasi) menulis log ke wa_outbox
DROP POLICY IF EXISTS wa_outbox_insert ON public.wa_outbox;
CREATE POLICY wa_outbox_insert ON public.wa_outbox FOR INSERT TO authenticated
  WITH CHECK (public.is_property_member(property_id));

-- 3. Aktifkan Supabase Realtime pada tabel operasional inti (idempotent & aman)
DO $$ DECLARE tbl text; BEGIN
  FOREACH tbl IN ARRAY ARRAY['rooms','invoices','service_tickets','staff_daily_tasks','expenses','wa_outbox'] LOOP
    BEGIN
      EXECUTE format('ALTER PUBLICATION supabase_realtime ADD TABLE public.%I', tbl);
    EXCEPTION WHEN duplicate_object THEN NULL; WHEN undefined_object THEN NULL;
    END;
  END LOOP;
END $$;
