import React, { useState, useMemo } from 'react';
import {
  ChevronLeft, ChevronRight, X, Users, Wallet, IndianRupee,
  TrendingDown, CheckCircle2, Clock, ShoppingBag, MessageCircle,
  ChevronDown, ChevronUp, Copy, Check,
} from 'lucide-react';
import { identifyMonthFromRange, formatRangeLabel, getMonthRange, getMonthRangeFromParts } from '../utils/dateHelper';
import { billedAmount } from '../utils/dataIntegrity';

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

function buildWhatsAppText(clientName, entries, totalBilled, totalPaid, balance) {
  const lines = [
    `*Khata — ${clientName}*`,
    `📋 Total Billed: ₹${Math.round(totalBilled).toLocaleString('en-IN')}`,
    `✅ Total Paid:   ₹${Math.round(totalPaid).toLocaleString('en-IN')}`,
    `💰 Balance Due:  ₹${Math.round(balance).toLocaleString('en-IN')}`,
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
}) {
  // ── month picker state ──────────────────────────────────────────────────────
  const [isPickerOpen, setIsPickerOpen] = useState(false);
  const [pickerYear, setPickerYear] = useState(() => new Date().getFullYear());
  const currentMonthId = identifyMonthFromRange(dateRange);
  const displayLabel = currentMonthId ? formatRangeLabel(dateRange) : 'All Time';

  // ── client selection ────────────────────────────────────────────────────────
  const [selectedClient, setSelectedClient] = useState(() => {
    if (defaultClientName && clientList.includes(defaultClientName)) return defaultClientName;
    return clientList[0] || '';
  });

  // ── whatsapp / copy state ───────────────────────────────────────────────────
  const [copied, setCopied] = useState(false);

  // ── data for selected client ────────────────────────────────────────────────
  const clientOrders = useMemo(() =>
    workData.filter(w => w.clientName === selectedClient),
  [workData, selectedClient]);

  const clientPayments = useMemo(() =>
    paymentData.filter(p => p.clientName === selectedClient),
  [paymentData, selectedClient]);

  const totalBilled = useMemo(() =>
    clientOrders.reduce((s, w) => s + billedAmount(w), 0),
  [clientOrders]);

  const totalPaid = useMemo(() =>
    clientPayments.reduce((s, p) => s + (Number(p.amount) || 0), 0),
  [clientPayments]);

  const balance = totalBilled - totalPaid;

  // ── combined timeline entries ───────────────────────────────────────────────
  const allEntries = useMemo(() => {
    const orders = clientOrders.map(w => ({ type: 'order', date: w.date || '', data: w }));
    const payments = clientPayments.map(p => ({ type: 'payment', date: p.date || '', data: p }));
    return [...orders, ...payments].sort((a, b) => b.date.localeCompare(a.date));
  }, [clientOrders, clientPayments]);

  // ── whatsapp share ──────────────────────────────────────────────────────────
  const handleShareWhatsApp = () => {
    const text = buildWhatsAppText(selectedClient, allEntries, totalBilled, totalPaid, balance);
    const encoded = encodeURIComponent(text);
    window.open(`https://wa.me/?text=${encoded}`, '_blank');
  };

  const handleCopyText = async () => {
    const text = buildWhatsAppText(selectedClient, allEntries, totalBilled, totalPaid, balance);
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
      <div className="bg-app-surface border-b border-app-border sticky top-0 z-20 px-4 py-3">
        <div className="max-w-2xl mx-auto">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onBack}
              className="p-2 rounded-xl hover:bg-app-bg transition-colors shrink-0 cursor-pointer"
            >
              <ChevronLeft className="w-5 h-5 text-t-secondary" />
            </button>
            <div className="flex-1 min-w-0">
              <h2 className="text-[15px] font-bold text-t-primary">Client Khata</h2>
              <p className="text-[11px] text-t-muted">Ledger · Balance · Payments</p>
            </div>
            {/* WhatsApp share */}
            <button
              type="button"
              onClick={handleShareWhatsApp}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500 text-white text-xs font-semibold hover:bg-emerald-600 active:scale-95 transition-all cursor-pointer"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">WhatsApp</span>
            </button>
            <button
              type="button"
              onClick={handleCopyText}
              className="p-2 rounded-xl hover:bg-app-bg border border-app-border transition-colors cursor-pointer"
              title="Copy as text"
            >
              {copied ? <Check className="w-4 h-4 text-emerald-500" /> : <Copy className="w-4 h-4 text-t-muted" />}
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-4 pt-4 space-y-4">
        {/* Month Navigator */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onShiftMonth(-1)}
            disabled={isLoading}
            className="p-2 rounded-xl hover:bg-app-surface border border-app-border transition-colors disabled:opacity-40 cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4 text-t-secondary" />
          </button>

          <button
            type="button"
            onClick={() => { setPickerYear(new Date().getFullYear()); setIsPickerOpen(v => !v); }}
            className="flex-1 flex items-center justify-center gap-2 py-2 px-3 rounded-xl bg-app-surface border border-app-border text-[13px] font-semibold text-t-primary hover:border-accent/40 transition-colors cursor-pointer"
          >
            {displayLabel}
            <ChevronDown className="w-3.5 h-3.5 text-t-muted" />
          </button>

          <button
            type="button"
            onClick={() => onShiftMonth(1)}
            disabled={isLoading}
            className="p-2 rounded-xl hover:bg-app-surface border border-app-border transition-colors disabled:opacity-40 cursor-pointer"
          >
            <ChevronRight className="w-4 h-4 text-t-secondary" />
          </button>

          {currentMonthId && (
            <button
              type="button"
              onClick={() => { onSetCurrentMonth(); }}
              className="px-3 py-2 rounded-xl bg-accent-soft text-accent text-xs font-semibold border border-accent/20 hover:bg-accent hover:text-white transition-colors cursor-pointer"
            >
              Today
            </button>
          )}
          {!currentMonthId && dateRange.startDate && (
            <button
              type="button"
              onClick={onClearFilter}
              className="px-3 py-2 rounded-xl bg-rose-50 text-rose-600 text-xs font-semibold border border-rose-200 hover:bg-rose-100 transition-colors cursor-pointer"
            >
              All
            </button>
          )}
        </div>

        {/* Month Picker Modal */}
        {isPickerOpen && (
          <div className="bg-app-surface border border-app-border rounded-2xl p-4 shadow-xl">
            <div className="flex items-center justify-between mb-3">
              <button type="button" onClick={() => setPickerYear(y => y - 1)} className="p-1.5 rounded-lg hover:bg-app-bg cursor-pointer"><ChevronLeft className="w-4 h-4 text-t-secondary" /></button>
              <span className="text-[13px] font-bold text-t-primary">{pickerYear}</span>
              <button type="button" onClick={() => setPickerYear(y => y + 1)} className="p-1.5 rounded-lg hover:bg-app-bg cursor-pointer"><ChevronRight className="w-4 h-4 text-t-secondary" /></button>
            </div>
            <div className="grid grid-cols-4 gap-1.5">
              {MONTH_NAMES.map((name, idx) => {
                const range = getMonthRangeFromParts(pickerYear, idx);
                const isSelected = dateRange.startDate === range.startDate;
                return (
                  <button
                    key={name}
                    type="button"
                    onClick={() => handlePickMonth(idx)}
                    className={`py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                      isSelected ? 'bg-accent text-white' : 'hover:bg-app-bg text-t-secondary'
                    }`}
                  >
                    {MONTH_SHORT[idx]}
                  </button>
                );
              })}
            </div>
            <button type="button" onClick={() => { onClearFilter(); setIsPickerOpen(false); }} className="mt-3 w-full py-1.5 rounded-lg text-xs font-semibold text-t-muted hover:bg-app-bg transition-colors cursor-pointer">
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
              className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold whitespace-nowrap border transition-all cursor-pointer shrink-0 ${
                selectedClient === name
                  ? 'bg-accent text-white border-accent shadow-sm'
                  : 'bg-app-surface text-t-secondary border-app-border hover:border-accent/40'
              }`}
            >
              {clientPhotos[name] ? (
                <img src={clientPhotos[name]} alt={name} className="w-4 h-4 rounded-full object-cover shrink-0" />
              ) : (
                <span className="w-4 h-4 rounded-full bg-accent-soft text-accent flex items-center justify-center text-[9px] font-bold shrink-0">{name.charAt(0)}</span>
              )}
              {name}
            </button>
          ))}
        </div>

        {/* Balance Summary Card */}
        {selectedClient && (
          <div className="bg-app-surface border border-app-border rounded-2xl overflow-hidden">
            <div className="px-4 py-3 border-b border-app-border bg-app-bg">
              <p className="text-[12px] font-semibold text-t-muted uppercase tracking-wider">{selectedClient} — Khata Summary</p>
            </div>
            <div className="grid grid-cols-3 divide-x divide-app-border">
              <div className="px-4 py-3 text-center">
                <p className="text-[10px] text-t-muted font-medium uppercase tracking-wide mb-1">Billed</p>
                <p className="text-[15px] font-bold text-t-primary">{formatCurrency(totalBilled)}</p>
                <p className="text-[10px] text-t-muted mt-0.5">{clientOrders.length} order{clientOrders.length !== 1 ? 's' : ''}</p>
              </div>
              <div className="px-4 py-3 text-center">
                <p className="text-[10px] text-t-muted font-medium uppercase tracking-wide mb-1">Paid</p>
                <p className="text-[15px] font-bold text-emerald-600">{formatCurrency(totalPaid)}</p>
                <p className="text-[10px] text-t-muted mt-0.5">{clientPayments.length} payment{clientPayments.length !== 1 ? 's' : ''}</p>
              </div>
              <div className="px-4 py-3 text-center">
                <p className="text-[10px] text-t-muted font-medium uppercase tracking-wide mb-1">Balance</p>
                <p className={`text-[15px] font-bold ${balance > 0 ? 'text-rose-600' : balance < 0 ? 'text-amber-600' : 'text-emerald-600'}`}>
                  {formatCurrency(Math.abs(balance))}
                </p>
                <p className="text-[10px] text-t-muted mt-0.5">
                  {balance > 0 ? 'Due' : balance < 0 ? 'Advance' : 'Clear'}
                </p>
              </div>
            </div>
            {balance !== 0 && (
              <div className={`px-4 py-2 border-t border-app-border text-center text-xs font-semibold ${balance > 0 ? 'bg-rose-50 text-rose-700' : 'bg-amber-50 text-amber-700'}`}>
                {balance > 0
                  ? `${selectedClient} owes ₹${Math.round(Math.abs(balance)).toLocaleString('en-IN')}`
                  : `Advance of ₹${Math.round(Math.abs(balance)).toLocaleString('en-IN')} with ${selectedClient}`}
              </div>
            )}
          </div>
        )}

        {/* Timeline */}
        {selectedClient && (
          <div className="bg-app-surface border border-app-border rounded-2xl overflow-hidden">
            <div className="px-4 py-3 border-b border-app-border bg-app-bg">
              <p className="text-[12px] font-semibold text-t-muted uppercase tracking-wider">
                Transaction History {displayLabel !== 'All Time' ? `— ${displayLabel}` : ''}
              </p>
            </div>

            {allEntries.length === 0 ? (
              <div className="py-12 text-center">
                <Users className="w-8 h-8 text-t-muted mx-auto mb-2 opacity-40" />
                <p className="text-sm font-medium text-t-muted">No transactions</p>
                <p className="text-[11px] text-t-muted mt-1">No records for this client in selected period.</p>
              </div>
            ) : (
              <div className="divide-y divide-app-border">
                {allEntries.map((entry, idx) => {
                  if (entry.type === 'order') {
                    const w = entry.data;
                    const isSettled = w.settled;
                    const isCompleted = w.status === 'Completed';
                    return (
                      <div key={`order-${w.id}-${idx}`} className="flex items-start gap-3 px-4 py-3">
                        <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${
                          isSettled ? 'bg-emerald-50 border border-emerald-200' : 'bg-accent-soft border border-accent/20'
                        }`}>
                          {isSettled
                            ? <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                            : <ShoppingBag className="w-4 h-4 text-accent" />}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-[12px] font-semibold text-t-primary">
                              Work Order — {formatDay(w.date)}
                            </p>
                            <span className={`text-[13px] font-bold shrink-0 ${isSettled ? 'text-emerald-600' : 'text-t-primary'}`}>
                              {formatCurrency(billedAmount(w))}
                            </span>
                          </div>
                          {w.pieces > 0 && w.price > 0 && (
                            <p className="text-[10px] text-t-muted mt-0.5">
                              {w.pieces} pcs × ₹{Number(w.price).toLocaleString('en-IN')}
                            </p>
                          )}
                          <div className="flex flex-wrap gap-1.5 mt-1">
                            {w.designNumber && (
                              <span className="text-[10px] bg-app-bg border border-app-border text-t-muted px-1.5 py-0.5 rounded-md font-mono">{w.designNumber}</span>
                            )}
                            {w.addaNumber && (
                              <span className="text-[10px] bg-app-bg border border-app-border text-t-muted px-1.5 py-0.5 rounded-md">Adda {w.addaNumber}</span>
                            )}
                            <span className={`text-[10px] px-1.5 py-0.5 rounded-md font-medium ${
                              isCompleted ? 'bg-sky-50 text-sky-700'
                              : 'bg-amber-50 text-amber-700'
                            }`}>
                              {w.status}
                            </span>
                            <span className={`text-[10px] px-1.5 py-0.5 rounded-md font-medium ${
                              isSettled ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
                            }`}>
                              {isSettled ? 'Settled' : 'Due'}
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  } else {
                    const p = entry.data;
                    return (
                      <div key={`pay-${p.id}-${idx}`} className="flex items-start gap-3 px-4 py-3">
                        <div className="w-8 h-8 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center shrink-0 mt-0.5">
                          <Wallet className="w-4 h-4 text-emerald-600" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-[12px] font-semibold text-emerald-700">
                              Payment — {formatDay(p.date)}
                            </p>
                            <span className="text-[13px] font-bold text-emerald-600 shrink-0">
                              +{formatCurrency(p.amount)}
                            </span>
                          </div>
                          <div className="flex flex-wrap gap-1.5 mt-1">
                            {p.paymentMode && (
                              <span className="text-[10px] bg-emerald-50 border border-emerald-200 text-emerald-700 px-1.5 py-0.5 rounded-md">{p.paymentMode}</span>
                            )}
                            {p.notes && (
                              <span className="text-[10px] bg-app-bg border border-app-border text-t-muted px-1.5 py-0.5 rounded-md truncate max-w-[160px]">{p.notes}</span>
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
    </div>
  );
}
