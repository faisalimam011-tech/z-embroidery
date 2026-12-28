const conflict = () => new Error('This record was changed or deleted on another device. Refresh and reopen it before saving.');
const check = result => { if (result.error) throw new Error(result.error.message); return result.data; };

export function createRepository(client, specs) {
  if (!client) throw new Error('Database is not configured.');
  // specs[kind] = [table, encode, decode, softDelete?]
  async function readTable(table, key = 'id', softDelete = false, select = '*') {
    const rows = [];
    // Use small pages even when the server has a lower-than-default row limit.
    for (let offset = 0; ; ) {
      let q = client.from(table).select(select);
      if (softDelete) q = q.is('deleted_at', null);
      const page = check(await q.order(key).range(offset, offset + 199));
      if (!page.length) return rows;
      rows.push(...page);
      offset += page.length;
    }
  }
  function withVersion(query, previous) {
    if (!previous || !Object.hasOwn(previous, 'updatedAt')) throw conflict();
    return previous.updatedAt == null ? query.is('updated_at', null) : query.eq('updated_at', previous.updatedAt);
  }
  async function save(kind, item, previous) {
    const [table, encode, decode] = specs[kind];
    let payload = encode(item);
    const runQuery = p => previous
      ? withVersion(client.from(table).update(p).eq('id', item.id), previous)
      : client.from(table).insert(p);
    let result = await runQuery(payload).select('*');
    if (result.error && (result.error.code === '42703' || result.error.message?.includes('column')) && kind === 'labour') {
      const fallbackPayload = { ...payload };
      delete fallbackPayload.settled;
      delete fallbackPayload.settled_date;
      if (item.settled) {
        fallbackPayload.details = (fallbackPayload.details ? fallbackPayload.details + ' ' : '') + '[SETTLED]';
      }
      result = await runQuery(fallbackPayload).select('*');
    }
    const rows = check(result);
    if (rows.length !== 1) throw conflict();
    return decode(rows[0]);
  }
  async function remove(kind, previous) {
    const softDelete = specs[kind]?.[3];
    if (softDelete) {
      // Soft delete: stamp deleted_at instead of issuing DELETE
      const rows = check(await withVersion(
        client.from(specs[kind][0])
          .update({ deleted_at: new Date().toISOString(), updated_at: new Date().toISOString() })
          .eq('id', previous.id),
        previous
      ).select('id'));
      if (rows.length !== 1) throw conflict();
    } else {
      const rows = check(await withVersion(client.from(specs[kind][0]).delete().eq('id', previous.id), previous).select('id'));
      if (rows.length !== 1) throw conflict();
    }
  }
  async function restore(kind, id) {
    check(await client.from(specs[kind][0])
      .update({ deleted_at: null, updated_at: new Date().toISOString() })
      .eq('id', id).select('id'));
  }
  async function permanentDelete(kind, id) {
    check(await client.from(specs[kind][0]).delete().eq('id', id).select('id'));
  }
  async function fetchTrashed() {
    const result = {};
    for (const [kind, [table,, decode, softDelete]] of Object.entries(specs)) {
      if (!softDelete) continue;
      const rows = check(await client.from(table).select('*')
        .not('deleted_at', 'is', null)
        .order('deleted_at', { ascending: false }));
      result[kind] = rows.map(decode);
    }
    return result;
  }
  async function setSettlement(orders, settled, date) {
    if (!orders.length || orders.some(w => w.clientName !== orders[0].clientName || !Object.hasOwn(w, 'updatedAt'))) throw conflict();
    // Patch only settlement fields, never upsert stale copies of whole orders.
    // All eligible rows are changed by one SQL UPDATE statement.
    const quoted = value => '"' + String(value).replaceAll('\\', '\\\\').replaceAll('"', '\\"') + '"';
    const predicates = orders.map(w => `and(id.eq.${quoted(w.id)},updated_at.${w.updatedAt == null ? 'is.null' : 'eq.' + quoted(w.updatedAt)})`).join(',');
    const rows = check(await client.from('work_orders').update({
      settled, settled_date: settled ? date : null,
      settlement_batch_id: settled ? crypto.randomUUID() : null, updated_at: new Date().toISOString()
    }).eq('client_name', orders[0].clientName).or(predicates).select('*'));
    if (rows.length !== orders.length) throw new Error(`${rows.length} of ${orders.length} orders updated; other orders changed on another device. Refresh and review the selection.`);
    return rows.map(specs.work[2]);
  }
  // work_orders.notes stores base64 images (can be 6+ MB total).
  // Skip it on initial sync — load full details lazily when a specific order is opened.
  const WORK_META = 'id,client_name,date,adda_number,pieces,price,total_price,status,' +
    'settled,settled_date,settlement_batch_id,design_number,comp_design_number,' +
    'completed_pieces,is_cleared,deleted_at,updated_at,submitted_date,image_hashes';

  async function fetchAll() {
    const entries = Object.entries(specs);
    const fetched = await Promise.all([
      ...entries.map(([kind, [table,, decode, softDelete]]) => {
        const sel = kind === 'work' ? WORK_META : '*';
        return readTable(table, 'id', softDelete, sel).then(rows => rows.map(decode));
      }),
      readTable('clients', 'name')
    ]);
    const result = { success: true };
    entries.forEach(([kind], i) => { result[kind + 'Data'] = fetched[i]; });
    const clients = fetched[entries.length];
    result.clientList = clients.map(r => r.name);
    result.clientPhotos = Object.fromEntries(clients.map(r => [r.name, r.photo_url || '']));
    return result;
  }
  async function addClient(name, photoUrl) {
    const payload = { name: name.trim() };
    // Omitting photo_url leaves an existing row's photo untouched on conflict
    // (PostgREST upsert only updates columns present in the payload).
    if (photoUrl !== undefined) payload.photo_url = photoUrl || null;
    check(await client.from('clients').upsert(payload, { onConflict: 'name' }).select('name'));
  }
  async function deleteClient(name) {
    check(await client.from('clients').delete().eq('name', name).select('name'));
  }
  async function importMissing(data) {
    const result = {};
    for (const [kind, [table, encode]] of Object.entries(specs)) {
      const items = data[kind + 'Data'] || [];
      const inserted = items.length ? check(await client.from(table).upsert(items.map(encode), { onConflict: 'id', ignoreDuplicates: true }).select('id')) : [];
      result[kind + 'Count'] = inserted.length;
    }
    for (const name of data.clientList || []) await addClient(name);
    result.clientCount = (data.clientList || []).length;
    return result;
  }
  async function fetchWorkOrderFull(id) {
    const rows = check(await client.from('work_orders').select('*').eq('id', id).limit(1));
    return rows.length ? rows[0] : null;
  }
  async function renameClientInRecords(oldName, newName) {
    const now = new Date().toISOString();
    check(await client.from('work_orders').update({ client_name: newName, updated_at: now }).eq('client_name', oldName).select('id'));
    check(await client.from('payments').update({ client_name: newName, updated_at: now }).eq('client_name', oldName).select('id'));
  }

  return { fetchAll, fetchWorkOrderFull, save, remove, restore, permanentDelete, fetchTrashed, setSettlement, addClient, deleteClient, importMissing, renameClientInRecords };
}
