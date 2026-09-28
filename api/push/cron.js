import webpush from 'web-push';
import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = process.env.SUPABASE_URL || 'https://qvnmptonkybuncugtbjp.supabase.co';
const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY || 'sb_publishable_wIjjXIx16t__CgA4t_Bbqw_gIl37xS-';
const VAPID_PUBLIC_KEY = process.env.VAPID_PUBLIC_KEY;
const VAPID_PRIVATE_KEY = process.env.VAPID_PRIVATE_KEY;
const CRON_SECRET = process.env.CRON_SECRET;
const APP_ORIGIN = process.env.APP_ORIGIN || 'https://z-embroidery.vercel.app';

// IST = UTC+5:30
function getISTHour() {
  const now = new Date();
  const istMs = now.getTime() + 5.5 * 60 * 60 * 1000;
  return new Date(istMs).getUTCHours();
}

export default async function handler(req, res) {
  const authHeader = req.headers.authorization;
  if (CRON_SECRET && authHeader !== `Bearer ${CRON_SECRET}`) {
    return res.status(401).end('Unauthorized');
  }

  if (!VAPID_PUBLIC_KEY || !VAPID_PRIVATE_KEY) {
    return res.status(500).json({ error: 'VAPID keys not configured' });
  }

  try {
    webpush.setVapidDetails('mailto:admin@z-embroidery.app', VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY);

    const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

    const { data: config } = await supabase.from('shift_config').select('*').eq('id', 1).single();
    const dayWorkerName = config?.day_worker_name || 'Sahil';
    const nightWorkerName = config?.night_worker_name || 'Dilshad';

    const istHour = getISTHour();
    const isDay = istHour >= 9 && istHour < 21;
    const workerName = isDay ? dayWorkerName : nightWorkerName;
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

    const { data: subs, error: subsErr } = await supabase.from('push_subscriptions').select('*');
    if (subsErr) throw subsErr;

    if (!subs?.length) return res.status(200).json({ sent: 0, message: 'No subscriptions' });

    const results = await Promise.allSettled(
      subs.map((sub) =>
        webpush.sendNotification(
          { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
          payload
        )
      )
    );

    const sent = results.filter((r) => r.status === 'fulfilled').length;
    const toDelete = subs
      .filter((_, i) => {
        const r = results[i];
        return r.status === 'rejected' && (r.reason?.statusCode === 410 || r.reason?.statusCode === 404);
      })
      .map((s) => s.endpoint);

    if (toDelete.length) {
      await supabase.from('push_subscriptions').delete().in('endpoint', toDelete);
    }

    return res.status(200).json({ sent, failed: results.length - sent, total: subs.length });
  } catch (err) {
    console.error('[push/cron]', err);
    return res.status(500).json({ error: err.message });
  }
}
