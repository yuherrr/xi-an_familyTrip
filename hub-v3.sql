-- V3 add private information collection and curated family catalog.
-- This migration contains no private family travel records.
begin;
create or replace function trip_private.catalog_from_hub(items jsonb)
returns jsonb language sql immutable set search_path='' as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', item->>'id', 'category', item->>'category',
    'title', item->>'title', 'detail', item->>'detail'
  ) order by ordinal), '[]'::jsonb)
  from jsonb_array_elements(case when jsonb_typeof(items)='array' then items else '[]'::jsonb end)
  with ordinality as t(item,ordinal)
  where item->>'status'='confirmed' and item->'shared'='true'::jsonb;
$$;
revoke all on function trip_private.catalog_from_hub(jsonb) from public, anon, authenticated;

create or replace function public.trip_admin_save(p_data jsonb,p_revision bigint)
returns jsonb language plpgsql security definer set search_path='' as $$
declare result jsonb; items jsonb;
begin
  perform trip_private.require_admin();
  if jsonb_typeof(p_data) is distinct from 'object'
    or octet_length(p_data::text)>250000
    or jsonb_typeof(p_data->'hotel') is distinct from 'string'
    or jsonb_typeof(p_data->'contact') is distinct from 'string'
    or jsonb_typeof(p_data->'notice') is distinct from 'string'
    or not (p_data ? 'days')
    or coalesce(jsonb_typeof(p_data->'days'),'missing') not in ('array','null') then
    raise exception 'Invalid trip data' using errcode='22023';
  end if;
  if p_data ? 'hub' then
    items:=p_data->'hub';
    if jsonb_typeof(items) is distinct from 'array' then
      raise exception 'Invalid collection' using errcode='22023';
    end if;
    if jsonb_array_length(items)>60 or exists (
      select 1 from jsonb_array_elements(items) as a(item)
      where jsonb_typeof(item) is distinct from 'object'
      or jsonb_typeof(item->'id') is distinct from 'string'
      or char_length(item->>'id') not between 1 and 80
      or jsonb_typeof(item->'title') is distinct from 'string'
      or char_length(item->>'title') not between 1 and 160
      or coalesce(item->>'category','') not in ('itinerary','flights','hotel','budget','attractions','food','prepare','contacts','general')
      or coalesce(item->>'status','') not in ('confirmed','pending','suggested','uncollected')
      or coalesce(item->>'priority','') not in ('P0','P1','P2')
      or jsonb_typeof(item->'detail') is distinct from 'string'
      or char_length(item->>'detail')>1800
      or jsonb_typeof(item->'source') is distinct from 'string'
      or char_length(item->>'source')>4000
      or jsonb_typeof(item->'shared') is distinct from 'boolean'
      or (item->'shared'='true'::jsonb and item->>'status'<>'confirmed')
    ) then raise exception 'Invalid collection item' using errcode='22023'; end if;
    if (select count(*) from jsonb_array_elements(items)) <>
       (select count(distinct item->>'id') from jsonb_array_elements(items) a(item)) then
      raise exception 'Duplicate collection item' using errcode='22023';
    end if;
  end if;
  -- Preserve collection on saves by old installed clients. Never trust a client-supplied catalog.
  update trip_private.trip set
    data=(data || (p_data - 'catalog')) || jsonb_build_object(
      'catalog',trip_private.catalog_from_hub(coalesce(p_data->'hub',data->'hub','[]'::jsonb))),
    revision=revision+1,updated_at=now()
    where id and revision=p_revision
    returning jsonb_build_object('revision',revision,'updated_at',updated_at,'data',data) into result;
  if result is null then raise exception 'Trip data changed; reload before saving' using errcode='40001'; end if;
  return result;
end $$;

-- An invited family reader receives only explicitly permitted fields, never collection source records.
create or replace function public.trip_family_get(p_token text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare result jsonb;
begin
  if p_token is null or p_token !~ '^[0-9a-f]{64}$' then
    raise exception 'Invalid family invitation' using errcode='42501';
  end if;
  select jsonb_build_object('revision',t.revision,'updated_at',t.updated_at,
    'data',jsonb_build_object('hotel',t.data->'hotel','contact',t.data->'contact',
      'notice',t.data->'notice','days',t.data->'days',
      'catalog',trip_private.catalog_from_hub(t.data->'hub')),
    'device_label',d.label)
    into result from trip_private.trip t cross join trip_private.family_devices d
    where t.id and d.token_hash=encode(sha256(convert_to(p_token,'UTF8')),'hex')
      and d.revoked_at is null and d.expires_at>now();
  if result is null then raise exception 'Invalid or expired family invitation' using errcode='42501'; end if;
  return result;
end $$;
revoke all on function public.trip_admin_save(jsonb,bigint) from public, anon, authenticated;
grant execute on function public.trip_admin_save(jsonb,bigint) to authenticated;
revoke all on function public.trip_family_get(text) from public, anon, authenticated;
grant execute on function public.trip_family_get(text) to anon, authenticated;
commit;
