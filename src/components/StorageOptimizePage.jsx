import React, { useState, useCallback } from 'react';
import { ChevronLeft, HardDrive, Image, AlertTriangle, CheckCircle, Loader2, RefreshCw, Zap, X } from 'lucide-react';
import { getSupabaseClient } from '../utils/supabaseClient';
import { DESIGNS_BUCKET, uploadDesignImage, uploadClientPhoto } from '../utils/supabaseStorage';
import { reOptimizeDataUrl } from '../utils/imageOptimizer';
import { packNotesWithImage, unpackNotesWithImage } from '../utils/imageHelper';

function isBase64(url) {
  return typeof url === 'string' && url.startsWith('data:');
}

function bytesFromBase64(b64str) {
  try {
    const data = b64str.split(',')[1] || '';
    return Math.round((data.length * 3) / 4);
  } catch {
    return 0;
  }
}

function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export default function StorageOptimizePage({
  workData = [],
  clientPhotos = {},
  onBack,
  onRefreshData,
}) {
  const supabase = getSupabaseClient();

  // ── Audit state ──────────────────────────────────────────────────────────
  const [auditDone, setAuditDone] = useState(false);
  const [auditItems, setAuditItems] = useState([]); // { kind, id, label, urls, totalBytes }
  const [clientAudit, setClientAudit] = useState([]); // { name, url, bytes }

  // ── Migration state ──────────────────────────────────────────────────────
  const [running, setRunning] = useState(false);
  const [log, setLog] = useState([]); // { label, status: 'ok'|'skip'|'error', msg }
  const [processed, setProcessed] = useState(0);
  const [total, setTotal] = useState(0);

  const addLog = useCallback((label, status, msg) => {
    setLog(prev => [...prev, { label, status, msg }]);
  }, []);

  // ── Audit ────────────────────────────────────────────────────────────────
  const runAudit = useCallback(() => {
    const items = [];
    let totalB = 0;

    for (const w of workData) {
      const urls = Array.isArray(w.imageUrls) && w.imageUrls.length
        ? w.imageUrls
        : (w.imageUrl ? [w.imageUrl] : []);
      const base64Urls = urls.filter(isBase64);
      if (base64Urls.length === 0) continue;
      const bytes = base64Urls.reduce((s, u) => s + bytesFromBase64(u), 0);
      totalB += bytes;
      items.push({
        kind: 'work',
        id: w.id,
        label: `${w.clientName} — ${w.date || 'no date'} (${w.designNumber || w.id})`,
        urls,
        base64Count: base64Urls.length,
        bytes,
      });
    }

    const clients = [];
    for (const [name, url] of Object.entries(clientPhotos)) {
      if (!isBase64(url)) continue;
      const bytes = bytesFromBase64(url);
      totalB += bytes;
      clients.push({ name, url, bytes });
    }

    setAuditItems(items);
    setClientAudit(clients);
    setAuditDone(true);
    setLog([]);
    setProcessed(0);
    setTotal(items.length + clients.length);
    return { items, clients, totalBytes: totalB };
  }, [workData, clientPhotos]);

  // ── Migration ────────────────────────────────────────────────────────────
  const startMigration = useCallback(async () => {
    if (!supabase) return;
    setRunning(true);
    setLog([]);
    setProcessed(0);

    let done = 0;

    // 1. Migrate work order images
    for (const item of auditItems) {
      const label = item.label;
      try {
        // Rebuild the urls array — replace each base64 url with a Storage url
        const newUrls = [...item.urls];
        let changed = false;

        for (let slotIdx = 0; slotIdx < item.urls.length; slotIdx++) {
          const url = item.urls[slotIdx];
          if (!isBase64(url)) continue;

          // Re-compress: produces full + thumb blobs
          const { fullBlob, thumbBlob, mime } = await reOptimizeDataUrl(url);
          const { fullUrl } = await uploadDesignImage(supabase, item.id, slotIdx, fullBlob, thumbBlob, mime);
          newUrls[slotIdx] = fullUrl;
          changed = true;
        }

        if (!changed) {
          addLog(label, 'skip', 'No base64 images to migrate');
          done++;
          setProcessed(done);
          continue;
        }

        // Find the work order in workData to get its full notes field
        const wo = workData.find(w => w.id === item.id);
        if (!wo) {
          addLog(label, 'error', 'Work order not found in current data');
          done++;
          setProcessed(done);
          continue;
        }

        // Determine new thumbnail index (unchanged)
        const thumbIdx = typeof wo.thumbnailIndex === 'number' ? wo.thumbnailIndex : 0;

        // Build new notes field with Storage URLs
        const newNotes = packNotesWithImage(wo.notes, newUrls[thumbIdx] || newUrls[0] || '', newUrls, thumbIdx);

        // Update in Supabase — only the notes field
        const { error: updateError } = await supabase
          .from('work_orders')
          .update({ notes: newNotes, updated_at: new Date().toISOString() })
          .eq('id', item.id);

        if (updateError) throw new Error(updateError.message);

        addLog(label, 'ok', `Migrated ${item.base64Count} image(s) → Storage`);
      } catch (err) {
        addLog(label, 'error', err.message || 'Unknown error — original preserved');
      }
      done++;
      setProcessed(done);
    }

    // 2. Migrate client photos
    for (const cl of clientAudit) {
      const label = `Client: ${cl.name}`;
      try {
        const resp = await fetch(cl.url);
        const blob = await resp.blob();
        const storageUrl = await uploadClientPhoto(supabase, cl.name, blob, blob.type || 'image/jpeg');

        const { error: updateError } = await supabase
          .from('clients')
          .update({ photo_url: storageUrl })
          .eq('name', cl.name);

        if (updateError) throw new Error(updateError.message);
        addLog(label, 'ok', 'Photo → Storage');
      } catch (err) {
        addLog(label, 'error', err.message || 'Unknown error — original preserved');
      }
      done++;
      setProcessed(done);
    }

    setRunning(false);
    // Trigger a data refresh so the app picks up the new Storage URLs
    if (onRefreshData) onRefreshData();
  }, [supabase, auditItems, clientAudit, workData, addLog, onRefreshData]);

  // ── Derived stats ─────────────────────────────────────────────────────────
  const totalBase64Bytes = auditItems.reduce((s, i) => s + i.bytes, 0)
    + clientAudit.reduce((s, c) => s + c.bytes, 0);
  const totalImages = auditItems.reduce((s, i) => s + i.base64Count, 0)
    + clientAudit.length;
  const successCount = log.filter(l => l.status === 'ok').length;
  const errorCount = log.filter(l => l.status === 'error').length;

  if (!supabase) {
    return (
      <div className="max-w-xl mx-auto px-4 pt-6 pb-24">
        <button type="button" onClick={onBack} className="flex items-center gap-1.5 text-t-muted text-sm mb-5">
          <ChevronLeft className="w-4 h-4" /> Back
        </button>
        <div className="bg-rose-50 border border-rose-200 rounded-2xl p-5 text-center">
          <AlertTriangle className="w-6 h-6 text-rose-500 mx-auto mb-2" />
          <p className="text-sm font-semibold text-rose-700">Database not configured.</p>
          <p className="text-xs text-rose-600 mt-1">Connect Supabase before using this tool.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-xl mx-auto px-4 pt-4 pb-28">
      {/* Back */}
      <button
        type="button"
        onClick={onBack}
        className="flex items-center gap-1.5 text-t-muted text-sm mb-4 hover:text-t-primary transition-colors"
      >
        <ChevronLeft className="w-4 h-4" /> Back
      </button>

      {/* Header */}
      <div className="flex items-center gap-3 mb-5">
        <div className="w-10 h-10 rounded-2xl bg-accent-soft flex items-center justify-center shrink-0">
          <HardDrive className="w-5 h-5 text-accent" />
        </div>
        <div>
          <h1 className="text-[18px] font-bold text-t-primary">Storage Optimization</h1>
          <p className="text-[11px] text-t-muted">Migrate images from database to Supabase Storage</p>
        </div>
      </div>

      {/* Info card */}
      <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 mb-5 text-[12px] text-amber-900">
        <p className="font-bold mb-1 flex items-center gap-1.5"><AlertTriangle className="w-3.5 h-3.5 shrink-0" /> Why this matters</p>
        <p className="text-amber-800 leading-relaxed">
          Your images are currently stored as base64 text inside the database. Every sync downloads
          all image data. Moving them to Supabase Storage means the database returns small URLs
          instead of large blobs — much faster syncs and lower quota usage.
        </p>
        <p className="font-semibold mt-2 text-amber-900">
          ⚠ Requires the <code className="bg-amber-100 px-1 rounded font-mono">z-embroidery-designs</code> Storage bucket to exist.
          See setup instructions below.
        </p>
      </div>

      {/* Bucket setup instructions */}
      <details className="bg-app-surface border border-app-border rounded-2xl mb-5 overflow-hidden">
        <summary className="px-4 py-3 cursor-pointer text-[13px] font-semibold text-t-primary flex items-center gap-2">
          <Zap className="w-4 h-4 text-accent shrink-0" /> Bucket Setup Instructions
        </summary>
        <div className="px-4 pb-4 text-[12px] text-t-secondary space-y-2 border-t border-app-border pt-3">
          <p>1. Open <strong>Supabase Dashboard → Storage</strong></p>
          <p>2. Click <strong>"New bucket"</strong></p>
          <p>3. Name it exactly: <code className="bg-app-bg px-1.5 py-0.5 rounded font-mono font-bold">z-embroidery-designs</code></p>
          <p>4. Enable <strong>Public bucket</strong> (allows CDN caching)</p>
          <p>5. Click <strong>Create bucket</strong></p>
          <p>6. Then in <strong>SQL Editor</strong>, run:</p>
          <pre className="bg-app-bg text-[10px] rounded-xl p-3 overflow-x-auto font-mono leading-relaxed mt-1 text-t-primary whitespace-pre-wrap">
{`-- Allow anon key to upload / delete (the app uses anon key)
CREATE POLICY "anon_insert" ON storage.objects
  FOR INSERT WITH CHECK (bucket_id = 'z-embroidery-designs');

CREATE POLICY "anon_delete" ON storage.objects
  FOR DELETE USING (bucket_id = 'z-embroidery-designs');`}
          </pre>
          <p className="text-t-muted">Public buckets auto-allow SELECT. The two policies above add INSERT + DELETE for the anon key.</p>
        </div>
      </details>

      {/* Audit */}
      {!auditDone ? (
        <button
          type="button"
          onClick={runAudit}
          className="w-full py-3 bg-accent text-accent-text font-bold text-sm rounded-2xl hover:opacity-90 transition-opacity flex items-center justify-center gap-2"
        >
          <RefreshCw className="w-4 h-4" /> Scan for Base64 Images
        </button>
      ) : (
        <div className="space-y-4">
          {/* Audit results */}
          <div className="bg-app-surface border border-app-border rounded-2xl p-4">
            <p className="text-[13px] font-bold text-t-primary mb-3 flex items-center gap-2">
              <Image className="w-4 h-4 text-accent" /> Audit Results
            </p>
            <div className="grid grid-cols-2 gap-3 mb-3">
              <div className="bg-app-bg rounded-xl p-3 text-center">
                <p className="text-[22px] font-black text-t-primary">{auditItems.length + clientAudit.length}</p>
                <p className="text-[11px] text-t-muted">records with base64</p>
              </div>
              <div className="bg-app-bg rounded-xl p-3 text-center">
                <p className="text-[22px] font-black text-t-primary">{totalImages}</p>
                <p className="text-[11px] text-t-muted">images to migrate</p>
              </div>
            </div>
            <div className="bg-amber-50 border border-amber-200 rounded-xl px-3 py-2 text-[12px]">
              <span className="font-bold text-amber-800">Estimated DB size from images: </span>
              <span className="text-amber-900">{formatBytes(totalBase64Bytes)}</span>
              <span className="text-amber-700 ml-2 text-[11px]">(base64 in text columns)</span>
            </div>
            {auditItems.length === 0 && clientAudit.length === 0 && (
              <div className="flex items-center gap-2 mt-3 text-emerald-700">
                <CheckCircle className="w-4 h-4 shrink-0" />
                <p className="text-[12px] font-semibold">All images are already in Storage. Nothing to migrate.</p>
              </div>
            )}
          </div>

          {/* Run migration */}
          {(auditItems.length > 0 || clientAudit.length > 0) && !running && log.length === 0 && (
            <button
              type="button"
              onClick={startMigration}
              className="w-full py-3 bg-accent text-accent-text font-bold text-sm rounded-2xl hover:opacity-90 transition-opacity flex items-center justify-center gap-2"
            >
              <Zap className="w-4 h-4" /> Start Optimization ({auditItems.length + clientAudit.length} records)
            </button>
          )}

          {/* Progress */}
          {(running || log.length > 0) && (
            <div className="bg-app-surface border border-app-border rounded-2xl overflow-hidden">
              <div className="px-4 py-3 border-b border-app-border flex items-center justify-between">
                <p className="text-[13px] font-bold text-t-primary flex items-center gap-2">
                  {running ? <Loader2 className="w-3.5 h-3.5 animate-spin text-accent" /> : <CheckCircle className="w-3.5 h-3.5 text-emerald-500" />}
                  {running ? `Processing ${processed}/${total}…` : `Done — ${successCount} migrated, ${errorCount} errors`}
                </p>
                {!running && (
                  <button type="button" onClick={runAudit} className="text-[11px] text-accent font-semibold hover:underline">
                    Re-scan
                  </button>
                )}
              </div>
              {running && (
                <div className="h-1.5 bg-app-bg">
                  <div
                    className="h-full bg-accent rounded-full transition-all duration-300"
                    style={{ width: total > 0 ? `${(processed / total) * 100}%` : '0%' }}
                  />
                </div>
              )}
              <ul className="max-h-64 overflow-y-auto divide-y divide-app-border">
                {log.map((entry, i) => (
                  <li key={i} className="px-4 py-2.5 flex items-start gap-2.5">
                    {entry.status === 'ok' && <CheckCircle className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />}
                    {entry.status === 'error' && <X className="w-3.5 h-3.5 text-rose-500 shrink-0 mt-0.5" />}
                    {entry.status === 'skip' && <RefreshCw className="w-3.5 h-3.5 text-t-muted shrink-0 mt-0.5" />}
                    <div className="min-w-0">
                      <p className="text-[11px] font-semibold text-t-primary truncate">{entry.label}</p>
                      <p className={`text-[10px] ${entry.status === 'error' ? 'text-rose-600' : 'text-t-muted'}`}>{entry.msg}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Re-scan button after done */}
          {log.length > 0 && !running && (
            <button
              type="button"
              onClick={runAudit}
              className="w-full py-2.5 border border-app-border text-t-secondary font-semibold text-sm rounded-2xl hover:bg-app-bg transition-colors flex items-center justify-center gap-2"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Scan Again
            </button>
          )}
        </div>
      )}

      {/* Work orders with base64 list */}
      {auditDone && auditItems.length > 0 && (
        <div className="mt-5">
          <p className="text-[12px] font-semibold text-t-muted mb-2 px-1">
            Work orders with base64 images ({auditItems.length})
          </p>
          <div className="bg-app-surface border border-app-border rounded-2xl overflow-hidden divide-y divide-app-border">
            {auditItems.map(item => (
              <div key={item.id} className="px-4 py-2.5 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-[12px] font-medium text-t-primary truncate">{item.label}</p>
                  <p className="text-[10px] text-t-muted">{item.base64Count} image(s) · {formatBytes(item.bytes)}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {auditDone && clientAudit.length > 0 && (
        <div className="mt-4">
          <p className="text-[12px] font-semibold text-t-muted mb-2 px-1">
            Client photos with base64 ({clientAudit.length})
          </p>
          <div className="bg-app-surface border border-app-border rounded-2xl overflow-hidden divide-y divide-app-border">
            {clientAudit.map(cl => (
              <div key={cl.name} className="px-4 py-2.5 flex items-center justify-between gap-2">
                <p className="text-[12px] font-medium text-t-primary">{cl.name}</p>
                <p className="text-[10px] text-t-muted">{formatBytes(cl.bytes)}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
