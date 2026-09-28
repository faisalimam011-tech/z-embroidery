import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = process.env.SUPABASE_URL || 'https://qvnmptonkybuncugtbjp.supabase.co';
const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY || 'sb_publishable_wIjjXIx16t__CgA4t_Bbqw_gIl37xS-';

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end('Method Not Allowed');

  try {
    const { endpoint } = req.body;
    if (!endpoint) return res.status(400).json({ error: 'endpoint required' });

    const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
    await supabase.from('push_subscriptions').delete().eq('endpoint', endpoint);

    return res.status(200).json({ success: true });
  } catch (err) {
    console.error('[push/unsubscribe]', err);
    return res.status(500).json({ error: err.message });
  }
}
