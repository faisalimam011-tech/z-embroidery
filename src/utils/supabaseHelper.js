import { getSupabaseClient } from './supabaseClient.js';
import { parseSettled, canOrderBeSettled } from './dataIntegrity.js';
import { createRepository } from './repository.js';
import { packNotesWithImage, unpackNotesWithImage } from './imageHelper.js';

// Field Mappers: App to Database
export const toDbWorkOrder = (w) => {
  const isSettleable = canOrderBeSettled(w);
  return {
    id: String(w.id),
    client_name: String(w.clientName || ''),
    date: String(w.date || ''),
    adda_number: String(w.addaNumber || ''),
    pieces: Number(w.pieces) || 0,
    price: Number(w.price) || 0,
    total_price: Number(w.totalPrice) || (Number(w.pieces || 0) * Number(w.price || 0)),
    status: String(w.status || 'Pending'),
    settled: isSettleable ? parseSettled(w.settled) : false,
    settled_date: isSettleable && parseSettled(w.settled) ? (w.settledDate || new Date().toISOString().slice(0, 10)) : null,
    settlement_batch_id: isSettleable && parseSettled(w.settled) ? (w.settlementBatchId || crypto.randomUUID()) : null,
    design_number: String(w.designNumber || ''),
    comp_design_number: String(w.compDesignNumber || ''),
    notes: packNotesWithImage(w.notes, w.imageUrl, w.imageUrls, w.thumbnailIndex || 0),
    completed_pieces: w.completedPieces != null ? Number(w.completedPieces) : null,
    submitted_date: w.status === 'Submitted' && w.submittedDate ? String(w.submittedDate) : null,
    image_hashes: Array.isArray(w.imageHashes) ? w.imageHashes : null,
    is_cleared: Boolean(w.isCleared) || false,
    updated_at: new Date().toISOString()
  };
};

export const fromDbWorkOrder = (row) => {
  const { notes, imageUrl, imageUrls, thumbnailIndex } = unpackNotesWithImage(row.notes, row.image_url);
  const isSettleable = canOrderBeSettled({
    pieces: row.pieces,
    price: row.price,
    totalPrice: row.total_price
  });
  return {
    id: String(row.id),
    updatedAt: row.updated_at,
    clientName: row.client_name || '',
    date: row.date || '',
    addaNumber: row.adda_number || '',
    pieces: Number(row.pieces) || 0,
    price: Number(row.price) || 0,
    totalPrice: Number(row.total_price) || 0,
    status: row.status || 'Pending',
    settled: isSettleable ? parseSettled(row.settled) : false,
    settledDate: isSettleable && parseSettled(row.settled) ? (row.settled_date || null) : null,
    settlementBatchId: isSettleable && parseSettled(row.settled) ? (row.settlement_batch_id || null) : null,
    designNumber: row.design_number || '',
    compDesignNumber: row.comp_design_number || '',
    notes,
    imageUrl,
    imageUrls,
    thumbnailIndex,
    completedPieces: row.completed_pieces != null ? Number(row.completed_pieces) : null,
    submittedDate: row.submitted_date || null,
    // image_hashes: added by migration 035 — safely null if column not yet present
    imageHashes: Array.isArray(row.image_hashes) ? row.image_hashes : null,
    isCleared: Boolean(row.is_cleared) || false,
    deletedAt: row.deleted_at || null
  };
};

export const toDbLabour = (l) => {
  const isSettled = parseSettled(l.settled);
  return {
    id: String(l.id),
    labour_name: String(l.labourName || ''),
    date: String(l.date || ''),
    kharcha: Number(l.kharcha) || 0,
    details: String(l.details || ''),
    settled: isSettled,
    settled_date: isSettled ? String(l.settledDate || l.date || new Date().toISOString().slice(0, 10)) : null,
    updated_at: new Date().toISOString()
  };
};

export const fromDbLabour = (row) => {
  const rawDetails = row.details || '';
  // Older entries only ever wrote bare [ABSENT]; default those to a full day.
  const absentMatch = rawDetails.match(/^\[ABSENT(?::(FULL|HALF))?\]\s*/);
  const holidayMatch = rawDetails.match(/^\[HOLIDAY\]\s*/);
  const bonusMatch = rawDetails.match(/^\[BONUS\]\s*/);
  const isAbsent = Boolean(absentMatch);
  const isHoliday = !isAbsent && Boolean(holidayMatch);
  const isBonus = !isAbsent && !isHoliday && Boolean(bonusMatch);
  const isHalfDay = isAbsent && absentMatch[1] === 'HALF';
  const isSettled = Boolean(
    row.settled === true ||
    row.settled === 'true' ||
    (!isAbsent && !isHoliday && !isBonus && rawDetails.includes('[SETTLED]'))
  );
  const cleanDetails = isAbsent
    ? rawDetails.slice(absentMatch[0].length).trim()
    : isHoliday
      ? rawDetails.slice(holidayMatch[0].length).trim()
      : isBonus
        ? rawDetails.slice(bonusMatch[0].length).trim()
        : rawDetails.replace(/\s*\[SETTLED\]\s*/g, ' ').trim();
  const kharchaVal = Number(row.kharcha) || 0;
  return {
    id: String(row.id),
    updatedAt: row.updated_at,
    labourName: row.labour_name || '',
    date: row.date || '',
    kharcha: isBonus ? 0 : kharchaVal,
    bonusAmount: isBonus ? kharchaVal : 0,
    details: cleanDetails,
    settled: isSettled,
    settledDate: row.settled_date || (isSettled ? row.date : null),
    isAbsent,
    isHoliday,
    isHalfDay,
    isBonus,
    absenceReason: isAbsent ? cleanDetails : '',
    holidayReason: isHoliday ? cleanDetails : '',
    bonusReason: isBonus ? cleanDetails : '',
    deletedAt: row.deleted_at || null
  };
};

export const toDbExpense = (e) => ({
  id: String(e.id),
  date: String(e.date || ''),
  product_name: String(e.productName || ''),
  quantity: e.quantity !== '' && e.quantity !== null && e.quantity !== undefined ? Number(e.quantity) : 0,
  price: e.price !== '' && e.price !== null && e.price !== undefined ? Number(e.price) : 0,
  total: Number(e.total) || 0,
  category: e.category ? String(e.category) : null,
  updated_at: new Date().toISOString()
});

export const fromDbExpense = (row) => ({
  id: String(row.id),
  updatedAt: row.updated_at,
  date: row.date || '',
  productName: row.product_name || '',
  quantity: row.quantity !== null ? Number(row.quantity) : '',
  price: row.price !== null ? Number(row.price) : '',
  total: Number(row.total) || 0,
  category: row.category || null,
  deletedAt: row.deleted_at || null
});

export const toDbPayment = (p) => ({
  id: String(p.id),
  client_name: String(p.clientName || ''),
  date: String(p.date || ''),
  amount: Number(p.amount) || 0,
  payment_mode: String(p.paymentMode || 'Cash'),
  notes: String(p.notes || ''),
  updated_at: new Date().toISOString()
});

export const fromDbPayment = (row) => ({
  id: String(row.id),
  updatedAt: row.updated_at,
  clientName: row.client_name || '',
  date: row.date || '',
  amount: Number(row.amount) || 0,
  paymentMode: row.payment_mode || 'Cash',
  notes: row.notes || '',
  deletedAt: row.deleted_at || null
});


export const toDbStitch = (s) => ({
  id: String(s.id),
  labour_name: String(s.labourName || ''),
  date: String(s.date || ''),
  stitch_count: Number(s.stitchCount) || 0,
  reason: String(s.reason || ''),
  updated_at: new Date().toISOString()
});

export const fromDbStitch = (row) => ({
  id: String(row.id),
  updatedAt: row.updated_at,
  labourName: row.labour_name || '',
  date: row.date || '',
  stitchCount: Number(row.stitch_count) || 0,
  reason: row.reason || ''
});

export const toDbLabourSettlement = (s) => ({
  id: String(s.id),
  labour_name: String(s.labourName || ''),
  settled_date: String(s.settledDate || ''),
  salary: Number(s.salary) || 0,
  total_kharcha: Number(s.totalKharcha) || 0,
  absent_deduction: Number(s.absentDeduction) || 0,
  net_paid: Number(s.netPaid) || 0,
  kharcha_entries: s.kharchaEntries || [],
  absent_entries: s.absentEntries || [],
  from_date: s.fromDate || null,
  to_date: s.toDate || null,
  description: s.description || null,
  paid_amount: s.paidAmount != null ? Number(s.paidAmount) : (Number(s.netPaid) || 0),
  carry_forward: Number(s.carryForward) || 0,
  updated_at: new Date().toISOString()
});

export const fromDbLabourSettlement = (row) => ({
  id: String(row.id),
  labourName: row.labour_name || '',
  settledDate: row.settled_date || '',
  salary: Number(row.salary) || 0,
  totalKharcha: Number(row.total_kharcha) || 0,
  absentDeduction: Number(row.absent_deduction) || 0,
  netPaid: Number(row.net_paid) || 0,
  kharchaEntries: Array.isArray(row.kharcha_entries) ? row.kharcha_entries : [],
  absentEntries: Array.isArray(row.absent_entries) ? row.absent_entries : [],
  createdAt: row.created_at || '',
  fromDate: row.from_date || null,
  toDate: row.to_date || null,
  description: row.description || null,
  paidAmount: row.paid_amount != null ? Number(row.paid_amount) : null,
  carryForward: Number(row.carry_forward) || 0,
});

export const tableSpecs = {
  work:    ['work_orders',    toDbWorkOrder, fromDbWorkOrder, true],
  labour:  ['labour_entries', toDbLabour,    fromDbLabour,    true],
  expense: ['expenses',       toDbExpense,   fromDbExpense,   true],
  payment: ['payments',       toDbPayment,   fromDbPayment,   true],
  stitch:  ['stitch_records', toDbStitch,    fromDbStitch,    false],
};
export const repository = () => createRepository(getSupabaseClient(), tableSpecs);
export const fetchAllFromSupabase = () => repository().fetchAll();
export const fetchWorkOrderFull = (id) => repository().fetchWorkOrderFull(id);
export const testSupabaseConnection = async () => {
  try { await fetchAllFromSupabase(); return { success: true, message: 'All database tables are reachable.' }; }
  catch (error) { return { success: false, error: error.message }; }
};
// Migration only inserts missing IDs; it never overwrites an existing ledger.
export const migrateAllDataToSupabase = data => repository().importMissing(data);

export const SUPABASE_SQL_SCHEMA = `-- 🧵 Z. Embroidery Management System
-- PostgreSQL Schema for Supabase

-- 1. Work Orders Table
create table if not exists public.work_orders (
  id text primary key,
  client_name text not null,
  date text,
  adda_number text,
  pieces numeric default 0,
  price numeric default 0,
  total_price numeric default 0,
  status text default 'Pending',
  settled boolean default false,
  settled_date text,
  settlement_batch_id text,
  submitted_date text,
  design_number text,
  comp_design_number text,
  notes text,
  updated_at timestamptz default now()
);
-- If work_orders already exists, run this in Supabase SQL editor:
-- ALTER TABLE public.work_orders ADD COLUMN IF NOT EXISTS submitted_date text;

-- 2. Labour Entries Table (Dilshad, Sahil, etc.)
create table if not exists public.labour_entries (
  id text primary key,
  labour_name text not null,
  date text,
  kharcha numeric default 0,
  details text,
  settled boolean default false,
  settled_date text,
  updated_at timestamptz default now()
);
-- If labour_entries already exists, run this in Supabase SQL editor:
-- ALTER TABLE public.labour_entries ADD COLUMN IF NOT EXISTS settled boolean DEFAULT false;
-- ALTER TABLE public.labour_entries ADD COLUMN IF NOT EXISTS settled_date text;

-- 3. Material Expenses Table
create table if not exists public.expenses (
  id text primary key,
  date text,
  product_name text,
  quantity numeric default 0,
  price numeric default 0,
  total numeric default 0,
  updated_at timestamptz default now()
);

-- 4. Client Payments Table
create table if not exists public.payments (
  id text primary key,
  client_name text not null,
  date text,
  amount numeric default 0,
  payment_mode text default 'Cash',
  notes text,
  updated_at timestamptz default now()
);

-- 5. Clients List Table
create table if not exists public.clients (
  name text primary key,
  photo_url text,
  created_at timestamptz default now()
);
-- If clients already exists, run this in Supabase SQL editor:
-- ALTER TABLE public.clients ADD COLUMN IF NOT EXISTS photo_url text;

-- 6. Labour Workers Table (Dilshad, Sahil, Ram Kishor, etc.)
create table if not exists public.workers (
  id text primary key,
  name text not null,
  phone text default '',
  city text default '',
  salary numeric default 0,
  joining_date text,
  profile_picture text,
  is_active boolean default true,
  shift text default 'day',
  updated_at timestamptz default now()
);

-- Enable Row Level Security (RLS)
alter table public.work_orders enable row level security;
alter table public.labour_entries enable row level security;
alter table public.expenses enable row level security;
alter table public.payments enable row level security;
alter table public.clients enable row level security;
alter table public.workers enable row level security;

-- Drop existing policies if any
drop policy if exists "Allow all operations for anon" on public.work_orders;
drop policy if exists "Allow all operations for anon" on public.labour_entries;
drop policy if exists "Allow all operations for anon" on public.expenses;
drop policy if exists "Allow all operations for anon" on public.payments;
drop policy if exists "Allow all operations for anon" on public.clients;
drop policy if exists "Allow all operations for anon" on public.workers;

-- Allow full read/write access via Supabase anon key
create policy "Allow all operations for anon" on public.work_orders for all using (true) with check (true);
create policy "Allow all operations for anon" on public.labour_entries for all using (true) with check (true);
create policy "Allow all operations for anon" on public.expenses for all using (true) with check (true);
create policy "Allow all operations for anon" on public.payments for all using (true) with check (true);
create policy "Allow all operations for anon" on public.clients for all using (true) with check (true);
create policy "Allow all operations for anon" on public.workers for all using (true) with check (true);

-- Enable Realtime for all tables
alter publication supabase_realtime add table public.work_orders, public.labour_entries, public.expenses, public.payments, public.clients, public.workers;
`;
