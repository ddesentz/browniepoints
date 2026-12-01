-- Push notifications + scheduled jobs.

create extension if not exists pg_net with schema extensions;
create extension if not exists pg_cron with schema pg_catalog;

-- ---------------------------------------------------------------------------
-- Partner push: when someone logs an achievement or requests a redemption, POST the new row to
-- the `notify-partner` Edge Function, which looks up the partner's Expo push token and sends.
--
-- The endpoint and the project's *secret* API key (server-to-server auth for the function) live in
-- Vault so nothing environment-specific or sensitive is in migrations:
--   select vault.create_secret('<functions url>/notify-partner', 'notify_partner_url');
--   select vault.create_secret('<sb_secret_... key>', 'notify_partner_api_key');
-- If either secret is missing the trigger is a no-op (the insert still succeeds).
-- ---------------------------------------------------------------------------
create function private.notify_partner()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_url text;
  v_secret text;
begin
  select decrypted_secret into v_url
  from vault.decrypted_secrets where name = 'notify_partner_url';
  select decrypted_secret into v_secret
  from vault.decrypted_secrets where name = 'notify_partner_api_key';

  if v_url is null or v_secret is null then
    return new;
  end if;

  perform net.http_post(
    url := v_url,
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'apikey', v_secret
    ),
    body := jsonb_build_object(
      'type', tg_op,
      'table', tg_table_name,
      'record', to_jsonb(new)
    ),
    timeout_milliseconds := 5000
  );
  return new;
exception when others then
  -- Never block the user's write because a notification couldn't be queued.
  raise warning 'notify_partner failed: %', sqlerrm;
  return new;
end;
$$;

revoke all on function private.notify_partner() from public;

create trigger achievements_notify_partner
after insert on public.achievements
for each row execute function private.notify_partner();

create trigger redemptions_notify_partner
after insert on public.redemptions
for each row execute function private.notify_partner();

-- ---------------------------------------------------------------------------
-- Daily streak job (placeholder). Runs at 04:05 UTC; replace the body with real streak logic
-- (e.g. award a 'bonus' transaction for N consecutive days of approved achievements).
-- ---------------------------------------------------------------------------
create function private.run_daily_streaks()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- TODO: compute streaks per profile and insert 'bonus' point_transactions.
  raise log 'run_daily_streaks: placeholder ran at %', now();
end;
$$;

revoke all on function private.run_daily_streaks() from public;

select cron.schedule(
  'daily-streaks',
  '5 4 * * *',
  $$select private.run_daily_streaks();$$
);
