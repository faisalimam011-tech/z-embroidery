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
    <div className="fixed inset-0 z-50 flex items-start sm:items-center justify-center p-2 sm:p-4 bg-slate-900/60 backdrop-blur-sm overflow-y-auto">
      <div 
        className="bg-white rounded-3xl shadow-2xl border border-slate-100 w-full max-w-2xl my-auto max-h-[92vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-200"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 sm:px-6 py-4 bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-indigo-500/20 text-indigo-300 rounded-xl border border-indigo-400/30">
              <ShieldCheck className="w-5 h-5 text-indigo-400" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <p className="text-xs text-amber-700">Recovery inserts missing records only. Existing cloud records are preserved.</p><h3 className="font-bold text-base sm:text-lg">Backup & Recovery</h3>
                <span className="text-[10px] uppercase font-black tracking-wider bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 px-2 py-0.5 rounded-full">
                  Failsafe
                </span>
              </div>
              <p className="text-xs text-slate-300">
                Restore deleted client orders, labour expenses, or material expenses
              </p>
            </div>
          </div>
          <button 
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-white/10 text-white/80 hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-4 sm:p-6 space-y-4 overflow-y-auto flex-1 text-sm">
          {/* Quick Action Banner */}
          <div className="bg-indigo-50/70 border border-indigo-200/80 rounded-2xl p-3.5 sm:p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div>
              <span className="text-xs font-bold text-indigo-950 uppercase tracking-wider block">
                Live Data Overview
              </span>
              <p className="text-xs text-indigo-900 mt-0.5">
                Current active: <strong>{workData.length} Work Orders</strong> · <strong>{labourData.length} Labour</strong> · <strong>{expenseData.length} Expenses</strong>
              </p>
            </div>
            <div className="flex items-center gap-2 w-full sm:w-auto">
              <button
                onClick={handleCreateManualBackup}
                className="flex-1 sm:flex-none px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 active:scale-95 text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-md shadow-indigo-200 transition-all"
              >
                <PlusCircle className="w-3.5 h-3.5" />
                <span>Save Full Snapshot</span>
              </button>
              <button
                onClick={handleDownloadOfflineJSON}
                title="Download full backup file"
                className="px-3 py-2 rounded-xl bg-white hover:bg-slate-100 text-slate-700 text-xs font-bold border border-slate-300 flex items-center gap-1 transition-all"
              >
                <Download className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Export</span>
              </button>
            </div>
          </div>

          {/* Explanation Alert */}
          <div className="bg-amber-50/70 border border-amber-200 rounded-2xl p-3 text-xs text-amber-950 flex items-start gap-2.5">
            <Clock className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <strong className="block font-bold">Smart Selective Restore:</strong>
              <span>
                You can restore only the deleted item for a specific client without affecting other data, or recover all missing records. Existing cloud entries will not be overwritten.
              </span>
            </div>
          </div>

          {/* Backup History Snapshots */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                <Database className="w-4 h-4 text-indigo-600" />
                Backup Points ({snapshots.length})
              </span>
              <span className="text-[11px] text-slate-500">
                Sorted by newest first
              </span>
            </div>

            {snapshots.length === 0 ? (
              <div className="border border-dashed border-slate-300 rounded-2xl p-8 text-center text-slate-400">
                <Database className="w-8 h-8 mx-auto mb-2 text-slate-300" />
                <p className="font-semibold text-slate-600">No backup points available yet</p>
                <p className="text-xs mt-1">Click "Save Full Snapshot" above to create a backup point.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {snapshots.map((snap) => {
                  const hasSpecificDeletedItem = !!snap.deletedItem;
                  const targetName = snap.targetName || (snap.deletedItem ? (snap.deletedItem.clientName || snap.deletedItem.labourName || snap.deletedItem.productName) : null);

                  return (
                    <div
                      key={snap.id}
                      className="bg-white border border-slate-200 hover:border-indigo-300 rounded-2xl p-4 transition-all shadow-xs space-y-3"
                    >
                      {/* Top Header of the Snapshot */}
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5">
                        <div className="space-y-0.5">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-bold text-slate-800 text-xs sm:text-sm">
                              {snap.reason || 'Auto-Backup Point'}
                            </span>
                            {targetName && (
                              <span className="px-2 py-0.5 bg-indigo-50 text-indigo-700 font-bold text-[11px] rounded-md border border-indigo-100">
                                {targetName}
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-slate-400 font-mono">
                            {snap.displayDate}
                          </div>
                        </div>

                        <div className="flex items-center gap-2 self-start sm:self-auto text-xs text-slate-500 flex-wrap">
                          <span className="flex items-center gap-1">
                            <Layers className="w-3 h-3 text-indigo-500" />
                            {snap.workCount || 0} orders
                          </span>
                          <span>•</span>
                          <span className="flex items-center gap-1">
                            <User className="w-3 h-3 text-amber-500" />
                            {snap.labourCount || 0} labour
                          </span>
                          {snap.expenseCount !== undefined && (
                            <>
                              <span>•</span>
                              <span className="flex items-center gap-1">
                                <ShoppingBag className="w-3 h-3 text-rose-500" />
                                {snap.expenseCount} exp
                              </span>
                            </>
                          )}
                          <button
                            onClick={(e) => handleDeleteSnapshot(snap.id, e)}
                            title="Delete this snapshot"
                            className="p-1 rounded-lg text-slate-300 hover:text-rose-600 hover:bg-rose-50 transition-colors ml-1"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      {/* Detail of Specific Item if this snapshot was triggered by a deletion */}
                      {hasSpecificDeletedItem && snap.deletedItem && (
                        <div className="bg-amber-50/60 border border-amber-200/80 rounded-xl p-2.5 text-xs text-slate-700 flex items-center justify-between">
                          <div className="truncate max-w-sm">
                            <span className="font-bold text-amber-900 block text-[11px] uppercase tracking-wider">
                              Deleted Record Found:
                            </span>
                            <span className="font-semibold text-slate-800">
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
                      <div className="flex items-center justify-end gap-2 pt-1 border-t border-slate-100 flex-wrap">
                        {/* Option 1: Restore only the deleted item */}
                        {hasSpecificDeletedItem && (
                          <button
                            onClick={() => setConfirmModalData({
                              snapshot: snap,
                              mode: 'single',
                              targetName: targetName
                            })}
                            className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white font-bold text-xs flex items-center gap-1.5 shadow-sm shadow-emerald-200 transition-all"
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
                            className="px-3 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold text-xs flex items-center gap-1 border border-indigo-200 transition-colors"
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
                          className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs flex items-center gap-1 transition-colors"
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
        <div className="p-4 bg-slate-50 border-t border-slate-100 flex items-center justify-between shrink-0">
          <span className="text-xs text-slate-500">
            Auto-saved and logged in Google Sheets <code>Backup_Log</code> tab.
          </span>
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-xl text-xs font-bold text-slate-700 hover:bg-slate-200 transition-colors"
          >
            Done / Close
          </button>
        </div>
      </div>

      {/* Confirmation Modal Popup with Target Highlight */}
      {confirmModalData && (
        <div className="fixed inset-0 z-60 flex items-start sm:items-center justify-center p-3 sm:p-4 bg-black/70 backdrop-blur-xs overflow-y-auto animate-in fade-in duration-150">
          <div className="bg-white rounded-3xl p-5 sm:p-6 max-w-md w-full my-auto max-h-[90vh] flex flex-col overflow-hidden shadow-2xl border border-slate-100">
            <div className="overflow-y-auto flex-1 space-y-4 pr-0.5">
              <div className="flex items-center gap-3">
                <div className="p-3 bg-indigo-50 text-indigo-600 rounded-2xl shrink-0">
                  <RotateCcw className="w-6 h-6" />
                </div>
                <div>
                  <h4 className="font-black text-slate-900 text-base">
                    Confirm Data Restore
                  </h4>
                  <p className="text-xs text-slate-500">
                    Please review before confirming
                  </p>
                </div>
              </div>

              <div className="p-4 bg-indigo-50/70 border border-indigo-100 rounded-2xl space-y-2 text-xs text-slate-700">
                <div className="flex justify-between items-center pb-1.5 border-b border-indigo-100">
                  <span className="font-bold text-slate-500 uppercase tracking-wider text-[10px]">Restore Mode:</span>
                  <span className="font-bold text-indigo-800 bg-white px-2 py-0.5 rounded shadow-2xs">
                    {confirmModalData.mode === 'single' ? '🎯 Deleted Item Only' : confirmModalData.mode === 'all' ? '🌐 Restore All' : `👤 ${confirmModalData.targetName} Only`}
                  </span>
                </div>

                <div className="flex justify-between items-center">
                  <span className="font-bold text-slate-500 uppercase tracking-wider text-[10px]">Target:</span>
                  <span className="font-black text-indigo-950 text-sm">
                    {confirmModalData.targetName || 'All Data'}
                  </span>
                </div>

                {confirmModalData.snapshot.deletedItem && confirmModalData.mode === 'single' && (
                  <div className="mt-2 p-2.5 bg-white rounded-xl border border-indigo-100 font-medium text-slate-800 space-y-1">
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

              <p className="text-xs text-slate-600 leading-relaxed">
                {confirmModalData.mode === 'single'
                  ? `Are you sure you want to restore this deleted item for "${confirmModalData.targetName}"? Other data will remain completely untouched.`
                  : confirmModalData.mode === 'all'
                    ? 'Recover missing records from this snapshot? Existing cloud records will remain unchanged.'
                    : `Are you sure you want to restore data for "${confirmModalData.targetName}"?`}
              </p>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-4 mt-2 border-t border-slate-100 shrink-0">
              <button
                type="button"
                onClick={() => setConfirmModalData(null)}
                className="px-4 py-2.5 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleExecuteRestore}
                className="px-5 py-2.5 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-700 active:scale-95 text-white shadow-md shadow-indigo-200 transition-all flex items-center gap-1.5"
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
