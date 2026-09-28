import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = process.env.SUPABASE_URL || 'https://qvnmptonkybuncugtbjp.supabase.co';
const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY || 'sb_publishable_wIjjXIx16t__CgA4t_Bbqw_gIl37xS-';

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end('Method Not Allowed');

  try {
    const { dayWorkerName, nightWorkerName } = req.body;
    if (!dayWorkerName && !nightWorkerName) return res.status(400).json({ error: 'Worker names required' });

    const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
    await supabase.from('shift_config').upsert(
      { id: 1, day_worker_name: dayWorkerName || 'Sahil', night_worker_name: nightWorkerName || 'Dilshad', updated_at: new Date().toISOString() },
      { onConflict: 'id' }
    );

    return res.status(200).json({ success: true });
  } catch (err) {
    console.error('[push/config]', err);
    return res.status(500).json({ error: err.message });
  }
}
