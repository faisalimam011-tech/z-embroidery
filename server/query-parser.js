// PostgREST-compatible query string parser.
// Handles the subset of PostgREST that @supabase/supabase-js generates.

const ALLOWED_TABLES = new Set([
  'work_orders','labour_entries','expenses','payments',
  'clients','workers','stitch_records','worker_idle_sessions',
  'labour_settlements','push_subscriptions',
]);

function assertTable(table) {
  if (!ALLOWED_TABLES.has(table)) throw Object.assign(new Error(`Unknown table: ${table}`), { status: 404 });
}

// Strip outer double-quotes from a PostgREST value: "abc" → abc
function stripQuotes(raw) {
  if (typeof raw === 'string' && raw.startsWith('"') && raw.endsWith('"') && raw.length > 1) {
    return raw.slice(1, -1).replace(/\\"/g, '"').replace(/\\\\/g, '\\');
  }
  return raw;
}

// Parse a single PostgREST condition expression for a column.
// expr examples: "eq.abc", "is.null", "is.not.null", "in.(a,b,c)", "gte.5"
function parseExpr(col, expr, params) {
  if (expr === 'is.null') return `"${col}" IS NULL`;
  if (expr === 'is.not.null' || expr === 'not.is.null') return `"${col}" IS NOT NULL`;

  const dot = expr.indexOf('.');
  if (dot < 0) { params.push(stripQuotes(expr)); return `"${col}" = $${params.length}`; }

  const op = expr.slice(0, dot);
  const rest = expr.slice(dot + 1);

  switch (op) {
    case 'eq':  params.push(stripQuotes(rest)); return `"${col}" = $${params.length}`;
    case 'neq': params.push(stripQuotes(rest)); return `"${col}" != $${params.length}`;
    case 'gt':  params.push(stripQuotes(rest)); return `"${col}" > $${params.length}`;
    case 'gte': params.push(stripQuotes(rest)); return `"${col}" >= $${params.length}`;
    case 'lt':  params.push(stripQuotes(rest)); return `"${col}" < $${params.length}`;
    case 'lte': params.push(stripQuotes(rest)); return `"${col}" <= $${params.length}`;
    case 'like': params.push(stripQuotes(rest).replace(/\*/g, '%')); return `"${col}" LIKE $${params.length}`;
    case 'ilike': params.push(stripQuotes(rest).replace(/\*/g, '%')); return `"${col}" ILIKE $${params.length}`;
    case 'in': {
      // rest is "(a,b,c)" or "(\"a\",\"b\")"
      const inner = rest.startsWith('(') && rest.endsWith(')') ? rest.slice(1, -1) : rest;
      const vals = splitTopLevel(inner, ',').map(v => stripQuotes(v.trim()));
      if (!vals.length) return 'FALSE';
      const ph = vals.map(v => { params.push(v); return `$${params.length}`; });
      return `"${col}" IN (${ph.join(', ')})`;
    }
    default: params.push(stripQuotes(rest)); return `"${col}" = $${params.length}`;
  }
}

// Split string by sep only at depth 0 (not inside parens or quotes).
function splitTopLevel(str, sep) {
  const parts = [];
  let depth = 0;
  let inQuote = false;
  let start = 0;
  for (let i = 0; i < str.length; i++) {
    const ch = str[i];
    if (ch === '"' && str[i - 1] !== '\\') inQuote = !inQuote;
    else if (!inQuote) {
      if (ch === '(') depth++;
      else if (ch === ')') depth--;
      else if (depth === 0 && str.slice(i, i + sep.length) === sep) {
        parts.push(str.slice(start, i));
        start = i + sep.length;
        i += sep.length - 1;
      }
    }
  }
  parts.push(str.slice(start));
  return parts;
}

// Parse a PostgREST `or` clause: "and(col.eq.x,col2.is.null),and(...)"
// Returns a SQL fragment, appending to params.
function parseOrClause(orStr, params) {
  // Strip outer parens if present: "(a,b)" → "a,b"
  const s = orStr.startsWith('(') && orStr.endsWith(')') ? orStr.slice(1, -1) : orStr;
  const topParts = splitTopLevel(s, ',');
  const orFragments = [];

  for (const part of topParts) {
    const p = part.trim();
    if (p.startsWith('and(') && p.endsWith(')')) {
      const inner = p.slice(4, -1);
      const andParts = splitTopLevel(inner, ',').map(c => parseAtom(c.trim(), params)).filter(Boolean);
      if (andParts.length) orFragments.push(`(${andParts.join(' AND ')})`);
    } else if (p.startsWith('or(') && p.endsWith(')')) {
      orFragments.push(parseOrClause(p.slice(3, -1), params));
    } else {
      const frag = parseAtom(p, params);
      if (frag) orFragments.push(frag);
    }
  }

  return orFragments.length ? `(${orFragments.join(' OR ')})` : 'TRUE';
}

// Parse a single atom: "col.eq.value" or "col.is.null"
function parseAtom(cond, params) {
  const dot = cond.indexOf('.');
  if (dot < 0) return null;
  const col = cond.slice(0, dot);
  const expr = cond.slice(dot + 1);
  return parseExpr(col, expr, params);
}

// Build SELECT query from table name and Express req.query.
export function buildSelect(table, query) {
  assertTable(table);
  const params = [];
  const conditions = [];
  const orderBys = [];
  let limit = null;
  let offset = null;

  // Parse select columns
  const rawSelect = query.select || '*';
  const safeSelect = rawSelect === '*'
    ? '*'
    : rawSelect.split(',').map(c => `"${c.trim().replace(/"/g, '')}"`).join(', ');

  for (const [key, val] of Object.entries(query)) {
    if (key === 'select' || key === 'limit' || key === 'offset') continue;
    if (key === 'order') {
      for (const o of val.split(',')) {
        const parts = o.trim().split('.');
        const dir = parts[1] === 'desc' ? 'DESC' : 'ASC';
        orderBys.push(`"${parts[0].replace(/"/g, '')}" ${dir}`);
      }
      continue;
    }
    if (key === 'or') { conditions.push(parseOrClause(val, params)); continue; }
    conditions.push(parseExpr(key, val, params));
  }

  if (query.limit  != null) limit  = parseInt(query.limit);
  if (query.offset != null) offset = parseInt(query.offset);

  let sql = `SELECT ${safeSelect} FROM "${table}"`;
  if (conditions.length) sql += ` WHERE ${conditions.join(' AND ')}`;
  if (orderBys.length)   sql += ` ORDER BY ${orderBys.join(', ')}`;
  if (limit  != null)    sql += ` LIMIT ${limit}`;
  if (offset != null)    sql += ` OFFSET ${offset}`;

  return { sql, params };
}

// Build INSERT (or UPSERT) from body + Prefer header.
// onConflictOverride: column name from ?on_conflict= query param (supabase-js upserts).
export function buildInsert(table, body, prefer, onConflictOverride = null) {
  assertTable(table);
  const rows = Array.isArray(body) ? body : [body];
  if (!rows.length) return null;

  const cols = [...new Set(rows.flatMap(r => Object.keys(r)))];
  const params = [];

  const valueSets = rows.map(row =>
    cols.map(c => {
      const v = row[c];
      if (v == null) { params.push(null); }
      else if (Array.isArray(v) || (typeof v === 'object')) { params.push(JSON.stringify(v)); }
      else { params.push(v); }
      return `$${params.length}`;
    })
  ).map(ph => `(${ph.join(', ')})`);

  const colList = cols.map(c => `"${c}"`).join(', ');
  let sql = `INSERT INTO "${table}" (${colList}) VALUES ${valueSets.join(', ')}`;

  // Upsert: on_conflict column comes from query param (supabase-js) or Prefer header fallback
  const onConflictCol = onConflictOverride
    ?? prefer.match(/resolution=(?:merge|ignore)-duplicates.*?on-conflict=(\S+)/)?.[1]
    ?? (prefer.includes('resolution=ignore-duplicates') ? 'id' : null)
    ?? (prefer.includes('resolution=merge-duplicates')  ? 'id' : null);

  if (onConflictCol) {
    if (prefer.includes('resolution=ignore-duplicates')) {
      sql += ` ON CONFLICT ("${onConflictCol}") DO NOTHING`;
    } else {
      const updateCols = cols.filter(c => c !== onConflictCol);
      if (updateCols.length) {
        sql += ` ON CONFLICT ("${onConflictCol}") DO UPDATE SET ${
          updateCols.map(c => `"${c}" = EXCLUDED."${c}"`).join(', ')
        }`;
      }
    }
  }

  sql += ' RETURNING *';
  return { sql, params };
}

// Non-filter query params that supabase-js adds to PATCH/DELETE requests — must be skipped.
const NON_FILTER_KEYS = new Set(['select', 'order', 'limit', 'offset', 'count', 'columns']);

// Build UPDATE from table, WHERE conditions (query), and SET payload (body).
export function buildUpdate(table, query, body) {
  assertTable(table);
  const params = [];
  const setClauses = [];

  for (const [col, val] of Object.entries(body)) {
    if (val === undefined) continue;
    if (val == null) { params.push(null); }
    else if (Array.isArray(val) || typeof val === 'object') { params.push(JSON.stringify(val)); }
    else { params.push(val); }
    setClauses.push(`"${col}" = $${params.length}`);
  }
  if (!setClauses.length) return null;

  const conditions = [];
  for (const [key, val] of Object.entries(query)) {
    if (NON_FILTER_KEYS.has(key)) continue;
    if (key === 'or') { conditions.push(parseOrClause(val, params)); continue; }
    conditions.push(parseExpr(key, val, params));
  }

  let sql = `UPDATE "${table}" SET ${setClauses.join(', ')}`;
  if (conditions.length) sql += ` WHERE ${conditions.join(' AND ')}`;
  sql += ' RETURNING *';
  return { sql, params };
}

// Build DELETE from table and WHERE conditions.
export function buildDelete(table, query) {
  assertTable(table);
  const params = [];
  const conditions = [];
  for (const [key, val] of Object.entries(query)) {
    if (NON_FILTER_KEYS.has(key)) continue;
    if (key === 'or') { conditions.push(parseOrClause(val, params)); continue; }
    conditions.push(parseExpr(key, val, params));
  }
  let sql = `DELETE FROM "${table}"`;
  if (conditions.length) sql += ` WHERE ${conditions.join(' AND ')}`;
  sql += ' RETURNING *';
  return { sql, params };
}
