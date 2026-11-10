import React, { useState, useEffect } from 'react';
import {
  ShieldCheck, RotateCcw, Download, Trash2, Clock,
  Database, CheckCircle, X, Layers, User, PlusCircle, AlertCircle, ShoppingBag
} from 'lucide-react';
import {
  getStoredBackupSnapshots,
  createBackupSnapshot,
  deleteBackupSnapshot,
  downloadFullBackupFile
} from '../utils/storage';

export default function BackupManagerModal({
  isOpen,
  onClose,
  workData,
  labourData,
  expenseData = [],
  paymentData = [],
  onRestoreTargeted,
  onShowToast
}) {
  const [snapshots, setSnapshots] = useState([]);
  const [confirmModalData, setConfirmModalData] = useState(null); // { snapshot, mode: 'single' | 'client_only' | 'labour_only' | 'expense_only' | 'all', targetName }

  const loadSnapshots = () => {
    setSnapshots(getStoredBackupSnapshots());
  };

  useEffect(() => {
    if (isOpen) {
      loadSnapshots();
      setConfirmModalData(null);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleCreateManualBackup = () => {
    const snap = createBackupSnapshot(workData, labourData, 'Manual Snapshot by User', { targetType: 'all' }, expenseData, paymentData);
    if (snap) {
      loadSnapshots();
      if (onShowToast) onShowToast('New backup snapshot saved! 🛡️');
    }
  };

  const handleExecuteRestore = async () => {
    if (!confirmModalData) return;
    const { mode, snapshot, targetName } = confirmModalData;
    const saved = await onRestoreTargeted(mode, snapshot, targetName);
    if (!saved) return;
    setConfirmModalData(null);
    onClose();
  };

  const handleDeleteSnapshot = (id, e) => {
    e.stopPropagation();
    if (window.confirm('Are you sure you want to delete this backup snapshot?')) {
      const remaining = deleteBackupSnapshot(id);
      setSnapshots(remaining);
      if (onShowToast) onShowToast('Snapshot deleted.');
    }
  };

  const handleDownloadOfflineJSON = () => {
    downloadFullBackupFile(workData, labourData, expenseData, paymentData);
    if (onShowToast) onShowToast('Full backup file (.json) downloaded! 📥');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start sm:items-center justify-center p-2 sm:p-4 bg-black/40 overflow-y-auto">
      <div
        className="bg-app-surface rounded-3xl shadow-lg w-full max-w-2xl my-auto max-h-[92vh] flex flex-col overflow-hidden animate-bounce-in"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 pt-5 pb-3 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-start gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-hero text-pop flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="font-bold text-base text-t-primary leading-tight">Backup & Recovery</h3>
                <span className="text-t11 font-semibold bg-emerald-50 text-emerald-700 px-2.5 py-0.5 rounded-full">
                  Failsafe
                </span>
              </div>
              <p className="text-xs text-t-muted">
                Restore deleted client orders, labour expenses, or material expenses
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-10 h-10 rounded-full bg-field text-t-secondary flex items-center justify-center shrink-0 active:scale-95 transition-all"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="px-5 pt-2 pb-5 space-y-4 overflow-y-auto flex-1 text-sm">
          {/* Quick Action Banner */}
          <div className="bg-hero text-hero-text rounded-3xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div>
              <span className="text-sm font-bold block">
                Live Data Overview
              </span>
              <p className="text-xs text-white/80 mt-0.5">
                Current active: <strong>{workData.length} Work Orders</strong> · <strong>{labourData.length} Labour</strong> · <strong>{expenseData.length} Expenses</strong>
              </p>
            </div>
            <div className="flex items-center gap-2 w-full sm:w-auto">
              <button
                onClick={handleCreateManualBackup}
                className="flex-1 sm:flex-none px-4 py-2.5 rounded-full bg-pop text-white text-xs font-semibold flex items-center justify-center gap-1.5 active:scale-95 transition-all"
              >
                <PlusCircle className="w-3.5 h-3.5" />
                <span>Save Full Snapshot</span>
              </button>
              <button
                onClick={handleDownloadOfflineJSON}
                title="Download full backup file"
                className="px-4 py-2.5 rounded-full bg-white/15 text-white text-xs font-semibold flex items-center gap-1.5 active:scale-95 transition-all"
              >
                <Download className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Export</span>
              </button>
            </div>
          </div>

          {/* Explanation Alert */}
          <div className="bg-tint rounded-2xl p-4 text-xs text-t-secondary flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-app-surface text-pop-dark flex items-center justify-center shrink-0">
              <Clock className="w-5 h-5" />
            </div>
            <div className="space-y-1 leading-relaxed">
              <strong className="block font-bold text-t-primary text-sm">Smart Selective Restore:</strong>
              <span className="block">
                You can restore only the deleted item for a specific client without affecting other data, or recover all missing records. Existing cloud entries will not be overwritten.
              </span>
              <span className="block font-semibold text-pop-dark">Recovery inserts missing records only. Existing cloud records are preserved.</span>
            </div>
          </div>

          {/* Backup History Snapshots */}
          <div>
            <div className="flex items-center justify-between gap-2 mb-3">
              <span className="text-base font-bold text-t-primary flex items-center gap-2">
                <Database className="w-4 h-4 text-accent" />
                Backup Points ({snapshots.length})
              </span>
              <span className="text-xs text-t-muted">
                Sorted by newest first
              </span>
            </div>

            {snapshots.length === 0 ? (
              <div className="bg-tint rounded-3xl p-8 text-center text-t-muted">
                <div className="w-14 h-14 rounded-2xl bg-app-surface text-accent flex items-center justify-center mx-auto mb-3">
                  <Database className="w-6 h-6" />
                </div>
                <p className="font-bold text-t-primary">No backup points available yet</p>
                <p className="text-xs mt-1">Click "Save Full Snapshot" above to create a backup point.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {snapshots.map((snap, snapIdx) => {
                  const hasSpecificDeletedItem = !!snap.deletedItem;
                  const targetName = snap.targetName || (snap.deletedItem ? (snap.deletedItem.clientName || snap.deletedItem.labourName || snap.deletedItem.productName) : null);

                  return (
                    <div
                      key={snap.id}
                      className={`rounded-2xl p-4 space-y-3 ${snapIdx % 2 ? 'bg-app-bg' : 'bg-tint'}`}
                    >
                      {/* Top Header of the Snapshot */}
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-bold text-t-primary text-sm">
                              {snap.reason || 'Auto-Backup Point'}
                            </span>
                            {targetName && (
                              <span className="px-2.5 py-0.5 bg-accent text-accent-text font-semibold text-t11 rounded-full">
                                {targetName}
                              </span>
                            )}
                          </div>
                          <div className="text-xs text-t-muted font-mono">
                            {snap.displayDate}
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 self-start sm:self-auto text-xs flex-wrap">
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-app-surface text-accent font-semibold">
                            <Layers className="w-3 h-3" />
                            {snap.workCount || 0} orders
                          </span>
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-app-surface text-pop-dark font-semibold">
                            <User className="w-3 h-3" />
                            {snap.labourCount || 0} labour
                          </span>
                          {snap.expenseCount !== undefined && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-app-surface text-rose-600 font-semibold">
                              <ShoppingBag className="w-3 h-3" />
                              {snap.expenseCount} exp
                            </span>
                          )}
                          <button
                            onClick={(e) => handleDeleteSnapshot(snap.id, e)}
                            title="Delete this snapshot"
                            className="w-8 h-8 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center active:scale-95 transition-all ml-0.5"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      {/* Detail of Specific Item if this snapshot was triggered by a deletion */}
                      {hasSpecificDeletedItem && snap.deletedItem && (
                        <div className="bg-app-surface rounded-xl p-3 text-xs text-t-secondary flex items-center justify-between">
                          <div className="truncate max-w-sm">
                            <span className="font-semibold text-pop-dark block text-t11 mb-0.5">
                              Deleted Record Found:
                            </span>
                            <span className="font-semibold text-t-primary">
                              {snap.targetType === 'client'
                                ? `${snap.deletedItem.clientName} · ${snap.deletedItem.pieces || 0} pcs · ₹${snap.deletedItem.totalPrice || 0} (${snap.deletedItem.date || ''})`
                                : snap.targetType === 'labour'
                                  ? `${snap.deletedItem.labourName} · ₹${snap.deletedItem.kharcha || 0} · ${snap.deletedItem.details || 'Kharcha'} (${snap.deletedItem.date || ''})`
                                  : `Material Exp: ${snap.deletedItem.productName || 'Item'} · ₹${snap.deletedItem.total || snap.deletedItem.price || 0} (${snap.deletedItem.date || ''})`}
                            </span>
                          </div>
                        </div>
                      )}

                      {/* Action Buttons for this snapshot */}
                      <div className="flex items-center justify-end gap-2 flex-wrap">
                        {/* Option 1: Restore only the deleted item */}
                        {hasSpecificDeletedItem && (
                          <button
                            onClick={() => setConfirmModalData({
                              snapshot: snap,
                              mode: 'single',
                              targetName: targetName
                            })}
                            className="px-4 py-2.5 rounded-full bg-emerald-600 active:scale-95 text-white font-semibold text-xs flex items-center gap-1.5 transition-all"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                            <span>Restore "{targetName}" Only</span>
                          </button>
                        )}

                        {/* Option 2: Restore all orders of this client */}
                        {targetName && !hasSpecificDeletedItem && (
                          <button
                            onClick={() => setConfirmModalData({
                              snapshot: snap,
                              mode: snap.targetType === 'labour' ? 'labour_only' : snap.targetType === 'expense' ? 'expense_only' : 'client_only',
                              targetName: targetName
                            })}
                            className="px-4 py-2.5 rounded-full bg-accent text-accent-text font-semibold text-xs flex items-center gap-1.5 active:scale-95 transition-all"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                            <span>Restore {targetName} Data</span>
                          </button>
                        )}

                        {/* Option 3: Restore All */}
                        <button
                          onClick={() => setConfirmModalData({
                            snapshot: snap,
                            mode: 'all',
                            targetName: 'All Work, Labour & Expenses'
                          })}
                          className="px-4 py-2.5 rounded-full bg-app-surface text-t-primary font-semibold text-xs flex items-center gap-1.5 active:scale-95 transition-all"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          <span>Recover All Missing Records</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-4 flex items-center justify-between gap-3 shrink-0">
          <span className="text-xs text-t-muted">
            Auto-saved and logged in Google Sheets <code>Backup_Log</code> tab.
          </span>
          <button
            onClick={onClose}
            className="px-5 py-2.5 rounded-full text-xs font-semibold bg-field text-t-primary active:scale-95 transition-all shrink-0"
          >
            Done / Close
          </button>
        </div>
      </div>

      {/* Confirmation Modal Popup with Target Highlight */}
      {confirmModalData && (
        <div className="fixed inset-0 z-60 flex items-start sm:items-center justify-center p-3 sm:p-4 bg-black/40 overflow-y-auto animate-in fade-in duration-150">
          <div className="bg-app-surface rounded-3xl p-5 max-w-md w-full my-auto max-h-[90vh] flex flex-col overflow-hidden shadow-lg">
            <div className="overflow-y-auto flex-1 space-y-4 pr-0.5">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-tint text-accent rounded-2xl flex items-center justify-center shrink-0">
                  <RotateCcw className="w-6 h-6" />
                </div>
                <div>
                  <h4 className="font-bold text-t-primary text-base">
                    Confirm Data Restore
                  </h4>
                  <p className="text-xs text-t-muted">
                    Please review before confirming
                  </p>
                </div>
              </div>

              <div className="p-4 bg-tint rounded-2xl space-y-2.5 text-xs text-t-secondary">
                <div className="flex justify-between items-center gap-2">
                  <span className="font-semibold text-t-muted text-xs">Restore Mode:</span>
                  <span className="font-semibold text-accent bg-app-surface px-3 py-1 rounded-full">
                    {confirmModalData.mode === 'single' ? '🎯 Deleted Item Only' : confirmModalData.mode === 'all' ? '🌐 Restore All' : `👤 ${confirmModalData.targetName} Only`}
                  </span>
                </div>

                <div className="flex justify-between items-center gap-2">
                  <span className="font-semibold text-t-muted text-xs">Target:</span>
                  <span className="font-bold text-t-primary text-sm text-right">
                    {confirmModalData.targetName || 'All Data'}
                  </span>
                </div>

                {confirmModalData.snapshot.deletedItem && confirmModalData.mode === 'single' && (
                  <div className="mt-2 p-3 bg-app-surface rounded-xl font-medium text-t-primary space-y-1">
                    {confirmModalData.snapshot.targetType === 'client' ? (
                      <div>
                        <div>Client: <strong>{confirmModalData.snapshot.deletedItem.clientName}</strong></div>
                        <div>Pieces: {confirmModalData.snapshot.deletedItem.pieces} pcs · Rate: ₹{confirmModalData.snapshot.deletedItem.price}</div>
                        <div>Total: ₹{confirmModalData.snapshot.deletedItem.totalPrice}</div>
                      </div>
                    ) : confirmModalData.snapshot.targetType === 'labour' ? (
                      <div>
                        <div>Labour: <strong>{confirmModalData.snapshot.deletedItem.labourName}</strong></div>
                        <div>Amount: ₹{confirmModalData.snapshot.deletedItem.kharcha}</div>
                        <div>Details: {confirmModalData.snapshot.deletedItem.details || '-'}</div>
                      </div>
                    ) : (
                      <div>
                        <div>Product: <strong>{confirmModalData.snapshot.deletedItem.productName || 'Material Item'}</strong></div>
                        <div>Quantity: {confirmModalData.snapshot.deletedItem.quantity || '-'} · Price: ₹{confirmModalData.snapshot.deletedItem.price || 0}</div>
                        <div>Total: ₹{confirmModalData.snapshot.deletedItem.total || confirmModalData.snapshot.deletedItem.price || 0}</div>
                      </div>
                    )}
                  </div>
                )}
              </div>

              <p className="text-xs text-t-secondary leading-relaxed">
                {confirmModalData.mode === 'single'
                  ? `Are you sure you want to restore this deleted item for "${confirmModalData.targetName}"? Other data will remain completely untouched.`
                  : confirmModalData.mode === 'all'
                    ? 'Recover missing records from this snapshot? Existing cloud records will remain unchanged.'
                    : `Are you sure you want to restore data for "${confirmModalData.targetName}"?`}
              </p>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-4 mt-2 shrink-0">
              <button
                type="button"
                onClick={() => setConfirmModalData(null)}
                className="px-5 py-3 rounded-full text-sm font-semibold bg-field text-t-primary active:scale-95 transition-all"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleExecuteRestore}
                className="px-6 py-3 rounded-full text-sm font-semibold bg-accent text-accent-text active:scale-95 transition-all flex items-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Yes, Restore</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
