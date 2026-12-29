-- Execute somente no projeto exclusivo do Meu Técnico. Sem exposição ao navegador.
begin;
create table public.mt_customers (
 id uuid primary key default gen_random_uuid(), whatsapp_id text unique not null check (whatsapp_id ~ '^[0-9]{8,20}$'),
 display_name text, preferences jsonb not null default '{}', human_handoff boolean not null default false,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.mt_properties (
 id uuid primary key default gen_random_uuid(), customer_id uuid not null references public.mt_customers(id) on delete cascade,
 label text not null, address text not null, address_confirmed_at timestamptz, created_at timestamptz not null default now(),
 unique(id, customer_id)
);
create index mt_properties_customer on public.mt_properties(customer_id);
create table public.mt_service_catalog (
 slug text primary key, name text not null, qualification text not null default 'manual',
 active boolean not null default false, min_cents integer check(min_cents>=0), max_cents integer check(max_cents>=min_cents),
 conditions text, updated_at timestamptz not null default now(),
 check (qualification in ('manual','estimate'))
);
-- Deliberately no price or active service without operational review.
insert into public.mt_service_catalog(slug,name) values
 ('marido-de-aluguel','Marido de aluguel'),('eletricista','Elétrica residencial'),('encanador','Hidráulica'),
 ('instalacao-de-suporte-tv','Instalação de TV'),('montagem-de-moveis','Montagem de móveis'),
 ('instalacao-de-cortinas','Cortinas e persianas'),('instalacao-de-chuveiro','Instalação de chuveiro'),
 ('instalacao-de-ventilador','Ventilador de teto'),('pequenos-reparos','Pequenos reparos');
create table public.mt_messages (
 meta_id text primary key, customer_id uuid not null references public.mt_customers(id) on delete cascade,
 direction text not null check(direction in ('in','out')), message_type text not null,
 body text, status text not null default 'received' check(status in ('received','prepared','sending','sent','needs_review','ignored')),
 reply text, reply_meta_id text unique, created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index mt_messages_customer on public.mt_messages(customer_id,created_at desc);
create table public.mt_requests (
 id uuid primary key default gen_random_uuid(), customer_id uuid not null references public.mt_customers(id) on delete cascade,
 property_id uuid, source_message_id text not null unique references public.mt_messages(meta_id),
 service_slug text references public.mt_service_catalog(slug), description text not null,
 request_kind text not null default 'service' check(request_kind in ('service','support')),
 status text not null default 'pending_review' check(status in ('pending_review','quoted','approved','scheduled','completed','cancelled')),
 estimate_min_cents integer, estimate_max_cents integer, requested_schedule text,
 actual_total_cents integer, scheduled_at timestamptz, created_at timestamptz default now(), updated_at timestamptz default now(),
 foreign key(property_id,customer_id) references public.mt_properties(id,customer_id)
);
create index mt_requests_customer on public.mt_requests(customer_id,created_at desc);
create table public.mt_consent_records (
 id uuid primary key default gen_random_uuid(), customer_id uuid not null references public.mt_customers(id) on delete cascade,
 purpose text not null check(purpose in ('service_recording','publicity','marketing','followup')), granted boolean not null,
 evidence text, recorded_at timestamptz default now()
);
create table public.mt_service_media (
 id uuid primary key default gen_random_uuid(), request_id uuid not null references public.mt_requests(id) on delete cascade,
 object_key text unique not null, media_type text not null, created_at timestamptz default now(), delete_after timestamptz
);
do $$
declare t text;
begin
 foreach t in array array['mt_customers','mt_properties','mt_service_catalog','mt_messages','mt_requests','mt_consent_records','mt_service_media']
 loop
  execute format('alter table public.%I enable row level security',t);
  execute format('revoke all on public.%I from public, anon, authenticated',t);
  execute format('grant select, insert, update, delete on public.%I to service_role',t);
 end loop;
end $$;
commit;
