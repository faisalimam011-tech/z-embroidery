import React, { useMemo, useState } from 'react';
import {
  X, Users, User, ChevronDown, ChevronRight,
  Pencil, Power, AlertCircle, Phone, Trash2, HardDrive, Shirt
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
        className={`fixed inset-0 bg-black/40 cursor-pointer transition-opacity duration-300 ${isOpen ? 'opacity-100' : 'opacity-0'}`}
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Slide-in Drawer */}
      <div className="fixed inset-y-0 left-0 max-w-full flex">
        <div className={`w-80 max-w-[88vw] bg-app-surface flex flex-col h-full transition-transform ease-in-out duration-300 rounded-r-3xl shadow-lg ${isOpen ? 'translate-x-0' : '-translate-x-full'}`}>

          {/* Header */}
          <div
            className="px-5 pb-4 bg-app-surface rounded-tr-3xl flex items-center justify-between shrink-0"
            style={{ paddingTop: 'max(env(safe-area-inset-top, 0px), 20px)' }}
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-hero text-pop flex items-center justify-center shrink-0">
                <Shirt className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-t-primary tracking-tight leading-tight">Z. Embroidery</h2>
                <p className="text-xs text-pop-dark font-semibold">Client Directory</p>
              </div>
            </div>
            <button
              onClick={onClose}
              type="button"
              title="Close"
              className="w-10 h-10 flex items-center justify-center rounded-full bg-field text-t-muted hover:text-t-primary transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Section label */}
          <div className="px-5 pb-2 flex items-center justify-between text-xs font-semibold text-t-muted shrink-0">
            <span className="text-base font-bold text-t-primary">Select Client</span>
            <span className="text-xs font-semibold text-pop-dark bg-pop-soft px-2.5 py-0.5 rounded-full">
              {clientList.length + 1} Options
            </span>
          </div>

          {/* Scrollable content */}
          <div className="flex-1 overflow-y-auto px-4 pt-1 pb-6 space-y-3">

            {/* Client Directory accordion */}
            <div className="rounded-2xl bg-tint transition-all">
              <button
                type="button"
                onClick={() => setClientsOpen(v => !v)}
                className="w-full flex items-center gap-3 p-3 text-left cursor-pointer min-h-[56px] rounded-2xl transition-colors"
              >
                <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 bg-app-surface text-accent">
                  <Users className="w-5 h-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <span className="block font-bold truncate text-sm text-t-primary">Client Directory</span>
                  <span className="text-xs block mt-0.5 text-t-muted">{workData.length} total orders</span>
                </div>
                <ChevronDown className={`w-4 h-4 text-t-muted transition-transform duration-150 shrink-0 ${clientsOpen ? 'rotate-180' : ''}`} />
              </button>

              {/* Collapsible client list */}
              <div className="grid transition-all duration-300 ease-in-out" style={{ gridTemplateRows: clientsOpen ? '1fr' : '0fr' }}>
                <div className="overflow-hidden">
                  <div className="px-2 pb-2 pt-1 space-y-1.5">
                    <div className={`flex items-center rounded-2xl cursor-pointer ${
                      activeClientTab === 'All' ? 'bg-accent' : 'bg-app-surface'
                    }`}>
                      <button
                        type="button"
                        onClick={() => { setActiveClientTab('All'); onClose(); }}
                        className="flex-1 px-3 py-2.5 min-h-[44px] text-left flex items-center gap-2.5"
                      >
                        <Users className={`w-4 h-4 shrink-0 ${activeClientTab === 'All' ? 'text-pop' : 'text-accent'}`} />
                        <span className={`text-sm font-semibold ${activeClientTab === 'All' ? 'text-accent-text' : 'text-t-primary'}`}>All Clients</span>
                      </button>
                    </div>

                    {clientList.map(client => {
                      const isSelected = activeClientTab === client;
                      const orderCount = (clientBalances[client] || {}).orderCount || 0;
                      return (
                        <div
                          key={client}
                          className={`flex items-center justify-between rounded-2xl transition-all ${
                            isSelected ? 'bg-accent' : 'bg-app-surface'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => { setActiveClientTab(client); onClose(); }}
                            className="flex-1 px-3 py-2.5 min-h-[48px] text-left cursor-pointer min-w-0 flex items-center gap-2.5"
                          >
                            <div className={`w-8 h-8 rounded-xl overflow-hidden shrink-0 flex items-center justify-center text-xs font-bold ${
                              isSelected ? 'bg-white/20 text-accent-text' : 'bg-tint text-accent'
                            }`}>
                              {clientPhotos[client]
                                ? <img src={clientPhotos[client]} alt="" className="w-full h-full object-cover" />
                                : client.charAt(0).toUpperCase()}
                            </div>
                            <div className="min-w-0">
                              <span className={`block text-sm font-semibold truncate ${isSelected ? 'text-accent-text' : 'text-t-primary'}`}>{client}</span>
                              <span className={`text-xs block ${isSelected ? 'text-white/70' : 'text-t-muted'}`}>{orderCount} orders</span>
                            </div>
                          </button>
                          <button
                            type="button"
                            onClick={e => { e.stopPropagation(); onEditClient(client); }}
                            title={`Edit "${client}"`}
                            className={`w-9 h-9 mr-1.5 flex items-center justify-center rounded-xl transition-colors cursor-pointer ${
                              isSelected ? 'text-white/80 bg-white/10' : 'text-accent bg-accent-soft'
                            }`}
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      );
                    })}
                    {clientList.length === 0 && (
                      <p className="text-center text-xs text-t-muted py-2">No clients added yet.</p>
                    )}
                  </div>
                </div>
              </div>
            </div>

            <p className="text-xs text-t-muted font-medium text-center">
              Tap any client to filter orders
            </p>

            {/* Labour Workers accordion */}
            <div className="rounded-2xl bg-app-bg transition-all">
              <div className="flex items-center">
                <button
                  type="button"
                  onClick={() => setWorkersOpen(v => !v)}
                  className="flex-1 p-3 min-h-[56px] flex items-center gap-3 text-left cursor-pointer min-w-0"
                >
                  <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 bg-hero text-pop">
                    <User className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <span className="block font-bold text-sm text-t-primary">Labour Workers</span>
                    <span className="text-xs block text-t-muted">{workers.length} {workers.length === 1 ? 'worker' : 'workers'}</span>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => setWorkersOpen(v => !v)}
                  className="w-10 h-10 mr-2 flex items-center justify-center rounded-full transition-colors shrink-0 cursor-pointer"
                >
                  <ChevronDown className={`w-4 h-4 text-t-muted transition-transform duration-200 ${workersOpen ? 'rotate-180' : ''}`} />
                </button>
              </div>

              <div className="grid transition-all duration-300 ease-in-out" style={{ gridTemplateRows: workersOpen ? '1fr' : '0fr' }}>
                <div className="overflow-hidden">
                  <div className="px-2 pb-2.5 pt-1 space-y-1.5">
                    {workers.map(worker => (
                      <div
                        key={worker.id}
                        className="flex items-center justify-between px-3 py-2.5 rounded-2xl bg-app-surface"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className={`w-9 h-9 rounded-xl overflow-hidden flex items-center justify-center text-sm font-bold shrink-0 ${
                            worker.isActive ? 'bg-tint text-accent' : 'bg-field text-t-muted'
                          }`}>
                            {worker.profilePicture
                              ? <img src={worker.profilePicture} alt="" className="w-full h-full object-cover" />
                              : worker.name.charAt(0)}
                          </div>
                          <div className="min-w-0">
                            <p className={`text-sm font-semibold leading-tight truncate ${worker.isActive ? 'text-t-primary' : 'text-t-muted line-through'}`}>
                              {worker.name}
                            </p>
                            {worker.phone && (
                              <p className="text-xs text-t-muted flex items-center gap-1 mt-0.5">
                                <Phone className="w-3 h-3" />
                                <span>{worker.phone}</span>
                              </p>
                            )}
                            <p className={`text-xs font-medium mt-0.5 ${worker.isActive ? 'text-emerald-600' : 'text-t-muted'}`}>
                              {worker.isActive ? '• Active' : '• Inactive'}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          {onEditWorker && (
                            <button
                              onClick={() => onEditWorker(worker)}
                              title="Edit worker"
                              className="w-9 h-9 flex items-center justify-center rounded-xl bg-accent-soft text-accent transition-colors cursor-pointer"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                          )}
                          {onToggleWorker && (
                            <button
                              onClick={() => onToggleWorker(worker.id)}
                              title={worker.isActive ? 'Deactivate' : 'Activate'}
                              className={`w-9 h-9 flex items-center justify-center rounded-xl transition-colors cursor-pointer ${
                                worker.isActive
                                  ? 'bg-emerald-50 text-emerald-600'
                                  : 'bg-field text-t-muted'
                              }`}
                            >
                              <Power className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                    {workers.length === 0 && (
                      <p className="text-center text-xs text-t-muted py-2">No workers added yet.</p>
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
                className="w-full flex items-center gap-3 p-3 min-h-[56px] rounded-2xl bg-rose-50 text-rose-600 text-sm font-semibold active:scale-[0.98] transition-all cursor-pointer text-left"
              >
                <div className="w-10 h-10 rounded-xl bg-app-surface flex items-center justify-center shrink-0">
                  <Trash2 className="w-5 h-5" />
                </div>
                <span className="flex-1">Recently Deleted</span>
                <ChevronRight className="w-4 h-4 shrink-0" />
              </button>
            )}

            {/* Storage Optimization quick link */}
            {onOpenStorageOptimize && (
              <button
                type="button"
                onClick={() => { onOpenStorageOptimize(); }}
                className="w-full flex items-center gap-3 p-3 min-h-[56px] rounded-2xl bg-tint text-accent text-sm font-semibold active:scale-[0.98] transition-all cursor-pointer text-left"
              >
                <div className="w-10 h-10 rounded-xl bg-app-surface flex items-center justify-center shrink-0">
                  <HardDrive className="w-5 h-5" />
                </div>
                <span className="flex-1">Storage Optimization</span>
                <ChevronRight className="w-4 h-4 shrink-0" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Delete Worker Confirmation Modal */}
      {confirmDeleteWorker && (
        <div className="fixed inset-0 z-[70] bg-black/40 flex items-center justify-center p-4">
          <div className="bg-app-surface rounded-3xl p-5 max-w-sm w-full shadow-lg">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
                <AlertCircle className="w-5 h-5" />
              </div>
              <span className="text-base font-bold text-t-primary">Delete Labour Worker?</span>
            </div>
            <p className="text-sm text-t-secondary mb-5 leading-relaxed">
              Are you sure you want to delete worker <strong>"{confirmDeleteWorker.name}"</strong>? A safety backup will be stored in the database before deletion.
            </p>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmDeleteWorker(null)}
                className="min-h-[44px] px-5 py-2.5 rounded-full text-sm font-semibold text-t-secondary bg-field active:scale-95 transition-all cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  if (onDeleteWorker) onDeleteWorker(confirmDeleteWorker.id);
                  setConfirmDeleteWorker(null);
                }}
                className="min-h-[44px] px-5 py-2.5 rounded-full text-sm font-semibold bg-rose-600 text-white active:scale-95 transition-all cursor-pointer"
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
