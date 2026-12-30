begin;
create table public.personal_budget_settings (
 owner_id uuid primary key references auth.users(id) on delete cascade,
 winter_limit_myr numeric(12,2) not null default 0 check (winter_limit_myr >= 0),
 cny_to_myr numeric(12,6) check (cny_to_myr > 0 and cny_to_myr <= 100)
);
create table public.personal_budget_items (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null default auth.uid() references public.personal_budget_settings(owner_id) on delete cascade,
 title text not null check (char_length(trim(title)) between 1 and 160),
 category text not null check (category in ('winter','transport','food','hotel','shopping','tickets','other')),
 currency text not null check (currency in ('MYR','CNY')),
 planned numeric(12,2) not null default 0 check (planned >= 0),
 paid numeric(12,2) check (paid >= 0),
 expense_date date,
 note text not null default '' check (char_length(note) <= 1000),
 created_at timestamptz not null default now()
);
create index personal_budget_items_owner_idx on public.personal_budget_items(owner_id,created_at);
alter table public.personal_budget_settings enable row level security;
alter table public.personal_budget_items enable row level security;
revoke all on public.personal_budget_settings,public.personal_budget_items from public,anon,authenticated;
grant select on public.personal_budget_settings to authenticated;
grant update (winter_limit_myr,cny_to_myr) on public.personal_budget_settings to authenticated;
grant select,insert,update,delete on public.personal_budget_items to authenticated;
create policy ledger_settings_read on public.personal_budget_settings for select to authenticated using ((select auth.uid())=owner_id);
create policy ledger_settings_update on public.personal_budget_settings for update to authenticated using ((select auth.uid())=owner_id) with check ((select auth.uid())=owner_id);
create policy ledger_items_read on public.personal_budget_items for select to authenticated using ((select auth.uid())=owner_id);
create policy ledger_items_insert on public.personal_budget_items for insert to authenticated with check ((select auth.uid())=owner_id and exists (select 1 from public.personal_budget_settings s where s.owner_id=(select auth.uid())));
create policy ledger_items_update on public.personal_budget_items for update to authenticated using ((select auth.uid())=owner_id) with check ((select auth.uid())=owner_id);
create policy ledger_items_delete on public.personal_budget_items for delete to authenticated using ((select auth.uid())=owner_id);
commit;