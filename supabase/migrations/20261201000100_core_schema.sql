-- Brownie Points: core schema.
-- Every table is scoped to a couple and protected by RLS. Writes that move points
-- happen only through security-definer functions (see 20261201000200_functions.sql).

create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated, service_role;

-- ---------------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------------
create type public.achievement_status as enum ('pending', 'approved', 'rejected');
create type public.achievement_category as enum (
  'chores',
  'romance',
  'support',
  'adventure',
  'thoughtful',
  'other'
);
create type public.transaction_kind as enum ('earn', 'spend', 'bonus', 'adjustment');
create type public.redemption_status as enum ('requested', 'fulfilled', 'cancelled');

-- ---------------------------------------------------------------------------
-- couples / profiles
-- ---------------------------------------------------------------------------
create table public.couples (
  id uuid primary key default gen_random_uuid(),
  invite_code text not null unique check (invite_code ~ '^[A-Z0-9]{6,12}$'),
  created_by uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  couple_id uuid references public.couples (id) on delete set null,
  display_name text not null check (char_length(display_name) between 1 and 50),
  push_token text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index profiles_couple_id_idx on public.profiles (couple_id);

-- The couple of the signed-in user. SECURITY DEFINER so RLS policies can call it
-- without recursing into the profiles policy.
create function private.current_couple_id()
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select couple_id from public.profiles where id = (select auth.uid());
$$;

-- The signed-in user's partner (null until paired).
create function private.current_partner_id()
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select p.id
  from public.profiles p
  where p.couple_id = private.current_couple_id()
    and p.id <> (select auth.uid())
  limit 1;
$$;

revoke all on function private.current_couple_id() from public;
revoke all on function private.current_partner_id() from public;
grant execute on function private.current_couple_id() to authenticated, service_role;
grant execute on function private.current_partner_id() to authenticated, service_role;

create function private.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger profiles_touch_updated_at
before update on public.profiles
for each row execute function private.touch_updated_at();

-- Create a profile row whenever a user signs up (Apple supplies full_name only on first sign-in).
create function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    left(
      coalesce(
        nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
        nullif(trim(new.raw_user_meta_data ->> 'name'), ''),
        nullif(split_part(coalesce(new.email, ''), '@', 1), ''),
        'Sweetheart'
      ),
      50
    )
  );
  return new;
end;
$$;

create trigger on_auth_user_created
after insert on auth.users
for each row execute function private.handle_new_user();

-- ---------------------------------------------------------------------------
-- achievements
-- ---------------------------------------------------------------------------
create table public.achievements (
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null default private.current_couple_id()
    references public.couples (id) on delete cascade,
  author_id uuid not null default auth.uid()
    references public.profiles (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 120),
  note text check (note is null or char_length(note) <= 1000),
  category public.achievement_category not null default 'other',
  photo_path text,
  proposed_points integer not null check (proposed_points between 1 and 100),
  status public.achievement_status not null default 'pending',
  reviewed_by uuid references public.profiles (id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  -- The poster can never review their own achievement.
  constraint achievements_not_self_reviewed check (reviewed_by is null or reviewed_by <> author_id),
  constraint achievements_review_consistent check (
    (status = 'pending' and reviewed_by is null and reviewed_at is null)
    or (status <> 'pending' and reviewed_at is not null)
  )
);
create index achievements_couple_created_idx on public.achievements (couple_id, created_at desc);
create index achievements_author_idx on public.achievements (author_id);

-- ---------------------------------------------------------------------------
-- rewards ("the Bakery") / redemptions
-- ---------------------------------------------------------------------------
-- A reward belongs to the partner who offers it; the *other* partner spends brownies on it.
create table public.rewards (
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null default private.current_couple_id()
    references public.couples (id) on delete cascade,
  owner_id uuid not null default auth.uid()
    references public.profiles (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 120),
  description text check (description is null or char_length(description) <= 1000),
  emoji text check (emoji is null or char_length(emoji) <= 8),
  cost integer not null check (cost between 1 and 10000),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);
create index rewards_couple_idx on public.rewards (couple_id);

create table public.redemptions (
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null references public.couples (id) on delete cascade,
  -- Nullable so an owner can delete a reward without erasing redemption history.
  reward_id uuid references public.rewards (id) on delete set null,
  reward_title text not null,
  requester_id uuid not null references public.profiles (id) on delete cascade,
  -- Snapshot of the reward cost at redemption time.
  cost integer not null check (cost > 0),
  -- The partner who owns the reward and fulfils it.
  fulfiller_id uuid not null references public.profiles (id) on delete cascade,
  status public.redemption_status not null default 'requested',
  created_at timestamptz not null default now(),
  resolved_at timestamptz,
  resolved_by uuid references public.profiles (id) on delete set null
);
create index redemptions_couple_created_idx on public.redemptions (couple_id, created_at desc);

-- ---------------------------------------------------------------------------
-- point_transactions: append-only ledger. Balance = sum(amount). No balance column anywhere.
-- ---------------------------------------------------------------------------
create table public.point_transactions (
  id bigint generated always as identity primary key,
  couple_id uuid not null references public.couples (id) on delete cascade,
  profile_id uuid not null references public.profiles (id) on delete cascade,
  kind public.transaction_kind not null,
  amount integer not null check (amount <> 0),
  achievement_id uuid references public.achievements (id) on delete restrict,
  redemption_id uuid references public.redemptions (id) on delete restrict,
  note text,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  constraint point_transactions_kind_shape check (
    (kind = 'earn' and amount > 0 and achievement_id is not null and redemption_id is null)
    or (kind = 'spend' and amount < 0 and redemption_id is not null and achievement_id is null)
    or (kind = 'bonus' and amount > 0)
    or (kind = 'adjustment')
  )
);
create index point_transactions_profile_idx on public.point_transactions (profile_id);
create index point_transactions_couple_idx on public.point_transactions (couple_id, created_at desc);
-- An achievement can be earned once; a redemption can be spent once.
create unique index point_transactions_one_earn_per_achievement
  on public.point_transactions (achievement_id) where kind = 'earn';
create unique index point_transactions_one_spend_per_redemption
  on public.point_transactions (redemption_id) where kind = 'spend';

create function private.reject_ledger_mutation()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  raise exception 'point_transactions is append-only; insert a compensating adjustment instead'
    using errcode = 'P0001';
end;
$$;

create trigger point_transactions_append_only
before update or delete on public.point_transactions
for each row execute function private.reject_ledger_mutation();

create trigger point_transactions_no_truncate
before truncate on public.point_transactions
for each statement execute function private.reject_ledger_mutation();

-- Balance per profile, derived from the ledger. security_invoker so the caller's RLS applies.
create view public.balances
with (security_invoker = true)
as
select
  p.id as profile_id,
  p.couple_id,
  coalesce(sum(t.amount), 0)::integer as balance,
  coalesce(sum(t.amount) filter (where t.amount > 0), 0)::integer as lifetime_earned
from public.profiles p
left join public.point_transactions t on t.profile_id = p.id
group by p.id, p.couple_id;

-- ---------------------------------------------------------------------------
-- Row level security
-- ---------------------------------------------------------------------------
alter table public.couples enable row level security;
alter table public.profiles enable row level security;
alter table public.achievements enable row level security;
alter table public.rewards enable row level security;
alter table public.redemptions enable row level security;
alter table public.point_transactions enable row level security;

-- Lock down table privileges, then grant back only what clients need.
revoke all on public.couples, public.profiles, public.achievements, public.rewards,
  public.redemptions, public.point_transactions, public.balances from anon, authenticated;

grant select on public.couples to authenticated;
grant select on public.profiles to authenticated;
grant update (display_name, push_token) on public.profiles to authenticated;
grant select, delete on public.achievements to authenticated;
grant insert (title, note, category, photo_path, proposed_points) on public.achievements to authenticated;
grant select, delete on public.rewards to authenticated;
grant insert (title, description, emoji, cost, is_active) on public.rewards to authenticated;
grant update (title, description, emoji, cost, is_active) on public.rewards to authenticated;
grant select on public.redemptions to authenticated;
grant select on public.point_transactions to authenticated;
grant select on public.balances to authenticated;

-- couples
create policy "members read their couple" on public.couples
  for select to authenticated
  using (id = (select private.current_couple_id()));

-- profiles
create policy "read self and partner" on public.profiles
  for select to authenticated
  using (
    id = (select auth.uid())
    or (couple_id is not null and couple_id = (select private.current_couple_id()))
  );

create policy "update own profile" on public.profiles
  for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- achievements
create policy "couple reads achievements" on public.achievements
  for select to authenticated
  using (couple_id = (select private.current_couple_id()));

create policy "post own pending achievement" on public.achievements
  for insert to authenticated
  with check (
    author_id = (select auth.uid())
    and couple_id = (select private.current_couple_id())
    and status = 'pending'
  );

create policy "author deletes own pending achievement" on public.achievements
  for delete to authenticated
  using (author_id = (select auth.uid()) and status = 'pending');

-- rewards
create policy "couple reads rewards" on public.rewards
  for select to authenticated
  using (couple_id = (select private.current_couple_id()));

create policy "owner creates rewards" on public.rewards
  for insert to authenticated
  with check (
    owner_id = (select auth.uid())
    and couple_id = (select private.current_couple_id())
  );

create policy "owner updates rewards" on public.rewards
  for update to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()) and couple_id = (select private.current_couple_id()));

create policy "owner deletes rewards" on public.rewards
  for delete to authenticated
  using (owner_id = (select auth.uid()));

-- redemptions & ledger: read-only to clients; writes go through security-definer functions.
create policy "couple reads redemptions" on public.redemptions
  for select to authenticated
  using (couple_id = (select private.current_couple_id()));

create policy "couple reads ledger" on public.point_transactions
  for select to authenticated
  using (couple_id = (select private.current_couple_id()));
