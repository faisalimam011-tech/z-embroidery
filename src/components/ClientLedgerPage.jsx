import React, { useState, useMemo, useRef, useCallback } from 'react';
import {
  ChevronLeft, ChevronRight, X, Users, Wallet, IndianRupee,
  TrendingDown, CheckCircle2, Clock, ShoppingBag, MessageCircle,
  ChevronDown, ChevronUp, Copy, Check, CalendarDays, BookOpen, History,
} from 'lucide-react';
import { identifyMonthFromRange, formatRangeLabel, getMonthRange, getMonthRangeFromParts } from '../utils/dateHelper';
import { billedAmount, canOrderBeSettled } from '../utils/dataIntegrity';
import { computeClientFinance } from '../utils/clientFinance';
import ClientFinanceSummary from './ClientFinanceSummary';

const MONTH_NAMES = [
  'January','February','March','April','May','June',
  'July','August','September','October','November','December',
];
const MONTH_SHORT = [
  'Jan','Feb','Mar','Apr','May','Jun',
  'Jul','Aug','Sep','Oct','Nov','Dec',
];

function formatCurrency(val) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency', currency: 'INR', maximumFractionDigits: 0,
  }).format(val || 0);
}

function formatDay(dateStr) {
  if (!dateStr) return '';
  const [, m, d] = dateStr.split('-');
  return `${d} ${MONTH_SHORT[Number(m) - 1]}`;
}

function buildWhatsAppText(clientName, entries, finance) {
  const inr = (n) => `₹${Math.round(n).toLocaleString('en-IN')}`;
  const lines = [
    `*Khata — ${clientName}*`,
    `📋 Total Work:       ${inr(finance.totalWork)}`,
    `✅ Payment Received: ${inr(finance.received)}`,
    ...(finance.workBalance >= 0
      ? [`💰 Balance Due:      ${inr(finance.workBalance)}`]
      : [`➕ Advance:          ${inr(-finance.workBalance)}`]),
    '',
    '─────────────────────',
  ];

  const sorted = [...entries].sort((a, b) => a.date.localeCompare(b.date));
  sorted.forEach(e => {
    const day = formatDay(e.date);
    if (e.type === 'order') {
      const status = e.data.settled ? '✅' : e.data.status === 'Completed' ? '✔️' : '🔄';
      const orderTotal = billedAmount(e.data);
      lines.push(`${status} ${day} | Order — ₹${Math.round(orderTotal).toLocaleString('en-IN')}`);
      if (e.data.pieces) lines.push(`   ${e.data.pieces} pcs × ₹${Math.round(e.data.price || 0).toLocaleString('en-IN')}${e.data.designNumber ? ` | Design: ${e.data.designNumber}` : ''}`);
    } else {
      lines.push(`💵 ${day} | Payment — ₹${Math.round(e.data.amount || 0).toLocaleString('en-IN')}`);
      if (e.data.paymentMode) lines.push(`   via ${e.data.paymentMode}`);
    }
  });

  lines.push('─────────────────────');
  lines.push(`_Z. Embroidery Pro_`);
  return lines.join('\n');
}

export default function ClientLedgerPage({
  workData = [],
  paymentData = [],
  clientList = [],
  clientPhotos = {},
  dateRange,
  onShiftMonth,
  onSetCurrentMonth,
  onSelectPeriod,
  onClearFilter,
  isLoading,
  onBack,
  defaultClientName = '',
  onToggleCleared,
  allWorkData,
  allPaymentData,
}) {
  // ── month picker state ──────────────────────────────────────────────────────
  const [isPickerOpen, setIsPickerOpen] = useState(false);
  const [pickerYear, setPickerYear] = useState(() => new Date().getFullYear());
  const currentMonthId = identifyMonthFromRange(dateRange?.startDate, dateRange?.endDate);
  const isFiltered = Boolean(dateRange?.startDate || dateRange?.endDate);
  const displayLabel = isFiltered ? formatRangeLabel(dateRange.startDate, dateRange.endDate) : 'All Time';

  // ── client selection ────────────────────────────────────────────────────────
  const [selectedClient, setSelectedClient] = useState(() => {
    if (defaultClientName && clientList.includes(defaultClientName)) return defaultClientName;
    return clientList[0] || '';
  });

  // ── whatsapp / copy state ───────────────────────────────────────────────────
  const [copied, setCopied] = useState(false);

  // ── paid/cleared marking ────────────────────────────────────────────────────
  const [confirmEntry, setConfirmEntry] = useState(null);
  const longPressTimer = useRef(null);

  const startLongPress = useCallback((w) => {
    longPressTimer.current = setTimeout(() => setConfirmEntry(w), 600);
  }, []);

  const cancelLongPress = useCallback(() => {
    clearTimeout(longPressTimer.current);
  }, []);

  const handleContextMenu = useCallback((e, w) => {
    e.preventDefault();
    setConfirmEntry(w);
  }, []);

  // ── data for selected client ────────────────────────────────────────────────
  const clientOrders = useMemo(() =>
    workData.filter(w => w.clientName === selectedClient),
  [workData, selectedClient]);

  const clientPayments = useMemo(() =>
    paymentData.filter(p => p.clientName === selectedClient),
  [paymentData, selectedClient]);

  // Simple figures — same as the dashboard: Due = Work − Received (follows the month filter).
  const totalBilled = useMemo(() => clientOrders.reduce((s, w) => s + billedAmount(w), 0), [clientOrders]);
  const totalPaid = useMemo(() => clientPayments.reduce((s, p) => s + (Number(p.amount) || 0), 0), [clientPayments]);
  const balance = totalBilled - totalPaid;
  const settledPeriod = useMemo(() => clientOrders
    .filter(w => w.settled && canOrderBeSettled(w))
    .reduce((s, w) => s + billedAmount(w), 0), [clientOrders]);
  const settleBalance = totalPaid - settledPeriod;
  const allTimeWork = useMemo(() => (allWorkData ?? workData)
    .filter(w => w.clientName === selectedClient).reduce((s, w) => s + billedAmount(w), 0),
  [allWorkData, workData, selectedClient]);
  const allTimeRecv = useMemo(() => (allPaymentData ?? paymentData)
    .filter(p => p.clientName === selectedClient).reduce((s, p) => s + (Number(p.amount) || 0), 0),
  [allPaymentData, paymentData, selectedClient]);
  const allTimeDue = allTimeWork - allTimeRecv;

  // Settlement history / monthly ledger details come from the shared engine.
  const finance = useMemo(() => computeClientFinance({
    orders: (allWorkData ?? workData).filter(w => w.clientName === selectedClient),
    payments: (allPaymentData ?? paymentData).filter(p => p.clientName === selectedClient),
    range: isFiltered ? dateRange : null,
  }), [allWorkData, allPaymentData, workData, paymentData, selectedClient, dateRange, isFiltered]);

  const [historyOpen, setHistoryOpen] = useState(false);

  // ── combined timeline entries ───────────────────────────────────────────────
  const allEntries = useMemo(() => {
    const orders = clientOrders.map(w => ({ type: 'order', date: w.date || '', data: w }));
    const payments = clientPayments.map(p => ({ type: 'payment', date: p.date || '', data: p }));
    return [...orders, ...payments].sort((a, b) => b.date.localeCompare(a.date));
  }, [clientOrders, clientPayments]);

  // ── whatsapp share ──────────────────────────────────────────────────────────
  const handleShareWhatsApp = () => {
    const text = buildWhatsAppText(selectedClient, allEntries, finance);
    const encoded = encodeURIComponent(text);
    window.open(`https://wa.me/?text=${encoded}`, '_blank');
  };

  const handleCopyText = async () => {
    const text = buildWhatsAppText(selectedClient, allEntries, finance);
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // fallback
    }
  };

  // ── picker helpers ──────────────────────────────────────────────────────────
  const handlePickMonth = (monthIndex) => {
    const range = getMonthRangeFromParts(pickerYear, monthIndex);
    onSelectPeriod(range.startDate, range.endDate);
    setIsPickerOpen(false);
  };

  return (
    <div className="min-h-screen bg-app-bg pb-28">
      {/* Header */}
      <div className="bg-app-bg sticky top-0 z-20 px-4 py-3">
        <div className="max-w-2xl mx-auto">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onBack}
              aria-label="Back"
              className="w-10 h-10 rounded-full bg-app-surface flex items-center justify-center active:scale-95 transition-all shrink-0 cursor-pointer"
            >
              <ChevronLeft className="w-5 h-5 text-t-primary" />
            </button>
            <div className="w-10 h-10 rounded-xl bg-hero text-pop flex items-center justify-center shrink-0">
              <BookOpen className="w-5 h-5" />
            </div>
            <div className="flex-1 min-w-0">
              <h2 className="text-base font-bold text-t-primary leading-tight">Client Khata</h2>
              <p className="text-t11 text-t-muted">Ledger · Balance · Payments</p>
            </div>
            {/* WhatsApp share */}
            <button
              type="button"
              onClick={handleShareWhatsApp}
              className="flex items-center justify-center gap-1.5 h-10 px-3.5 rounded-full bg-emerald-500 text-white text-xs font-semibold active:scale-95 transition-all cursor-pointer"
            >
              <MessageCircle className="w-4 h-4" />
              <span className="hidden sm:inline">WhatsApp</span>
            </button>
            <button
              type="button"
              onClick={handleCopyText}
              className="w-10 h-10 rounded-full bg-field flex items-center justify-center active:scale-95 transition-all cursor-pointer"
              title="Copy as text"
            >
              {copied ? <Check className="w-4 h-4 text-emerald-500" /> : <Copy className="w-4 h-4 text-t-secondary" />}
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-4 pt-2 space-y-5">
        {/* Month Navigator */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onShiftMonth(-1)}
            disabled={isLoading}
            aria-label="Previous month"
            className="w-10 h-10 rounded-full bg-app-surface flex items-center justify-center active:scale-95 transition-all disabled:opacity-40 cursor-pointer shrink-0"
          >
            <ChevronLeft className="w-4 h-4 text-t-primary" />
          </button>

          <button
            type="button"
            onClick={() => { setPickerYear(new Date().getFullYear()); setIsPickerOpen(v => !v); }}
            className="flex-1 h-10 flex items-center justify-center gap-2 px-3 rounded-full bg-app-surface text-t13 font-semibold text-t-primary active:scale-[0.99] transition-all cursor-pointer"
          >
            <CalendarDays className="w-4 h-4 text-accent" />
            {displayLabel}
            <ChevronDown className="w-3.5 h-3.5 text-t-muted" />
          </button>

          <button
            type="button"
            onClick={() => onShiftMonth(1)}
            disabled={isLoading}
            aria-label="Next month"
            className="w-10 h-10 rounded-full bg-app-surface flex items-center justify-center active:scale-95 transition-all disabled:opacity-40 cursor-pointer shrink-0"
          >
            <ChevronRight className="w-4 h-4 text-t-primary" />
          </button>

          {currentMonthId && (
            <button
              type="button"
              onClick={() => { onSetCurrentMonth(); }}
              className="h-10 px-4 rounded-full bg-accent text-accent-text text-xs font-semibold active:scale-95 transition-all cursor-pointer shrink-0"
            >
              Today
            </button>
          )}
          {!currentMonthId && dateRange.startDate && (
            <button
              type="button"
              onClick={onClearFilter}
              className="h-10 px-4 rounded-full bg-rose-50 text-rose-600 text-xs font-semibold active:scale-95 transition-all cursor-pointer shrink-0"
            >
              All
            </button>
          )}
        </div>

        {/* Month Picker Modal */}
        {isPickerOpen && (
          <div className="bg-app-surface rounded-3xl p-4 shadow-lg">
            <div className="flex items-center justify-between mb-3">
              <button type="button" onClick={() => setPickerYear(y => y - 1)} className="w-10 h-10 rounded-full bg-field flex items-center justify-center cursor-pointer"><ChevronLeft className="w-4 h-4 text-t-primary" /></button>
              <span className="text-base font-bold text-t-primary">{pickerYear}</span>
              <button type="button" onClick={() => setPickerYear(y => y + 1)} className="w-10 h-10 rounded-full bg-field flex items-center justify-center cursor-pointer"><ChevronRight className="w-4 h-4 text-t-primary" /></button>
            </div>
            <div className="grid grid-cols-4 gap-2">
              {MONTH_NAMES.map((name, idx) => {
                const range = getMonthRangeFromParts(pickerYear, idx);
                const isSelected = dateRange.startDate === range.startDate;
                return (
                  <button
                    key={name}
                    type="button"
                    onClick={() => handlePickMonth(idx)}
                    className={`py-2.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                      isSelected ? 'bg-accent text-accent-text' : 'bg-field text-t-secondary'
                    }`}
                  >
                    {MONTH_SHORT[idx]}
                  </button>
                );
              })}
            </div>
            <button type="button" onClick={() => { onClearFilter(); setIsPickerOpen(false); }} className="mt-3 w-full py-2.5 rounded-full bg-tint text-xs font-semibold text-pop-dark active:scale-[0.99] transition-all cursor-pointer">
              Show All Time
            </button>
          </div>
        )}

        {/* Client Selector Chips */}
        <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide -mx-1 px-1">
          {clientList.map(name => (
            <button
              key={name}
              type="button"
              onClick={() => setSelectedClient(name)}
              className={`flex items-center gap-2 pl-2 pr-3.5 py-2 rounded-full text-xs font-semibold whitespace-nowrap transition-all cursor-pointer shrink-0 active:scale-95 ${
                selectedClient === name
                  ? 'bg-accent text-accent-text'
                  : 'bg-app-surface text-t-secondary'
              }`}
            >
              {clientPhotos[name] ? (
                <img src={clientPhotos[name]} alt={name} className="w-6 h-6 rounded-full object-cover shrink-0" />
              ) : (
                <span className="w-6 h-6 rounded-full bg-tint text-accent flex items-center justify-center text-t10 font-bold shrink-0">{name.charAt(0)}</span>
              )}
              {name}
            </button>
          ))}
        </div>

        {/* Khata Summary — Work, Received, Due (Work − Received) */}
        {selectedClient && (
          <div className="bg-app-surface rounded-3xl p-4 space-y-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-tint text-accent flex items-center justify-center shrink-0">
                <Wallet className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-bold text-t-primary truncate">{selectedClient} — Khata Summary</p>
                <p className="text-t10 font-semibold text-t-muted uppercase tracking-widest">{displayLabel}</p>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div className="bg-tint rounded-2xl px-2 py-3 flex flex-col items-center gap-1">
                <span className="text-t10 font-medium text-t-muted leading-none">Work</span>
                <span className="text-sm font-bold text-t-primary tabular-nums">{formatCurrency(totalBilled)}</span>
              </div>
              <div className="bg-emerald-50 rounded-2xl px-2 py-3 flex flex-col items-center gap-1">
                <span className="text-t10 font-medium text-emerald-600 leading-none">Received</span>
                <span className="text-sm font-bold text-emerald-800 tabular-nums">{formatCurrency(totalPaid)}</span>
              </div>
              <div className={`rounded-2xl px-2 py-3 flex flex-col items-center gap-1 ${
                balance > 0 ? 'bg-rose-50' : balance < 0 ? 'bg-blue-50' : 'bg-emerald-50'
              }`}>
                <span className={`text-t10 font-medium leading-none ${balance > 0 ? 'text-rose-500' : balance < 0 ? 'text-blue-500' : 'text-emerald-600'}`}>
                  {balance < 0 ? 'Advance' : isFiltered ? 'Month Due' : 'Total Due'}
                </span>
                <span className={`text-sm font-bold tabular-nums ${balance > 0 ? 'text-rose-700' : balance < 0 ? 'text-blue-700' : 'text-emerald-700'}`}>
                  {formatCurrency(Math.abs(balance))}
                </span>
              </div>
            </div>

            {isFiltered && (
              <div className={`flex items-center justify-between px-4 py-3 rounded-2xl ${
                allTimeDue > 0 ? 'bg-rose-50' : allTimeDue < 0 ? 'bg-blue-50' : 'bg-emerald-50'
              }`}>
                <span className="text-t11 font-semibold text-t-secondary">Total Due (All Time)</span>
                <span className={`text-sm font-bold tabular-nums ${allTimeDue > 0 ? 'text-rose-700' : allTimeDue < 0 ? 'text-blue-700' : 'text-emerald-700'}`}>
                  {allTimeDue < 0 ? `Advance ${formatCurrency(Math.abs(allTimeDue))}` : formatCurrency(allTimeDue)}
                </span>
              </div>
            )}

            <div className="bg-tint rounded-2xl px-4 py-3">
              <div className="flex items-center justify-between">
                <span className="text-t11 font-semibold text-t-secondary">Work Settled</span>
                <span className="text-sm font-bold text-accent tabular-nums">{formatCurrency(settledPeriod)}</span>
              </div>
              <div className={`mt-2 rounded-xl px-3 py-2 text-t11 leading-snug ${settleBalance >= 0 ? 'bg-emerald-50 text-emerald-800' : 'bg-amber-200 text-amber-900'}`}>
                <span className="font-medium">
                  Payment Recv {formatCurrency(totalPaid)} − Work Settled {formatCurrency(settledPeriod)} =
                </span>{' '}
                <span className="font-semibold tabular-nums">{settleBalance < 0 ? '−' : ''}{formatCurrency(Math.abs(settleBalance))}</span>
                <span className="block text-t10 opacity-80">Bal for settle work (info only)</span>
              </div>
            </div>

            <ClientFinanceSummary finance={finance} periodLabel={displayLabel} monthlyOnly />

            {finance.settlements.length > 0 && (
              <div>
                <button
                  type="button"
                  onClick={() => setHistoryOpen(v => !v)}
                  aria-expanded={historyOpen}
                  className="w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-2xl bg-tint text-xs font-semibold text-t-primary active:scale-[0.99] transition-all cursor-pointer"
                >
                  <span className="flex items-center gap-2.5">
                    <span className="w-8 h-8 rounded-xl bg-app-surface text-accent flex items-center justify-center shrink-0">
                      <History className="w-4 h-4" />
                    </span>
                    <span>Settlement History ({finance.settlements.length})</span>
                  </span>
                  <ChevronDown className={`w-4 h-4 text-t-muted transition-transform ${historyOpen ? 'rotate-180' : ''}`} />
                </button>
                {historyOpen && (
                  <div className="mt-2 space-y-2">
                    {[...finance.settlements].reverse().map((st, stIdx) => (
                      <div key={st.id} className={`rounded-2xl px-4 py-3 text-t11 ${stIdx % 2 === 0 ? 'bg-app-surface' : 'bg-tint'}`}>
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-t-primary">
                            {st.date ? formatDay(st.date) : 'No date'}{st.dateEstimated ? ' (est.)' : ''} · {st.orderCount} work{st.orderCount !== 1 ? 's' : ''}
                          </span>
                          <span className={`px-2.5 py-0.5 rounded-full text-t10 font-semibold ${
                            st.status === 'Fully Paid' ? 'bg-emerald-50 text-emerald-700'
                            : st.status === 'Partially Paid' ? 'bg-amber-200 text-amber-900'
                            : 'bg-rose-50 text-rose-700'
                          }`}>{st.status}</span>
                        </div>
                        <div className="mt-1 grid grid-cols-3 gap-2 text-t-muted">
                          <span>Settled <b className="font-medium text-t-primary">{formatCurrency(st.amount)}</b></span>
                          <span>Applied <b className="font-medium text-emerald-700">{formatCurrency(st.applied)}</b></span>
                          <span>Left <b className={`font-medium ${st.outstanding > 0 ? 'text-rose-600' : 'text-t-primary'}`}>{formatCurrency(st.outstanding)}</b></span>
                        </div>
                      </div>
                    ))}
                    <p className="px-2 py-1 text-t10 text-t-muted">
                      Payments are applied to the oldest settlement first. Payment records are never changed by settlement.
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Timeline */}
        {selectedClient && (
          <div className="space-y-3">
            <div className="flex items-center gap-3 px-1">
              <div className="w-10 h-10 rounded-xl bg-tint text-accent flex items-center justify-center shrink-0">
                <History className="w-5 h-5" />
              </div>
              <p className="text-base font-bold text-t-primary">
                Transaction History {displayLabel !== 'All Time' ? <span className="text-xs font-semibold text-pop-dark">— {displayLabel}</span> : ''}
              </p>
            </div>

            {allEntries.length === 0 ? (
              <div className="py-12 text-center bg-app-surface rounded-2xl">
                <div className="w-12 h-12 rounded-xl bg-tint text-accent flex items-center justify-center mx-auto mb-2">
                  <Users className="w-6 h-6" />
                </div>
                <p className="text-sm font-medium text-t-secondary">No transactions</p>
                <p className="text-t11 text-t-muted mt-1">No records for this client in selected period.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {allEntries.map((entry, idx) => {
                  const tinted = idx % 2 === 1;
                  if (entry.type === 'order') {
                    const w = entry.data;
                    const isSettled = w.settled;
                    const isCleared = !isSettled && w.isCleared;
                    const isCompleted = w.status === 'Completed';
                    return (
                      <div
                        key={`order-${w.id}-${idx}`}
                        className={`flex items-start gap-3 p-4 rounded-2xl select-none ${tinted ? 'bg-tint' : 'bg-app-surface'}`}
                        onPointerDown={() => !isSettled && startLongPress(w)}
                        onPointerUp={cancelLongPress}
                        onPointerLeave={cancelLongPress}
                        onPointerCancel={cancelLongPress}
                        onContextMenu={(e) => !isSettled && handleContextMenu(e, w)}
                      >
                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                          isSettled ? 'bg-emerald-50'
                          : isCleared ? 'bg-slate-100'
                          : tinted ? 'bg-app-surface' : 'bg-tint'
                        }`}>
                          {isSettled
                            ? <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                            : <ShoppingBag className={`w-5 h-5 ${isCleared ? 'text-slate-400' : 'text-accent'}`} />}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-t13 font-bold text-t-primary">
                              Work Order — {formatDay(w.date)}
                            </p>
                            <span className={`text-sm font-bold shrink-0 ${
                              isSettled ? 'text-emerald-600'
                              : isCleared ? 'line-through text-slate-400'
                              : 'text-rose-600'
                            }`}>
                              {formatCurrency(billedAmount(w))}
                            </span>
                          </div>
                          {w.pieces > 0 && w.price > 0 && (
                            <p className="text-t11 text-t-muted mt-0.5">
                              {w.pieces} pcs × ₹{Number(w.price).toLocaleString('en-IN')}
                            </p>
                          )}
                          <div className="flex flex-wrap gap-1.5 mt-2">
                            {w.designNumber && (
                              <span className="text-t10 bg-field text-t-secondary px-2.5 py-0.5 rounded-full font-mono font-semibold">{w.designNumber}</span>
                            )}
                            {w.addaNumber && (
                              <span className="text-t10 bg-field text-t-secondary px-2.5 py-0.5 rounded-full font-semibold">Adda {w.addaNumber}</span>
                            )}
                            <span className={`text-t10 px-2.5 py-0.5 rounded-full font-semibold ${
                              isCompleted ? 'bg-sky-50 text-sky-700'
                              : 'bg-amber-200 text-amber-900'
                            }`}>
                              {w.status}
                            </span>
                            <span className={`text-t10 px-2.5 py-0.5 rounded-full font-semibold ${
                              isSettled ? 'bg-emerald-50 text-emerald-700'
                              : isCleared ? 'bg-slate-100 text-slate-500'
                              : 'bg-rose-50 text-rose-700'
                            }`}>
                              {isSettled ? 'Settled' : isCleared ? 'Cleared ✓' : 'Unsettled'}
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  } else {
                    const p = entry.data;
                    return (
                      <div key={`pay-${p.id}-${idx}`} className={`flex items-start gap-3 p-4 rounded-2xl ${tinted ? 'bg-tint' : 'bg-app-surface'}`}>
                        <div className="w-10 h-10 rounded-xl bg-emerald-50 flex items-center justify-center shrink-0">
                          <Wallet className="w-5 h-5 text-emerald-600" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-t13 font-bold text-emerald-700">
                              Payment — {formatDay(p.date)}
                            </p>
                            <span className="text-sm font-bold text-emerald-600 shrink-0">
                              +{formatCurrency(p.amount)}
                            </span>
                          </div>
                          <div className="flex flex-wrap gap-1.5 mt-2">
                            {p.paymentMode && (
                              <span className="text-t10 bg-emerald-50 text-emerald-700 px-2.5 py-0.5 rounded-full font-semibold">{p.paymentMode}</span>
                            )}
                            {p.notes && (
                              <span className="text-t10 bg-field text-t-secondary px-2.5 py-0.5 rounded-full truncate max-w-[160px]">{p.notes}</span>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  }
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {/* ── Paid / Unpaid confirmation ──────────────────────────────────────── */}
      {confirmEntry && (
        <div
          className="fixed inset-0 z-[300] flex items-center justify-center p-4 bg-black/40"
          onClick={() => setConfirmEntry(null)}
        >
          <div
            className="bg-app-surface rounded-3xl p-5 max-w-xs w-full shadow-lg animate-in fade-in zoom-in-95 duration-150"
            onClick={e => e.stopPropagation()}
          >
            <div className="w-12 h-12 rounded-xl bg-tint text-accent flex items-center justify-center mb-3">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <p className="text-base font-bold text-t-primary mb-0.5">
              {confirmEntry.isCleared ? 'Mark as Unpaid?' : 'Mark as Paid / Cleared?'}
            </p>
            <p className="text-xs text-t-secondary mb-4">
              {formatCurrency(billedAmount(confirmEntry))}
              {confirmEntry.addaNumber ? ` · Adda ${confirmEntry.addaNumber}` : ''}
              {confirmEntry.date ? ` · ${formatDay(confirmEntry.date)}` : ''}
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => setConfirmEntry(null)}
                className="flex-1 py-3 rounded-full text-sm font-semibold text-t-primary bg-field active:scale-95 transition-all"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  onToggleCleared?.(confirmEntry);
                  setConfirmEntry(null);
                }}
                className={`flex-1 py-3 rounded-full text-sm font-semibold text-white active:scale-95 transition-all ${
                  confirmEntry.isCleared
                    ? 'bg-rose-500 hover:bg-rose-600'
                    : 'bg-emerald-500 hover:bg-emerald-600'
                }`}
              >
                {confirmEntry.isCleared ? 'Mark Unpaid' : 'Mark Paid ✓'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
