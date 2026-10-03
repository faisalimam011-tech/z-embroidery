import React, { useMemo, useState } from 'react';
import {
  X, Users, User, ChevronDown,
  Pencil, Power, AlertCircle, Phone, Trash2, HardDrive
} from 'lucide-react';
import { billedAmount } from '../utils/dataIntegrity';

export default function ClientSidebarDrawer({
  isOpen,
  onClose,
  activeClientTab = 'All',
  setActiveClientTab,
  clientList = [],
  onOpenClientModal,
  onDeleteClient,
  onEditClient,
  workData = [],
  paymentData = [],
  workers = [],
  onOpenTrash,
  onOpenStorageOptimize,
  onAddWorker,
  onAddStitch,
  onToggleWorker,
  onEditWorker,
  onDeleteWorker,
  clientPhotos = {}
}) {
  const [clientsOpen, setClientsOpen] = useState(false);
  const [workersOpen, setWorkersOpen] = useState(false);
  const [confirmDeleteWorker, setConfirmDeleteWorker] = useState(null);

  const clientBalances = useMemo(() => {
    const map = {};
    clientList.forEach(name => { map[name] = { orderCount: 0 }; });
    workData.forEach(item => {
      const name = item.clientName;
      if (!map[name]) map[name] = { orderCount: 0 };
      map[name].orderCount += 1;
    });
    map['All'] = { orderCount: workData.length };
    return map;
  }, [clientList, workData]);

  return (
    <div className={`fixed inset-0 z-50 overflow-hidden ${isOpen ? '' : 'pointer-events-none'}`}>
      {/* Backdrop */}
      <div
        className={`fixed inset-0 bg-slate-900/50 backdrop-blur-xs cursor-pointer transition-opacity duration-300 ${isOpen ? 'opacity-100' : 'opacity-0'}`}
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Slide-in Drawer */}
      <div className="fixed inset-y-0 left-0 max-w-full flex">
        <div className={`w-80 max-w-[88vw] bg-app-surface flex flex-col h-full transition-transform ease-in-out duration-300 border-r border-app-border shadow-xl ${isOpen ? 'translate-x-0' : '-translate-x-full'}`}>

          {/* Header */}
          <div className="px-4 py-4 bg-app-surface border-b border-app-border flex items-center justify-between shrink-0">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-accent flex items-center justify-center text-xl shrink-0">
                🧵
              </div>
              <div>
                <h2 className="text-sm font-bold text-t-primary tracking-tight leading-tight">Z. Embroidery</h2>
                <p className="text-[11px] text-t-muted font-medium">Client Directory</p>
              </div>
            </div>
            <button
              onClick={onClose}
              type="button"
              title="Close"
              className="p-1.5 rounded-lg hover:bg-app-bg text-t-muted hover:text-t-primary transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Section label */}
          <div className="px-4 pt-3 pb-1 flex items-center justify-between text-[10px] font-bold text-t-muted uppercase tracking-widest shrink-0">
            <span>Select Client</span>
            <span className="text-[10px] font-semibold text-t-muted bg-app-bg px-2 py-0.5 rounded-full border border-app-border">
              {clientList.length + 1} Options
            </span>
          </div>

          {/* Scrollable content */}
          <div className="flex-1 overflow-y-auto px-3 py-2 space-y-2">

            {/* Client Directory accordion */}
            <div className="rounded-xl border border-app-border bg-app-surface transition-all">
              <button
                type="button"
                onClick={() => setClientsOpen(v => !v)}
                className="w-full flex items-center gap-2.5 px-3 py-2.5 text-left cursor-pointer min-h-[44px] hover:bg-app-bg rounded-xl transition-colors"
              >
                <div className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0 bg-app-bg text-t-secondary">
                  <Users className="w-3.5 h-3.5" />
                </div>
                <div className="flex-1 min-w-0">
                  <span className="block font-semibold truncate text-xs text-t-primary">Client Directory</span>
                  <span className="text-[10px] block mt-0.5 text-t-muted">{workData.length} total orders</span>
                </div>
                <ChevronDown className={`w-3.5 h-3.5 text-t-muted transition-transform duration-150 shrink-0 ${clientsOpen ? 'rotate-180' : ''}`} />
              </button>

              {/* Collapsible client list */}
              <div className="grid transition-all duration-300 ease-in-out" style={{ gridTemplateRows: clientsOpen ? '1fr' : '0fr' }}>
                <div className="overflow-hidden">
                  <div className="px-2 pb-2 pt-1 space-y-1 border-t border-app-border">
                    <div className={`flex items-center rounded-xl border cursor-pointer ${
                      activeClientTab === 'All' ? 'bg-accent border-accent' : 'bg-app-surface border-app-border hover:bg-app-bg'
                    }`}>
                      <button
                        type="button"
                        onClick={() => { setActiveClientTab('All'); onClose(); }}
                        className="flex-1 px-3 py-2 text-left flex items-center gap-2"
                      >
                        <Users className={`w-3.5 h-3.5 shrink-0 ${activeClientTab === 'All' ? 'text-white' : 'text-accent'}`} />
                        <span className={`text-xs font-semibold ${activeClientTab === 'All' ? 'text-white' : 'text-t-primary'}`}>All Clients</span>
                      </button>
                    </div>

                    {clientList.map(client => {
                      const isSelected = activeClientTab === client;
                      const orderCount = (clientBalances[client] || {}).orderCount || 0;
                      return (
                        <div
                          key={client}
                          className={`flex items-center justify-between rounded-xl border transition-all ${
                            isSelected ? 'bg-accent border-accent' : 'bg-app-surface border-app-border hover:bg-app-bg'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => { setActiveClientTab(client); onClose(); }}
                            className="flex-1 px-3 py-2 text-left cursor-pointer min-w-0 flex items-center gap-2"
                          >
                            <div className={`w-6 h-6 rounded-lg overflow-hidden shrink-0 flex items-center justify-center text-[10px] font-bold ${
                              isSelected ? 'bg-white/20 text-white' : 'bg-accent-soft text-accent'
                            }`}>
                              {clientPhotos[client]
                                ? <img src={clientPhotos[client]} alt="" className="w-full h-full object-cover" />
                                : client.charAt(0).toUpperCase()}
                            </div>
                            <div className="min-w-0">
                              <span className={`block text-xs font-semibold truncate ${isSelected ? 'text-white' : 'text-t-primary'}`}>{client}</span>
                              <span className={`text-[10px] block ${isSelected ? 'text-white/70' : 'text-t-muted'}`}>{orderCount} orders</span>
                            </div>
                          </button>
                          <button
                            type="button"
                            onClick={e => { e.stopPropagation(); onEditClient(client); }}
                            title={`Edit "${client}"`}
                            className={`p-1.5 mr-2 rounded-lg transition-colors cursor-pointer ${
                              isSelected ? 'text-white/70 hover:text-white hover:bg-white/10' : 'text-t-muted hover:text-accent hover:bg-accent-soft'
                            }`}
                          >
                            <Pencil className="w-3 h-3" />
                          </button>
                        </div>
                      );
                    })}
                    {clientList.length === 0 && (
                      <p className="text-center text-[11px] text-t-muted py-2">No clients added yet.</p>
                    )}
                  </div>
                </div>
              </div>
            </div>

            <p className="text-[10px] text-t-muted font-medium text-center py-1">
              Tap any client to filter orders
            </p>

            {/* Labour Workers accordion */}
            <div className={`rounded-xl border transition-all ${workersOpen ? 'border-amber-300 bg-amber-50/50' : 'border-app-border bg-app-surface'}`}>
              <div className="flex items-center">
                <button
                  type="button"
                  onClick={() => setWorkersOpen(v => !v)}
                  className="flex-1 px-3 py-2.5 flex items-center gap-2.5 text-left cursor-pointer min-w-0"
                >
                  <div className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0 bg-amber-100 text-amber-700">
                    <User className="w-3.5 h-3.5" />
                  </div>
                  <div className="min-w-0">
                    <span className="block font-semibold text-xs text-t-primary">Labour Workers</span>
                    <span className="text-[10px] block text-t-muted">{workers.length} {workers.length === 1 ? 'worker' : 'workers'}</span>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => setWorkersOpen(v => !v)}
                  className="p-2 mr-2 rounded-lg hover:bg-app-bg transition-colors shrink-0 cursor-pointer"
                >
                  <ChevronDown className={`w-3.5 h-3.5 text-t-muted transition-transform duration-200 ${workersOpen ? 'rotate-180' : ''}`} />
                </button>
              </div>

              <div className="grid transition-all duration-300 ease-in-out" style={{ gridTemplateRows: workersOpen ? '1fr' : '0fr' }}>
                <div className="overflow-hidden">
                  <div className="px-2 pb-2.5 pt-1 space-y-1.5 border-t border-amber-200/60">
                    {workers.map(worker => (
                      <div
                        key={worker.id}
                        className="flex items-center justify-between px-3 py-2.5 rounded-xl border border-app-border bg-app-surface"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className={`w-7 h-7 rounded-lg overflow-hidden flex items-center justify-center text-xs font-bold shrink-0 ${
                            worker.isActive ? 'bg-amber-100 text-amber-800' : 'bg-app-bg text-t-muted'
                          }`}>
                            {worker.profilePicture
                              ? <img src={worker.profilePicture} alt="" className="w-full h-full object-cover" />
                              : worker.name.charAt(0)}
                          </div>
                          <div className="min-w-0">
                            <p className={`text-xs font-semibold leading-tight truncate ${worker.isActive ? 'text-t-primary' : 'text-t-muted line-through'}`}>
                              {worker.name}
                            </p>
                            {worker.phone && (
                              <p className="text-[10px] text-t-muted flex items-center gap-0.5 mt-0.5">
                                <Phone className="w-2.5 h-2.5" />
                                <span>{worker.phone}</span>
                              </p>
                            )}
                            <p className={`text-[10px] font-medium mt-0.5 ${worker.isActive ? 'text-emerald-600' : 'text-t-muted'}`}>
                              {worker.isActive ? '• Active' : '• Inactive'}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          {onEditWorker && (
                            <button
                              onClick={() => onEditWorker(worker)}
                              title="Edit worker"
                              className="p-1.5 rounded-lg bg-accent-soft hover:bg-accent/10 text-accent border border-accent/20 transition-colors cursor-pointer"
                            >
                              <Pencil className="w-3 h-3" />
                            </button>
                          )}
                          {onToggleWorker && (
                            <button
                              onClick={() => onToggleWorker(worker.id)}
                              title={worker.isActive ? 'Deactivate' : 'Activate'}
                              className={`p-1.5 rounded-lg border transition-colors cursor-pointer ${
                                worker.isActive
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                                  : 'bg-app-bg text-t-muted border-app-border hover:bg-app-border'
                              }`}
                            >
                              <Power className={`w-3 h-3 ${worker.isActive ? 'text-emerald-600' : 'text-t-muted'}`} />
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                    {workers.length === 0 && (
                      <p className="text-center text-[11px] text-t-muted py-2">No workers added yet.</p>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Trash quick link */}
            {onOpenTrash && (
              <button
                type="button"
                onClick={() => { onOpenTrash(); }}
                className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl border border-dashed border-rose-300 text-rose-600 hover:bg-rose-50 text-xs font-semibold transition-colors cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5 shrink-0" />
                Recently Deleted
              </button>
            )}

            {/* Storage Optimization quick link */}
            {onOpenStorageOptimize && (
              <button
                type="button"
                onClick={() => { onOpenStorageOptimize(); }}
                className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl border border-dashed border-blue-300 text-blue-600 hover:bg-blue-50 text-xs font-semibold transition-colors cursor-pointer"
              >
                <HardDrive className="w-3.5 h-3.5 shrink-0" />
                Storage Optimization
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Delete Worker Confirmation Modal */}
      {confirmDeleteWorker && (
        <div className="fixed inset-0 z-[70] bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-app-surface rounded-2xl p-5 max-w-sm w-full shadow-2xl border border-app-border">
            <div className="flex items-center gap-2 text-rose-600 font-bold text-sm mb-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>Delete Labour Worker?</span>
            </div>
            <p className="text-xs text-t-secondary mb-4 leading-relaxed">
              Are you sure you want to delete worker <strong>"{confirmDeleteWorker.name}"</strong>? A safety backup will be stored in the database before deletion.
            </p>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmDeleteWorker(null)}
                className="px-4 py-2 rounded-lg text-xs font-semibold text-t-secondary hover:bg-app-bg border border-app-border transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  if (onDeleteWorker) onDeleteWorker(confirmDeleteWorker.id);
                  setConfirmDeleteWorker(null);
                }}
                className="px-4 py-2 rounded-lg text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white shadow-sm transition-colors cursor-pointer"
              >
                Delete & Backup
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
