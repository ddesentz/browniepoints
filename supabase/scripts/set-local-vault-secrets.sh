#!/usr/bin/env sh
# Wire the local push trigger to the local `notify-partner` Edge Function.
# Reads the local stack's secret key from `supabase status` so no key is committed to the repo.
# Run automatically by `pnpm db:start` / `pnpm db:reset`. Local only: on a hosted project, create
# the Vault secrets `notify_partner_url` and `notify_partner_api_key` by hand.
set -eu

SECRET_KEY=$(supabase status -o env 2>/dev/null | sed -n 's/^SECRET_KEY="\(.*\)"$/\1/p')
if [ -z "$SECRET_KEY" ]; then
  echo "set-local-vault-secrets: local stack not running (no SECRET_KEY from supabase status)" >&2
  exit 1
fi

# Kong's hostname on the CLI's docker network for project_id "browniepoints".
FUNCTION_URL="http://supabase_kong_browniepoints:8000/functions/v1/notify-partner"

# SQL goes over stdin so the key never appears in the process list.
docker exec -i supabase_db_browniepoints psql -U postgres -X -q -v ON_ERROR_STOP=1 <<SQL
\set url '$FUNCTION_URL'
\set key '$SECRET_KEY'
select vault.update_secret(id, :'url') from vault.secrets where name = 'notify_partner_url';
select vault.create_secret(:'url', 'notify_partner_url')
  where not exists (select 1 from vault.secrets where name = 'notify_partner_url');
select vault.update_secret(id, :'key') from vault.secrets where name = 'notify_partner_api_key';
select vault.create_secret(:'key', 'notify_partner_api_key')
  where not exists (select 1 from vault.secrets where name = 'notify_partner_api_key');
SQL
echo "set-local-vault-secrets: push trigger wired to $FUNCTION_URL"
