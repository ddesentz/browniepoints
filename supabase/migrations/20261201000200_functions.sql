-- Brownie Points: pairing and ledger functions.
-- All are SECURITY DEFINER with an empty search_path, validate the caller via auth.uid(),
-- and are the only way to create couples, review achievements, or move brownies.

-- ---------------------------------------------------------------------------
-- Pairing
-- ---------------------------------------------------------------------------
create function private.generate_invite_code()
returns text
language sql
volatile
set search_path = ''
as $$
  -- 8 chars from an unambiguous alphabet (no 0/O/1/I).
  select string_agg(
    substr('ABCDEFGHJKLMNPQRSTUVWXYZ23456789', 1 + (get_byte(b, i) % 32), 1), ''
  )
  from (select extensions.gen_random_bytes(8) as b) r, generate_series(0, 7) as i;
$$;

-- Create a couple for the caller and return it (the invite code is shared with the partner).
create function public.create_couple()
returns public.couples
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_couple public.couples;
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;

  perform 1 from public.profiles where id = v_uid and couple_id is null for update;
  if not found then
    raise exception 'already_paired' using errcode = 'P0001';
  end if;

  loop
    begin
      insert into public.couples (invite_code, created_by)
      values (private.generate_invite_code(), v_uid)
      returning * into v_couple;
      exit;
    exception when unique_violation then
      -- extremely unlikely collision; try another code
    end;
  end loop;

  update public.profiles set couple_id = v_couple.id where id = v_uid;
  return v_couple;
end;
$$;

-- Join the partner's couple with their invite code.
create function public.join_couple(p_invite_code text)
returns public.couples
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_couple public.couples;
  v_members integer;
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;

  perform 1 from public.profiles where id = v_uid and couple_id is null for update;
  if not found then
    raise exception 'already_paired' using errcode = 'P0001';
  end if;

  select * into v_couple
  from public.couples
  where invite_code = upper(trim(p_invite_code))
  for update;

  if not found then
    raise exception 'invalid_invite_code' using errcode = 'P0001';
  end if;

  select count(*) into v_members from public.profiles where couple_id = v_couple.id;
  if v_members >= 2 then
    raise exception 'couple_full' using errcode = 'P0001';
  end if;

  update public.profiles set couple_id = v_couple.id where id = v_uid;
  return v_couple;
end;
$$;

-- ---------------------------------------------------------------------------
-- Achievement review
-- ---------------------------------------------------------------------------
-- Approve a pending achievement and award its points to the author, atomically.
-- Only the author's partner may approve; never the poster.
create function public.approve_achievement(p_achievement_id uuid)
returns public.achievements
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_achievement public.achievements;
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;

  select * into v_achievement
  from public.achievements
  where id = p_achievement_id
  for update;

  if not found or v_achievement.couple_id is distinct from private.current_couple_id() then
    raise exception 'achievement_not_found' using errcode = 'P0002';
  end if;
  if v_achievement.author_id = v_uid then
    raise exception 'cannot_review_own_achievement' using errcode = '42501';
  end if;
  if v_achievement.status <> 'pending' then
    raise exception 'achievement_already_reviewed' using errcode = 'P0001';
  end if;

  update public.achievements
  set status = 'approved', reviewed_by = v_uid, reviewed_at = now()
  where id = p_achievement_id
  returning * into v_achievement;

  insert into public.point_transactions
    (couple_id, profile_id, kind, amount, achievement_id, created_by)
  values
    (v_achievement.couple_id, v_achievement.author_id, 'earn',
     v_achievement.proposed_points, v_achievement.id, v_uid);

  return v_achievement;
end;
$$;

create function public.reject_achievement(p_achievement_id uuid)
returns public.achievements
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_achievement public.achievements;
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;

  select * into v_achievement
  from public.achievements
  where id = p_achievement_id
  for update;

  if not found or v_achievement.couple_id is distinct from private.current_couple_id() then
    raise exception 'achievement_not_found' using errcode = 'P0002';
  end if;
  if v_achievement.author_id = v_uid then
    raise exception 'cannot_review_own_achievement' using errcode = '42501';
  end if;
  if v_achievement.status <> 'pending' then
    raise exception 'achievement_already_reviewed' using errcode = 'P0001';
  end if;

  update public.achievements
  set status = 'rejected', reviewed_by = v_uid, reviewed_at = now()
  where id = p_achievement_id
  returning * into v_achievement;

  return v_achievement;
end;
$$;

-- ---------------------------------------------------------------------------
-- Redemptions
-- ---------------------------------------------------------------------------
-- Spend brownies on a reward from the partner's Bakery. Checks the balance and inserts the
-- spend in one transaction; raises 'insufficient_brownies' if the caller can't afford it.
create function public.redeem_reward(p_reward_id uuid)
returns public.redemptions
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_reward public.rewards;
  v_balance integer;
  v_redemption public.redemptions;
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;

  -- Serialize all spending by this user so concurrent redemptions can't overdraw.
  perform 1 from public.profiles where id = v_uid for update;

  select * into v_reward from public.rewards where id = p_reward_id;
  if not found or v_reward.couple_id is distinct from private.current_couple_id() then
    raise exception 'reward_not_found' using errcode = 'P0002';
  end if;
  if v_reward.owner_id = v_uid then
    raise exception 'cannot_redeem_own_reward' using errcode = '42501';
  end if;
  if not v_reward.is_active then
    raise exception 'reward_inactive' using errcode = 'P0001';
  end if;

  select coalesce(sum(amount), 0) into v_balance
  from public.point_transactions
  where profile_id = v_uid;

  if v_balance < v_reward.cost then
    raise exception 'insufficient_brownies'
      using errcode = 'P0001',
            detail = format('balance %s, cost %s', v_balance, v_reward.cost);
  end if;

  insert into public.redemptions
    (couple_id, reward_id, reward_title, requester_id, fulfiller_id, cost)
  values
    (v_reward.couple_id, v_reward.id, v_reward.title, v_uid, v_reward.owner_id, v_reward.cost)
  returning * into v_redemption;

  insert into public.point_transactions
    (couple_id, profile_id, kind, amount, redemption_id, created_by)
  values
    (v_redemption.couple_id, v_uid, 'spend', -v_redemption.cost, v_redemption.id, v_uid);

  return v_redemption;
end;
$$;

-- The reward owner marks a requested redemption as delivered.
create function public.fulfill_redemption(p_redemption_id uuid)
returns public.redemptions
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_redemption public.redemptions;
begin
  select * into v_redemption from public.redemptions where id = p_redemption_id for update;
  if not found or v_redemption.couple_id is distinct from private.current_couple_id() then
    raise exception 'redemption_not_found' using errcode = 'P0002';
  end if;
  if v_redemption.fulfiller_id <> v_uid then
    raise exception 'only_owner_can_fulfill' using errcode = '42501';
  end if;
  if v_redemption.status <> 'requested' then
    raise exception 'redemption_already_resolved' using errcode = 'P0001';
  end if;

  update public.redemptions
  set status = 'fulfilled', resolved_at = now(), resolved_by = v_uid
  where id = p_redemption_id
  returning * into v_redemption;
  return v_redemption;
end;
$$;

-- Either partner can cancel a still-requested redemption; the spend is refunded with a
-- compensating ledger entry (the ledger itself is never modified).
create function public.cancel_redemption(p_redemption_id uuid)
returns public.redemptions
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_redemption public.redemptions;
begin
  select * into v_redemption from public.redemptions where id = p_redemption_id for update;
  if not found or v_redemption.couple_id is distinct from private.current_couple_id() then
    raise exception 'redemption_not_found' using errcode = 'P0002';
  end if;
  if v_redemption.status <> 'requested' then
    raise exception 'redemption_already_resolved' using errcode = 'P0001';
  end if;

  update public.redemptions
  set status = 'cancelled', resolved_at = now(), resolved_by = v_uid
  where id = p_redemption_id
  returning * into v_redemption;

  insert into public.point_transactions
    (couple_id, profile_id, kind, amount, redemption_id, note, created_by)
  values
    (v_redemption.couple_id, v_redemption.requester_id, 'adjustment', v_redemption.cost,
     v_redemption.id, 'refund: redemption cancelled', v_uid);

  return v_redemption;
end;
$$;

-- ---------------------------------------------------------------------------
-- Privileges: callable by signed-in users only.
-- ---------------------------------------------------------------------------
revoke all on function private.generate_invite_code() from public;
revoke all on function public.create_couple() from public, anon;
revoke all on function public.join_couple(text) from public, anon;
revoke all on function public.approve_achievement(uuid) from public, anon;
revoke all on function public.reject_achievement(uuid) from public, anon;
revoke all on function public.redeem_reward(uuid) from public, anon;
revoke all on function public.fulfill_redemption(uuid) from public, anon;
revoke all on function public.cancel_redemption(uuid) from public, anon;

grant execute on function public.create_couple() to authenticated;
grant execute on function public.join_couple(text) to authenticated;
grant execute on function public.approve_achievement(uuid) to authenticated;
grant execute on function public.reject_achievement(uuid) to authenticated;
grant execute on function public.redeem_reward(uuid) to authenticated;
grant execute on function public.fulfill_redemption(uuid) to authenticated;
grant execute on function public.cancel_redemption(uuid) to authenticated;
