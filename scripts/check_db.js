import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'https://qvnmptonkybuncugtbjp.supabase.co';
const SUPABASE_KEY = 'sb_publishable_wIjjXIx16t__CgA4t_Bbqw_gIl37xS-';

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

async function check() {
  console.log('Querying work_orders...');
  const { data: workOrders, error: wErr } = await supabase
    .from('work_orders')
    .select('*')
    .order('date', { ascending: true });
  
  if (wErr) {
    console.error('work_orders error:', wErr);
  } else {
    console.log(`Found ${workOrders.length} work orders:`);
    workOrders.forEach(w => console.log(`[${w.id}] ${w.date} | ${w.client_name} | Adda: ${w.adda_number} | Pcs: ${w.pieces} | Price: ${w.price} | Total: ${w.total_price} | Status: ${w.status} | Settled: ${w.settled} | Notes: ${w.notes}`));
  }

  console.log('\nQuerying payments...');
  const { data: payments, error: pErr } = await supabase
    .from('payments')
    .select('*')
    .order('date', { ascending: true });

  if (pErr) {
    console.error('payments error:', pErr);
  } else {
    console.log(`Found ${payments.length} payments:`);
    payments.forEach(p => console.log(`[${p.id}] ${p.date} | ${p.client_name} | Amt: ${p.amount} | Mode: ${p.payment_mode} | Notes: ${p.notes}`));
  }
}

check().catch(console.error);
