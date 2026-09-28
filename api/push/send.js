import webpush from 'web-push';
import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = process.env.SUPABASE_URL || 'https://qvnmptonkybuncugtbjp.supabase.co';
const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY || 'sb_publishable_wIjjXIx16t__CgA4t_Bbqw_gIl37xS-';
const VAPID_PUBLIC_KEY = process.env.VAPID_PUBLIC_KEY;
const VAPID_PRIVATE_KEY = process.env.VAPID_PRIVATE_KEY;
const APP_ORIGIN = process.env.APP_ORIGIN || 'https://z-embroidery.vercel.app';

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end('Method Not Allowed');

  if (!VAPID_PUBLIC_KEY || !VAPID_PRIVATE_KEY) {
    return res.status(500).json({ error: 'VAPID keys not configured' });
  }

  try {
    const { workerName, isDay } = req.body;
    if (!workerName) return res.status(400).json({ error: 'workerName required' });

    webpush.setVapidDetails('mailto:admin@z-embroidery.app', VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY);

    const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
    const { data: subs } = await supabase.from('push_subscriptions').select('*');
    if (!subs?.length) return res.status(200).json({ sent: 0 });

    const shiftLabel = isDay ? 'Morning Shift' : 'Evening Shift';
    const shiftEmoji = isDay ? '🌅' : '🌙';
    const shiftGreeting = isDay ? 'Good morning!' : 'Good evening!';
    const today = new Date().toISOString().slice(0, 10);
    const shiftKey = isDay ? 'day' : 'night';

    const payload = JSON.stringify({
      title: `Shift Change — ${shiftLabel} Started! ${shiftEmoji}`,
      body: `${workerName} is now on shift. ${shiftGreeting}`,
      icon: `${APP_ORIGIN}/icons/icon-192.svg`,
      badge: `${APP_ORIGIN}/icons/badge-72.svg`,
      tag: `shift-${shiftKey}-${today}`,
      url: APP_ORIGIN,
      workerName,
      isDay,
    });

    const results = await Promise.allSettled(
      subs.map((sub) =>
        webpush.sendNotification(
          { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
          payload
        )
      )
    );

    const sent = results.filter((r) => r.status === 'fulfilled').length;

    // Clean up expired subscriptions
    const toDelete = subs
      .filter((_, i) => {
        const r = results[i];
        return r.status === 'rejected' && (r.reason?.statusCode === 410 || r.reason?.statusCode === 404);
      })
      .map((s) => s.endpoint);
    if (toDelete.length) {
      await supabase.from('push_subscriptions').delete().in('endpoint', toDelete);
    }

    return res.status(200).json({ sent, total: subs.length });
  } catch (err) {
    console.error('[push/send]', err);
    return res.status(500).json({ error: err.message });
  }
}
