import React, { useState, useMemo, useEffect, useRef, useCallback } from 'react';
import DesignThumbnail from './DesignThumbnail';
import WorkOrderShareModal from './WorkOrderShareModal';
import { getThumbUrl } from '../utils/supabaseStorage';
import { useDeleteMode } from '../contexts/DeleteModeContext';
import {
  Search, Plus, Edit2, Trash2, Filter, Layers,
  Calendar, FileText, ChevronDown, ChevronUp, Download, UserCheck,
  IndianRupee, CheckCircle2, Clock, RotateCcw, ArrowRight,
  Receipt, Wallet, User, Eye, Camera, X, ChevronLeft, ChevronRight, CheckSquare,
  TrendingUp, Copy, BookOpen
} from 'lucide-react';

// Custom premium checkbox used in settlement selection mode
function WorkCheckbox({ checked, disabled, onChange }) {
  return (
    <button
      type="button"
      onClick={disabled ? undefined : onChange}
      aria-pressed={checked}
      className={`w-6 h-6 rounded-lg border-2 flex items-center justify-center transition-all duration-150 shrink-0 touch-manipulation
        ${disabled
          ? 'border-slate-200 bg-slate-100 opacity-35 cursor-not-allowed'
          : checked
            ? 'border-accent bg-accent shadow-sm active:scale-90'
            : 'border-slate-300 bg-white hover:border-accent active:scale-90 active:bg-accent-soft'
        }`}
    >
      {checked && (
        <svg viewBox="0 0 12 10" className="w-3.5 h-3.5" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <polyline points="1,5 4.5,8.5 11,1" />
        </svg>
      )}
    </button>
  );
}
import StatusBadge, { STATUS_OPTIONS } from './StatusBadge';
import { exportToCSV } from '../utils/googleSheetHelper';
import { billedAmount, canOrderBeSettled } from '../utils/dataIntegrity';
import { CLIENT_LIST } from '../utils/sampleData';

export default function WorkSection({
  workData,
  paymentData = [],
  onAddWork,
  onEditWork,
  onOpenDesignEdit = null,
  onSettle,
  onUnsettle,
  onDeleteWork,
  onQuickStatusChange,
  statusFilter,
  setStatusFilter,
  activeClientTab = 'All',
  setActiveClientTab,
  onOpenPaymentModal,
  onDeletePayment,
  onEditPayment,
  onDeleteClient,
  clientList = CLIENT_LIST,
  clientPhotos = {},
  checkboxMode = false,
  onBulkSettle,
  onExitCheckboxMode,
  scrollToOrderId = null,
  onUpdateProgress,
  onRepeatWork,
  onOpenKhata,
  onOpenDesignLibrary,
  layout = 'classic',
}) {
  const [searchTerm, setSearchTerm] = useState('');
  // Settlement filter: 'unsettled' (default) | 'settled' | 'all'
  const [settlementView, setSettlementView] = useState('unsettled');
  // Highlight a specific order card after scrolling to it
  const [highlightId, setHighlightId] = useState(null);
  const [pendingScrollId, setPendingScrollId] = useState(null);
  const [shareItem, setShareItem] = useState(null);
  const highlightTimerRef = useRef(null);

  // When switching clients, always default view to 'unsettled'
  useEffect(() => {
    setSettlementView('unsettled');
  }, [activeClientTab]);

  // Step 1: when App.jsx requests a scroll-to-order, clear local filters + store pending ID
  // (Step 2 effect is placed after filteredItems useMemo to avoid TDZ reference)
  useEffect(() => {
    if (!scrollToOrderId) return;
    const { id } = scrollToOrderId;
    setSearchTerm('');
    setSettlementView('unsettled');
    setActiveSubTab('orders');
    setPendingScrollId(id);
  }, [scrollToOrderId]); // eslint-disable-line react-hooks/exhaustive-deps

  // Toggle between Orders View and Payments History View
  const deleteMode = useDeleteMode();
  const [activeSubTab, setActiveSubTab] = useState('orders'); // 'orders' | 'payments'
  // Preview design image in lightbox modal
  const [previewImage, setPreviewImage] = useState(null);
  // Slider state for the design photo lightbox
  const [slideIdx, setSlideIdx] = useState(0);
  const [imgPan, setImgPan] = useState({ s: 1, tx: 0, ty: 0 });
  const lbTouchRef = useRef(null);
  const viewportRef = useRef(null);
  // Preview client profile photo in a large popup
  const [previewClientPhoto, setPreviewClientPhoto] = useState(null);
  // Filtered payments for active client (deterministic stable sort)
  const clientPayments = useMemo(() => {
    return paymentData
      .filter(p => activeClientTab === 'All' || p.clientName === activeClientTab)
      .sort((a, b) => {
        const diff = new Date(b.date) - new Date(a.date);
        if (diff !== 0) return diff;
        return String(b.id).localeCompare(String(a.id));
      });
  }, [paymentData, activeClientTab]);

  // Total payments received for active client
  const totalReceivedAmount = useMemo(() => {
    return clientPayments.reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
  }, [clientPayments]);

  // Total Billed for active client (across all orders, settled & unsettled)
  const totalBilledLifetime = useMemo(() => {
    return workData
      .filter(w => activeClientTab === 'All' || w.clientName === activeClientTab)
      .reduce((sum, w) => sum + billedAmount(w), 0);
  }, [workData, activeClientTab]);

  // Outstanding / Net Balance Due
  const netOutstandingBalance = totalBilledLifetime - totalReceivedAmount;

  // Client Filter + Settlement Filter + Status Filter + Search for Work Orders
  const filteredItems = useMemo(() => {
    return workData.filter(item => {
      const matchClient = activeClientTab === 'All' || item.clientName === activeClientTab;
      const matchStatus = statusFilter === 'All' || item.status === statusFilter;
      
      // Settlement filter logic
      let matchSettlement = true;
      if (settlementView === 'unsettled') {
        matchSettlement = !item.settled || !canOrderBeSettled(item);
      } else if (settlementView === 'settled') {
        matchSettlement = Boolean(item.settled) && canOrderBeSettled(item);
      } // if 'all', matches everything

      const term = searchTerm.toLowerCase();
      const matchSearch = 
        item.clientName?.toLowerCase().includes(term) ||
        item.addaNumber?.toLowerCase().includes(term) ||
        item.designNumber?.toLowerCase().includes(term) ||
        item.compDesignNumber?.toLowerCase().includes(term) ||
        item.notes?.toLowerCase().includes(term);

      return matchClient && matchStatus && matchSettlement && matchSearch;
    }).sort((a, b) => {
      // Always newest date first
      const diff = new Date(b.date) - new Date(a.date);
      if (diff !== 0) return diff;
      return String(b.id).localeCompare(String(a.id));
    });
  }, [workData, activeClientTab, statusFilter, settlementView, searchTerm]);

  // Step 2: after filteredItems updates (filters cleared), scroll + highlight the order
  // Placed here (after filteredItems) to avoid TDZ ReferenceError in the dependency array
  useEffect(() => {
    if (!pendingScrollId) return;
    const isInList = filteredItems.some(it => String(it.id) === String(pendingScrollId));
    if (!isInList) return;

    const el = document.querySelector(`[data-order-id="${pendingScrollId}"]`);
    if (!el) return;

    el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    setPendingScrollId(null);

    clearTimeout(highlightTimerRef.current);
    setHighlightId(String(pendingScrollId));
    highlightTimerRef.current = setTimeout(() => setHighlightId(null), 1800);
  }, [pendingScrollId, filteredItems]); // eslint-disable-line react-hooks/exhaustive-deps

  // Cleanup highlight timer on unmount
  useEffect(() => () => clearTimeout(highlightTimerRef.current), []);

  // Client totals calculation for client tabs
  const clientTotals = useMemo(() => {
    const map = {};
    clientList.forEach(cl => {
      map[cl] = { count: 0, pieces: 0, billed: 0, received: 0, balance: 0 };
    });
    workData.forEach(item => {
      const name = item.clientName;
      if (!map[name]) map[name] = { count: 0, pieces: 0, billed: 0, received: 0, balance: 0 };
      map[name].count += 1;
      map[name].pieces += (Number(item.pieces) || 0);
      map[name].billed += billedAmount(item);
    });
    paymentData.forEach(p => {
      const name = p.clientName;
      if (map[name]) {
        map[name].received += (Number(p.amount) || 0);
      }
    });
    Object.keys(map).forEach(name => {
      map[name].balance = map[name].billed - map[name].received;
    });
    return map;
  }, [workData, paymentData, clientList]);

  // Derive all images for the current lightbox item (supports multiple photos per order)
  const previewImgs = useMemo(() => {
    if (!previewImage) return [];
    if (Array.isArray(previewImage.imageUrls) && previewImage.imageUrls.filter(Boolean).length > 0) {
      return previewImage.imageUrls.filter(Boolean);
    }
    return [previewImage.imageUrl].filter(Boolean);
  }, [previewImage]);

  const getProgress = (item) => {
    const total = Number(item.pieces) || 0;
    if (total === 0 || item.completedPieces == null) return null;
    const done = Number(item.completedPieces);
    const pct = Math.min(Math.round((done / total) * 100), 100);
    return { done, total, pct, remaining: Math.max(total - done, 0) };
  };

  // Open the lightbox and reset slide index + zoom
  const openPreview = (item) => {
    setPreviewImage(item);
    setSlideIdx(0);
    setImgPan({ s: 1, tx: 0, ty: 0 });
  };

  const handleExport = () => {
    const filename = activeClientTab === 'All' ? 'All_Clients_Work_Data' : `${activeClientTab.replace(/\s+/g, '_')}_Work_Data`;
    const headers = [
      'id', 'clientName', 'date', 'addaNumber', 'pieces', 'price', 
      'totalPrice', 'status', 'settled', 'settledDate', 'designNumber', 'compDesignNumber', 'notes'
    ];
    exportToCSV(filename, filteredItems, headers);
  };

  const totalFilteredAmount = filteredItems.reduce((acc, it) => acc + (it.totalPrice || (it.pieces * it.price) || 0), 0);
  const totalFilteredPieces = filteredItems.reduce((acc, it) => acc + (it.pieces || 0), 0);

  // ─── Settlement Checkbox Mode ─────────────────────────────────────────────
  const [selectedIds, setSelectedIds] = useState(new Set());
  const [showBulkConfirm, setShowBulkConfirm] = useState(false);
  const [panelY, setPanelY] = useState(64);
  const dragRef = useRef({ dragging: false, startY: 0, startPanelY: 0 });
  const listRef = useRef(null);
  const prevSelectedLengthRef = useRef(0);

  // When checkboxMode turns off → clear selection; turns on → reset view + panel position
  useEffect(() => {
    if (!checkboxMode) {
      setSelectedIds(new Set());
    } else {
      setSettlementView('unsettled');
      setPanelY(64);
    }
  }, [checkboxMode]);

  // Auto-remove selections that become invalid (e.g. settled externally)
  useEffect(() => {
    if (!selectedIds.size) return;
    setSelectedIds(prev => {
      const valid = new Set(
        workData.filter(w => !w.settled && canOrderBeSettled(w)).map(w => w.id)
      );
      const next = new Set([...prev].filter(id => valid.has(id)));
      return next.size !== prev.size ? next : prev;
    });
  }, [workData]); // eslint-disable-line react-hooks/exhaustive-deps

  const activeSettleClient = useMemo(() => {
    if (!selectedIds.size) return null;
    const firstId = [...selectedIds][0];
    return workData.find(w => w.id === firstId)?.clientName ?? null;
  }, [selectedIds, workData]);

  const selectedItems = useMemo(() =>
    workData.filter(w => selectedIds.has(w.id)),
  [workData, selectedIds]);

  const bulkTotal = useMemo(() =>
    selectedItems.reduce((s, it) => s + billedAmount(it), 0),
  [selectedItems]);

  const toggleSelect = (item) => {
    if (item.settled || !canOrderBeSettled(item)) return;
    if (activeSettleClient && item.clientName !== activeSettleClient) return;
    setSelectedIds(prev => {
      const next = new Set(prev);
      next.has(item.id) ? next.delete(item.id) : next.add(item.id);
      return next;
    });
  };

  // Auto-scroll list to show newly added item (only when item count grows)
  useEffect(() => {
    const el = listRef.current;
    if (!el) return;
    if (selectedItems.length > prevSelectedLengthRef.current) {
      el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
    }
    prevSelectedLengthRef.current = selectedItems.length;
  }, [selectedItems.length]); // eslint-disable-line react-hooks/exhaustive-deps

  // Drag handlers — pointer capture keeps tracking even when pointer leaves element
  const handleDragStart = (e) => {
    if (e.target.closest('button')) return; // don't hijack button taps
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = { dragging: true, startY: e.clientY, startPanelY: panelY };
  };
  const handleDragMove = (e) => {
    if (!dragRef.current.dragging) return;
    const newY = dragRef.current.startPanelY + (e.clientY - dragRef.current.startY);
    const minY = 12;
    const maxY = window.innerHeight - 180; // keep bottom section always visible
    setPanelY(Math.max(minY, Math.min(newY, maxY)));
  };
  const handleDragEnd = () => { dragRef.current.dragging = false; };
  // ─────────────────────────────────────────────────────────────────────────

  // Unsettled count for current client (includes unpriced orders)
  const unsettledOrdersCount = useMemo(() => {
    return workData.filter(w => (activeClientTab === 'All' || w.clientName === activeClientTab) && (!w.settled || !canOrderBeSettled(w))).length;
  }, [workData, activeClientTab]);

  return (
    <div className="space-y-4">
      {/* 🌟 Client Overview Strip */}
      <div className="bg-app-bg rounded-2xl p-3 sm:p-3.5 border border-app-border space-y-2.5">
        {/* Row 1: Client Name & View Toggle */}
        <div className="flex items-center justify-between gap-2 sm:gap-3 flex-wrap">
          <span className="font-semibold text-xs sm:text-sm tracking-wide text-t-primary flex items-center gap-1.5 min-w-0">
            {activeClientTab === 'All' ? (
              <User className="w-3.5 h-3.5 text-accent shrink-0" />
            ) : (
              <button
                type="button"
                onClick={() => clientPhotos[activeClientTab] && setPreviewClientPhoto(clientPhotos[activeClientTab])}
                title={clientPhotos[activeClientTab] ? 'View photo' : undefined}
                className={`w-6 h-6 rounded-full overflow-hidden shrink-0 flex items-center justify-center text-[10px] font-black text-blue-700 bg-blue-100 border border-blue-200 ${
                  clientPhotos[activeClientTab] ? 'cursor-pointer' : 'cursor-default'
                }`}
              >
                {clientPhotos[activeClientTab]
                  ? <img src={clientPhotos[activeClientTab]} alt="" className="w-full h-full object-cover" />
                  : activeClientTab.charAt(0).toUpperCase()}
              </button>
            )}
            <span className="font-bold text-xs sm:text-sm text-blue-900 truncate">{activeClientTab === 'All' ? 'All Clients' : activeClientTab}</span>
          </span>

          {/* View Toggle: Orders vs Payment History (50% width when wrapped to new line) */}
          <div className="grid grid-cols-2 gap-2 w-full sm:w-auto sm:flex sm:items-center sm:gap-1.5 sm:ml-auto">
            <button
              onClick={() => setActiveSubTab('orders')}
              className={`w-full sm:w-auto px-3 py-1.5 rounded-xl text-xs transition-all flex items-center justify-center gap-1.5 ${
                activeSubTab === 'orders'
                  ? 'bg-accent text-white shadow-xs font-semibold'
                  : 'bg-app-surface text-t-secondary hover:bg-app-bg border border-app-border font-medium'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Orders ({filteredItems.length})</span>
            </button>
            <button
              onClick={() => setActiveSubTab('payments')}
              className={`w-full sm:w-auto px-3 py-1.5 rounded-xl text-xs transition-all flex items-center justify-center gap-1.5 ${
                activeSubTab === 'payments'
                  ? 'bg-emerald-600 text-white shadow-xs font-semibold'
                  : 'bg-app-surface text-t-secondary hover:bg-app-bg border border-app-border font-medium'
              }`}
            >
              <Receipt className="w-3.5 h-3.5" />
              <span>Payments ({clientPayments.length})</span>
            </button>
            {onOpenKhata && (
              <button
                type="button"
                onClick={onOpenKhata}
                className="w-full sm:w-auto px-3 py-1.5 rounded-xl text-xs transition-all flex items-center justify-center gap-1.5 bg-app-surface text-t-secondary hover:bg-amber-50 hover:text-amber-700 hover:border-amber-300 border border-app-border font-medium cursor-pointer"
                title="Client Khata / Ledger"
              >
                <Wallet className="w-3.5 h-3.5" />
                <span>Khata</span>
              </button>
            )}
            {onOpenDesignLibrary && (
              <button
                type="button"
                onClick={onOpenDesignLibrary}
                className="w-full sm:w-auto px-3 py-1.5 rounded-xl text-xs transition-all flex items-center justify-center gap-1.5 bg-app-surface text-t-secondary hover:bg-purple-50 hover:text-purple-700 hover:border-purple-300 border border-app-border font-medium cursor-pointer"
                title="Design Library"
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>Designs</span>
              </button>
            )}
          </div>
        </div>

        {/* Row 2: Recv & Settled/Due in 50% width full length bricks (matching Orders/Payments buttons height, medium-bold font) */}
        <div className="grid grid-cols-2 gap-2 sm:gap-3 w-full">
          <div className="text-xs font-semibold text-emerald-800 bg-emerald-100/90 border border-emerald-300/90 px-3 py-1.5 rounded-xl flex items-center justify-center gap-1.5 shadow-2xs">
            <span className="font-normal opacity-80">Recv:</span>
            <span>₹{totalReceivedAmount.toLocaleString('en-IN')}</span>
          </div>
          <div className={`text-xs font-semibold px-3 py-1.5 rounded-xl border flex items-center justify-center gap-1.5 shadow-2xs ${
            netOutstandingBalance > 0
              ? 'text-rose-800 bg-rose-100/90 border-rose-300/90'
              : netOutstandingBalance < 0
                ? 'text-blue-800 bg-blue-100/90 border-blue-300/90'
                : 'text-emerald-800 bg-emerald-100/90 border-emerald-300/90'
          }`}>
            <span className="font-normal opacity-80">
              {netOutstandingBalance > 0 ? 'Due:' : netOutstandingBalance < 0 ? 'Advance:' : 'Status:'}
            </span>
            <span>
              {netOutstandingBalance > 0 
                ? `₹${netOutstandingBalance.toLocaleString('en-IN')}` 
                : netOutstandingBalance < 0 
                  ? `₹${Math.abs(netOutstandingBalance).toLocaleString('en-IN')}` 
                  : 'Settled (₹0)'}
            </span>
          </div>
        </div>
      </div>

      {/* SubTab 1: Work Orders Section */}
      {activeSubTab === 'orders' && (
        <>
          {/* Top Bar: Search, Filters & Action Buttons */}
          <div className="bg-app-surface rounded-2xl p-4 sm:p-5 shadow-sm border border-app-border space-y-3.5">
            <div className="grid grid-cols-2 gap-2">
              <span className="py-1.5 px-3 rounded-xl text-xs font-semibold bg-accent-soft text-accent border border-accent/20 flex items-center justify-center gap-1.5">
                <Layers className="w-3.5 h-3.5 shrink-0" />
                <span>{filteredItems.length} orders</span>
              </span>
              <button
                onClick={() => onAddWork(activeClientTab)}
                className="py-1.5 px-3 rounded-xl text-xs font-semibold bg-accent hover:bg-accent-dark active:scale-95 text-white shadow-sm transition-all flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5 shrink-0" />
                <span>Add Work</span>
              </button>
            </div>

            {/* Search Control */}
            <div className="relative w-full">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder={`Search ${activeClientTab} orders, design no., notes...`}
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 text-xs sm:text-sm focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              />
            </div>

            {/* Filter Badges Row: Settlement Filter + Status Filter */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-1.5 border-t border-slate-100">
              {/* Bill Status Row: scrollable on mobile */}
              <div className="flex items-center gap-2 text-xs w-full overflow-x-auto pb-0.5">
                <span className="text-t-muted text-xs font-medium shrink-0">
                  Bill Status:
                </span>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    onClick={() => setSettlementView('unsettled')}
                    className={`px-3 py-1.5 rounded-xl text-xs transition-all flex items-center justify-center gap-1 shrink-0 ${
                      settlementView === 'unsettled'
                        ? 'bg-amber-600 text-white shadow-xs font-semibold'
                        : 'bg-app-bg text-t-secondary hover:bg-app-border font-medium'
                    }`}
                  >
                    <Clock className="w-3 h-3 shrink-0" />
                    <span>Unsettled ({unsettledOrdersCount})</span>
                  </button>

                  <button
                    onClick={() => setSettlementView('settled')}
                    className={`px-3 py-1.5 rounded-xl text-xs transition-all flex items-center justify-center gap-1 shrink-0 ${
                      settlementView === 'settled'
                        ? 'bg-emerald-700 text-white shadow-xs font-semibold'
                        : 'bg-app-bg text-t-secondary hover:bg-app-border font-medium'
                    }`}
                  >
                    <CheckCircle2 className="w-3 h-3 shrink-0" />
                    <span>Settled</span>
                  </button>

                  <button
                    onClick={() => setSettlementView('all')}
                    className={`px-2.5 py-1.5 rounded-xl text-xs transition-all shrink-0 ${
                      settlementView === 'all'
                        ? 'bg-slate-800 text-white shadow-xs font-semibold'
                        : 'bg-app-bg text-t-secondary hover:bg-app-border font-medium'
                    }`}
                  >
                    All ({workData.filter(w => activeClientTab === 'All' || w.clientName === activeClientTab).length})
                  </button>
                </div>
              </div>

              {/* Status Filter Pills */}
              <div className="flex items-center gap-1.5 overflow-x-auto text-xs">
                <span className="text-slate-400 text-xs font-medium mr-1 flex items-center gap-1">
                  <Filter className="w-3 h-3" /> Work:
                </span>

                {['All', ...STATUS_OPTIONS].map(status => {
                  const isSelected = statusFilter === status;
                  return (
                    <button
                      key={status}
                      onClick={() => setStatusFilter(status)}
                      className={`px-3 py-1 rounded-xl whitespace-nowrap transition-all flex items-center gap-1.5 ${
                        isSelected
                          ? 'bg-slate-800 text-white shadow-xs font-semibold'
                          : 'bg-app-bg text-t-secondary hover:bg-app-border font-medium'
                      }`}
                    >
                      {status === 'In Progress' && (
                        <span className="relative flex h-2 w-2">
                          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
                          <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-500"></span>
                        </span>
                      )}
                      {status === 'Complete' && <span className="h-2 w-2 rounded-full bg-emerald-500"></span>}
                      {status === 'Not Started' && <span className="h-2 w-2 rounded-full bg-slate-400"></span>}
                      <span>{status}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Summary Strip of Filtered View */}
          <div className="px-4 py-2 bg-accent-soft border border-accent/20 rounded-2xl flex flex-wrap items-center justify-between text-xs text-t-primary font-medium">
            <span>Showing {filteredItems.length} records ({settlementView.toUpperCase()}) for {activeClientTab}</span>
            <div className="flex items-center gap-4">
              <span>Total Pieces: <strong>{totalFilteredPieces.toLocaleString('en-IN')} pcs</strong></span>
              <span>Total Value: <strong>₹{totalFilteredAmount.toLocaleString('en-IN')}</strong></span>
            </div>
          </div>

          {/* Work Orders Table (Desktop) */}
          <div className="hidden lg:block bg-app-surface rounded-2xl shadow-sm border border-app-border overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-app-bg border-b border-app-border text-[11px] font-medium text-t-muted uppercase tracking-wider">
                  <tr>
                    {checkboxMode && <th className="py-3.5 px-3 text-center w-12">Settle</th>}
                    <th className="py-3.5 px-4">Client Name</th>
                    <th className="py-3.5 px-3">Date</th>
                    <th className="py-3.5 px-3">Adda No.</th>
                    <th className="py-3.5 px-3 text-right">Pieces</th>
                    <th className="py-3.5 px-3 text-right">Cost (Price)</th>
                    <th className="py-3.5 px-3 text-right">Total Price</th>
                    <th className="py-3.5 px-4 text-center">Status</th>
                    <th className="py-3.5 px-3 text-center">Bill Settle</th>
                    <th className="py-3.5 px-3">Design No.</th>
                    <th className="py-3.5 px-3">Comp. Design No.</th>
                    <th className="py-3.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredItems.length === 0 ? (
                    <tr>
                      <td colSpan="11" className="py-12 text-center text-slate-400">
                        <p className="font-semibold text-slate-600">No work orders found ({activeClientTab} - {settlementView})</p>
                        <p className="text-xs mt-1">Click "Add Work" above to add an order</p>
                      </td>
                    </tr>
                  ) : (
                    filteredItems.map(item => (
                      <tr
                        key={item.id}
                        data-order-id={item.id}
                        style={{ scrollMarginTop: 80 }}
                        className={`transition-colors duration-300 ${
                          highlightId === String(item.id)
                            ? 'bg-accent-soft outline outline-2 outline-accent/40'
                            : item.settled
                              ? 'hover:bg-slate-50/80 bg-slate-50/40 text-slate-500'
                              : item.status === 'In Progress'
                                ? 'hover:bg-slate-50/80 bg-amber-50/30'
                                : 'hover:bg-slate-50/80'
                        }`}
                      >
                        {/* Checkbox cell (settlement mode) */}
                        {checkboxMode && (
                          <td className="py-3.5 px-3 text-center">
                            {!item.settled && canOrderBeSettled(item) && (
                              <div className="flex justify-center">
                                <WorkCheckbox
                                  checked={selectedIds.has(item.id)}
                                  disabled={!!(activeSettleClient && item.clientName !== activeSettleClient)}
                                  onChange={() => toggleSelect(item)}
                                />
                              </div>
                            )}
                          </td>
                        )}
                        {/* Client Name & Design Thumbnail */}
                        <td className="py-3.5 px-4 font-bold text-slate-800">
                          <div className="flex items-center gap-2.5">
                            <DesignThumbnail
                              src={item.imageUrl}
                              alt="Design thumbnail"
                              className="w-10 h-10 rounded-xl border-2 border-accent-soft hover:border-accent shadow-2xs hover:scale-105 transition-all"
                              onClick={item.imageUrl ? () => openPreview(item) : undefined}
                            />
                            <div className="min-w-0">
                              <span className="text-black font-black text-sm tracking-wide">
                                {item.clientName}
                              </span>
                              {item.notes && (
                                <div className="text-[11px] font-normal text-slate-400 truncate max-w-xs mt-0.5">
                                  {item.notes}
                                </div>
                              )}
                            </div>
                          </div>
                        </td>

                        {/* Date */}
                        <td className="py-3.5 px-3 text-xs text-slate-600 whitespace-nowrap">
                          {item.date}
                        </td>

                        {/* Adda Number */}
                        <td className="py-3.5 px-3 text-xs text-slate-700 whitespace-nowrap font-medium">
                          {item.addaNumber ? (
                            <span className="bg-amber-50 text-amber-800 border border-amber-200/80 px-2 py-0.5 rounded-md font-bold text-[11px]">
                              {item.addaNumber}
                            </span>
                          ) : (
                            <span className="text-slate-300">-</span>
                          )}
                        </td>

                        {/* Number of Pieces + Progress */}
                        <td className="py-3.5 px-3 text-right font-semibold text-slate-700">
                          <div>{item.pieces?.toLocaleString('en-IN')} pcs</div>
                          {(() => {
                            const prog = getProgress(item);
                            if (!prog) return null;
                            return (
                              <div className="mt-1">
                                <div className="flex items-center justify-end gap-1 text-[10px] font-medium text-violet-600 mb-0.5">
                                  <TrendingUp className="w-2.5 h-2.5" />
                                  <span>{prog.pct}%</span>
                                </div>
                                <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden w-16 ml-auto">
                                  <div
                                    className={`h-full rounded-full ${prog.pct === 100 ? 'bg-emerald-500' : 'bg-violet-500'}`}
                                    style={{ width: `${prog.pct}%` }}
                                  />
                                </div>
                              </div>
                            );
                          })()}
                        </td>

                        {/* Cost / Price */}
                        <td className="py-3.5 px-3 text-right text-slate-600">
                          ₹{item.price?.toLocaleString('en-IN')}
                        </td>

                        {/* Total Price (Auto-Calculated) */}
                        <td className="py-3.5 px-3 text-right font-bold text-accent">
                          ₹{(item.totalPrice || (item.pieces * item.price) || 0).toLocaleString('en-IN')}
                        </td>

                        {/* Status with Blinking Dot for In Progress */}
                        <td className="py-3.5 px-4 text-center whitespace-nowrap">
                          <div className="inline-block relative">
                            <button
                              type="button"
                              onClick={() => {
                                const curIdx = STATUS_OPTIONS.indexOf(item.status);
                                const nextStatus = STATUS_OPTIONS[(curIdx + 1) % STATUS_OPTIONS.length];
                                onQuickStatusChange(item.id, nextStatus);
                              }}
                              title="Click to cycle status"
                              className="cursor-pointer hover:opacity-85 transition-opacity"
                            >
                              <StatusBadge status={item.status} />
                            </button>
                          </div>
                        </td>

                        {/* Bill Settlement Badge */}
                        <td className="py-3.5 px-3 text-center whitespace-nowrap">
                          {!canOrderBeSettled(item) ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-slate-100 text-slate-600 border border-slate-300" title="Price not decided yet. Cannot be settled.">
                              <Clock className="w-3 h-3 text-amber-500" />
                              <span>Not Decided</span>
                            </span>
                          ) : item.settled ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
                              <CheckCircle2 className="w-3 h-3" />
                              <span>Settled</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
                              <Clock className="w-3 h-3" />
                              <span>Unsettled</span>
                            </span>
                          )}
                        </td>

                        {/* Design Number */}
                        <td className="py-3.5 px-3 text-xs text-slate-600 font-mono">
                          {item.designNumber ? (
                            <span className="bg-slate-100 px-2 py-0.5 rounded text-slate-700 font-semibold">
                              {item.designNumber}
                            </span>
                          ) : (
                            <span className="text-slate-300">-</span>
                          )}
                        </td>

                        {/* Comp. Design Number */}
                        <td className="py-3.5 px-3 text-xs text-slate-600 font-mono">
                          {item.compDesignNumber ? (
                            <span className="bg-purple-50 text-purple-700 px-2 py-0.5 rounded font-semibold border border-purple-100">
                              {item.compDesignNumber}
                            </span>
                          ) : (
                            <span className="text-slate-300">-</span>
                          )}
                        </td>

                        {/* Actions: Edit, Repeat & Delete */}
                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          <div className="flex items-center justify-end gap-1.5">
                            {onUpdateProgress && (
                              <button
                                onClick={() => onUpdateProgress(item)}
                                title="Update Progress"
                                className="p-1.5 rounded-lg text-slate-400 hover:text-violet-600 hover:bg-violet-50 transition-colors"
                              >
                                <TrendingUp className="w-4 h-4" />
                              </button>
                            )}
                            {onRepeatWork && (
                              <button
                                onClick={() => onRepeatWork(item)}
                                title="Repeat Order"
                                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
                              >
                                <Copy className="w-4 h-4" />
                              </button>
                            )}
                            <button
                              type="button"
                              title="Share to WhatsApp"
                              onClick={(e) => { e.stopPropagation(); setShareItem(item); }}
                              className="p-1.5 rounded-lg text-emerald-600 hover:bg-emerald-50 transition-colors"
                            >
                              <svg viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4" aria-hidden="true">
                                <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z" />
                              </svg>
                            </button>
                            <button
                              onClick={() => onEditWork(item)}
                              title="Edit / Update Work"
                              className="p-1.5 rounded-lg text-slate-500 hover:text-accent hover:bg-accent-soft transition-colors"
                            >
                              <Edit2 className="w-4 h-4" />
                            </button>
                            {deleteMode && (
                              <button
                                onClick={() => {
                                  if (window.confirm(`Are you sure you want to delete the work order for "${item.clientName}"?`)) {
                                    onDeleteWork(item.id);
                                  }
                                }}
                                title="Delete"
                                className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile Card View (Optimized for iPhone / touch screens) */}
          <div className={`lg:hidden ${layout === 'compact' ? 'space-y-1' : layout === 'modern' ? 'space-y-4' : 'space-y-3'}`}>
            {filteredItems.length === 0 ? (
              <div className="bg-white rounded-2xl p-8 text-center text-slate-400 border border-slate-200">
                <p className="font-semibold text-slate-700">No work orders found ({activeClientTab} - {settlementView})</p>
                <p className="text-xs mt-1">Click "Add Work" above to add an order</p>
              </div>
            ) : (
              filteredItems.map((item, cardIdx) => {
                const isHighlighted = highlightId === String(item.id);
                const isEvenCard = cardIdx % 2 !== 0;
                const isNormal = !isHighlighted && !item.settled && item.status !== 'In Progress';
                const altStyle = isNormal && isEvenCard
                  ? { backgroundColor: 'var(--work-card-alt-bg)', borderColor: 'var(--work-card-alt-border)' }
                  : undefined;

                const isGlass = layout === 'glass';
                const isCompact = layout === 'compact';
                const isExecutive = layout === 'executive';

                const cardPadding = isCompact ? 'p-2.5' : layout === 'modern' ? 'p-5' : 'p-4';
                const cardGlass = isGlass && !isHighlighted && !item.settled && item.status !== 'In Progress' ? 'ze-glass' : '';
                const execBorderLeft = isExecutive ? '3px solid var(--accent)' : undefined;

                return (
                <div
                  key={item.id}
                  data-order-id={item.id}
                  style={{
                    scrollMarginTop: 80,
                    borderRadius: 'var(--card-radius)',
                    boxShadow: isHighlighted ? undefined : 'var(--card-shadow)',
                    borderLeft: execBorderLeft,
                    ...altStyle
                  }}
                  className={`border transition-all duration-300 ${cardPadding} ze-layout-transition ${cardGlass} ${
                    isHighlighted
                      ? 'bg-app-surface border-accent ring-2 ring-accent/30 shadow-md shadow-accent/10'
                      : item.settled
                        ? 'bg-app-surface/60 border-app-border opacity-85'
                        : item.status === 'In Progress'
                          ? 'border-amber-300/80 bg-amber-50/20'
                          : 'bg-app-surface border-app-border'
                  }`}
                >
                  {/* Header: Client, Photo Thumbnail & Badges */}
                  <div className={`flex items-start justify-between gap-2 ${isCompact ? 'mb-1' : 'mb-2'}`}>
                    <div className="flex items-center gap-2.5 min-w-0">
                      <DesignThumbnail
                        src={item.imageUrl}
                        alt="Design"
                        className={`${layout === 'compact' ? 'w-9 h-9' : layout === 'modern' ? 'w-14 h-14' : 'w-12 h-12'} rounded-xl border-2 border-accent-soft shadow-2xs active:scale-95 transition-transform`}
                        onClick={item.imageUrl
                          ? () => openPreview(item)
                          : onOpenDesignEdit
                            ? () => onOpenDesignEdit(item)
                            : undefined}
                      />
                      <div className="min-w-0">
                        <div>
                          <span className="text-black font-black text-sm tracking-wide block truncate">
                            {item.clientName}
                          </span>
                        </div>
                        <div className="text-xs text-slate-400 flex items-center gap-1.5 mt-0.5 flex-wrap">
                          <span className="flex items-center gap-1">
                            <Calendar className="w-3 h-3" />
                            <span>{item.date}</span>
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Right side: Status / Complete at top, and Settled / Unsettled / Not Decided right below it */}
                    <div className="flex flex-col items-end gap-1.5 flex-shrink-0">
                      <div 
                        onClick={() => {
                          const curIdx = STATUS_OPTIONS.indexOf(item.status);
                          const nextStatus = STATUS_OPTIONS[(curIdx + 1) % STATUS_OPTIONS.length];
                          onQuickStatusChange(item.id, nextStatus);
                        }}
                        title="Tap to change status"
                        className="cursor-pointer"
                      >
                        <StatusBadge status={item.status} size="sm" />
                      </div>

                      {!canOrderBeSettled(item) ? (
                        <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-600 border border-slate-300 flex items-center gap-1" title="Price not decided yet. Cannot be settled.">
                          <Clock className="w-3 h-3 text-amber-500" />
                          <span>Not Decided</span>
                        </span>
                      ) : item.settled ? (
                        <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200 flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3" />
                          <span>Settled</span>
                        </span>
                      ) : (
                        <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200 flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          <span>Unsettled</span>
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Stats Grid */}
                  <div className={`grid grid-cols-3 gap-2 ${layout === 'compact' ? 'py-1.5 my-1' : 'py-2.5 my-2'} border-y border-slate-100 text-xs`}>
                    <div>
                      <span className="text-t-muted block text-[10px] uppercase font-medium">Pieces</span>
                      <span className="font-semibold text-t-secondary">{item.pieces} pcs</span>
                    </div>
                    <div>
                      <span className="text-t-muted block text-[10px] uppercase font-medium">Rate</span>
                      <span className="font-medium text-t-secondary">₹{item.price}</span>
                    </div>
                    <div className="text-right">
                      <span className="text-accent block text-[10px] uppercase font-semibold">Total Price</span>
                      <span className="font-bold text-accent text-sm">
                        ₹{(item.totalPrice || (item.pieces * item.price) || 0).toLocaleString('en-IN')}
                      </span>
                    </div>
                  </div>

                  {/* Design Numbers, Adda Number & Notes */}
                  {(item.addaNumber || item.designNumber || item.compDesignNumber || item.notes) && (
                    <div className="text-xs space-y-1 mb-3">
                      <div className="flex items-center gap-2 flex-wrap">
                        {item.addaNumber && (
                          <span className="bg-amber-50 text-amber-800 border border-amber-200 font-bold text-[11px] px-2 py-0.5 rounded">
                            Adda No: {item.addaNumber}
                          </span>
                        )}
                        {item.designNumber && (
                          <span className="bg-slate-100 text-slate-700 font-mono text-[11px] px-2 py-0.5 rounded font-semibold">
                            Design: {item.designNumber}
                          </span>
                        )}
                        {item.compDesignNumber && (
                          <span className="bg-purple-50 text-purple-700 border border-purple-100 font-mono text-[11px] px-2 py-0.5 rounded font-semibold">
                            Comp: {item.compDesignNumber}
                          </span>
                        )}
                      </div>
                      {item.notes && (
                        <p className="text-slate-500 text-[11px] italic">
                          "{item.notes}"
                        </p>
                      )}
                    </div>
                  )}

                  {/* Mobile Actions: Checkbox (settlement mode) + Edit + Delete */}
                  <div className={`flex items-center gap-2 ${layout === 'compact' ? 'pt-0.5' : 'pt-1'} border-t border-slate-100`}>
                    {/* Checkbox at bottom-left for settlement mode */}
                    {checkboxMode && !item.settled && canOrderBeSettled(item) && (
                      <WorkCheckbox
                        checked={selectedIds.has(item.id)}
                        disabled={!!(activeSettleClient && item.clientName !== activeSettleClient)}
                        onChange={() => toggleSelect(item)}
                      />
                    )}
                    <div className="flex items-center justify-end gap-2 ml-auto flex-wrap">
                      {onRepeatWork && (
                        <button
                          onClick={() => onRepeatWork(item)}
                          title="Repeat this order"
                          className="px-2.5 py-1.5 rounded-lg text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 flex items-center gap-1 transition-colors"
                        >
                          <Copy className="w-3.5 h-3.5" />
                          <span>Repeat</span>
                        </button>
                      )}
                      <button
                        type="button"
                        title="Share to WhatsApp"
                        onClick={(e) => { e.stopPropagation(); setShareItem(item); }}
                        className={`p-1.5 rounded-lg text-emerald-600 transition-colors ${layout === 'glass' ? 'hover:bg-white/10' : 'hover:bg-emerald-50'}`}
                      >
                        <svg viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4" aria-hidden="true">
                          <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z" />
                        </svg>
                      </button>
                      <button
                        onClick={() => onEditWork(item)}
                        className="px-3 py-1.5 rounded-lg text-xs font-semibold text-accent bg-accent-soft hover:bg-accent/10 flex items-center gap-1 transition-colors"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                        <span>Edit</span>
                      </button>
                      {deleteMode && (
                        <button
                          onClick={() => {
                            if (window.confirm(`Delete order for ${item.clientName}?`)) {
                              onDeleteWork(item.id);
                            }
                          }}
                          className="px-3 py-1.5 rounded-lg text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 flex items-center gap-1 transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Delete</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ); })
            )}
          </div>
        </>
      )}

      {/* SubTab 2: Payments History Section */}
      {activeSubTab === 'payments' && (
        <div className="bg-app-surface rounded-2xl p-4 sm:p-5 shadow-sm border border-app-border space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-t-primary flex items-center gap-2">
                <span>{activeClientTab === 'All' ? 'All Client Payments' : `${activeClientTab} Payments`}</span>
                <span className="text-xs px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-medium border border-emerald-200">
                  {clientPayments.length} entries · ₹{totalReceivedAmount.toLocaleString('en-IN')}
                </span>
              </h2>
              <p className="text-xs text-t-muted font-normal">
                Payments received from {activeClientTab}
              </p>
            </div>

            <button
              onClick={() => onOpenPaymentModal(activeClientTab)}
              className="px-4 py-2 rounded-xl text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white shadow-sm transition-all flex items-center justify-center gap-1.5"
            >
              <Plus className="w-4 h-4 shrink-0" />
              <span>+ Record Payment</span>
            </button>
          </div>

          {/* Payments Table / List */}
          {clientPayments.length === 0 ? (
            <div className="py-12 text-center text-slate-400 bg-slate-50/50 rounded-2xl border border-slate-200/60">
              <Receipt className="w-8 h-8 mx-auto text-slate-300 mb-2" />
              <p className="font-semibold text-slate-600">No payment records found for {activeClientTab}</p>
              <p className="text-xs mt-1">Click "+ Record Payment" to log money received</p>
            </div>
          ) : (
            <>
              {/* Desktop Table View */}
              <div className="hidden sm:block overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-app-bg border-b border-app-border text-[11px] font-medium text-t-muted uppercase tracking-wider">
                    <tr>
                      <th className="py-3 px-4">Client</th>
                      <th className="py-3 px-3">Date</th>
                      <th className="py-3 px-3 text-right">Amount Received</th>
                      <th className="py-3 px-3">Payment Method</th>
                      <th className="py-3 px-4">Notes / Reference</th>
                      <th className="py-3 px-4 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-app-border">
                    {clientPayments.map(pay => (
                      <tr key={pay.id} className="hover:bg-app-bg/50 transition-colors">
                        <td className="py-3 px-4 font-semibold text-t-primary">
                          <span className="text-sm font-semibold text-t-primary">
                            {pay.clientName}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-xs text-t-secondary whitespace-nowrap font-normal">
                          {pay.date}
                        </td>
                        <td className="py-3 px-3 text-right font-bold text-emerald-700 text-base">
                          ₹{(Number(pay.amount) || 0).toLocaleString('en-IN')}
                        </td>
                        <td className="py-3 px-3 text-xs text-t-secondary">
                          <span className="bg-app-bg px-2.5 py-1 rounded-md font-medium text-t-secondary border border-app-border">
                            {pay.paymentMode || 'Cash'}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-xs text-t-muted">
                          {pay.notes || '-'}
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <button type="button" title="Edit Payment" className="p-1.5 rounded-lg text-accent hover:bg-accent-soft" onClick={() => onEditPayment(pay)}><Edit2 className="w-4 h-4" /></button>
                          {deleteMode && (
                            <button
                              onClick={() => {
                                if (window.confirm(`Delete payment of ₹${pay.amount} from ${pay.clientName}?`)) {
                                  onDeletePayment(pay.id);
                                }
                              }}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                              title="Delete Payment"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Mobile View: Clean cards, Client name without bg, Payment mode in next row */}
              <div className="sm:hidden space-y-2.5">
                {clientPayments.map(pay => (
                  <div key={pay.id} className="p-3.5 bg-slate-50/70 rounded-2xl border border-slate-200/80 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      {/* Client Name - Clean text, NO background color */}
                      <div className="text-sm font-black text-slate-900 tracking-tight">
                        {pay.clientName}
                      </div>

                      {/* Next Row: Payment Mode + Date (never distorted) */}
                      <div className="flex flex-wrap items-center gap-1.5 mt-1">
                        <span className="text-[11px] font-bold text-slate-700 bg-white px-2 py-0.5 rounded-md border border-slate-200 shadow-2xs">
                          {pay.paymentMode || 'Cash'}
                        </span>
                        <span className="text-[11px] text-slate-500 font-medium">
                          {pay.date}
                        </span>
                      </div>

                      {pay.notes && (
                        <p className="text-[11px] text-slate-500 mt-1 truncate">
                          {pay.notes}
                        </p>
                      )}
                    </div>

                    {/* Right side: Amount and actions */}
                    <div className="text-right shrink-0">
                      <div className="text-base font-black text-emerald-700">
                        ₹{(Number(pay.amount) || 0).toLocaleString('en-IN')}
                      </div>
                      <div className="flex items-center justify-end gap-1 mt-1">
                        <button type="button" title="Edit Payment" className="p-1 rounded-lg text-indigo-600 hover:bg-indigo-50" onClick={() => onEditPayment(pay)}>
                          <Edit2 className="w-4 h-4" />
                        </button>
                        {deleteMode && (
                          <button
                            onClick={() => {
                              if (window.confirm(`Delete payment of ₹${pay.amount} from ${pay.clientName}?`)) {
                                onDeletePayment(pay.id);
                              }
                            }}
                            className="p-1 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                            title="Delete Payment"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      )}

      {/* ─── Floating Settlement Summary Box (draggable, max 40vh, internal scroll) ── */}
      {checkboxMode && selectedIds.size > 0 && (
        <div
          className="fixed left-3 right-3 z-[100] sm:left-auto sm:right-4 sm:w-80"
          style={{ top: panelY }}
        >
          {/* The white card — max-height 40vh, flex column so header/footer are fixed */}
          <div
            className="bg-app-surface rounded-2xl shadow-2xl border border-accent/30 flex flex-col animate-in fade-in slide-in-from-top-2 duration-200"
            style={{ maxHeight: '40vh', overflow: 'hidden' }}
          >
            {/* ── Drag zone: pill handle + client header ── */}
            <div
              onPointerDown={handleDragStart}
              onPointerMove={handleDragMove}
              onPointerUp={handleDragEnd}
              onPointerCancel={handleDragEnd}
              style={{ touchAction: 'none', cursor: 'grab' }}
              className="shrink-0 select-none"
            >
              {/* Drag pill */}
              <div className="flex justify-center pt-2 pb-1 bg-accent rounded-t-2xl">
                <div className="w-8 h-1 bg-white/30 rounded-full" />
              </div>

              {/* Client header */}
              <div className="px-4 py-2.5 bg-accent text-white flex items-center gap-3">
                <div className="w-8 h-8 rounded-full overflow-hidden bg-white/20 border-2 border-white/30 shrink-0 flex items-center justify-center text-xs font-bold">
                  {activeSettleClient && clientPhotos[activeSettleClient]
                    ? <img src={clientPhotos[activeSettleClient]} alt="" className="w-full h-full object-cover" />
                    : <span>{activeSettleClient?.charAt(0) ?? '?'}</span>}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-[12px] font-semibold leading-none truncate">{activeSettleClient}</p>
                  <p className="text-[10px] text-white/70 mt-0.5">{selectedIds.size} work{selectedIds.size !== 1 ? 's' : ''} selected</p>
                </div>
                {/* Close button stops pointer propagation so it doesn't start drag */}
                <button
                  onClick={() => onExitCheckboxMode?.()}
                  onPointerDown={e => e.stopPropagation()}
                  className="p-1.5 rounded-lg bg-white/20 hover:bg-white/35 transition-colors"
                  title="Exit settlement mode"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* ── Scrollable selected-works list (only this section scrolls) ── */}
            <div
              ref={listRef}
              className="flex-1 overflow-y-auto divide-y divide-slate-100 min-h-0"
              style={{ WebkitOverflowScrolling: 'touch' }}
            >
              {selectedItems.map((item, idx) => (
                <div key={item.id} className="px-4 py-2.5 flex items-center gap-2.5">
                  <span className="text-[10px] font-semibold text-accent w-5 shrink-0 text-center">#{idx + 1}</span>
                  {item.imageUrl && (
                    <img src={getThumbUrl(item.imageUrl)} alt="" className="w-9 h-9 rounded-lg object-cover shrink-0 border border-slate-200" loading="lazy" />
                  )}
                  <div className="flex-1 min-w-0 text-xs">
                    <p className="text-slate-500 text-[10px]">{item.pieces} pcs × ₹{item.price}</p>
                    <p className="font-bold text-accent text-sm leading-none">₹{billedAmount(item).toLocaleString('en-IN')}</p>
                  </div>
                  <button
                    onClick={() => toggleSelect(item)}
                    onPointerDown={e => e.stopPropagation()}
                    className="p-1 rounded-lg text-slate-300 hover:text-rose-500 hover:bg-rose-50 transition-colors shrink-0"
                    title="Remove from selection"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>

            {/* ── Fixed footer: total + settle button ── */}
            <div className="px-4 py-3 bg-slate-50 border-t border-slate-100 shrink-0">
              <div className="flex items-center justify-between mb-2.5">
                <span className="text-[11px] text-slate-500 font-semibold">{selectedIds.size} works selected</span>
                <span className="text-base font-bold text-accent">₹{bulkTotal.toLocaleString('en-IN')}</span>
              </div>
              <button
                onClick={() => setShowBulkConfirm(true)}
                onPointerDown={e => e.stopPropagation()}
                className="w-full py-2.5 rounded-xl text-xs font-semibold text-white bg-accent hover:bg-accent-dark active:scale-95 transition-all shadow-sm"
              >
                Settle Selected Works
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ─── Bulk Settle Confirmation Modal ──────────────────────────────── */}
      {showBulkConfirm && (
        <div
          className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm"
          onClick={() => setShowBulkConfirm(false)}
        >
          <div
            className="bg-white rounded-3xl p-6 max-w-xs w-full shadow-2xl border border-slate-100 animate-bounce-in"
            onClick={e => e.stopPropagation()}
          >
            {/* Client identity */}
            <div className="flex items-center gap-3 mb-5">
              <div className="w-12 h-12 rounded-full overflow-hidden shrink-0 border-2 border-accent-soft">
                {activeSettleClient && clientPhotos[activeSettleClient]
                  ? <img src={clientPhotos[activeSettleClient]} alt="" className="w-full h-full object-cover" />
                  : <div className="w-full h-full bg-accent-soft flex items-center justify-center text-accent font-bold text-lg">
                      {activeSettleClient?.charAt(0) ?? '?'}
                    </div>}
              </div>
              <div>
                <h3 className="font-black text-slate-800 text-base">Confirm Settlement</h3>
                <p className="text-xs text-slate-500 mt-0.5">{activeSettleClient}</p>
              </div>
            </div>

            {/* Summary */}
            <div className="bg-accent-soft rounded-2xl p-4 mb-5 space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-t-secondary">Selected Works</span>
                <span className="font-semibold text-t-primary">{selectedItems.length}</span>
              </div>
              <div className="flex items-center justify-between border-t border-accent/20 pt-2.5">
                <span className="text-sm font-semibold text-t-secondary">Total Amount</span>
                <span className="font-bold text-accent text-lg">₹{bulkTotal.toLocaleString('en-IN')}</span>
              </div>
            </div>

            <div className="flex gap-2">
              <button
                onClick={() => setShowBulkConfirm(false)}
                className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-100 transition-colors border border-slate-200"
              >
                Cancel
              </button>
              <button
                onClick={async () => {
                  const items = [...selectedItems];
                  setShowBulkConfirm(false);
                  setSelectedIds(new Set());
                  onExitCheckboxMode?.();
                  await onBulkSettle?.(items);
                }}
                className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-white bg-accent hover:bg-accent-dark active:scale-95 transition-all"
              >
                Confirm Settlement
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Full-Screen Design Photo Lightbox (Slider + Pinch-to-Zoom) */}
      {previewImage && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-950/90 backdrop-blur-md animate-in fade-in duration-200"
          onClick={() => { setPreviewImage(null); setImgPan({ s: 1, tx: 0, ty: 0 }); setSlideIdx(0); }}
        >
          <div
            className="bg-slate-900 text-white rounded-3xl overflow-hidden shadow-2xl max-w-2xl w-full border border-slate-700/80 flex flex-col max-h-[90vh] animate-in zoom-in-95 duration-150"
            onClick={e => e.stopPropagation()}
          >
            {/* Lightbox Header */}
            <div className="px-5 py-3.5 bg-slate-800/90 border-b border-slate-700 flex items-center justify-between">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="p-2 bg-accent/30 text-white/60 rounded-xl">
                  <Camera className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <h4 className="text-sm font-bold truncate text-white">
                    {previewImage.clientName} — Design Photo
                  </h4>
                  <p className="text-[11px] text-slate-400 flex items-center gap-2 flex-wrap">
                    <span>Date: {previewImage.date}</span>
                    {previewImage.addaNumber && <span>• Adda #{previewImage.addaNumber}</span>}
                    {previewImage.designNumber && <span>• Design #{previewImage.designNumber}</span>}
                    {previewImage.compDesignNumber && <span>• Comp: {previewImage.compDesignNumber}</span>}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                {/* Slide counter badge */}
                {previewImgs.length > 1 && (
                  <span className="text-xs text-slate-300 bg-slate-700 px-2.5 py-1 rounded-full font-bold mr-1">
                    {slideIdx + 1}/{previewImgs.length}
                  </span>
                )}
                <a
                  href={previewImgs[slideIdx] || '#'}
                  download={`design-${previewImage.clientName}-${previewImage.designNumber || (slideIdx + 1)}.jpg`}
                  className="p-2 rounded-xl text-slate-300 hover:text-white hover:bg-slate-700 transition-colors"
                  title="Download current image"
                >
                  <Download className="w-4 h-4" />
                </a>
                <button
                  type="button"
                  onClick={() => { setPreviewImage(null); setImgPan({ s: 1, tx: 0, ty: 0 }); setSlideIdx(0); }}
                  className="p-2 rounded-xl text-slate-300 hover:text-white hover:bg-slate-700 transition-colors"
                  title="Close preview"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Image Slider Viewport — focal-point pinch-zoom + drag-to-pan + swipe-to-slide */}
            <div
              ref={viewportRef}
              className="relative flex-1 flex items-center justify-center bg-slate-950/70 min-h-[280px] max-h-[65vh] overflow-hidden select-none"
              onTouchStart={(e) => {
                if (e.touches.length === 2) {
                  const rect = viewportRef.current?.getBoundingClientRect();
                  const midX = rect ? (e.touches[0].clientX + e.touches[1].clientX) / 2 - rect.left : 0;
                  const midY = rect ? (e.touches[0].clientY + e.touches[1].clientY) / 2 - rect.top : 0;
                  lbTouchRef.current = {
                    mode: 'pinch',
                    dist: Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY),
                    baseS: imgPan.s, baseTx: imgPan.tx, baseTy: imgPan.ty,
                    midX, midY,
                    containerW: rect?.width ?? 320,
                    containerH: rect?.height ?? 400
                  };
                } else if (e.touches.length === 1) {
                  lbTouchRef.current = {
                    mode: imgPan.s > 1.05 ? 'pan' : 'swipe',
                    startX: e.touches[0].clientX,
                    startY: e.touches[0].clientY,
                    baseTx: imgPan.tx,
                    baseTy: imgPan.ty
                  };
                }
              }}
              onTouchMove={(e) => {
                const t = lbTouchRef.current;
                if (!t) return;
                if (t.mode === 'pinch' && e.touches.length === 2) {
                  const newDist = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
                  const s = Math.min(5, Math.max(1, t.baseS * (newDist / t.dist)));
                  const ratio = s / t.baseS;
                  const hw = t.containerW / 2;
                  const hh = t.containerH / 2;
                  setImgPan({
                    s,
                    tx: (t.midX - hw) * (1 - ratio) + t.baseTx * ratio,
                    ty: (t.midY - hh) * (1 - ratio) + t.baseTy * ratio
                  });
                } else if (t.mode === 'pan' && e.touches.length === 1) {
                  setImgPan(prev => ({
                    ...prev,
                    tx: t.baseTx + (e.touches[0].clientX - t.startX),
                    ty: t.baseTy + (e.touches[0].clientY - t.startY)
                  }));
                }
              }}
              onTouchEnd={(e) => {
                const t = lbTouchRef.current;
                if (t?.mode === 'swipe' && imgPan.s <= 1.05) {
                  const endX = e.changedTouches[0]?.clientX ?? t.startX;
                  const dx = endX - t.startX;
                  if (dx < -60 && slideIdx < previewImgs.length - 1) {
                    setSlideIdx(i => i + 1);
                    setImgPan({ s: 1, tx: 0, ty: 0 });
                  } else if (dx > 60 && slideIdx > 0) {
                    setSlideIdx(i => i - 1);
                    setImgPan({ s: 1, tx: 0, ty: 0 });
                  }
                }
                if (imgPan.s < 1.05) setImgPan({ s: 1, tx: 0, ty: 0 });
                lbTouchRef.current = null;
              }}
            >
              {/* Image with focal-point zoom + pan transform */}
              <img
                src={previewImgs[slideIdx] || ''}
                alt={`${previewImage.clientName} design ${slideIdx + 1}`}
                className="max-h-[60vh] max-w-full object-contain rounded-2xl shadow-2xl border border-slate-800 touch-none"
                style={{
                  transform: `translate(${imgPan.tx}px, ${imgPan.ty}px) scale(${imgPan.s})`,
                  transformOrigin: 'center center',
                  transition: lbTouchRef.current ? 'none' : 'transform 0.15s ease-out'
                }}
                draggable={false}
              />

              {/* Prev arrow */}
              {previewImgs.length > 1 && (
                <button
                  type="button"
                  onClick={() => { setSlideIdx(i => Math.max(0, i - 1)); setImgPan({ s: 1, tx: 0, ty: 0 }); }}
                  disabled={slideIdx === 0}
                  className="absolute left-2 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-black/50 hover:bg-black/75 flex items-center justify-center text-white disabled:opacity-20 transition-all"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
              )}

              {/* Next arrow */}
              {previewImgs.length > 1 && (
                <button
                  type="button"
                  onClick={() => { setSlideIdx(i => Math.min(previewImgs.length - 1, i + 1)); setImgPan({ s: 1, tx: 0, ty: 0 }); }}
                  disabled={slideIdx === previewImgs.length - 1}
                  className="absolute right-2 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-black/50 hover:bg-black/75 flex items-center justify-center text-white disabled:opacity-20 transition-all"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              )}

              {/* Dot indicators */}
              {previewImgs.length > 1 && (
                <div className="absolute bottom-2 left-0 right-0 flex items-center justify-center gap-1.5 pb-1">
                  {previewImgs.map((_, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => { setSlideIdx(i); setImgPan({ s: 1, tx: 0, ty: 0 }); }}
                      className={`rounded-full transition-all ${i === slideIdx ? 'w-5 h-1.5 bg-white' : 'w-1.5 h-1.5 bg-white/35 hover:bg-white/60'}`}
                    />
                  ))}
                </div>
              )}

              {/* Zoom level badge */}
              {imgPan.s > 1.1 && (
                <div className="absolute top-2 right-2 bg-black/60 text-white text-[10px] px-2 py-0.5 rounded-full font-bold pointer-events-none">
                  ×{imgPan.s.toFixed(1)}
                </div>
              )}

              {/* Hint (only when multiple photos and not zoomed) */}
              {previewImgs.length > 1 && imgPan.s <= 1.05 && (
                <div className="absolute bottom-6 left-0 right-0 text-center pointer-events-none">
                  <span className="text-[10px] text-white/25">Pinch to zoom · Swipe to browse</span>
                </div>
              )}
            </div>

            {/* Lightbox Footer Details */}
            <div className="px-5 py-3 bg-slate-800/90 border-t border-slate-700 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-3 flex-wrap">
                <span className="text-slate-300">
                  <strong className="text-white">{previewImage.pieces}</strong> pcs
                </span>
                <span className="text-slate-500">•</span>
                <span className="text-slate-300">
                  ₹<strong className="text-white">{previewImage.price}</strong> / pc
                </span>
              </div>

              {previewImage.notes && (
                <p className="text-[11px] text-slate-300 italic w-full border-t border-slate-700/60 pt-2 mt-1">
                  "{previewImage.notes}"
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Client Profile Photo Popup */}
      {previewClientPhoto && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md animate-in fade-in duration-200"
          onClick={() => setPreviewClientPhoto(null)}
        >
          <div className="relative max-w-sm w-full animate-in zoom-in-95 duration-150" onClick={e => e.stopPropagation()}>
            <button
              type="button"
              onClick={() => setPreviewClientPhoto(null)}
              className="absolute -top-3 -right-3 p-2 rounded-full bg-white text-slate-700 shadow-lg hover:bg-slate-100 transition-colors"
              title="Close"
            >
              <X className="w-4 h-4" />
            </button>
            <img
              src={previewClientPhoto}
              alt="Client profile"
              className="w-full max-h-[75vh] object-contain rounded-3xl shadow-2xl border-4 border-white"
            />
          </div>
        </div>
      )}

      <WorkOrderShareModal item={shareItem} onClose={() => setShareItem(null)} />
    </div>
  );
}
