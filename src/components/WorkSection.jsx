import React, { useState, useMemo, useEffect, useRef, useCallback } from 'react';
import DesignThumbnail from './DesignThumbnail';
import WorkOrderShareModal from './WorkOrderShareModal';
import SettlementReviewSheet from './SettlementReviewSheet';
import { getThumbUrl } from '../utils/supabaseStorage';
import { useDeleteMode } from '../contexts/DeleteModeContext';
import {
  Search, Plus, Edit2, Trash2, Filter, Layers,
  Calendar, FileText, ChevronDown, ChevronUp, Download, UserCheck,
  IndianRupee, CheckCircle2, Clock, RotateCcw, ArrowRight,
  Receipt, Wallet, User, Eye, Camera, X, ChevronLeft, ChevronRight, CheckSquare,
  TrendingUp, Copy, BookOpen, AlertCircle, Package, CalendarDays, Calculator
} from 'lucide-react';

// Flat icon-tile classes shared by the work-order action buttons
const TILE = 'w-9 h-9 rounded-xl flex items-center justify-center transition-all active:scale-90 shrink-0 cursor-pointer';
const TILE_LG = 'w-10 h-10 rounded-xl flex items-center justify-center transition-all active:scale-90 shrink-0 cursor-pointer';

function WhatsAppGlyph({ className = 'w-4 h-4' }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z" />
    </svg>
  );
}

// Custom checkbox used in settlement selection mode (its border IS the control, so it opts out of the flat border reset)
function WorkCheckbox({ checked, disabled, onChange }) {
  return (
    <button
      type="button"
      onClick={disabled ? undefined : onChange}
      aria-pressed={checked}
      className={`w-10 h-10 -m-2 flex items-center justify-center shrink-0 touch-manipulation ${disabled ? 'cursor-not-allowed' : 'cursor-pointer active:scale-90'} transition-transform`}
    >
      <span
        data-keep-border
        className={`w-6 h-6 rounded-md border-2 flex items-center justify-center transition-all duration-150
          ${disabled
            ? 'border-slate-300 bg-field opacity-40'
            : checked
              ? 'border-accent bg-accent'
              : 'border-accent-light bg-app-surface'
          }`}
      >
        {checked && (
          <svg viewBox="0 0 12 10" className="w-3.5 h-3.5" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="1,5 4.5,8.5 11,1" />
          </svg>
        )}
      </span>
    </button>
  );
}
import StatusBadge, { STATUS_OPTIONS } from './StatusBadge';
import { exportToCSV } from '../utils/googleSheetHelper';
import { billedAmount, canOrderBeSettled } from '../utils/dataIntegrity';
import { computeAllClientsFinance, computeClientFinance, previewSettlement } from '../utils/clientFinance';
import ClientFinanceSummary from './ClientFinanceSummary';
import { CLIENT_LIST } from '../utils/sampleData';

// Bill-settlement state as a flat pastel chip (shared by the table and the mobile cards)
function SettlementChip({ item }) {
  if (!canOrderBeSettled(item)) {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-t11 font-semibold bg-field text-t-secondary" title="Price not decided yet. Cannot be settled.">
        <Clock className="w-3 h-3 text-pop-dark" />
        <span>Not Decided</span>
      </span>
    );
  }
  if (item.settled) {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-t11 font-semibold bg-emerald-50 text-emerald-700">
        <CheckCircle2 className="w-3 h-3" />
        <span>Settled</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-t11 font-semibold bg-amber-200 text-amber-900">
      <Clock className="w-3 h-3" />
      <span>Unsettled</span>
    </span>
  );
}

// Format 'YYYY-MM' to 'Month YYYY' for due breakdown rows
function formatMonthYM(ym) {
  if (!ym) return ym;
  const [y, m] = ym.split('-');
  const names = ['January','February','March','April','May','June','July','August','September','October','November','December'];
  return `${names[Number(m) - 1] || m} ${y}`;
}

// Derive a readable period label from dateRange
function derivePeriodLabel(dateRange) {
  if (!dateRange || (!dateRange.startDate && !dateRange.endDate)) return 'All Time';
  const { startDate, endDate } = dateRange;
  if (!startDate || !endDate) return 'All Time';
  // Check if it's a full calendar month
  const [sy, sm, sd] = startDate.split('-').map(Number);
  const [ey, em, ed] = endDate.split('-').map(Number);
  const lastDay = new Date(ey, em, 0).getDate();
  const names = ['January','February','March','April','May','June','July','August','September','October','November','December'];
  if (sy === ey && sm === em && sd === 1 && ed === lastDay) {
    return `${names[sm - 1]} ${sy}`;
  }
  // Custom range
  const fmt = s => { const [y,m,d] = s.split('-'); const mn=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']; return `${d} ${mn[Number(m)-1]} ${y}`; };
  return `${fmt(startDate)} – ${fmt(endDate)}`;
}

const inr = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;

function settlementExplanation(pv) {
  const parts = [`${inr(pv.selectedTotal)} ka work settle ho raha hai.`];
  if (pv.availableCredit > 0) parts.push(`${inr(pv.availableCredit)} payment available hai.`);
  if (pv.existingDue > 0) parts.push(`Pehle se ${inr(pv.existingDue)} due hai.`);
  if (pv.newDue > 0) parts.push(`Settlement ke baad ${inr(pv.newDue)} due rahega.`);
  else if (pv.remainingAdvance > 0) parts.push(`Settlement ke baad koi due nahi rahega, ${inr(pv.remainingAdvance)} advance bachega.`);
  else parts.push('Settlement ke baad koi due nahi rahega.');
  return parts.join(' ');
}

export default function WorkSection({
  workData,
  paymentData = [],
  allWorkData,
  allPaymentData = [],
  dateRange,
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
  onOpenCalculation,
  layout = 'studio',
  clientMeta = {},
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

  // Total Billed for active client (across all orders, settled & unsettled) — follows the date filter
  const totalBilledLifetime = useMemo(() => {
    return workData
      .filter(w => activeClientTab === 'All' || w.clientName === activeClientTab)
      .reduce((sum, w) => sum + billedAmount(w), 0);
  }, [workData, activeClientTab]);

  // Outstanding / Net Balance Due (period) = Work − Received
  const netOutstandingBalance = totalBilledLifetime - totalReceivedAmount;

  // All-time financial calculations for the selected client
  const allTimeWork = useMemo(() => {
    const src = allWorkData || workData;
    return src
      .filter(w => activeClientTab === 'All' || w.clientName === activeClientTab)
      .reduce((s, w) => s + billedAmount(w), 0);
  }, [allWorkData, workData, activeClientTab]);

  const allTimeRecv = useMemo(() => {
    const src = allPaymentData.length > 0 ? allPaymentData : paymentData;
    return src
      .filter(w => activeClientTab === 'All' || w.clientName === activeClientTab)
      .reduce((s, p) => s + (Number(p.amount) || 0), 0);
  }, [allPaymentData, paymentData, activeClientTab]);

  const allTimeDue = allTimeWork - allTimeRecv;

  // Month-wise due breakdown (all-time, for specific client only)
  const dueBreakdown = useMemo(() => {
    if (activeClientTab === 'All') return [];
    const src = allWorkData || workData;
    const psrc = allPaymentData.length > 0 ? allPaymentData : paymentData;
    const monthMap = {};
    src
      .filter(w => w.clientName === activeClientTab)
      .forEach(w => {
        const ym = w.date?.slice(0, 7);
        if (!ym) return;
        if (!monthMap[ym]) monthMap[ym] = { work: 0, recv: 0 };
        monthMap[ym].work += billedAmount(w);
      });
    psrc
      .filter(p => p.clientName === activeClientTab)
      .forEach(p => {
        const ym = p.date?.slice(0, 7);
        if (!ym) return;
        if (!monthMap[ym]) monthMap[ym] = { work: 0, recv: 0 };
        monthMap[ym].recv += (Number(p.amount) || 0);
      });
    return Object.entries(monthMap)
      .sort(([a], [b]) => b.localeCompare(a))
      .map(([ym, d]) => ({ ym, label: formatMonthYM(ym), work: d.work, recv: d.recv, net: d.work - d.recv }))
      .filter(r => r.work > 0 || r.recv > 0);
  }, [allWorkData, allPaymentData, workData, paymentData, activeClientTab]);

  // Breakdown expand toggle
  const [showBreakdown, setShowBreakdown] = useState(false);

  // Work already settled in the selected period (same date filter as Work above).
  const settledWorkPeriod = useMemo(() => workData
    .filter(w => activeClientTab === 'All' || w.clientName === activeClientTab)
    .filter(w => w.settled && canOrderBeSettled(w))
    .reduce((sum, w) => sum + billedAmount(w), 0), [workData, activeClientTab]);
  // Info only: payment received minus work settled, same period.
  const settleBalance = totalReceivedAmount - settledWorkPeriod;

  // Period label derived from dateRange prop
  const periodLabel = derivePeriodLabel(dateRange);
  const isAllTime = !dateRange || (!dateRange.startDate && !dateRange.endDate);

  // One shared finance engine (see utils/clientFinance.js). Uses ALL orders/payments so overall
  // Due / Advance never depend on the calendar; the calendar only drives the period figures.
  const financeBundle = useMemo(() => computeAllClientsFinance({
    orders: allWorkData || workData,
    payments: allPaymentData.length > 0 ? allPaymentData : paymentData,
    range: isAllTime ? null : dateRange,
  }), [allWorkData, workData, allPaymentData, paymentData, dateRange, isAllTime]);

  const summaryFinance = activeClientTab === 'All'
    ? financeBundle.total
    : (financeBundle.byClient[activeClientTab] || computeClientFinance({ orders: [], payments: [] }));

  // Client Filter + Settlement Filter + Status Filter + Search for Work Orders
  const filteredItems = useMemo(() => {
    return workData.filter(item => {
      const matchClient = activeClientTab === 'All' || item.clientName === activeClientTab;
      const matchStatus = statusFilter === 'All'
        ? true
        : statusFilter === 'Active'
          ? item.status !== 'Submitted'
          : item.status === statusFilter;
      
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
  const [showReviewSheet, setShowReviewSheet] = useState(false);
  const [isSharing, setIsSharing] = useState(false);
  const settlingRef = useRef(false);

  // When checkboxMode turns off → clear selection; turns on → reset view
  useEffect(() => {
    if (!checkboxMode) {
      setSelectedIds(new Set());
      setShowReviewSheet(false);
    } else {
      setSettlementView('unsettled');
    }
  }, [checkboxMode]);

  // Close the review sheet if the selection becomes empty (e.g. settled on another device)
  useEffect(() => {
    if (selectedIds.size === 0) setShowReviewSheet(false);
  }, [selectedIds]);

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

  // Read-only what-if from the shared finance engine; nothing is written until the user confirms.
  const settlePreview = useMemo(() => {
    const f = activeSettleClient ? financeBundle.byClient[activeSettleClient] : null;
    return f ? previewSettlement(f, bulkTotal) : null;
  }, [financeBundle, activeSettleClient, bulkTotal]);

  const handleSendWhatsApp = useCallback(async () => {
    const clientName = activeSettleClient || 'Client';
    const phone = clientMeta?.[clientName]?.phone || '';

    const lines = [
      '*Z. EMBROIDERY*',
      '*Work Settlement Details*',
      '',
      `Client: ${clientName}`,
      '',
      '*Selected Work List*',
      '',
    ];

    selectedItems.forEach((item, idx) => {
      const label = item.addaNumber
        ? `Adda #${item.addaNumber}`
        : item.designNumber
          ? `Design #${item.designNumber}`
          : `Work #${idx + 1}`;
      const amount = billedAmount(item);
      const rate = Number(item.price);

      lines.push(`${idx + 1}. ${label}`);
      lines.push(`   Pieces: ${item.pieces}`);
      if (rate > 0) lines.push(`   Rate: ₹${rate}`);
      lines.push(`   Amount: ₹${amount.toLocaleString('en-IN')}`);
      if (idx < selectedItems.length - 1) lines.push('');
    });

    lines.push('');
    lines.push('─────────────────────────');
    lines.push(`*Total Works: ${selectedItems.length}*`);
    lines.push(`*Grand Total: ₹${bulkTotal.toLocaleString('en-IN')}*`);
    lines.push('─────────────────────────');
    if (settlePreview && (settlePreview.availableCredit > 0 || settlePreview.existingDue > 0)) {
      lines.push('');
      lines.push('_Account summary for selected works (not yet settled)_');
      lines.push(`Selected Work Total: ${inr(settlePreview.selectedTotal)}`);
      if (settlePreview.availableCredit > 0) lines.push(`Payment/Credit Available: ${inr(settlePreview.availableCredit)}`);
      if (settlePreview.existingDue > 0) lines.push(`Existing Due: ${inr(settlePreview.existingDue)}`);
      lines.push(`Remaining Due if settled: ${inr(settlePreview.newDue)}`);
    }
    lines.push('');
    lines.push('Thank you,');
    lines.push('Z. Embroidery');

    const text = lines.join('\n');

    // On mobile: try Web Share API (supports images + text, user picks WhatsApp)
    if (navigator.share) {
      setIsSharing(true);
      let files = [];

      // Fetch thumbnails for items that have images
      const imageItems = selectedItems.filter(it => it.imageUrl);
      if (imageItems.length > 0) {
        try {
          const results = await Promise.all(
            imageItems.map(async (it, idx) => {
              try {
                const resp = await fetch(getThumbUrl(it.imageUrl));
                if (!resp.ok) return null;
                const blob = await resp.blob();
                const ext = blob.type.split('/')[1] || 'jpg';
                const name = it.addaNumber || it.designNumber || `work${idx + 1}`;
                return new File([blob], `${name}.${ext}`, { type: blob.type });
              } catch { return null; }
            })
          );
          files = results.filter(Boolean);
        } catch { /* proceed without images */ }
      }

      try {
        if (files.length > 0 && navigator.canShare?.({ files })) {
          await navigator.share({ files, text });
        } else {
          await navigator.share({ text });
        }
        setIsSharing(false);
        return;
      } catch (err) {
        setIsSharing(false);
        if (err.name === 'AbortError') return; // user cancelled
        // share failed → fall through to wa.me
      }
    }

    // Desktop / fallback: open WhatsApp via wa.me link
    const encoded = encodeURIComponent(text);
    const cleanPhone = phone.replace(/\D/g, '');
    const url = cleanPhone
      ? `https://wa.me/${cleanPhone}?text=${encoded}`
      : `https://wa.me/?text=${encoded}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  }, [activeSettleClient, clientMeta, selectedItems, bulkTotal, settlePreview]);

  const toggleSelect = (item) => {
    if (item.settled || !canOrderBeSettled(item)) return;
    if (activeSettleClient && item.clientName !== activeSettleClient) return;
    setSelectedIds(prev => {
      const next = new Set(prev);
      next.has(item.id) ? next.delete(item.id) : next.add(item.id);
      return next;
    });
  };

  // ─────────────────────────────────────────────────────────────────────────

  // Unsettled count for current client (includes unpriced orders)
  const unsettledOrdersCount = useMemo(() => {
    return workData.filter(w => (activeClientTab === 'All' || w.clientName === activeClientTab) && (!w.settled || !canOrderBeSettled(w))).length;
  }, [workData, activeClientTab]);

  return (
    <div className="space-y-5">
      {/* Client Overview */}
      <div className="space-y-3">
        {/* Header card: client + view toggle */}
        <div className="bg-app-surface rounded-3xl p-4 space-y-3.5">
          <div className="flex items-center gap-3 min-w-0">
            {activeClientTab === 'All' ? (
              <div className="w-10 h-10 rounded-xl bg-tint text-accent flex items-center justify-center shrink-0">
                <User className="w-5 h-5" />
              </div>
            ) : (
              <button
                type="button"
                onClick={() => clientPhotos[activeClientTab] && setPreviewClientPhoto(clientPhotos[activeClientTab])}
                title={clientPhotos[activeClientTab] ? 'View photo' : undefined}
                className={`w-10 h-10 rounded-xl overflow-hidden shrink-0 flex items-center justify-center text-sm font-bold text-accent bg-tint ${
                  clientPhotos[activeClientTab] ? 'cursor-pointer' : 'cursor-default'
                }`}
              >
                {clientPhotos[activeClientTab]
                  ? <img src={clientPhotos[activeClientTab]} alt="" className="w-full h-full object-cover" />
                  : activeClientTab.charAt(0).toUpperCase()}
              </button>
            )}
            <div className="min-w-0">
              <p className="font-bold text-base text-t-primary truncate leading-tight">{activeClientTab === 'All' ? 'All Clients' : activeClientTab}</p>
              <p className="text-t10 font-semibold text-t-muted uppercase tracking-widest mt-0.5">{periodLabel}</p>
            </div>
          </div>

          {/* View Toggle: Orders vs Payment History + quick links */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex w-full sm:w-auto bg-field rounded-full p-1">
              <button
                onClick={() => setActiveSubTab('orders')}
                className={`flex-1 sm:flex-none px-4 py-2.5 rounded-full text-xs transition-all flex items-center justify-center gap-1.5 ${
                  activeSubTab === 'orders'
                    ? 'bg-accent text-accent-text font-semibold'
                    : 'text-t-secondary font-medium'
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                <span>Orders ({filteredItems.length})</span>
              </button>
              <button
                onClick={() => setActiveSubTab('payments')}
                className={`flex-1 sm:flex-none px-4 py-2.5 rounded-full text-xs transition-all flex items-center justify-center gap-1.5 ${
                  activeSubTab === 'payments'
                    ? 'bg-accent text-accent-text font-semibold'
                    : 'text-t-secondary font-medium'
                }`}
              >
                <Receipt className="w-3.5 h-3.5" />
                <span>Payments ({clientPayments.length})</span>
              </button>
            </div>
            {(onOpenKhata || onOpenDesignLibrary) && (
              <div className="flex gap-2 w-full sm:w-auto">
                {onOpenKhata && (
                  <button
                    type="button"
                    onClick={onOpenKhata}
                    className="flex-1 sm:flex-none px-4 py-2.5 rounded-full text-xs font-semibold bg-tint text-pop-dark active:scale-95 transition-all flex items-center justify-center gap-1.5 cursor-pointer"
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
                    className="flex-1 sm:flex-none px-4 py-2.5 rounded-full text-xs font-semibold bg-tint text-pop-dark active:scale-95 transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                    title="Design Library"
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                    <span>Designs</span>
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Financial Summary — Work, Received, Due (Work − Received); follows the date filter */}
        <div className="grid grid-cols-3 gap-2">
          <div className="bg-app-surface rounded-2xl p-3 min-w-0 sm:grid sm:grid-cols-[auto_minmax(0,1fr)] sm:gap-x-3 sm:items-center">
            <div className="w-10 h-10 rounded-xl bg-tint text-accent flex items-center justify-center mb-2 sm:mb-0 sm:row-span-2">
              <IndianRupee className="w-5 h-5" />
            </div>
            <span className="text-t10 font-semibold text-t-muted uppercase tracking-wider block truncate">Work</span>
            <span className="text-t15 font-bold text-t-primary tabular-nums block truncate">
              ₹{totalBilledLifetime.toLocaleString('en-IN')}
            </span>
          </div>

          <div className="bg-tint rounded-2xl p-3 min-w-0 sm:grid sm:grid-cols-[auto_minmax(0,1fr)] sm:gap-x-3 sm:items-center">
            <div className="w-10 h-10 rounded-xl bg-app-surface text-emerald-600 flex items-center justify-center mb-2 sm:mb-0 sm:row-span-2">
              <Wallet className="w-5 h-5" />
            </div>
            <span className="text-t10 font-semibold text-emerald-600 uppercase tracking-wider block truncate">Received</span>
            <span className="text-t15 font-bold text-emerald-700 tabular-nums block truncate">
              ₹{totalReceivedAmount.toLocaleString('en-IN')}
            </span>
          </div>

          {(() => {
            const due = netOutstandingBalance;
            const label = isAllTime ? 'Total Due' : 'Month Due';
            if (due > 0) return (
              <div className="bg-app-surface rounded-2xl p-3 min-w-0 sm:grid sm:grid-cols-[auto_minmax(0,1fr)] sm:gap-x-3 sm:items-center">
                <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center mb-2 sm:mb-0 sm:row-span-2">
                  <AlertCircle className="w-5 h-5" />
                </div>
                <span className="text-t10 font-semibold text-rose-500 uppercase tracking-wider block truncate">{label}</span>
                <span className="text-t15 font-bold text-rose-700 tabular-nums block truncate">₹{due.toLocaleString('en-IN')}</span>
              </div>
            );
            if (due < 0) return (
              <div className="bg-app-surface rounded-2xl p-3 min-w-0 sm:grid sm:grid-cols-[auto_minmax(0,1fr)] sm:gap-x-3 sm:items-center">
                <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center mb-2 sm:mb-0 sm:row-span-2">
                  <TrendingUp className="w-5 h-5" />
                </div>
                <span className="text-t10 font-semibold text-blue-500 uppercase tracking-wider block truncate">Advance</span>
                <span className="text-t15 font-bold text-blue-700 tabular-nums block truncate">₹{Math.abs(due).toLocaleString('en-IN')}</span>
              </div>
            );
            return (
              <div className="bg-app-surface rounded-2xl p-3 min-w-0 sm:grid sm:grid-cols-[auto_minmax(0,1fr)] sm:gap-x-3 sm:items-center">
                <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center mb-2 sm:mb-0 sm:row-span-2">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
                <span className="text-t10 font-semibold text-emerald-600 uppercase tracking-wider block truncate">{label}</span>
                <span className="text-t15 font-bold text-emerald-700 tabular-nums block truncate">₹0</span>
              </div>
            );
          })()}
        </div>

        {/* TOTAL DUE (All Time) — only when a month/period is selected, specific client */}
        {!isAllTime && activeClientTab !== 'All' && (
          <div className={`flex items-center justify-between px-4 py-3 rounded-2xl ${
            allTimeDue > 0 ? 'bg-rose-50' : allTimeDue < 0 ? 'bg-blue-50' : 'bg-emerald-50'
          }`}>
            <span className="text-t10 sm:text-xs font-semibold text-t-secondary uppercase tracking-wide">Total Due (All Time)</span>
            <span className={`text-sm font-bold tabular-nums ${allTimeDue > 0 ? 'text-rose-700' : allTimeDue < 0 ? 'text-blue-700' : 'text-emerald-700'}`}>
              {allTimeDue > 0
                ? `₹${allTimeDue.toLocaleString('en-IN')}`
                : allTimeDue < 0
                  ? `Advance ₹${Math.abs(allTimeDue).toLocaleString('en-IN')}`
                  : '₹0 — Settled'}
            </span>
          </div>
        )}

        {/* WORK SETTLED + info brick (information only — Due above is the main figure) */}
        <div className="bg-app-surface rounded-2xl p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-tint text-accent flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <span className="flex-1 text-t10 sm:text-xs font-semibold text-t-secondary uppercase tracking-wider">Work Settled</span>
            <span className="text-base font-bold text-accent leading-tight tabular-nums">
              ₹{settledWorkPeriod.toLocaleString('en-IN')}
            </span>
          </div>
          <div className={`mt-3 rounded-xl px-3 py-2 text-t10 sm:text-t11 leading-snug ${
            settleBalance >= 0 ? 'bg-emerald-50 text-emerald-800' : 'bg-amber-200 text-amber-900'
          }`}>
            <span className="font-medium">
              Payment Recv ₹{totalReceivedAmount.toLocaleString('en-IN')} − Work Settled ₹{settledWorkPeriod.toLocaleString('en-IN')} =
            </span>{' '}
            <span className="font-semibold tabular-nums">
              {settleBalance < 0 ? '−' : ''}₹{Math.abs(settleBalance).toLocaleString('en-IN')}
            </span>
            <span className="block text-t9 sm:text-t10 opacity-80">Bal for settle work (info only)</span>
          </div>
        </div>

        {/* Due Breakdown — specific client only, collapsible */}
        {activeClientTab !== 'All' && dueBreakdown.length > 0 && (
          <div>
            <button
              type="button"
              onClick={() => setShowBreakdown(v => !v)}
              className="w-full flex items-center justify-between gap-3 p-3 rounded-2xl bg-tint text-xs font-semibold text-t-primary active:scale-[0.99] transition-all cursor-pointer"
            >
              <span className="flex items-center gap-3">
                <span className="w-10 h-10 rounded-xl bg-app-surface text-accent flex items-center justify-center shrink-0">
                  <Receipt className="w-5 h-5" />
                </span>
                <span>Due Breakdown</span>
              </span>
              <ChevronDown className={`w-4 h-4 text-t-muted transition-transform ${showBreakdown ? 'rotate-180' : ''}`} />
            </button>

            {showBreakdown && (
              <div className="mt-2 rounded-2xl overflow-hidden">
                {dueBreakdown.map((row, i) => (
                  <div key={row.ym} className={`px-4 py-3 text-xs flex flex-col gap-0.5 ${i % 2 === 0 ? 'bg-app-surface' : 'bg-tint'}`}>
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-t-primary text-xs flex items-center gap-1.5">
                        <CalendarDays className="w-3.5 h-3.5 text-accent" />
                        {row.label}
                      </span>
                      <span className={`font-bold tabular-nums text-t11 ${row.net > 0 ? 'text-rose-600' : row.net < 0 ? 'text-blue-600' : 'text-emerald-600'}`}>
                        {row.net > 0 ? `Due ₹${row.net.toLocaleString('en-IN')}` : row.net < 0 ? `Credit ₹${Math.abs(row.net).toLocaleString('en-IN')}` : '₹0'}
                      </span>
                    </div>
                    <p className="text-t10 text-t-muted">
                      Work ₹{row.work.toLocaleString('en-IN')} · Received ₹{row.recv.toLocaleString('en-IN')}
                    </p>
                  </div>
                ))}
                <div className="px-4 py-3 bg-hero text-hero-text flex items-center justify-between">
                  <span className="text-t10 font-bold text-white/70 uppercase tracking-wide">Total Outstanding</span>
                  <span className={`text-sm font-bold tabular-nums ${allTimeDue > 0 ? 'text-rose-300' : allTimeDue < 0 ? 'text-white' : 'text-emerald-300'}`}>
                    {allTimeDue > 0 ? `₹${allTimeDue.toLocaleString('en-IN')}` : allTimeDue < 0 ? `Advance ₹${Math.abs(allTimeDue).toLocaleString('en-IN')}` : '₹0'}
                  </span>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Settlement-based month ledger (details) — specific client only */}
        {activeClientTab !== 'All' && (
          <ClientFinanceSummary finance={summaryFinance} periodLabel={periodLabel} monthlyOnly />
        )}
      </div>

      {/* SubTab 1: Work Orders Section */}
      {activeSubTab === 'orders' && (
        <>
          {/* Top Bar: Search, Filters & Action Buttons */}
          <div className="bg-app-surface rounded-3xl p-4 space-y-4">
            <div className="grid grid-cols-2 gap-2.5">
              <span className="py-2.5 px-4 rounded-full text-xs font-semibold bg-tint text-accent flex items-center justify-center gap-1.5">
                <Layers className="w-3.5 h-3.5 shrink-0" />
                <span>{filteredItems.length} orders</span>
              </span>
              <button
                onClick={() => onAddWork(activeClientTab)}
                className="py-2.5 px-4 rounded-full text-xs font-semibold bg-accent text-accent-text active:scale-95 transition-all flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5 shrink-0" />
                <span>Add Work</span>
              </button>
            </div>

            {/* Search Control */}
            <div className="relative w-full">
              <Search className="w-4 h-4 text-t-muted absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder={`Search ${activeClientTab} orders, design no., notes...`}
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                className="w-full pl-11 pr-4 py-3 rounded-xl text-sm"
              />
            </div>

            {/* Filters: Settlement Filter + Status Filter */}
            <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
              {/* Bill Status segmented control */}
              <div className="space-y-1.5 min-w-0">
                <p className="text-t11 font-semibold text-t-muted px-1">Bill Status:</p>
                <div className="flex bg-field rounded-full p-1 gap-1">
                  <button
                    onClick={() => setSettlementView('unsettled')}
                    className={`flex-1 px-3 py-2 rounded-full text-xs transition-all flex items-center justify-center gap-1 whitespace-nowrap ${
                      settlementView === 'unsettled'
                        ? 'bg-accent text-accent-text font-semibold'
                        : 'text-t-secondary font-medium'
                    }`}
                  >
                    <Clock className="w-3 h-3 shrink-0" />
                    <span>Unsettled ({unsettledOrdersCount})</span>
                  </button>

                  <button
                    onClick={() => setSettlementView('settled')}
                    className={`flex-1 px-3 py-2 rounded-full text-xs transition-all flex items-center justify-center gap-1 whitespace-nowrap ${
                      settlementView === 'settled'
                        ? 'bg-accent text-accent-text font-semibold'
                        : 'text-t-secondary font-medium'
                    }`}
                  >
                    <CheckCircle2 className="w-3 h-3 shrink-0" />
                    <span>Settled</span>
                  </button>

                  <button
                    onClick={() => setSettlementView('all')}
                    className={`flex-1 px-3 py-2 rounded-full text-xs transition-all whitespace-nowrap ${
                      settlementView === 'all'
                        ? 'bg-accent text-accent-text font-semibold'
                        : 'text-t-secondary font-medium'
                    }`}
                  >
                    All ({workData.filter(w => activeClientTab === 'All' || w.clientName === activeClientTab).length})
                  </button>
                </div>
              </div>

              {/* Status Filter Pills */}
              <div className="space-y-1.5 min-w-0">
                <p className="text-t11 font-semibold text-t-muted px-1 flex items-center gap-1">
                  <Filter className="w-3 h-3" /> Work:
                </p>
                <div className="flex items-center gap-2 overflow-x-auto pb-1 -mx-4 px-4 lg:mx-0 lg:px-0 text-xs">
                  {['All', 'Active', ...STATUS_OPTIONS].map(status => {
                    const isSelected = statusFilter === status;
                    return (
                      <button
                        key={status}
                        onClick={() => setStatusFilter(status)}
                        className={`px-3.5 py-2 rounded-full whitespace-nowrap transition-all flex items-center gap-1.5 shrink-0 ${
                          isSelected
                            ? 'bg-accent text-accent-text font-semibold'
                            : 'bg-field text-t-secondary font-medium'
                        }`}
                      >
                        {status === 'Active' && <span className="h-2 w-2 rounded-full bg-accent"></span>}
                        {status === 'In Progress' && <span className="h-2 w-2 rounded-full bg-amber-500"></span>}
                        {status === 'Complete' && <span className="h-2 w-2 rounded-full bg-emerald-500"></span>}
                        {status === 'Not Started' && <span className="h-2 w-2 rounded-full bg-slate-400"></span>}
                        <span>{status}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* Work Calculation Link */}
          {onOpenCalculation && (
            <div className="flex justify-end">
              <button
                type="button"
                onClick={onOpenCalculation}
                className="flex items-center gap-1.5 text-xs font-semibold text-accent hover:underline active:scale-95 transition-all cursor-pointer"
              >
                <Calculator className="w-3.5 h-3.5" />
                Work Calculation
              </button>
            </div>
          )}

          {/* Summary Strip of Filtered View */}
          <div className="px-4 py-3 bg-tint rounded-2xl flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-xs text-t-primary font-medium">
            <span>Showing {filteredItems.length} records ({settlementView.toUpperCase()}) for {activeClientTab}</span>
            <div className="flex items-center gap-4">
              <span>Total Pieces: <strong>{totalFilteredPieces.toLocaleString('en-IN')} pcs</strong></span>
              <span>Total Value: <strong>₹{totalFilteredAmount.toLocaleString('en-IN')}</strong></span>
            </div>
          </div>

          {/* Work Orders Table (Desktop) */}
          <div className="hidden lg:block bg-app-surface rounded-3xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-tint text-t11 font-semibold text-t-secondary uppercase tracking-wider">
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
                <tbody>
                  {filteredItems.length === 0 ? (
                    <tr>
                      <td colSpan="11" className="py-12 text-center text-t-muted">
                        <div className="w-14 h-14 rounded-2xl bg-tint text-accent flex items-center justify-center mx-auto mb-3">
                          <Package className="w-6 h-6" />
                        </div>
                        <p className="font-semibold text-t-primary">No work orders found ({activeClientTab} - {settlementView})</p>
                        <p className="text-xs mt-1">Click "Add Work" above to add an order</p>
                      </td>
                    </tr>
                  ) : (
                    filteredItems.map((item, rowIdx) => (
                      <tr
                        key={item.id}
                        data-order-id={item.id}
                        style={{ scrollMarginTop: 80 }}
                        className={`transition-colors duration-300 ${
                          highlightId === String(item.id)
                            ? 'bg-pop-soft'
                            : `${rowIdx % 2 === 1 ? 'bg-tint' : 'bg-app-surface'} ${item.settled ? 'text-t-muted opacity-80' : ''}`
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
                        <td className="py-3.5 px-4 font-bold text-t-primary">
                          <div className="flex items-center gap-3">
                            <DesignThumbnail
                              src={item.imageUrl}
                              alt="Design thumbnail"
                              className="w-12 h-12 rounded-xl hover:scale-105 transition-all"
                              onClick={item.imageUrl ? () => openPreview(item) : undefined}
                            />
                            <div className="min-w-0">
                              <span className="text-t-primary font-bold text-sm">
                                {item.clientName}
                              </span>
                              {item.notes && (
                                <div className="text-t11 font-normal text-t-muted truncate max-w-xs mt-0.5">
                                  {item.notes}
                                </div>
                              )}
                            </div>
                          </div>
                        </td>

                        {/* Date */}
                        <td className="py-3.5 px-3 text-xs text-t-secondary whitespace-nowrap">
                          <div>{item.date}</div>
                          {item.status === 'Submitted' && item.submittedDate && (
                            <div className="mt-1 text-t10 font-semibold text-emerald-700">
                              Submitted: {item.submittedDate}
                            </div>
                          )}
                        </td>

                        {/* Adda Number */}
                        <td className="py-3.5 px-3 text-xs text-t-primary whitespace-nowrap font-medium">
                          {item.addaNumber ? (
                            <span className="bg-amber-200 text-amber-900 px-2.5 py-0.5 rounded-full font-semibold text-t11">
                              {item.addaNumber}
                            </span>
                          ) : (
                            <span className="text-t-muted">-</span>
                          )}
                        </td>

                        {/* Number of Pieces + Progress */}
                        <td className="py-3.5 px-3 text-right font-semibold text-t-primary">
                          <div>{item.pieces?.toLocaleString('en-IN')} pcs</div>
                          {(() => {
                            const prog = getProgress(item);
                            if (!prog) return null;
                            return (
                              <div className="mt-1">
                                <div className="flex items-center justify-end gap-1 text-t10 font-medium text-pop-dark mb-0.5">
                                  <TrendingUp className="w-2.5 h-2.5" />
                                  <span>{prog.pct}%</span>
                                </div>
                                <div className="h-1.5 bg-field rounded-full overflow-hidden w-16 ml-auto">
                                  <div
                                    className={`h-full rounded-full ${prog.pct === 100 ? 'bg-emerald-500' : 'bg-pop'}`}
                                    style={{ width: `${prog.pct}%` }}
                                  />
                                </div>
                              </div>
                            );
                          })()}
                        </td>

                        {/* Cost / Price */}
                        <td className="py-3.5 px-3 text-right text-t-secondary">
                          ₹{item.price?.toLocaleString('en-IN')}
                        </td>

                        {/* Total Price (Auto-Calculated) */}
                        <td className="py-3.5 px-3 text-right font-bold text-t-primary">
                          ₹{(item.totalPrice || (item.pieces * item.price) || 0).toLocaleString('en-IN')}
                        </td>

                        {/* Status chip (click to cycle) */}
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
                          <SettlementChip item={item} />
                        </td>

                        {/* Design Number */}
                        <td className="py-3.5 px-3 text-xs text-t-secondary font-mono whitespace-nowrap">
                          {item.designNumber ? (
                            <span className="bg-field px-2.5 py-0.5 rounded-full text-t-primary font-semibold">
                              {item.designNumber}
                            </span>
                          ) : (
                            <span className="text-t-muted">-</span>
                          )}
                        </td>

                        {/* Comp. Design Number */}
                        <td className="py-3.5 px-3 text-xs text-t-secondary font-mono whitespace-nowrap">
                          {item.compDesignNumber ? (
                            <span className="bg-blue-50 text-blue-800 px-2.5 py-0.5 rounded-full font-semibold">
                              {item.compDesignNumber}
                            </span>
                          ) : (
                            <span className="text-t-muted">-</span>
                          )}
                        </td>

                        {/* Actions: Edit, Repeat & Delete */}
                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          <div className="flex items-center justify-end gap-1.5">
                            {onUpdateProgress && (
                              <button
                                onClick={() => onUpdateProgress(item)}
                                title="Update Progress"
                                aria-label="Update Progress"
                                className={`${TILE} bg-field text-t-secondary hover:bg-accent hover:text-accent-text`}
                              >
                                <TrendingUp className="w-4 h-4" />
                              </button>
                            )}
                            {onRepeatWork && (
                              <button
                                onClick={() => onRepeatWork(item)}
                                title="Repeat Order"
                                aria-label="Repeat Order"
                                className={`${TILE} bg-field text-t-secondary hover:bg-accent hover:text-accent-text`}
                              >
                                <Copy className="w-4 h-4" />
                              </button>
                            )}
                            <button
                              type="button"
                              title="Share to WhatsApp"
                              aria-label="Share to WhatsApp"
                              onClick={(e) => { e.stopPropagation(); setShareItem(item); }}
                              className={`${TILE} bg-emerald-50 text-emerald-600 hover:bg-emerald-100`}
                            >
                              <WhatsAppGlyph />
                            </button>
                            <button
                              onClick={() => onEditWork(item)}
                              title="Edit / Update Work"
                              aria-label="Edit / Update Work"
                              className={`${TILE} bg-accent text-accent-text`}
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
                                aria-label="Delete"
                                className={`${TILE} bg-rose-50 text-rose-600 hover:bg-rose-100`}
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
          <div className={`lg:hidden ${layout === 'compact' ? 'space-y-1.5' : layout === 'modern' ? 'space-y-4' : 'space-y-3'}`}>
            {filteredItems.length === 0 ? (
              <div className="bg-app-surface rounded-2xl p-8 text-center text-t-muted">
                <div className="w-14 h-14 rounded-2xl bg-tint text-accent flex items-center justify-center mx-auto mb-3">
                  <Package className="w-6 h-6" />
                </div>
                <p className="font-semibold text-t-primary">No work orders found ({activeClientTab} - {settlementView})</p>
                <p className="text-xs mt-1">Click "Add Work" above to add an order</p>
              </div>
            ) : (
              filteredItems.map((item, cardIdx) => {
                const isHighlighted = highlightId === String(item.id);
                const isEvenCard = cardIdx % 2 !== 0;

                const isCompact = layout === 'compact';
                const cardPadding = isCompact ? 'p-3' : layout === 'modern' ? 'p-5' : 'p-4';
                const thumbSize = isCompact ? 'w-10 h-10' : layout === 'modern' ? 'w-16 h-16' : layout === 'studio' ? 'w-14 h-14' : 'w-12 h-12';

                // Alternating flat surfaces: white / warm tint (the highlighted card uses the warm tint)
                const isTintCard = isHighlighted || (!item.settled && isEvenCard);
                const cardBg = isHighlighted
                  ? 'bg-pop-soft shadow-lg'
                  : item.settled
                    ? 'bg-app-surface opacity-80'
                    : isTintCard ? 'bg-tint' : 'bg-app-surface';
                // Chips and panels inside the card use the opposite tone so they stay visible
                const innerBg = isTintCard ? 'bg-app-surface' : 'bg-tint';

                return (
                <div
                  key={item.id}
                  data-order-id={item.id}
                  style={{
                    scrollMarginTop: 80,
                    borderRadius: 'var(--card-radius)',
                  }}
                  className={`transition-all duration-300 ${cardPadding} ze-layout-transition ${cardBg}`}
                >
                  {/* Header: Client, Photo Thumbnail & Badges */}
                  <div className={`flex items-start justify-between gap-2 ${isCompact ? 'mb-1.5' : 'mb-3'}`}>
                    <div className="flex items-center gap-3 min-w-0">
                      <DesignThumbnail
                        src={item.imageUrl}
                        alt="Design"
                        className={`${thumbSize} rounded-xl active:scale-95 transition-transform`}
                        onClick={item.imageUrl
                          ? () => openPreview(item)
                          : onOpenDesignEdit
                            ? () => onOpenDesignEdit(item)
                            : undefined}
                      />
                      <div className="min-w-0">
                        <div>
                          <span className="text-t-primary font-bold text-sm block truncate">
                            {item.clientName}
                          </span>
                        </div>
                        <div className="text-xs text-t-muted flex items-center gap-1.5 mt-0.5 flex-wrap">
                          <span className="flex items-center gap-1">
                            <Calendar className="w-3 h-3" />
                            <span>{item.date}</span>
                          </span>
                          {item.status === 'Submitted' && item.submittedDate && (
                            <span className="font-semibold text-emerald-700">
                              Submitted: {item.submittedDate}
                            </span>
                          )}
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

                      <SettlementChip item={item} />
                    </div>
                  </div>

                  {/* Stats Grid */}
                  <div className={`grid grid-cols-3 gap-2 rounded-xl px-3 ${isCompact ? 'py-1.5 my-1.5' : 'py-2.5 my-3'} text-xs ${innerBg}`}>
                    <div>
                      <span className="text-t-muted block text-t10 uppercase font-medium">Pieces</span>
                      <span className="font-semibold text-t-primary">{item.pieces} pcs</span>
                    </div>
                    <div>
                      <span className="text-t-muted block text-t10 uppercase font-medium">Rate</span>
                      <span className="font-semibold text-t-primary">₹{item.price}</span>
                    </div>
                    <div className="text-right">
                      <span className="text-pop-dark block text-t10 uppercase font-semibold">Total Price</span>
                      <span className="font-bold text-t-primary text-base leading-tight">
                        ₹{(item.totalPrice || (item.pieces * item.price) || 0).toLocaleString('en-IN')}
                      </span>
                    </div>
                  </div>

                  {/* Design Numbers, Adda Number & Notes */}
                  {(item.addaNumber || item.designNumber || item.compDesignNumber || item.notes) && (
                    <div className="text-xs space-y-1.5 mb-3">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        {item.addaNumber && (
                          <span className={`${innerBg} text-pop-dark font-semibold text-t11 px-2.5 py-0.5 rounded-full`}>
                            Adda No: {item.addaNumber}
                          </span>
                        )}
                        {item.designNumber && (
                          <span className={`${innerBg} text-t-primary font-mono text-t11 px-2.5 py-0.5 rounded-full font-semibold`}>
                            Design: {item.designNumber}
                          </span>
                        )}
                        {item.compDesignNumber && (
                          <span className={`${innerBg} text-accent font-mono text-t11 px-2.5 py-0.5 rounded-full font-semibold`}>
                            Comp: {item.compDesignNumber}
                          </span>
                        )}
                      </div>
                      {item.notes && (
                        <p className="text-t-secondary text-t11 italic">
                          "{item.notes}"
                        </p>
                      )}
                    </div>
                  )}

                  {/* Mobile Actions: Checkbox (settlement mode) + action tiles */}
                  <div className="flex items-center gap-2">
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
                          aria-label="Repeat this order"
                          className={`${TILE_LG} ${innerBg} text-t-secondary`}
                        >
                          <Copy className="w-4 h-4" />
                        </button>
                      )}
                      <button
                        type="button"
                        title="Share to WhatsApp"
                        aria-label="Share to WhatsApp"
                        onClick={(e) => { e.stopPropagation(); setShareItem(item); }}
                        className={`${TILE_LG} bg-emerald-50 text-emerald-600`}
                      >
                        <WhatsAppGlyph />
                      </button>
                      <button
                        onClick={() => onEditWork(item)}
                        title="Edit"
                        aria-label="Edit"
                        className={`${TILE_LG} bg-accent text-accent-text`}
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      {deleteMode && (
                        <button
                          onClick={() => {
                            if (window.confirm(`Delete order for ${item.clientName}?`)) {
                              onDeleteWork(item.id);
                            }
                          }}
                          title="Delete"
                          aria-label="Delete"
                          className={`${TILE_LG} bg-rose-50 text-rose-600`}
                        >
                          <Trash2 className="w-4 h-4" />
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
        <div className="space-y-4">
          <div className="bg-app-surface rounded-3xl p-4 space-y-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                <Receipt className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h2 className="text-base font-bold text-t-primary truncate">
                  {activeClientTab === 'All' ? 'All Client Payments' : `${activeClientTab} Payments`}
                </h2>
                <p className="text-xs text-t-muted font-normal truncate">
                  Payments received from {activeClientTab}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="text-xs px-3 py-1.5 rounded-full bg-emerald-50 text-emerald-700 font-semibold">
                {clientPayments.length} entries · ₹{totalReceivedAmount.toLocaleString('en-IN')}
              </span>
              <button
                onClick={() => onOpenPaymentModal(activeClientTab)}
                className="px-5 py-2.5 rounded-full text-xs font-semibold bg-accent text-accent-text active:scale-95 transition-all flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4 shrink-0" />
                <span>+ Record Payment</span>
              </button>
            </div>
          </div>

          {/* Payments Table / List */}
          {clientPayments.length === 0 ? (
            <div className="py-12 text-center text-t-muted bg-app-surface rounded-2xl">
              <div className="w-14 h-14 rounded-2xl bg-tint text-accent flex items-center justify-center mx-auto mb-3">
                <Receipt className="w-6 h-6" />
              </div>
              <p className="font-semibold text-t-primary">No payment records found for {activeClientTab}</p>
              <p className="text-xs mt-1">Click "+ Record Payment" to log money received</p>
            </div>
          ) : (
            <>
              {/* Desktop Table View */}
              <div className="hidden sm:block bg-app-surface rounded-3xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-tint text-t11 font-semibold text-t-secondary uppercase tracking-wider">
                      <tr>
                        <th className="py-3 px-4">Client</th>
                        <th className="py-3 px-3">Date</th>
                        <th className="py-3 px-3 text-right">Amount Received</th>
                        <th className="py-3 px-3">Payment Method</th>
                        <th className="py-3 px-4">Notes / Reference</th>
                        <th className="py-3 px-4 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {clientPayments.map((pay, payIdx) => (
                        <tr key={pay.id} className={`transition-colors ${payIdx % 2 === 1 ? 'bg-tint' : 'bg-app-surface'}`}>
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
                            <span className="bg-field px-2.5 py-1 rounded-full font-semibold text-t-secondary">
                              {pay.paymentMode || 'Cash'}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-xs text-t-muted">
                            {pay.notes || '-'}
                          </td>
                          <td className="py-3 px-4 text-right whitespace-nowrap">
                            <div className="flex items-center justify-end gap-1.5">
                              <button type="button" title="Edit Payment" aria-label="Edit Payment" className={`${TILE} bg-accent text-accent-text`} onClick={() => onEditPayment(pay)}><Edit2 className="w-4 h-4" /></button>
                              {deleteMode && (
                                <button
                                  onClick={() => {
                                    if (window.confirm(`Delete payment of ₹${pay.amount} from ${pay.clientName}?`)) {
                                      onDeletePayment(pay.id);
                                    }
                                  }}
                                  className={`${TILE} bg-rose-50 text-rose-600 hover:bg-rose-100`}
                                  title="Delete Payment"
                                  aria-label="Delete Payment"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Mobile View: Clean cards, Client name without bg, Payment mode in next row */}
              <div className="sm:hidden space-y-3">
                {clientPayments.map((pay, payIdx) => {
                  const tinted = payIdx % 2 === 1;
                  return (
                  <div key={pay.id} className={`p-4 rounded-2xl flex items-center justify-between gap-3 ${tinted ? 'bg-tint' : 'bg-app-surface'}`}>
                    <div className="min-w-0">
                      {/* Client Name - Clean text, NO background color */}
                      <div className="text-sm font-bold text-t-primary tracking-tight">
                        {pay.clientName}
                      </div>

                      {/* Next Row: Payment Mode + Date (never distorted) */}
                      <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                        <span className={`text-t11 font-semibold text-t-primary px-2.5 py-0.5 rounded-full ${tinted ? 'bg-app-surface' : 'bg-tint'}`}>
                          {pay.paymentMode || 'Cash'}
                        </span>
                        <span className="text-t11 text-t-muted font-medium">
                          {pay.date}
                        </span>
                      </div>

                      {pay.notes && (
                        <p className="text-t11 text-t-secondary mt-1 truncate">
                          {pay.notes}
                        </p>
                      )}
                    </div>

                    {/* Right side: Amount and actions */}
                    <div className="text-right shrink-0">
                      <div className="text-base font-bold text-emerald-700">
                        ₹{(Number(pay.amount) || 0).toLocaleString('en-IN')}
                      </div>
                      <div className="flex items-center justify-end gap-2 mt-2">
                        <button type="button" title="Edit Payment" aria-label="Edit Payment" className={`${TILE_LG} bg-accent text-accent-text`} onClick={() => onEditPayment(pay)}>
                          <Edit2 className="w-4 h-4" />
                        </button>
                        {deleteMode && (
                          <button
                            onClick={() => {
                              if (window.confirm(`Delete payment of ₹${pay.amount} from ${pay.clientName}?`)) {
                                onDeletePayment(pay.id);
                              }
                            }}
                            className={`${TILE_LG} bg-rose-50 text-rose-600`}
                            title="Delete Payment"
                            aria-label="Delete Payment"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                  );
                })}
              </div>
            </>
          )}
        </div>
      )}

      {/* ─── Compact Settlement Bar (replaces the big floating panel) ── */}
      {checkboxMode && selectedIds.size > 0 && (
        <div className="fixed bottom-0 left-0 right-0 z-[100] px-3 pb-4 pt-2 safe-bottom animate-in slide-in-from-bottom duration-200 pointer-events-none">
          <div className="pointer-events-auto bg-app-surface rounded-3xl shadow-lg flex items-center gap-2.5 px-3.5 py-3">
            {/* Client avatar + name */}
            <div className="w-10 h-10 rounded-full overflow-hidden shrink-0 flex items-center justify-center bg-tint text-accent font-bold text-sm">
              {activeSettleClient && clientPhotos[activeSettleClient]
                ? <img src={clientPhotos[activeSettleClient]} alt="" className="w-full h-full object-cover" />
                : activeSettleClient?.charAt(0) ?? '?'}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-bold text-t-primary leading-none truncate">{activeSettleClient}</p>
              <p className="text-t10 text-t-muted mt-1">{selectedIds.size} work{selectedIds.size !== 1 ? 's' : ''}</p>
            </div>
            {/* Total */}
            <p className="text-base font-bold text-t-primary shrink-0">₹{bulkTotal.toLocaleString('en-IN')}</p>
            {/* Settle button */}
            <button
              type="button"
              onClick={() => setShowReviewSheet(true)}
              className="shrink-0 bg-pop text-white text-xs font-bold px-4 py-3 rounded-full active:scale-95 transition-all cursor-pointer"
            >
              Settle →
            </button>
            {/* Exit */}
            <button
              type="button"
              onClick={() => onExitCheckboxMode?.()}
              className="shrink-0 w-10 h-10 rounded-full bg-field text-t-secondary flex items-center justify-center active:scale-90 transition-all cursor-pointer"
              title="Exit settlement mode"
              aria-label="Exit settlement mode"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* ─── Settlement Review Sheet ──────────────────────────────────── */}
      <SettlementReviewSheet
        isOpen={showReviewSheet}
        onClose={() => setShowReviewSheet(false)}
        clientName={activeSettleClient}
        selectedItems={selectedItems}
        clientPhotos={clientPhotos}
        onWhatsApp={handleSendWhatsApp}
        isSharing={isSharing}
        summary={settlePreview && (
          <div className="rounded-2xl bg-tint px-4 py-3 text-xs space-y-1.5">
            {settlePreview.existingDue > 0 && (
              <div className="flex justify-between"><span className="text-t-secondary">Existing Due</span><span className="font-semibold text-rose-600 tabular-nums">{inr(settlePreview.existingDue)}</span></div>
            )}
            {settlePreview.availableCredit > 0 && (
              <div className="flex justify-between"><span className="text-t-secondary">Available Payment/Credit</span><span className="font-semibold text-emerald-700 tabular-nums">{inr(settlePreview.availableCredit)}</span></div>
            )}
            {settlePreview.creditApplied > 0 && (
              <div className="flex justify-between"><span className="text-t-secondary">Amount Covered</span><span className="font-semibold text-t-primary tabular-nums">{inr(settlePreview.creditApplied)}</span></div>
            )}
            <div className="flex justify-between items-center bg-app-surface rounded-xl px-3 py-2">
              <span className="font-semibold text-t-primary">New Payment Due</span>
              <span className={`font-bold tabular-nums ${settlePreview.newDue > 0 ? 'text-rose-600' : 'text-emerald-700'}`}>{inr(settlePreview.newDue)}</span>
            </div>
            {settlePreview.remainingAdvance > 0 && (
              <div className="flex justify-between"><span className="text-t-secondary">Advance Left</span><span className="font-semibold text-emerald-700 tabular-nums">{inr(settlePreview.remainingAdvance)}</span></div>
            )}
            <p className="text-t10 leading-snug text-t-muted pt-0.5">{settlementExplanation(settlePreview)}</p>
          </div>
        )}
        onConfirm={async (items) => {
          if (settlingRef.current) return;
          settlingRef.current = true;
          try {
            setShowReviewSheet(false);
            setSelectedIds(new Set());
            onExitCheckboxMode?.();
            await onBulkSettle?.(items);
          } finally {
            settlingRef.current = false;
          }
        }}
      />

      {/* Full-Screen Design Photo Lightbox (Slider + Pinch-to-Zoom) */}
      {previewImage && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/40 animate-in fade-in duration-200"
          onClick={() => { setPreviewImage(null); setImgPan({ s: 1, tx: 0, ty: 0 }); setSlideIdx(0); }}
        >
          <div
            className="bg-hero text-hero-text rounded-3xl overflow-hidden shadow-lg max-w-2xl w-full flex flex-col max-h-[90vh] animate-in zoom-in-95 duration-150"
            onClick={e => e.stopPropagation()}
          >
            {/* Lightbox Header */}
            <div className="px-5 py-3.5 bg-hero flex items-center justify-between">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-10 h-10 bg-white/10 text-pop rounded-xl flex items-center justify-center shrink-0">
                  <Camera className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <h4 className="text-sm font-bold truncate text-hero-text">
                    {previewImage.clientName} — Design Photo
                  </h4>
                  <p className="text-t11 text-white/70 flex items-center gap-2 flex-wrap">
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
                  <span className="text-xs text-hero-text bg-white/10 px-2.5 py-1 rounded-full font-bold mr-1">
                    {slideIdx + 1}/{previewImgs.length}
                  </span>
                )}
                <a
                  href={previewImgs[slideIdx] || '#'}
                  download={`design-${previewImage.clientName}-${previewImage.designNumber || (slideIdx + 1)}.jpg`}
                  className="w-10 h-10 rounded-full bg-white/10 text-hero-text hover:bg-white/20 flex items-center justify-center transition-colors"
                  title="Download current image"
                >
                  <Download className="w-4 h-4" />
                </a>
                <button
                  type="button"
                  onClick={() => { setPreviewImage(null); setImgPan({ s: 1, tx: 0, ty: 0 }); setSlideIdx(0); }}
                  className="w-10 h-10 rounded-full bg-white/10 text-hero-text hover:bg-white/20 flex items-center justify-center transition-colors"
                  title="Close preview"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Image Slider Viewport — focal-point pinch-zoom + drag-to-pan + swipe-to-slide */}
            <div
              ref={viewportRef}
              className="relative flex-1 flex items-center justify-center bg-black/20 min-h-[280px] max-h-[65vh] overflow-hidden select-none"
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
                className="max-h-[60vh] max-w-full object-contain rounded-2xl touch-none"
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
                  className="absolute left-2 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-app-surface text-accent shadow-lg flex items-center justify-center disabled:opacity-20 transition-all"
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
                  className="absolute right-2 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-app-surface text-accent shadow-lg flex items-center justify-center disabled:opacity-20 transition-all"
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
                      className={`rounded-full transition-all ${i === slideIdx ? 'w-5 h-1.5 bg-pop' : 'w-1.5 h-1.5 bg-white/35 hover:bg-white/60'}`}
                    />
                  ))}
                </div>
              )}

              {/* Zoom level badge */}
              {imgPan.s > 1.1 && (
                <div className="absolute top-2 right-2 bg-hero text-hero-text text-t10 px-2.5 py-1 rounded-full font-bold pointer-events-none">
                  ×{imgPan.s.toFixed(1)}
                </div>
              )}

              {/* Hint (only when multiple photos and not zoomed) */}
              {previewImgs.length > 1 && imgPan.s <= 1.05 && (
                <div className="absolute bottom-6 left-0 right-0 text-center pointer-events-none">
                  <span className="text-t10 text-white/50">Pinch to zoom · Swipe to browse</span>
                </div>
              )}
            </div>

            {/* Lightbox Footer Details */}
            <div className="px-5 py-3.5 bg-hero flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-3 flex-wrap">
                <span className="text-white/70">
                  <strong className="text-hero-text">{previewImage.pieces}</strong> pcs
                </span>
                <span className="text-white/40">•</span>
                <span className="text-white/70">
                  ₹<strong className="text-hero-text">{previewImage.price}</strong> / pc
                </span>
              </div>

              {previewImage.notes && (
                <p className="text-t11 text-white/70 italic w-full pt-1">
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
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 animate-in fade-in duration-200"
          onClick={() => setPreviewClientPhoto(null)}
        >
          <div className="relative max-w-sm w-full animate-in zoom-in-95 duration-150" onClick={e => e.stopPropagation()}>
            <button
              type="button"
              onClick={() => setPreviewClientPhoto(null)}
              className="absolute -top-3 -right-3 w-10 h-10 flex items-center justify-center rounded-full bg-app-surface text-t-primary shadow-lg transition-colors"
              title="Close"
            >
              <X className="w-4 h-4" />
            </button>
            <img
              src={previewClientPhoto}
              alt="Client profile"
              className="w-full max-h-[75vh] object-contain rounded-3xl shadow-lg"
            />
          </div>
        </div>
      )}

      <WorkOrderShareModal item={shareItem} onClose={() => setShareItem(null)} />
    </div>
  );
}
