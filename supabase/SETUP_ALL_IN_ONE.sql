-- ============================================================================
-- SUPERKOST — ALL-IN-ONE SUPABASE SETUP & DEMO SEED SCRIPT
-- Jalankan 1x di Supabase Dashboard -> SQL Editor -> New Query -> Run
-- Prasyarat: Buat user Auth `maulana@superkost.id` (dan opsional `darto.staf@superkost.id`)
-- di Authentication -> Users (centang Auto Confirm User) sebelum menjalankan skrip ini.
-- ============================================================================

-- 1. ENUMS
DO $$ BEGIN CREATE TYPE public.user_role AS ENUM ('owner','manager','staff','tenant'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE TYPE public.room_type AS ENUM ('Deluxe','Standard','Superior'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE TYPE public.room_status AS ENUM ('paid','overdue','verify','vacant'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE TYPE public.invoice_status AS ENUM ('paid','verify','overdue','void'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE TYPE public.deposit_status AS ENUM ('locked','dispute','refunded'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE TYPE public.expense_category AS ENUM ('Listrik','Air','Kebersihan','Gaji','Servis AC','Internet','Perbaikan','Lainnya'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE TYPE public.expense_source AS ENUM ('Manual','Tiket Servis','Sistem'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE TYPE public.ticket_category AS ENUM ('AC','Pompa Air & Ledeng','Listrik','Bangunan & Lainnya'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE TYPE public.ticket_status AS ENUM ('open','done'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE TYPE public.wa_rule_id AS ENUM ('h3','h0','late','receipt'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE TYPE public.wa_msg_status AS ENUM ('sending','delivered','read','failed'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- 2. CORE TABLES
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name varchar(150) NOT NULL DEFAULT 'Pengguna',
  phone varchar(30),
  role public.user_role NOT NULL DEFAULT 'owner',
  avatar_url text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.properties (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug varchar(50) UNIQUE NOT NULL,
  name varchar(150) NOT NULL,
  area varchar(100),
  address text,
  default_deposit numeric(12,2) NOT NULL DEFAULT 1000000 CHECK(default_deposit >= 0),
  owner_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  bank_account_info text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.property_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  property_id uuid NOT NULL REFERENCES public.properties(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  role public.user_role NOT NULL DEFAULT 'staff',
  assigned_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(property_id, user_id)
);

CREATE TABLE IF NOT EXISTS public.rooms (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  property_id uuid NOT NULL REFERENCES public.properties(id) ON DELETE CASCADE,
  room_no int NOT NULL,
  floor int NOT NULL,
  type public.room_type NOT NULL DEFAULT 'Standard',
  price numeric(12,2) NOT NULL CHECK(price >= 0),
  is_vip boolean NOT NULL DEFAULT false,
  current_status public.room_status NOT NULL DEFAULT 'vacant',
  UNIQUE(property_id, room_no)
);

CREATE TABLE IF NOT EXISTS public.tenants (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  property_id uuid NOT NULL REFERENCES public.properties(id) ON DELETE CASCADE,
  current_room_id uuid REFERENCES public.rooms(id) ON DELETE SET NULL,
  name varchar(150) NOT NULL,
  phone varchar(30) NOT NULL,
  bank_name varchar(50),
  bank_account varchar(50),
  ktp_url text,
  start_date date NOT NULL,
  due_day int NOT NULL CHECK(due_day BETWEEN 1 AND 28),
  is_active boolean NOT NULL DEFAULT true,
  end_date date
);

CREATE TABLE IF NOT EXISTS public.emergency_contacts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  name varchar(150) NOT NULL,
  relation varchar(80),
  phone varchar(30) NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_rooms_property ON public.rooms(property_id);
CREATE INDEX IF NOT EXISTS idx_tenants_property ON public.tenants(property_id);

-- 3. OPERATIONAL TABLES
CREATE TABLE IF NOT EXISTS public.invoices (
  id varchar(50) PRIMARY KEY,
  property_id uuid NOT NULL REFERENCES public.properties(id) ON DELETE CASCADE,
  room_id uuid REFERENCES public.rooms(id) ON DELETE SET NULL,
  tenant_id uuid REFERENCES public.tenants(id) ON DELETE SET NULL,
  period varchar(50) NOT NULL,
  due_date date NOT NULL,
  amount numeric(12,2) NOT NULL CHECK(amount >= 0),
  status public.invoice_status NOT NULL DEFAULT 'overdue',
  paid_on date,
  payment_method varchar(50),
  overdue_days int NOT NULL DEFAULT 0 CHECK(overdue_days >= 0),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.payment_proofs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_id varchar(50) NOT NULL REFERENCES public.invoices(id) ON DELETE CASCADE,
  image_url text NOT NULL,
  uploaded_at timestamptz NOT NULL DEFAULT now(),
  tx_time varchar(20),
  bank_ref_no varchar(100),
  verified_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  verified_at timestamptz,
  rejection_reason text
);

CREATE TABLE IF NOT EXISTS public.deposits (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  property_id uuid NOT NULL REFERENCES public.properties(id) ON DELETE CASCADE,
  room_id uuid REFERENCES public.rooms(id) ON DELETE SET NULL,
  tenant_id uuid REFERENCES public.tenants(id) ON DELETE SET NULL,
  amount numeric(12,2) NOT NULL CHECK(amount >= 0),
  received_date date NOT NULL,
  status public.deposit_status NOT NULL DEFAULT 'locked',
  refund_amount numeric(12,2) CHECK(refund_amount >= 0),
  refund_bank_info text,
  refund_date date
);

CREATE TABLE IF NOT EXISTS public.deposit_deductions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  deposit_id uuid NOT NULL REFERENCES public.deposits(id) ON DELETE CASCADE,
  item_name varchar(150) NOT NULL,
  amount numeric(12,2) NOT NULL CHECK(amount >= 0),
  evidence_photo_url text
);

CREATE TABLE IF NOT EXISTS public.expenses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  property_id uuid NOT NULL REFERENCES public.properties(id) ON DELETE CASCADE,
  date date NOT NULL,
  category public.expense_category NOT NULL,
  description text NOT NULL,
  amount numeric(12,2) NOT NULL CHECK(amount > 0),
  source public.expense_source NOT NULL DEFAULT 'Manual',
  ticket_id varchar(50),
  created_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_invoices_property_status ON public.invoices(property_id, status);
CREATE INDEX IF NOT EXISTS idx_invoices_due_unpaid ON public.invoices(due_date) WHERE status IN ('overdue','verify');
CREATE INDEX IF NOT EXISTS idx_invoices_tenant ON public.invoices(tenant_id);

-- 4. AUTOMATION & MAINTENANCE TABLES
CREATE TABLE IF NOT EXISTS public.ac_units (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  property_id uuid NOT NULL REFERENCES public.properties(id) ON DELETE CASCADE,
  room_id uuid NOT NULL UNIQUE REFERENCES public.rooms(id) ON DELETE CASCADE,
  brand varchar(50) NOT NULL,
  pk varchar(20) NOT NULL,
  last_service_date date NOT NULL
);

CREATE TABLE IF NOT EXISTS public.room_assets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id uuid NOT NULL REFERENCES public.rooms(id) ON DELETE CASCADE,
  name varchar(100) NOT NULL,
  asset_code varchar(50),
  condition varchar(20) NOT NULL DEFAULT 'ok' CHECK(condition IN ('ok','warn','na')),
  notes text,
  last_checked_date date
);

CREATE TABLE IF NOT EXISTS public.service_tickets (
  id varchar(50) PRIMARY KEY,
  property_id uuid NOT NULL REFERENCES public.properties(id) ON DELETE CASCADE,
  room_id uuid REFERENCES public.rooms(id) ON DELETE SET NULL,
  category public.ticket_category NOT NULL,
  job_title varchar(200) NOT NULL,
  vendor_name varchar(150) NOT NULL,
  scheduled_date date NOT NULL,
  cost numeric(12,2) NOT NULL DEFAULT 0 CHECK(cost >= 0),
  notes text,
  photo_url text,
  status public.ticket_status NOT NULL DEFAULT 'open',
  created_at timestamptz NOT NULL DEFAULT now(),
  completed_at timestamptz
);

DO $$ BEGIN
  ALTER TABLE public.expenses ADD CONSTRAINT fk_expenses_ticket FOREIGN KEY(ticket_id) REFERENCES public.service_tickets(id) ON DELETE SET NULL;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

CREATE TABLE IF NOT EXISTS public.staff_daily_tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  property_id uuid NOT NULL REFERENCES public.properties(id) ON DELETE CASCADE,
  task_date date NOT NULL,
  task_key varchar(50) NOT NULL,
  task_label varchar(150),
  area_schedule varchar(100),
  is_done boolean NOT NULL DEFAULT false,
  completed_at_time varchar(10),
  completed_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  UNIQUE(property_id, task_date, task_key)
);

CREATE TABLE IF NOT EXISTS public.wa_rules (
  id public.wa_rule_id NOT NULL,
  property_id uuid NOT NULL REFERENCES public.properties(id) ON DELETE CASCADE,
  rule_name varchar(150) NOT NULL,
  scheduled_time time,
  is_active boolean NOT NULL DEFAULT true,
  template_tag varchar(100),
  template_body text NOT NULL,
  PRIMARY KEY(property_id, id)
);

CREATE TABLE IF NOT EXISTS public.wa_outbox (
  id bigserial PRIMARY KEY,
  property_id uuid NOT NULL REFERENCES public.properties(id) ON DELETE CASCADE,
  room_no int,
  recipient_name varchar(150) NOT NULL,
  recipient_phone varchar(30) NOT NULL,
  template_used varchar(100),
  message_body text NOT NULL,
  status public.wa_msg_status NOT NULL DEFAULT 'sending',
  sent_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_wa_outbox_sending ON public.wa_outbox(status) WHERE status='sending';

CREATE TABLE IF NOT EXISTS public.vendors (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  property_id uuid NOT NULL REFERENCES public.properties(id) ON DELETE CASCADE,
  name varchar(150) NOT NULL,
  specialty varchar(150) NOT NULL,
  phone varchar(30) NOT NULL,
  contact_person varchar(100),
  rating numeric(2,1) NOT NULL DEFAULT 5.0 CHECK(rating BETWEEN 0 AND 5),
  total_jobs int NOT NULL DEFAULT 0,
  tags text[],
  categories public.ticket_category[]
);

-- 5. HELPER FUNCTIONS
CREATE OR REPLACE FUNCTION public.is_property_member(p_property_id uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.properties p WHERE p.id=p_property_id AND p.owner_id=auth.uid())
  OR EXISTS (SELECT 1 FROM public.property_members m WHERE m.property_id=p_property_id AND m.user_id=auth.uid());
$$;

CREATE OR REPLACE FUNCTION public.is_property_owner(p_property_id uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.properties p WHERE p.id=p_property_id AND p.owner_id=auth.uid());
$$;

CREATE OR REPLACE FUNCTION public.get_user_role(p_property_id uuid) RETURNS public.user_role
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT CASE WHEN EXISTS(SELECT 1 FROM public.properties p WHERE p.id=p_property_id AND p.owner_id=auth.uid()) THEN 'owner'::public.user_role
  ELSE (SELECT m.role FROM public.property_members m WHERE m.property_id=p_property_id AND m.user_id=auth.uid()) END;
$$;

CREATE OR REPLACE FUNCTION public.handle_new_user() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles(id, full_name, phone, role)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(COALESCE(NEW.email,''),'@',1), 'Pengguna'),
    NULLIF(NEW.raw_user_meta_data->>'phone',''),
    'owner'
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END; $$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 6. BUSINESS LOGIC TRIGGERS
CREATE OR REPLACE FUNCTION public.handle_ticket_completed() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.status='done' AND OLD.status IS DISTINCT FROM 'done' THEN
    NEW.completed_at := COALESCE(NEW.completed_at, now());
    IF NEW.cost > 0 THEN
      INSERT INTO public.expenses(property_id, date, category, description, amount, source, ticket_id)
      VALUES(
        NEW.property_id,
        NEW.scheduled_date,
        CASE WHEN NEW.category='AC' THEN 'Servis AC'::public.expense_category ELSE 'Perbaikan'::public.expense_category END,
        NEW.job_title,
        NEW.cost,
        'Tiket Servis',
        NEW.id
      )
      ON CONFLICT DO NOTHING;
    END IF;
    IF NEW.category='AC' AND NEW.room_id IS NOT NULL THEN
      UPDATE public.ac_units SET last_service_date=CURRENT_DATE WHERE room_id=NEW.room_id;
    END IF;
  END IF;
  RETURN NEW;
END; $$;

DROP TRIGGER IF EXISTS trg_ticket_completed ON public.service_tickets;
CREATE TRIGGER trg_ticket_completed BEFORE UPDATE ON public.service_tickets FOR EACH ROW EXECUTE FUNCTION public.handle_ticket_completed();

CREATE OR REPLACE FUNCTION public.handle_invoice_paid() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_template text; v_name text; v_phone text; v_room int;
BEGIN
  IF NEW.status='paid' AND OLD.status IS DISTINCT FROM 'paid' THEN
    UPDATE public.rooms SET current_status='paid' WHERE id=NEW.room_id;
    IF NEW.tenant_id IS NOT NULL THEN
      SELECT t.name, t.phone, r.room_no INTO v_name, v_phone, v_room
      FROM public.tenants t LEFT JOIN public.rooms r ON r.id=t.current_room_id WHERE t.id=NEW.tenant_id;
      SELECT wr.template_body INTO v_template FROM public.wa_rules wr WHERE wr.property_id=NEW.property_id AND wr.id='receipt' AND wr.is_active LIMIT 1;
      IF v_template IS NOT NULL AND v_phone IS NOT NULL THEN
        v_template := replace(replace(replace(v_template,'{nama_penghuni}',COALESCE(v_name,'')),'{nominal_tagihan}',to_char(NEW.amount,'FM999G999G999G990')),'{nomor_kamar}',COALESCE(v_room::text,''));
        INSERT INTO public.wa_outbox(property_id, room_no, recipient_name, recipient_phone, template_used, message_body)
        VALUES(NEW.property_id, v_room, v_name, v_phone, 'receipt', v_template);
      END IF;
    END IF;
  END IF;
  RETURN NEW;
END; $$;

DROP TRIGGER IF EXISTS trg_invoice_paid ON public.invoices;
CREATE TRIGGER trg_invoice_paid AFTER UPDATE ON public.invoices FOR EACH ROW EXECUTE FUNCTION public.handle_invoice_paid();

CREATE OR REPLACE FUNCTION public.handle_tenant_checkout() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_room_id uuid;
BEGIN
  IF OLD.is_active IS DISTINCT FROM false AND NEW.is_active=false THEN
    NEW.end_date := COALESCE(NEW.end_date, CURRENT_DATE);
    v_room_id := COALESCE(OLD.current_room_id, NEW.current_room_id);
    IF v_room_id IS NOT NULL THEN
      UPDATE public.rooms SET current_status='vacant' WHERE id=v_room_id;
    END IF;
    UPDATE public.invoices SET status='void' WHERE tenant_id=NEW.id AND status IN ('overdue','verify');
  END IF;
  RETURN NEW;
END; $$;

DROP TRIGGER IF EXISTS trg_tenant_checkout ON public.tenants;
CREATE TRIGGER trg_tenant_checkout BEFORE UPDATE ON public.tenants FOR EACH ROW EXECUTE FUNCTION public.handle_tenant_checkout();

-- 7. ROW LEVEL SECURITY (RLS) POLICIES
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.properties ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.property_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rooms ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tenants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.emergency_contacts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_proofs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.deposits ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.deposit_deductions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.expenses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ac_units ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.room_assets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.service_tickets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.staff_daily_tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wa_rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wa_outbox ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vendors ENABLE ROW LEVEL SECURITY;

DO $$ DECLARE t text; BEGIN
  FOREACH t IN ARRAY ARRAY['profiles','properties','property_members','rooms','tenants','emergency_contacts','invoices','payment_proofs','deposits','deposit_deductions','expenses','ac_units','room_assets','service_tickets','staff_daily_tasks','wa_rules','wa_outbox','vendors'] LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I_select ON public.%I',t,t);
    EXECUTE format('DROP POLICY IF EXISTS %I_update ON public.%I',t,t);
    EXECUTE format('DROP POLICY IF EXISTS %I_insert ON public.%I',t,t);
    EXECUTE format('DROP POLICY IF EXISTS %I_delete ON public.%I',t,t);
    EXECUTE format('DROP POLICY IF EXISTS %I_write ON public.%I',t,t);
  END LOOP;
END $$;

CREATE POLICY profiles_select ON public.profiles FOR SELECT TO authenticated USING(id=auth.uid());
CREATE POLICY profiles_update ON public.profiles FOR UPDATE TO authenticated USING(id=auth.uid()) WITH CHECK(id=auth.uid());

CREATE POLICY properties_select ON public.properties FOR SELECT TO authenticated USING(public.is_property_member(id));
CREATE POLICY properties_insert ON public.properties FOR INSERT TO authenticated WITH CHECK(owner_id=auth.uid());
CREATE POLICY properties_update ON public.properties FOR UPDATE TO authenticated USING(public.is_property_owner(id)) WITH CHECK(public.is_property_owner(id));
CREATE POLICY properties_delete ON public.properties FOR DELETE TO authenticated USING(public.is_property_owner(id));

CREATE POLICY property_members_select ON public.property_members FOR SELECT TO authenticated USING(public.is_property_member(property_id));
CREATE POLICY property_members_insert ON public.property_members FOR INSERT TO authenticated WITH CHECK(public.is_property_owner(property_id));
CREATE POLICY property_members_delete ON public.property_members FOR DELETE TO authenticated USING(public.is_property_owner(property_id));

DO $$ DECLARE t text; BEGIN
  FOREACH t IN ARRAY ARRAY['deposits','expenses','wa_rules','ac_units','vendors'] LOOP
    EXECUTE format('CREATE POLICY %I_select ON public.%I FOR SELECT TO authenticated USING(public.is_property_member(property_id))',t,t);
    EXECUTE format('CREATE POLICY %I_write ON public.%I FOR ALL TO authenticated USING(public.is_property_owner(property_id)) WITH CHECK(public.is_property_owner(property_id))',t,t);
  END LOOP;
  FOREACH t IN ARRAY ARRAY['rooms','tenants','invoices','staff_daily_tasks','service_tickets'] LOOP
    EXECUTE format('CREATE POLICY %I_select ON public.%I FOR SELECT TO authenticated USING(public.is_property_member(property_id))',t,t);
    EXECUTE format('CREATE POLICY %I_write ON public.%I FOR ALL TO authenticated USING(public.is_property_member(property_id)) WITH CHECK(public.is_property_member(property_id))',t,t);
  END LOOP;
END $$;

CREATE POLICY emergency_contacts_select ON public.emergency_contacts FOR SELECT TO authenticated
  USING(EXISTS(SELECT 1 FROM public.tenants t WHERE t.id=tenant_id AND public.is_property_member(t.property_id)));
CREATE POLICY emergency_contacts_write ON public.emergency_contacts FOR ALL TO authenticated
  USING(EXISTS(SELECT 1 FROM public.tenants t WHERE t.id=tenant_id AND public.is_property_member(t.property_id)))
  WITH CHECK(EXISTS(SELECT 1 FROM public.tenants t WHERE t.id=tenant_id AND public.is_property_member(t.property_id)));

CREATE POLICY payment_proofs_select ON public.payment_proofs FOR SELECT TO authenticated
  USING(EXISTS(SELECT 1 FROM public.invoices i WHERE i.id=invoice_id AND public.is_property_member(i.property_id)));
CREATE POLICY payment_proofs_write ON public.payment_proofs FOR ALL TO authenticated
  USING(EXISTS(SELECT 1 FROM public.invoices i WHERE i.id=invoice_id AND public.is_property_member(i.property_id)))
  WITH CHECK(EXISTS(SELECT 1 FROM public.invoices i WHERE i.id=invoice_id AND public.is_property_member(i.property_id)));

CREATE POLICY deposit_deductions_select ON public.deposit_deductions FOR SELECT TO authenticated
  USING(EXISTS(SELECT 1 FROM public.deposits d WHERE d.id=deposit_id AND public.is_property_member(d.property_id)));
CREATE POLICY deposit_deductions_write ON public.deposit_deductions FOR ALL TO authenticated
  USING(EXISTS(SELECT 1 FROM public.deposits d WHERE d.id=deposit_id AND public.is_property_owner(d.property_id)))
  WITH CHECK(EXISTS(SELECT 1 FROM public.deposits d WHERE d.id=deposit_id AND public.is_property_owner(d.property_id)));

CREATE POLICY room_assets_select ON public.room_assets FOR SELECT TO authenticated
  USING(EXISTS(SELECT 1 FROM public.rooms r WHERE r.id=room_id AND public.is_property_member(r.property_id)));
CREATE POLICY room_assets_write ON public.room_assets FOR ALL TO authenticated
  USING(EXISTS(SELECT 1 FROM public.rooms r WHERE r.id=room_id AND public.is_property_owner(r.property_id)))
  WITH CHECK(EXISTS(SELECT 1 FROM public.rooms r WHERE r.id=room_id AND public.is_property_owner(r.property_id)));

CREATE POLICY wa_outbox_select ON public.wa_outbox FOR SELECT TO authenticated USING(public.is_property_member(property_id));
DROP POLICY IF EXISTS wa_outbox_insert ON public.wa_outbox;
CREATE POLICY wa_outbox_insert ON public.wa_outbox FOR INSERT TO authenticated
  WITH CHECK (public.is_property_member(property_id));

-- Explicit PostgreSQL privileges: block anon completely from tables, grant CRUD to authenticated (filtered by RLS)
GRANT USAGE ON SCHEMA public TO anon, authenticated;
REVOKE ALL ON ALL TABLES IN SCHEMA public FROM anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO authenticated;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA public TO authenticated;

-- Enable Supabase Realtime on core operational tables (idempotent & safe)
DO $$ DECLARE tbl text; BEGIN
  FOREACH tbl IN ARRAY ARRAY['rooms','invoices','service_tickets','staff_daily_tasks','expenses','wa_outbox'] LOOP
    BEGIN
      EXECUTE format('ALTER PUBLICATION supabase_realtime ADD TABLE public.%I', tbl);
    EXCEPTION WHEN duplicate_object THEN NULL; WHEN undefined_object THEN NULL;
    END;
  END LOOP;
END $$;

-- 8. STORAGE BUCKETS (idempotent)
INSERT INTO storage.buckets(id, name, public, file_size_limit, allowed_mime_types) VALUES
  ('payment-proofs','payment-proofs',false,5242880,ARRAY['image/jpeg','image/png','image/webp']),
  ('tenant-documents','tenant-documents',false,5242880,ARRAY['image/jpeg','image/png','application/pdf']),
  ('damage-evidence','damage-evidence',false,5242880,ARRAY['image/jpeg','image/png']),
  ('property-assets','property-assets',true,10485760,ARRAY['image/jpeg','image/png','image/svg+xml'])
ON CONFLICT(id) DO UPDATE SET public=EXCLUDED.public, file_size_limit=EXCLUDED.file_size_limit, allowed_mime_types=EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS "Private property media access" ON storage.objects;
CREATE POLICY "Private property media access" ON storage.objects FOR ALL TO authenticated
  USING(bucket_id IN ('payment-proofs','tenant-documents','damage-evidence') AND EXISTS(SELECT 1 FROM public.properties p WHERE p.id=(storage.foldername(name))[1]::uuid AND public.is_property_member(p.id)))
  WITH CHECK(bucket_id IN ('payment-proofs','tenant-documents','damage-evidence') AND EXISTS(SELECT 1 FROM public.properties p WHERE p.id=(storage.foldername(name))[1]::uuid AND public.is_property_member(p.id)));

DROP POLICY IF EXISTS "Public property assets read" ON storage.objects;
CREATE POLICY "Public property assets read" ON storage.objects FOR SELECT TO anon, authenticated USING(bucket_id='property-assets');

DROP POLICY IF EXISTS "Property assets owner write" ON storage.objects;
CREATE POLICY "Property assets owner write" ON storage.objects FOR ALL TO authenticated
  USING(bucket_id='property-assets' AND EXISTS(SELECT 1 FROM public.properties p WHERE p.id=(storage.foldername(name))[1]::uuid AND public.is_property_owner(p.id)))
  WITH CHECK(bucket_id='property-assets' AND EXISTS(SELECT 1 FROM public.properties p WHERE p.id=(storage.foldername(name))[1]::uuid AND public.is_property_owner(p.id)));

-- 9. OPTIONAL PG_CRON REMINDER HELPERS (aman jika extension belum aktif)
CREATE OR REPLACE FUNCTION public.queue_wa_reminders(p_rule public.wa_rule_id, p_target_date date, p_overdue_only boolean DEFAULT false) RETURNS integer
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE n integer;
BEGIN
  INSERT INTO public.wa_outbox(property_id, room_no, recipient_name, recipient_phone, template_used, message_body)
  SELECT i.property_id, r.room_no, t.name, t.phone, wr.template_tag,
    replace(replace(replace(replace(replace(wr.template_body,'{nama_penghuni}',t.name),'{nomor_kamar}',COALESCE(r.room_no::text,'')),
      '{nominal_tagihan}',to_char(i.amount,'FM999G999G999G990')),'{tanggal_jatuh_tempo}',to_char(i.due_date,'DD/MM/YYYY')),
      '{rekening_bank}',COALESCE(p.bank_account_info,''))
  FROM public.invoices i JOIN public.tenants t ON t.id=i.tenant_id JOIN public.rooms r ON r.id=i.room_id
  JOIN public.properties p ON p.id=i.property_id JOIN public.wa_rules wr ON wr.property_id=i.property_id AND wr.id=p_rule AND wr.is_active
  WHERE i.due_date=p_target_date AND i.status='overdue' AND t.is_active;
  GET DIAGNOSTICS n=ROW_COUNT;
  RETURN n;
END; $$;

DO $$ BEGIN
  CREATE EXTENSION IF NOT EXISTS pg_cron WITH SCHEMA pg_catalog;
  PERFORM cron.unschedule(jobid) FROM cron.job WHERE jobname IN ('wa-reminder-h3','wa-reminder-h0','wa-reminder-late');
  PERFORM cron.schedule('wa-reminder-h3','0 1 * * *',$cmd$SELECT public.queue_wa_reminders('h3',CURRENT_DATE+3,true);$cmd$);
  PERFORM cron.schedule('wa-reminder-h0','0 2 * * *',$cmd$SELECT public.queue_wa_reminders('h0',CURRENT_DATE,true);$cmd$);
  PERFORM cron.schedule('wa-reminder-late','0 3 * * *',$cmd$SELECT public.queue_wa_reminders('late',CURRENT_DATE-1,true);$cmd$);
EXCEPTION WHEN OTHERS THEN
  RAISE NOTICE 'pg_cron skipped (%). App works normally without pg_cron.', SQLERRM;
END $$;

-- 10. RICH DEMO SEED (Kost Mulyorejo Asri 30 Kamar + Kost Dharmawangsa 15 Kamar)
DO $$
DECLARE
  v_owner uuid;
  v_staff uuid;
  v_prop_m uuid;
  v_prop_d uuid;
  v_room uuid;
  v_tenant uuid;
  v_dep uuid;
  f int;
  idx int;
  v_no int;
  v_type public.room_type;
  v_price numeric;
  v_existing_tenants int;
  v_rec record;
  v_inv_id varchar(50);
  v_status public.invoice_status;
BEGIN
  -- Validasi user owner wajib ada
  SELECT id INTO v_owner FROM auth.users WHERE email='maulana@superkost.id' LIMIT 1;
  IF v_owner IS NULL THEN
    RAISE EXCEPTION 'Buat akun maulana@superkost.id di Authentication -> Users terlebih dahulu (Auto Confirm ON).';
  END IF;

  INSERT INTO public.profiles(id, full_name, phone, role)
  VALUES(v_owner, 'Muhamad Maulana', '081234567890', 'owner')
  ON CONFLICT(id) DO UPDATE SET full_name=EXCLUDED.full_name, role='owner';

  -- Opsional user staf Pak Darto
  SELECT id INTO v_staff FROM auth.users WHERE email='darto.staf@superkost.id' LIMIT 1;
  IF v_staff IS NOT NULL THEN
    INSERT INTO public.profiles(id, full_name, phone, role)
    VALUES(v_staff, 'Pak Darto (Penjaga Kost)', '081398765432', 'staff')
    ON CONFLICT(id) DO UPDATE SET full_name=EXCLUDED.full_name, role='staff';
  END IF;

  -- Properti 1: Kost Mulyorejo Asri (30 kamar: 101-110, 201-210, 301-310)
  INSERT INTO public.properties(slug, name, area, address, default_deposit, owner_id, bank_account_info)
  VALUES('mulyorejo', 'Kost Mulyorejo Asri', 'Surabaya Timur', 'Jl. Mulyorejo Indah No. 18, Surabaya Timur', 1000000, v_owner, 'BCA 1234567890 a/n Muhamad Maulana')
  ON CONFLICT(slug) DO UPDATE SET owner_id=EXCLUDED.owner_id, name=EXCLUDED.name, area=EXCLUDED.area
  RETURNING id INTO v_prop_m;

  INSERT INTO public.property_members(property_id, user_id, role) VALUES(v_prop_m, v_owner, 'owner') ON CONFLICT(property_id, user_id) DO NOTHING;
  IF v_staff IS NOT NULL THEN
    INSERT INTO public.property_members(property_id, user_id, role) VALUES(v_prop_m, v_staff, 'staff') ON CONFLICT(property_id, user_id) DO NOTHING;
  END IF;

  FOR f IN 1..3 LOOP
    FOR idx IN 1..10 LOOP
      v_no := f * 100 + idx;
      v_type := CASE WHEN f=1 THEN 'Deluxe'::public.room_type WHEN f=2 THEN 'Standard'::public.room_type ELSE 'Superior'::public.room_type END;
      v_price := CASE WHEN v_no=102 THEN 1750000 ELSE 1500000 END;
      INSERT INTO public.rooms(property_id, room_no, floor, type, price, is_vip, current_status)
      VALUES(v_prop_m, v_no, f, v_type, v_price, v_no IN (101, 301), 'vacant')
      ON CONFLICT(property_id, room_no) DO NOTHING;

      SELECT id INTO v_room FROM public.rooms WHERE property_id=v_prop_m AND room_no=v_no;
      INSERT INTO public.ac_units(property_id, room_id, brand, pk, last_service_date)
      VALUES(
        v_prop_m,
        v_room,
        CASE v_no%5 WHEN 0 THEN 'Daikin' WHEN 1 THEN 'Panasonic' WHEN 2 THEN 'Sharp' WHEN 3 THEN 'LG' ELSE 'Gree' END,
        CASE WHEN f=1 THEN '3/4 PK' ELSE '1/2 PK' END,
        CASE WHEN v_no IN (204, 105) THEN '2026-05-15'::date WHEN idx<=4 THEN '2026-08-05'::date ELSE '2026-10-15'::date END
      )
      ON CONFLICT(room_id) DO NOTHING;
    END LOOP;
  END LOOP;

  -- Isi penghuni, tagihan, deposit, pengeluaran, tiket servis Mulyorejo hanya jika belum ada penghuni (idempotent)
  SELECT count(*) INTO v_existing_tenants FROM public.tenants WHERE property_id=v_prop_m;
  IF v_existing_tenants = 0 THEN
    -- 16 penghuni aktif mencakup semua status: paid, verify (105, 209), overdue (204, 308) + sisakan kamar kosong (110, 305, dll)
    FOR v_rec IN
      SELECT * FROM (VALUES
        (101, 'Rafi Hariman', '0812-1001-2001', 'BCA', '2026-03-01'::date, 28, 'paid', 0, '2026-12-03'::date, 'Transfer BCA', 'Bapak Hartono', 'Ayah Kandung', '0813-1111-2222'),
        (102, 'Aditya Alif S.', '0812-1002-2002', 'BCA', '2026-04-06'::date, 6, 'paid', 0, '2026-12-05'::date, 'Transfer BCA', 'Ibu Wulan', 'Ibu Kandung', '0813-2222-3333'),
        (103, 'Bagas Pratama', '0812-1003-2003', 'BRI', '2026-05-10'::date, 10, 'paid', 0, '2026-12-02'::date, 'Transfer BRI', 'Bapak Hartono', 'Ayah Kandung', '0813-3333-4444'),
        (104, 'Salsabila A.', '0812-1004-2004', 'Mandiri', '2026-06-04'::date, 4, 'paid', 0, '2026-12-04'::date, 'Tunai', 'Ibu Wulan', 'Ibu Kandung', '0813-4444-5555'),
        (105, 'Muhammad Farril N.', '0812-1005-2005', 'BCA', '2026-07-12'::date, 12, 'verify', 0, NULL, NULL, 'Bapak Hendra', 'Ayah Kandung', '0813-5555-6666'),
        (106, 'Yoga Saputra', '0812-1006-2006', 'BNI', '2026-08-05'::date, 5, 'paid', 0, '2026-12-05'::date, 'Transfer BNI', 'Ibu Wulan', 'Ibu Kandung', '0813-6666-7777'),
        (107, 'Intan Permata', '0812-1007-2007', 'BCA', '2026-09-03'::date, 3, 'paid', 0, '2026-12-03'::date, 'Transfer BCA', 'Bapak Budi', 'Ayah Kandung', '0813-7777-8888'),
        (108, 'Rizky Fadilah', '0812-1008-2008', 'BRI', '2026-02-08'::date, 8, 'paid', 0, '2026-12-06'::date, 'Tunai', 'Ibu Ani', 'Ibu Kandung', '0813-8888-9999'),
        (201, 'Dewi Lestari', '0812-2001-3001', 'BCA', '2026-03-02'::date, 2, 'paid', 0, '2026-12-02'::date, 'Transfer BCA', 'Bapak Slamet', 'Ayah Kandung', '0813-9999-0001'),
        (202, 'Fajar Nugroho', '0812-2002-3002', 'Mandiri', '2026-04-06'::date, 6, 'paid', 0, '2026-12-06'::date, 'Transfer Mandiri', 'Ibu Rina', 'Ibu Kandung', '0813-9999-0002'),
        (203, 'Citra Anindya', '0812-2003-3003', 'BCA', '2026-05-05'::date, 5, 'paid', 0, '2026-12-04'::date, 'Transfer BCA', 'Bapak Agus', 'Ayah Kandung', '0813-9999-0003'),
        (204, 'Dimas Wahyu', '0812-3456-7890', 'Mandiri', '2026-01-15'::date, 10, 'overdue', 3, NULL, NULL, 'Ibu Siti', 'Ibu Kandung', '0811-2233-4455'),
        (209, 'Galih Ramadhan', '0812-2009-3009', 'BRI', '2026-06-11'::date, 11, 'verify', 0, NULL, NULL, 'Bapak Joko', 'Ayah Kandung', '0813-9999-0009'),
        (301, 'Bima Sakti', '0812-3001-4001', 'BCA', '2026-02-01'::date, 1, 'paid', 0, '2026-12-01'::date, 'Transfer BCA', 'Ibu Dewi', 'Ibu Kandung', '0813-9999-0010'),
        (302, 'Laras Wening', '0812-3002-4002', 'BNI', '2026-07-08'::date, 8, 'paid', 0, '2026-12-07'::date, 'Transfer BNI', 'Bapak Hadi', 'Ayah Kandung', '0813-9999-0011'),
        (308, 'Reza Mahendra', '0812-3008-4008', 'Mandiri', '2026-05-05'::date, 5, 'overdue', 6, NULL, NULL, 'Ibu Sri', 'Ibu Kandung', '0813-9999-0012')
      ) AS t(r_no, t_name, t_phone, t_bank, t_start, t_due, inv_st, od_days, p_on, p_meth, ec_name, ec_rel, ec_phone)
    LOOP
      SELECT id, price INTO v_room, v_price FROM public.rooms WHERE property_id=v_prop_m AND room_no=v_rec.r_no;
      v_status := v_rec.inv_st::public.invoice_status;

      INSERT INTO public.tenants(property_id, current_room_id, name, phone, bank_name, start_date, due_day, is_active)
      VALUES(v_prop_m, v_room, v_rec.t_name, v_rec.t_phone, v_rec.t_bank, v_rec.t_start, v_rec.t_due, true)
      RETURNING id INTO v_tenant;

      INSERT INTO public.emergency_contacts(tenant_id, name, relation, phone)
      VALUES(v_tenant, v_rec.ec_name, v_rec.ec_rel, v_rec.ec_phone);

      UPDATE public.rooms SET current_status=v_rec.inv_st::public.room_status WHERE id=v_room;

      v_inv_id := 'INV/2612/' || v_rec.r_no::text;
      INSERT INTO public.invoices(id, property_id, room_id, tenant_id, period, due_date, amount, status, paid_on, payment_method, overdue_days)
      VALUES(v_inv_id, v_prop_m, v_room, v_tenant, 'Desember 2026', make_date(2026, 12, v_rec.t_due), v_price, v_status, v_rec.p_on, v_rec.p_meth, v_rec.od_days)
      ON CONFLICT(id) DO NOTHING;

      IF v_status = 'verify' THEN
        INSERT INTO public.payment_proofs(invoice_id, image_url, tx_time, bank_ref_no)
        VALUES(v_inv_id, 'demo/bca-transfer-' || v_rec.r_no::text || '.png', CASE WHEN v_rec.r_no=105 THEN '10:42' ELSE '09:08' END, '26120' || v_rec.r_no::text || '987');
      END IF;

      INSERT INTO public.deposits(property_id, room_id, tenant_id, amount, received_date, status)
      VALUES(v_prop_m, v_room, v_tenant, 1000000, v_rec.t_start, CASE WHEN v_rec.r_no=308 THEN 'dispute'::public.deposit_status ELSE 'locked'::public.deposit_status END);
    END LOOP;

    -- 2 Mantan Penghuni dengan Deposit Refunded (Kmr 110 & 305 kosong siap check-in)
    SELECT id INTO v_room FROM public.rooms WHERE property_id=v_prop_m AND room_no=110;
    INSERT INTO public.tenants(property_id, current_room_id, name, phone, bank_name, start_date, due_day, is_active, end_date)
    VALUES(v_prop_m, NULL, 'Kevin Wijaya', '+62 815-0000-110', 'BCA', '2025-11-01', 1, false, '2026-11-28') RETURNING id INTO v_tenant;
    INSERT INTO public.deposits(property_id, room_id, tenant_id, amount, received_date, status, refund_amount, refund_bank_info, refund_date)
    VALUES(v_prop_m, v_room, v_tenant, 1000000, '2025-11-01', 'refunded', 1000000, 'BCA · 8820192831', '2026-11-28');

    SELECT id INTO v_room FROM public.rooms WHERE property_id=v_prop_m AND room_no=305;
    INSERT INTO public.tenants(property_id, current_room_id, name, phone, bank_name, start_date, due_day, is_active, end_date)
    VALUES(v_prop_m, NULL, 'Yudha Pratama', '+62 815-0000-305', 'BCA', '2025-11-01', 1, false, '2026-12-02') RETURNING id INTO v_tenant;
    INSERT INTO public.deposits(property_id, room_id, tenant_id, amount, received_date, status, refund_amount, refund_bank_info, refund_date)
    VALUES(v_prop_m, v_room, v_tenant, 1000000, '2025-11-01', 'refunded', 850000, 'BCA · 7710293841', '2026-12-02') RETURNING id INTO v_dep;
    INSERT INTO public.deposit_deductions(deposit_id, item_name, amount) VALUES(v_dep, 'Cat ulang dinding', 150000);

    -- Pengeluaran Operasional Desember 2026
    INSERT INTO public.expenses(property_id, date, category, description, amount, source) VALUES
      (v_prop_m, '2026-12-01', 'Gaji', 'Gaji Staf Penjaga (Pak Darto)', 2500000, 'Manual'),
      (v_prop_m, '2026-12-02', 'Air', 'Tagihan Air PAM November', 650000, 'Manual'),
      (v_prop_m, '2026-12-03', 'Internet', 'Wi-Fi IndiHome 100 Mbps', 300000, 'Manual'),
      (v_prop_m, '2026-12-05', 'Servis AC', 'Cuci AC Kamar 203', 150000, 'Tiket Servis'),
      (v_prop_m, '2026-12-08', 'Kebersihan', 'Iuran Sampah RT', 100000, 'Manual'),
      (v_prop_m, '2026-12-10', 'Listrik', 'Token Listrik Pompa Air', 250000, 'Manual');

    -- Tiket Servis Aktif
    SELECT id INTO v_room FROM public.rooms WHERE property_id=v_prop_m AND room_no=204;
    INSERT INTO public.service_tickets(id, property_id, room_id, category, job_title, vendor_name, scheduled_date, cost, notes, status)
    VALUES('TKT-20401', v_prop_m, v_room, 'AC', 'Cuci & Cek Freon AC Kamar 204', 'CV Sejuk Abadi', '2026-12-12', 150000, 'AC kurang dingin, siklus lewat 5 bulan', 'open')
    ON CONFLICT(id) DO NOTHING;
  END IF;

  -- WA Rules & Vendors Mulyorejo
  INSERT INTO public.wa_rules(property_id, id, rule_name, scheduled_time, is_active, template_tag, template_body) VALUES
    (v_prop_m,'h3','Pengingat H-3','08:00',true,'Template H-3','Halo Kak {nama_penghuni}, tagihan sewa kamar {nomor_kamar} sebesar Rp{nominal_tagihan} jatuh tempo pada {tanggal_jatuh_tempo}. Mohon transfer ke {rekening_bank}. Terima kasih.'),
    (v_prop_m,'h0','Pengingat Hari H','09:00',true,'Template Hari H','Halo Kak {nama_penghuni}, hari ini ({tanggal_jatuh_tempo}) jatuh tempo sewa kamar {nomor_kamar} sebesar Rp{nominal_tagihan}. Transfer ke {rekening_bank}.'),
    (v_prop_m,'late','Peringatan Tunggakan H+1','10:00',true,'Template Tunggakan','Halo Kak {nama_penghuni}, tagihan kamar {nomor_kamar} Rp{nominal_tagihan} telah melewati jatuh tempo {tanggal_jatuh_tempo}. Mohon segera konfirmasi ke {rekening_bank}.'),
    (v_prop_m,'receipt','Kuitansi Pembayaran Lunas',NULL,true,'Kuitansi Lunas Digital','Terima kasih Kak {nama_penghuni}! Pembayaran sewa kamar {nomor_kamar} sebesar Rp{nominal_tagihan} telah kami terima.')
  ON CONFLICT(property_id, id) DO NOTHING;

  INSERT INTO public.vendors(property_id, name, specialty, phone, categories, tags) VALUES
    (v_prop_m,'CV Sejuk Abadi','Servis AC & Cuci Unit','081234567801',ARRAY['AC']::public.ticket_category[],ARRAY['AC','Cuci Rutin']),
    (v_prop_m,'Pak Slamet Ledeng','Pompa Air & Pipa','081234567802',ARRAY['Pompa Air & Ledeng']::public.ticket_category[],ARRAY['Ledeng','Toren']),
    (v_prop_m,'Toko Listrik Terang Jaya','Instalasi & Token','081234567803',ARRAY['Listrik']::public.ticket_category[],ARRAY['Listrik','Kabel'])
  ON CONFLICT DO NOTHING;

  -- Properti 2: Kost Dharmawangsa (15 kamar: 101-105, 201-205, 301-305)
  INSERT INTO public.properties(slug, name, area, address, default_deposit, owner_id, bank_account_info)
  VALUES('dharmawangsa', 'Kost Dharmawangsa', 'Surabaya Pusat', 'Jl. Dharmawangsa IV No. 9, Surabaya', 800000, v_owner, 'BCA 1234567890 a/n Muhamad Maulana')
  ON CONFLICT(slug) DO UPDATE SET owner_id=EXCLUDED.owner_id
  RETURNING id INTO v_prop_d;

  INSERT INTO public.property_members(property_id, user_id, role) VALUES(v_prop_d, v_owner, 'owner') ON CONFLICT(property_id, user_id) DO NOTHING;
  IF v_staff IS NOT NULL THEN
    INSERT INTO public.property_members(property_id, user_id, role) VALUES(v_prop_d, v_staff, 'staff') ON CONFLICT(property_id, user_id) DO NOTHING;
  END IF;

  FOR f IN 1..3 LOOP
    FOR idx IN 1..5 LOOP
      v_no := f * 100 + idx;
      v_type := CASE WHEN f=1 THEN 'Deluxe'::public.room_type ELSE 'Standard'::public.room_type END;
      INSERT INTO public.rooms(property_id, room_no, floor, type, price, is_vip, current_status)
      VALUES(v_prop_d, v_no, f, v_type, 1200000, false, 'vacant')
      ON CONFLICT(property_id, room_no) DO NOTHING;

      SELECT id INTO v_room FROM public.rooms WHERE property_id=v_prop_d AND room_no=v_no;
      INSERT INTO public.ac_units(property_id, room_id, brand, pk, last_service_date)
      VALUES(v_prop_d, v_room, 'Sharp', '1/2 PK', '2026-09-20'::date)
      ON CONFLICT(room_id) DO NOTHING;
    END LOOP;
  END LOOP;

  SELECT count(*) INTO v_existing_tenants FROM public.tenants WHERE property_id=v_prop_d;
  IF v_existing_tenants = 0 THEN
    FOR v_rec IN
      SELECT * FROM (VALUES
        (101, 'Nadia Kusuma', '0813-4001-1001', 'BCA', '2026-06-05'::date, 5, 'paid', 0, '2026-12-04'::date, 'Transfer BCA'),
        (102, 'Rendra Pratama', '0813-4002-1002', 'Mandiri', '2026-07-08'::date, 8, 'overdue', 3, NULL, NULL),
        (201, 'Tari Wulandari', '0813-4003-2001', 'BRI', '2026-08-10'::date, 10, 'verify', 0, NULL, NULL)
      ) AS t(r_no, t_name, t_phone, t_bank, t_start, t_due, inv_st, od_days, p_on, p_meth)
    LOOP
      SELECT id, price INTO v_room, v_price FROM public.rooms WHERE property_id=v_prop_d AND room_no=v_rec.r_no;
      INSERT INTO public.tenants(property_id, current_room_id, name, phone, bank_name, start_date, due_day, is_active)
      VALUES(v_prop_d, v_room, v_rec.t_name, v_rec.t_phone, v_rec.t_bank, v_rec.t_start, v_rec.t_due, true) RETURNING id INTO v_tenant;
      INSERT INTO public.emergency_contacts(tenant_id, name, relation, phone) VALUES(v_tenant, 'Keluarga Terdekat', 'Orang Tua', '0813-0000-1122');
      UPDATE public.rooms SET current_status=v_rec.inv_st::public.room_status WHERE id=v_room;
      INSERT INTO public.invoices(id, property_id, room_id, tenant_id, period, due_date, amount, status, paid_on, payment_method, overdue_days)
      VALUES('INV/2612/DHA-' || v_rec.r_no::text, v_prop_d, v_room, v_tenant, 'Desember 2026', make_date(2026,12,v_rec.t_due), v_price, v_rec.inv_st::public.invoice_status, v_rec.p_on, v_rec.p_meth, v_rec.od_days)
      ON CONFLICT(id) DO NOTHING;
      INSERT INTO public.deposits(property_id, room_id, tenant_id, amount, received_date, status)
      VALUES(v_prop_d, v_room, v_tenant, 800000, v_rec.t_start, 'locked');
    END LOOP;

    INSERT INTO public.expenses(property_id, date, category, description, amount, source) VALUES
      (v_prop_d, '2026-12-01', 'Gaji', 'Gaji Staf Penjaga Dharmawangsa', 1500000, 'Manual'),
      (v_prop_d, '2026-12-04', 'Internet', 'Wi-Fi 50 Mbps', 250000, 'Manual');
  END IF;

  INSERT INTO public.wa_rules(property_id, id, rule_name, scheduled_time, is_active, template_tag, template_body) VALUES
    (v_prop_d,'h3','Pengingat H-3','08:00',true,'Template H-3','Halo Kak {nama_penghuni}, tagihan kamar {nomor_kamar} Rp{nominal_tagihan} jatuh tempo {tanggal_jatuh_tempo}.'),
    (v_prop_d,'h0','Pengingat Hari H','09:00',true,'Template Hari H','Halo Kak {nama_penghuni}, hari ini jatuh tempo sewa kamar {nomor_kamar} Rp{nominal_tagihan}.'),
    (v_prop_d,'late','Peringatan Tunggakan H+1','10:00',true,'Template Tunggakan','Halo Kak {nama_penghuni}, tagihan kamar {nomor_kamar} Rp{nominal_tagihan} menunggak.'),
    (v_prop_d,'receipt','Kuitansi Pembayaran Lunas',NULL,true,'Kuitansi Lunas Digital','Terima kasih Kak {nama_penghuni}, pembayaran kamar {nomor_kamar} Rp{nominal_tagihan} telah kami terima.')
  ON CONFLICT(property_id, id) DO NOTHING;
END $$;

-- ============================================================================
-- 11. COMMERCIAL SAAS SUBSCRIPTION TABLES & PUBLIC TENANT PAYMENT RPCs
-- ============================================================================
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

INSERT INTO public.subscriptions(property_id, plan_code, status, price_amount, trial_ends_at, current_period_end)
SELECT id, 'trial', 'trialing', 0, CURRENT_DATE + 14, CURRENT_DATE + 14
FROM public.properties
ON CONFLICT(property_id) DO NOTHING;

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

GRANT USAGE ON SCHEMA public TO anon, authenticated;
REVOKE ALL ON ALL TABLES IN SCHEMA public FROM anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO authenticated;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA public TO authenticated;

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

DO $$ DECLARE tbl text; BEGIN
  FOREACH tbl IN ARRAY ARRAY['subscriptions','saas_invoices'] LOOP
    BEGIN
      EXECUTE format('ALTER PUBLICATION supabase_realtime ADD TABLE public.%I', tbl);
    EXCEPTION WHEN duplicate_object THEN NULL; WHEN undefined_object THEN NULL;
    END;
  END LOOP;
END $$;
