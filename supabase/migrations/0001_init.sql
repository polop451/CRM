-- RVP Accounting: โครงสร้างฐานข้อมูล + Row Level Security
-- รันใน Supabase Dashboard → SQL Editor (หรือ supabase db push)

-- ───────────────────────── Enums ─────────────────────────
create type user_role as enum ('owner','manager','accountant','clerk','client');
create type period_status as enum (
  'waiting_docs','docs_incomplete','docs_complete','bookkeeping',
  'in_review','awaiting_client','filed','paid','closed');
create type doc_category as enum (
  'sales_invoice','purchase_invoice','expense_receipt','bank_statement','payroll','wht_cert',
  'tax_receipt','monthly_report','financial_statement','other');
create type doc_status as enum ('new','accepted','rejected');
create type doc_source as enum ('line','email','upload','walk_in','office');
create type tax_form as enum ('PND1','PND3','PND53','PP30','SSO');
create type annual_stage as enum ('A','B','C','D','E','F','G','done');

-- ───────────────────────── Tables ─────────────────────────
create table clients (
  id uuid primary key default gen_random_uuid(),
  code text unique not null,
  name text not null,
  tax_id text,
  business_type text,
  vat_registered boolean not null default true,
  employee_count int not null default 0,
  fiscal_year_end_month int not null default 12 check (fiscal_year_end_month between 1 and 12),
  package text not null default 'มาตรฐาน',
  monthly_fee numeric(12,2) not null default 0,
  contact_name text,
  contact_email text,
  contact_phone text,
  line_user_id text,
  line_link_code text unique default upper(substr(md5(random()::text), 1, 6)),
  accountant_id uuid,
  created_at timestamptz not null default now()
);

create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  email text,
  role user_role not null default 'client',
  client_id uuid references clients(id) on delete set null,
  created_at timestamptz not null default now()
);
alter table clients add constraint clients_accountant_fk foreign key (accountant_id) references profiles(id) on delete set null;

create table periods (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references clients(id) on delete cascade,
  year int not null,
  month int not null check (month between 1 and 12),
  status period_status not null default 'waiting_docs',
  prepared_by uuid references profiles(id),
  reviewed_by uuid references profiles(id),
  review_note text,
  client_confirmed_at timestamptz,
  client_question text,
  filed_at timestamptz,
  paid_at timestamptz,
  reports_sent_at timestamptz,
  closed_at timestamptz,
  created_at timestamptz not null default now(),
  unique (client_id, year, month)
);

create table checklist_items (
  id uuid primary key default gen_random_uuid(),
  period_id uuid not null references periods(id) on delete cascade,
  label text not null,
  category doc_category not null default 'other',
  received boolean not null default false,
  sort int not null default 0
);

create table documents (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references clients(id) on delete cascade,
  period_id uuid references periods(id) on delete set null,
  category doc_category not null default 'other',
  status doc_status not null default 'new',
  source doc_source not null default 'upload',
  file_name text not null,
  file_path text,
  note text,
  uploaded_by uuid references profiles(id),
  created_at timestamptz not null default now()
);

create table tax_items (
  id uuid primary key default gen_random_uuid(),
  period_id uuid not null references periods(id) on delete cascade,
  form tax_form not null,
  amount numeric(14,2) not null default 0,
  due_date date not null,
  unique (period_id, form)
);

create table annual_closings (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references clients(id) on delete cascade,
  fiscal_year int not null,
  stage annual_stage not null default 'A',
  agm_date date,
  cit_amount numeric(14,2),
  auditor text,
  updated_at timestamptz not null default now(),
  unique (client_id, fiscal_year)
);

create table notifications (
  id uuid primary key default gen_random_uuid(),
  client_id uuid references clients(id) on delete cascade,
  period_id uuid references periods(id) on delete set null,
  channel text not null check (channel in ('line','email','internal')),
  event text not null,
  title text not null,
  body text,
  status text not null default 'queued' check (status in ('queued','sent','failed','skipped')),
  error text,
  created_at timestamptz not null default now()
);

create table deadline_rules (
  form tax_form primary key,
  label text not null,
  paper_day int not null,
  efiling_day int not null,
  note text
);
insert into deadline_rules (form,label,paper_day,efiling_day,note) values
 ('PND1','ภ.ง.ด.1',7,15,'ภาษีหัก ณ ที่จ่าย เงินเดือน'),
 ('PND3','ภ.ง.ด.3',7,15,'หัก ณ ที่จ่าย บุคคลธรรมดา'),
 ('PND53','ภ.ง.ด.53',7,15,'หัก ณ ที่จ่าย นิติบุคคล'),
 ('PP30','ภ.พ.30',15,23,'ภาษีมูลค่าเพิ่ม'),
 ('SSO','สปส.1-10',15,15,'เงินสมทบประกันสังคม');

create index on periods (year, month);
create index on documents (status);
create index on documents (client_id, period_id);
create index on notifications (created_at desc);

-- ─────────────────── Helper functions (ใช้ใน RLS) ───────────────────
create or replace function public.my_role() returns user_role
language sql stable security definer set search_path = public as $$
  select role from profiles where id = auth.uid()
$$;
create or replace function public.my_client_id() returns uuid
language sql stable security definer set search_path = public as $$
  select client_id from profiles where id = auth.uid()
$$;
create or replace function public.is_staff() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select role in ('owner','manager','accountant','clerk') from profiles where id = auth.uid()), false)
$$;

-- สร้าง profile อัตโนมัติเมื่อมีผู้ใช้ใหม่: role = client เสมอ (ไม่เชื่อ metadata ที่ผู้ใช้ส่งมาเอง)
-- เจ้าของเปลี่ยนบทบาทภายหลังได้ในหน้า ทีมงาน
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, full_name, email, role)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email,'@',1)), new.email, 'client');
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ลูกค้ากดยืนยันยอดภาษี (ผ่านเว็บ) โดยไม่ต้องให้สิทธิ์ update ทั้งตาราง
create or replace function public.client_confirm_period(p_period uuid, p_question text default null)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from periods where id = p_period and client_id = my_client_id() and status = 'awaiting_client') then
    raise exception 'not allowed';
  end if;
  if p_question is null then
    update periods set client_confirmed_at = now(), client_question = null where id = p_period;
  else
    update periods set client_question = p_question where id = p_period;
  end if;
end $$;

-- ───────────────────────── RLS ─────────────────────────
alter table clients enable row level security;
alter table profiles enable row level security;
alter table periods enable row level security;
alter table checklist_items enable row level security;
alter table documents enable row level security;
alter table tax_items enable row level security;
alter table annual_closings enable row level security;
alter table notifications enable row level security;
alter table deadline_rules enable row level security;

-- พนักงานเห็น/แก้ได้ทุกอย่าง
create policy staff_all on clients for all using (is_staff()) with check (is_staff());
create policy staff_all on periods for all using (is_staff()) with check (is_staff());
create policy staff_all on checklist_items for all using (is_staff()) with check (is_staff());
create policy staff_all on documents for all using (is_staff()) with check (is_staff());
create policy staff_all on tax_items for all using (is_staff()) with check (is_staff());
create policy staff_all on annual_closings for all using (is_staff()) with check (is_staff());
create policy staff_all on notifications for all using (is_staff()) with check (is_staff());

-- ลูกค้าเห็นเฉพาะข้อมูลบริษัทตัวเอง
create policy client_read on clients for select using (id = my_client_id());
create policy client_read on periods for select using (client_id = my_client_id());
create policy client_read on checklist_items for select
  using (exists (select 1 from periods p where p.id = period_id and p.client_id = my_client_id()));
create policy client_read on tax_items for select
  using (exists (select 1 from periods p where p.id = period_id and p.client_id = my_client_id()));
create policy client_read on documents for select using (client_id = my_client_id());
create policy client_upload on documents for insert
  with check (client_id = my_client_id() and status = 'new');
create policy client_read on annual_closings for select using (client_id = my_client_id());
create policy client_read on notifications for select using (client_id = my_client_id() and channel <> 'internal');

-- profiles: เห็นของตัวเอง, พนักงานเห็นทั้งหมด, เจ้าของแก้ role ได้
create policy self_read on profiles for select using (id = auth.uid() or is_staff());
create policy owner_write on profiles for update using (my_role() = 'owner') with check (my_role() = 'owner');

-- กำหนดยื่น: ทุกคนที่ล็อกอินอ่านได้, เจ้าของ/หัวหน้าแก้ได้
create policy read_all on deadline_rules for select using (auth.uid() is not null);
create policy admin_write on deadline_rules for update using (my_role() in ('owner','manager'));

-- ───────────────────────── Storage ─────────────────────────
insert into storage.buckets (id, name, public) values ('documents','documents', false)
  on conflict (id) do nothing;

create policy staff_files on storage.objects for all
  using (bucket_id = 'documents' and is_staff())
  with check (bucket_id = 'documents' and is_staff());
create policy client_files_read on storage.objects for select
  using (bucket_id = 'documents' and (storage.foldername(name))[1] = my_client_id()::text);
create policy client_files_upload on storage.objects for insert
  with check (bucket_id = 'documents' and (storage.foldername(name))[1] = my_client_id()::text);
