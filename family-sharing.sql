-- Dedicated project, non-destructive version 1 migration.
-- No private travel information or admin account is embedded in this file.
begin;
create schema if not exists trip_private;
revoke all on schema trip_private from public, anon, authenticated;
create table if not exists trip_private.admin_emails (
  email text primary key check (email = lower(email))
);
create table if not exists trip_private.trip (
  id boolean primary key default true check (id),
  revision bigint not null default 0,
  updated_at timestamptz not null default now(),
  data jsonb not null default '{"hotel":"","contact":"","notice":"","days":null}'::jsonb
);
insert into trip_private.trip(id) values(true) on conflict do nothing;
create table if not exists trip_private.family_devices (
  id uuid primary key default gen_random_uuid(),
  label text not null check (char_length(label) between 1 and 80),
  token_hash text unique not null check (token_hash ~ '^[0-9a-f]{64}$'),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '180 days',
  revoked_at timestamptz
);
alter table trip_private.admin_emails enable row level security;
alter table trip_private.trip enable row level security;
alter table trip_private.family_devices enable row level security;
revoke all on all tables in schema trip_private from public, anon, authenticated;

-- Only a verified Supabase Auth account matching an explicitly authorized email
-- can perform admin operations. No browser-side flag controls privileges.
create or replace function trip_private.require_admin()
returns void language plpgsql security definer set search_path='' as $$
begin
  if not exists (
    select 1 from auth.users u join trip_private.admin_emails a on a.email = lower(u.email)
    where u.id = auth.uid() and u.email_confirmed_at is not null
  ) then
    raise exception 'Administrator authorization required' using errcode='42501';
  end if;
end $$;
revoke all on function trip_private.require_admin() from public, anon, authenticated;

create or replace function public.trip_admin_get()
returns jsonb language plpgsql security definer set search_path='' as $$
declare result jsonb;
begin
  perform trip_private.require_admin();
  select jsonb_build_object('revision', revision,'updated_at',updated_at,'data',data)
  into result from trip_private.trip where id;
  return result;
end $$;
create or replace function public.trip_admin_save(p_data jsonb,p_revision bigint)
returns jsonb language plpgsql security definer set search_path='' as $$
declare result jsonb;
begin
  perform trip_private.require_admin();
  if jsonb_typeof(p_data) <> 'object' or p_data is null or octet_length(p_data::text) > 250000
     or jsonb_typeof(p_data->'hotel') is distinct from 'string'
     or jsonb_typeof(p_data->'contact') is distinct from 'string'
     or jsonb_typeof(p_data->'notice') is distinct from 'string'
     or not (p_data ? 'days')
     or coalesce(jsonb_typeof(p_data->'days'),'missing') not in ('array','null') then
    raise exception 'Invalid trip data' using errcode='22023';
  end if;
  update trip_private.trip set data=p_data,revision=revision+1,updated_at=now()
    where id and revision=p_revision
    returning jsonb_build_object('revision',revision,'updated_at',updated_at,'data',data)
    into result;
  if result is null then raise exception 'Trip data changed; reload before saving' using errcode='40001'; end if;
  return result;
end $$;
create or replace function public.trip_admin_add_device(p_label text,p_hash text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare result jsonb;
begin
  perform trip_private.require_admin();
  insert into trip_private.family_devices(label,token_hash)
    values(trim(p_label),p_hash)
    returning jsonb_build_object('id',id,'label',label,'expires_at',expires_at) into result;
  return result;
end $$;
create or replace function public.trip_admin_devices()
returns jsonb language plpgsql security definer set search_path='' as $$
declare result jsonb;
begin
  perform trip_private.require_admin();
  select coalesce(jsonb_agg(jsonb_build_object('id',id,'label',label,'created_at',created_at,
    'expires_at',expires_at,'revoked_at',revoked_at) order by created_at desc),'[]'::jsonb)
    into result from trip_private.family_devices;
  return result;
end $$;
create or replace function public.trip_admin_revoke_device(p_id uuid)
returns void language plpgsql security definer set search_path='' as $$
begin
  perform trip_private.require_admin();
  update trip_private.family_devices set revoked_at=now() where id=p_id and revoked_at is null;
end $$;

-- Family access is a read-only, high entropy capability. Clients send the
-- token in a POST body; the database only stores its SHA-256 digest.
create or replace function public.trip_family_get(p_token text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare result jsonb;
begin
  if p_token is null or p_token !~ '^[0-9a-f]{64}$' then
    raise exception 'Invalid family invitation' using errcode='42501';
  end if;
  select jsonb_build_object('revision',t.revision,'updated_at',t.updated_at,'data',t.data,'device_label',d.label)
    into result from trip_private.trip t cross join trip_private.family_devices d
    where t.id and d.token_hash=encode(sha256(convert_to(p_token,'UTF8')),'hex')
      and d.revoked_at is null and d.expires_at > now();
  if result is null then raise exception 'Invalid or expired family invitation' using errcode='42501'; end if;
  return result;
end $$;

revoke all on function public.trip_admin_get() from public, anon, authenticated;
revoke all on function public.trip_admin_save(jsonb,bigint) from public, anon, authenticated;
revoke all on function public.trip_admin_add_device(text,text) from public, anon, authenticated;
revoke all on function public.trip_admin_devices() from public, anon, authenticated;
revoke all on function public.trip_admin_revoke_device(uuid) from public, anon, authenticated;
revoke all on function public.trip_family_get(text) from public, anon, authenticated;
grant execute on function public.trip_admin_get(),public.trip_admin_save(jsonb,bigint),
  public.trip_admin_add_device(text,text), public.trip_admin_devices(), public.trip_admin_revoke_device(uuid) to authenticated;
grant execute on function public.trip_family_get(text) to anon, authenticated;
commit;
