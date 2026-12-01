// notify-partner: sends an Expo push to the partner when someone logs an achievement or
// requests a redemption. Invoked server-to-server by the `private.notify_partner()` database
// trigger with the project's secret API key (see migration 20261201000400_push_and_cron.sql).
//
// Stub status: sends a single notification via the Expo Push API and logs the ticket. It does
// not yet handle receipts, invalid-token cleanup, batching, or quiet hours.
import '@supabase/functions-js/edge-runtime.d.ts';
import { withSupabase } from '@supabase/server';

const EXPO_PUSH_URL = 'https://exp.host/--/api/v2/push/send';

type WebhookPayload = {
  type: 'INSERT';
  table: 'achievements' | 'redemptions';
  record: Record<string, unknown>;
};

export default {
  fetch: withSupabase({ auth: ['secret'] }, async (req, ctx) => {
    const payload = (await req.json()) as WebhookPayload;
    const record = payload.record;

    let actorId: string | undefined;
    let recipientId: string | undefined;
    let title: string;
    let body: string;

    if (payload.table === 'achievements') {
      actorId = record.author_id as string;
      title = 'New achievement to review 🍫';
      body = `${record.title} (+${record.proposed_points} brownies)`;
    } else if (payload.table === 'redemptions') {
      actorId = record.requester_id as string;
      recipientId = record.fulfiller_id as string;
      title = 'Bakery order! 🧁';
      body = `${record.reward_title} (${record.cost} brownies)`;
    } else {
      return Response.json({ skipped: 'unsupported table' }, { status: 400 });
    }

    // Look up the actor's partner (achievements) and their push token.
    const db = ctx.supabaseAdmin;
    if (!recipientId) {
      const { data: partner } = await db
        .from('profiles')
        .select('id')
        .eq('couple_id', record.couple_id as string)
        .neq('id', actorId)
        .maybeSingle();
      recipientId = partner?.id;
    }
    if (!recipientId) return Response.json({ skipped: 'no partner' });

    const [{ data: recipient }, { data: actor }] = await Promise.all([
      db.from('profiles').select('push_token').eq('id', recipientId).single(),
      db.from('profiles').select('display_name').eq('id', actorId).single(),
    ]);
    if (!recipient?.push_token) return Response.json({ skipped: 'no push token' });

    const res = await fetch(EXPO_PUSH_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({
        to: recipient.push_token,
        title: actor?.display_name ? `${actor.display_name}: ${title}` : title,
        body,
        sound: 'default',
        data: { table: payload.table, id: record.id },
      }),
    });
    const ticket = await res.json();
    console.log('expo push ticket', JSON.stringify(ticket));

    return Response.json({ sent: res.ok });
  }),
};
