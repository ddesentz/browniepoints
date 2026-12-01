-- Local demo data: one paired couple (Alex & Bailey) with achievements, rewards and a redemption.
-- Dev sign-in (email/password, local only): alex@example.com / bailey@example.com, password "brownies".
-- Point-moving rows are created through the real security-definer functions by impersonating
-- each user, so the seed exercises the same code paths as the app.

-- ---------------------------------------------------------------------------
-- Users (the on_auth_user_created trigger creates their profiles)
-- ---------------------------------------------------------------------------
insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, email_change, email_change_token_new, recovery_token
)
values
  ('00000000-0000-0000-0000-000000000000', '11111111-1111-4111-8111-111111111111',
   'authenticated', 'authenticated', 'alex@example.com',
   extensions.crypt('brownies', extensions.gen_salt('bf')), now(),
   '{"provider":"email","providers":["email"]}', '{"full_name":"Alex"}', now(), now(),
   '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', '22222222-2222-4222-8222-222222222222',
   'authenticated', 'authenticated', 'bailey@example.com',
   extensions.crypt('brownies', extensions.gen_salt('bf')), now(),
   '{"provider":"email","providers":["email"]}', '{"full_name":"Bailey"}', now(), now(),
   '', '', '', '');

insert into auth.identities (id, user_id, provider_id, provider, identity_data, last_sign_in_at, created_at, updated_at)
values
  (gen_random_uuid(), '11111111-1111-4111-8111-111111111111', '11111111-1111-4111-8111-111111111111', 'email',
   '{"sub":"11111111-1111-4111-8111-111111111111","email":"alex@example.com","email_verified":true}', now(), now(), now()),
  (gen_random_uuid(), '22222222-2222-4222-8222-222222222222', '22222222-2222-4222-8222-222222222222', 'email',
   '{"sub":"22222222-2222-4222-8222-222222222222","email":"bailey@example.com","email_verified":true}', now(), now(), now());

-- ---------------------------------------------------------------------------
-- Couple
-- ---------------------------------------------------------------------------
insert into public.couples (id, invite_code, created_by)
values ('cccccccc-cccc-4ccc-8ccc-cccccccccccc', 'DEMOCPL1', '11111111-1111-4111-8111-111111111111');

update public.profiles
set couple_id = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc'
where id in ('11111111-1111-4111-8111-111111111111', '22222222-2222-4222-8222-222222222222');

-- ---------------------------------------------------------------------------
-- Achievements
-- ---------------------------------------------------------------------------
insert into public.achievements (id, couple_id, author_id, title, note, category, proposed_points, created_at)
values
  ('a0000000-0000-4000-8000-000000000001', 'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
   '11111111-1111-4111-8111-111111111111', 'Cooked dinner', 'Lemon pasta, your favorite', 'chores', 15,
   now() - interval '2 days'),
  ('a0000000-0000-4000-8000-000000000002', 'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
   '11111111-1111-4111-8111-111111111111', 'Planned a surprise picnic', null, 'romance', 30,
   now() - interval '1 day'),
  ('a0000000-0000-4000-8000-000000000003', 'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
   '11111111-1111-4111-8111-111111111111', 'Took out the recycling', 'Without being asked!', 'chores', 5,
   now() - interval '3 hours'),
  ('a0000000-0000-4000-8000-000000000004', 'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
   '22222222-2222-4222-8222-222222222222', 'Listened to my work rant', null, 'support', 10,
   now() - interval '1 day'),
  ('a0000000-0000-4000-8000-000000000005', 'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
   '22222222-2222-4222-8222-222222222222', 'Booked the weekend hike', 'Trailhead at 9am', 'adventure', 20,
   now() - interval '1 hour');

-- ---------------------------------------------------------------------------
-- The Bakery: each partner's reward catalog
-- ---------------------------------------------------------------------------
insert into public.rewards (id, couple_id, owner_id, title, description, emoji, cost)
values
  ('b0000000-0000-4000-8000-000000000001', 'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
   '11111111-1111-4111-8111-111111111111', 'Breakfast in bed', 'Pancakes + coffee', '🥞', 25),
  ('b0000000-0000-4000-8000-000000000002', 'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
   '11111111-1111-4111-8111-111111111111', 'Movie pick of your choice', null, '🎬', 10),
  ('b0000000-0000-4000-8000-000000000003', 'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
   '22222222-2222-4222-8222-222222222222', '30-minute massage', null, '💆', 40),
  ('b0000000-0000-4000-8000-000000000004', 'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
   '22222222-2222-4222-8222-222222222222', 'Skip dishes for a night', null, '🍽️', 15);

-- ---------------------------------------------------------------------------
-- Reviews and a redemption, via the real functions
-- ---------------------------------------------------------------------------
-- As Bailey: approve two of Alex's achievements.
select set_config('request.jwt.claims', '{"sub":"22222222-2222-4222-8222-222222222222","role":"authenticated"}', true);
select public.approve_achievement('a0000000-0000-4000-8000-000000000001');
select public.approve_achievement('a0000000-0000-4000-8000-000000000002');

-- As Alex: approve one of Bailey's, then spend on Bailey's "Skip dishes" reward.
select set_config('request.jwt.claims', '{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated"}', true);
select public.approve_achievement('a0000000-0000-4000-8000-000000000004');
select public.redeem_reward('b0000000-0000-4000-8000-000000000004');

-- A welcome bonus for both.
insert into public.point_transactions (couple_id, profile_id, kind, amount, note)
values
  ('cccccccc-cccc-4ccc-8ccc-cccccccccccc', '11111111-1111-4111-8111-111111111111', 'bonus', 5, 'welcome bonus'),
  ('cccccccc-cccc-4ccc-8ccc-cccccccccccc', '22222222-2222-4222-8222-222222222222', 'bonus', 5, 'welcome bonus');

select set_config('request.jwt.claims', '', true);

-- Local push wiring (Vault secrets for the notify-partner trigger) is NOT done here, so no key is
-- committed: `pnpm db:start` / `pnpm db:reset` run supabase/scripts/set-local-vault-secrets.sh,
-- which reads the local secret key from `supabase status`.
