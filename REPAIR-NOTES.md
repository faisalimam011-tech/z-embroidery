# Ledger integrity repair — 22 September 2026

Confirmed defects in the original source:

- Apps Script matched `Unsettled` as `Settled` using substring matching and string truthiness. The browser merge then permanently OR-ed local settlement with incoming settlement.
- Settlement selection survived switching clients, and the handler selected IDs without checking the client.
- Database writes were not awaited and errors were logged rather than shown. Success appeared before acknowledgement.
- Unordered background reads could replace newer state. Table read errors returned empty arrays as a successful snapshot. Fetches had no pagination.
- Each browser could select a different database; client lists were merged forever, resurrecting deleted clients.
- Whole-row upserts could recreate deleted rows or overwrite another device's settlement. Backup restore changed only the browser/Sheets, not the database.
- Settlement created a duplicate invoice for unpaid balances while counting the original invoices and historical payments again.

Implemented:

- One build-configured Supabase database, authoritative snapshots (including empty tables), paginated reads, realtime plus focus/online/15-second fallback refresh, and obsolete-read rejection.
- Acknowledged inserts; version-checked updates/deletes; settlement-only patches with client, ID and revision predicates. Conflicts and failures remain visible. Forms retain failed input and stable UUIDs prevent ambiguous retries creating duplicate rows.
- Settlement selection is scoped to the opened client. Unsettle is available on both layouts. Settlement changes classification only; invoices minus payments retain the outstanding balance. Legacy generated BAL-FWD entries do not count as new revenue.
- Payment edit is wired through the same checked persistence flow.
- Restores/imports insert missing IDs without overwriting current cloud records. Bulk cleanup deletes only reviewed versions. Partial bulk failures are reported and cloud data reloaded; these multi-table operations are not transactions.
- Google Sheets is no longer an automatic writer/reader of the live ledger. The corrected Apps Script source is provided, but changing that external script requires a separate Apps Script deployment.
- Old cache versions are preserved. Before the first cloud load each device stores a recovery snapshot. Code and read-only cloud backups are under `.repair-backup/` and are not included in the deployed `dist/` directory.

Validation:

- `npm test`: parser, selection isolation, revenue invariance, obsolete reads, partial read errors, pagination, CRUD requests/failures/conflicts for all four record types, settlement/unsettlement, and non-overwriting recovery.
- `node scripts/browser-check.mjs`: isolated Chrome desktop/mobile contexts, mocked Supabase; settlement, client switching, refresh convergence, unsettle, failed-save form retention, retry, payment CRUD, stale-edit rejection.
- `npm run build`.
- `node scripts/audit-cloud.js`: read-only database backup and counts. No production records were changed during repair or tests.

Operational limits:

- Historical incorrect settlement statuses cannot be inferred from current booleans. Recover only from known correct records/backups or explicit user-provided order identities.
- Existing browser tabs must reload to receive the repaired JavaScript. Old deployed Apps Script code and old open app versions are not remotely rewritten by a website release.
- A selection affected by a concurrent edit may settle only its unchanged rows in a single statement; the app reports the exact count and reloads. It does not claim whole-batch success.
- Connectivity is required for writes; this version does not claim offline edits are saved.

Production verification completed:

- Vercel deployment `dpl_Fj32mxQY8Qv4y8Ph5xbX1GBxUdsq` reached READY.
- `https://z-embroidery.vercel.app` serves tested asset `/assets/index-CwjCOqhO.js`.
- Read-only Chrome desktop/mobile verification loaded identical 24 work orders, 4 payments, 5 clients, and matching labour/expense arrays with no page errors.
- Both contexts ignored an intentionally seeded obsolete device database override.
- No production database mutations were issued by the verification script.
