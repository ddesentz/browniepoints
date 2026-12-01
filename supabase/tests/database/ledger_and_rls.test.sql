-- pgTAP tests for RLS, review rules and the brownie ledger. Run with `pnpm db:test`.
-- Relies on the demo couple from seed.sql (Alex 1111…, Bailey 2222…).
begin;
create extension if not exists pgtap with schema extensions;
select plan(19);

-- Helper: impersonate a user for the rest of the transaction.
create function pg_temp.login(p_uid uuid) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', p_uid, 'role', 'authenticated')::text, true);
  set local role authenticated;
$$;

-- An outsider who is not in the demo couple.
insert into auth.users (instance_id, id, aud, role, email, raw_user_meta_data)
values ('00000000-0000-0000-0000-000000000000', '33333333-3333-4333-8333-333333333333',
        'authenticated', 'authenticated', 'outsider@example.com', '{"full_name":"Outsider"}');

select is(
  (select display_name from public.profiles where id = '33333333-3333-4333-8333-333333333333'),
  'Outsider', 'signup trigger creates a profile'
);

-- --- Outsider sees nothing of the couple ---------------------------------------------------
select pg_temp.login('33333333-3333-4333-8333-333333333333');
select is((select count(*)::int from public.achievements), 0, 'outsider cannot read achievements');
select is((select count(*)::int from public.point_transactions), 0, 'outsider cannot read ledger');
select is((select count(*)::int from public.profiles), 1, 'outsider sees only own profile');
select throws_ok(
  $$select public.approve_achievement('a0000000-0000-4000-8000-000000000003')$$,
  'P0002', 'achievement_not_found', 'outsider cannot approve'
);
reset role;

-- --- Alex (author) ----------------------------------------------------------------------------
select pg_temp.login('11111111-1111-4111-8111-111111111111');
select is((select count(*)::int from public.profiles), 2, 'member sees self and partner');
select throws_ok(
  $$select public.approve_achievement('a0000000-0000-4000-8000-000000000003')$$,
  '42501', 'cannot_review_own_achievement', 'poster cannot approve own achievement'
);
select throws_ok(
  $$update public.achievements set status = 'approved' where id = 'a0000000-0000-4000-8000-000000000003'$$,
  '42501', null, 'clients cannot update achievement status directly'
);
select throws_ok(
  $$insert into public.point_transactions (couple_id, profile_id, kind, amount, note)
    values ('cccccccc-cccc-4ccc-8ccc-cccccccccccc', '11111111-1111-4111-8111-111111111111', 'bonus', 1000, 'free money')$$,
  '42501', null, 'clients cannot insert ledger rows'
);
select lives_ok(
  $$insert into public.achievements (title, proposed_points) values ('Watered the plants', 5)$$,
  'member can log an achievement (couple/author default to caller)'
);
select is(
  (select balance from public.balances where profile_id = '11111111-1111-4111-8111-111111111111'),
  35, 'balance is the sum of the ledger'
);
-- Bailey's massage costs 40 > 35.
select throws_ok(
  $$select public.redeem_reward('b0000000-0000-4000-8000-000000000003')$$,
  'P0001', 'insufficient_brownies', 'redeem fails with insufficient funds'
);
select throws_ok(
  $$select public.redeem_reward('b0000000-0000-4000-8000-000000000001')$$,
  '42501', 'cannot_redeem_own_reward', 'cannot redeem from own Bakery'
);
reset role;

-- --- Bailey (partner) approves ----------------------------------------------------------------
select pg_temp.login('22222222-2222-4222-8222-222222222222');
select is(
  (select status::text from public.approve_achievement('a0000000-0000-4000-8000-000000000003')),
  'approved', 'partner can approve'
);
select throws_ok(
  $$select public.approve_achievement('a0000000-0000-4000-8000-000000000003')$$,
  'P0001', 'achievement_already_reviewed', 'cannot approve twice'
);
reset role;

select is(
  (select count(*)::int from public.point_transactions
   where achievement_id = 'a0000000-0000-4000-8000-000000000003' and kind = 'earn' and amount = 5),
  1, 'approval inserted exactly one earn for the proposed points'
);

-- --- Alex can now afford the massage (35 + 5 = 40) ---------------------------------------------
select pg_temp.login('11111111-1111-4111-8111-111111111111');
select is(
  (select status::text from public.redeem_reward('b0000000-0000-4000-8000-000000000003')),
  'requested', 'redeem succeeds when balance covers cost'
);
select is(
  (select balance from public.balances where profile_id = '11111111-1111-4111-8111-111111111111'),
  0, 'spend is deducted from the balance'
);
reset role;

-- --- Ledger is append-only, even for the table owner ------------------------------------------
select throws_ok(
  $$update public.point_transactions set amount = 9999$$,
  'P0001', 'point_transactions is append-only; insert a compensating adjustment instead',
  'ledger rows cannot be updated'
);

select * from finish();
rollback;
