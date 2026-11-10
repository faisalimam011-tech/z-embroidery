import webpush from 'web-push';
import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = process.env.SUPABASE_URL || 'https://qvnmptonkybuncugtbjp.supabase.co';
const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY || 'sb_publishable_wIjjXIx16t__CgA4t_Bbqw_gIl37xS-';
const APP_ORIGIN = process.env.APP_ORIGIN || 'https://z-embroidery.vercel.app';

// Best-effort push to every subscribed device. Never throws: an alert failure must not hide the real error.
export async function sendPushAlert({ title, body, tag = 'app-alert' }) {
  const { VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY } = process.env;
  if (!VAPID_PUBLIC_KEY || !VAPID_PRIVATE_KEY) {
    console.warn('[push-alert] VAPID keys not configured — alert not sent:', title);
    return { sent: 0, skipped: true };
  }

  try {
    webpush.setVapidDetails('mailto:admin@z-embroidery.app', VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY);
    const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
    const { data: subs } = await supabase.from('push_subscriptions').select('*');
    if (!subs?.length) return { sent: 0, total: 0 };

    const payload = JSON.stringify({
      title,
      body,
      icon: `${APP_ORIGIN}/icons/icon-192.svg`,
      badge: `${APP_ORIGIN}/icons/badge-72.svg`,
      tag,
      url: APP_ORIGIN,
      isAlert: true,
    });

    const results = await Promise.allSettled(
      subs.map((sub) =>
        webpush.sendNotification({ endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } }, payload)
      )
    );

    const expired = subs
      .filter((_, i) => results[i].status === 'rejected' && [404, 410].includes(results[i].reason?.statusCode))
      .map((s) => s.endpoint);
    if (expired.length) await supabase.from('push_subscriptions').delete().in('endpoint', expired);

    return { sent: results.filter((r) => r.status === 'fulfilled').length, total: subs.length };
  } catch (err) {
    console.error('[push-alert] failed:', err.message);
    return { sent: 0, error: err.message };
  }
}
