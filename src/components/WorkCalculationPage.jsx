import React, { useState, useMemo } from 'react';
import { ChevronLeft, Calculator } from 'lucide-react';
import { STATUS_OPTIONS } from './StatusBadge';

function WhatsAppIcon({ className = 'w-4 h-4' }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor">
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
    </svg>
  );
}

const CALC_TABS = ['Submitted', 'Complete', 'In Progress', 'Pending', 'Not Started', 'Cutting'];

const TAB_STYLES = {
  Submitted:    { active: 'bg-blue-500 text-white',    dot: 'bg-blue-500' },
  Complete:     { active: 'bg-emerald-500 text-white', dot: 'bg-emerald-500' },
  'In Progress':{ active: 'bg-amber-500 text-white',   dot: 'bg-amber-500' },
  Pending:      { active: 'bg-rose-400 text-white',    dot: 'bg-rose-400' },
  'Not Started':{ active: 'bg-slate-400 text-white',   dot: 'bg-slate-400' },
  Cutting:      { active: 'bg-violet-500 text-white',  dot: 'bg-violet-500' },
};

const MONTH_NAMES = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

function toYYYYMM(date) {
  return date.toISOString().slice(0, 7);
}

function formatINR(val) {
  return '₹' + Number(val || 0).toLocaleString('en-IN');
}

function getMonthOptions(workData) {
  const set = new Set();
  workData.forEach(w => { if (w.date) set.add(w.date.slice(0, 7)); });
  const current = toYYYYMM(new Date());
  set.add(current);
  return Array.from(set).sort((a, b) => b.localeCompare(a));
}

function monthLabel(ym) {
  const [y, m] = ym.split('-');
  return `${MONTH_NAMES[Number(m) - 1]} ${y}`;
}

export default function WorkCalculationPage({ workData = [], clientList = [], onBack }) {
  const [activeTab, setActiveTab] = useState('Submitted');
  const [filterMonth, setFilterMonth] = useState(toYYYYMM(new Date()));
  const [filterClient, setFilterClient] = useState('All');

  const monthOptions = useMemo(() => getMonthOptions(workData), [workData]);

  // Derive client list from workData if not passed
  const clients = useMemo(() => {
    const fromData = [...new Set(workData.map(w => w.clientName).filter(Boolean))].sort();
    return clientList.length ? clientList : fromData;
  }, [workData, clientList]);

  const filtered = useMemo(() =>
    workData.filter(w =>
      w.status === activeTab &&
      !w.settled &&
      (filterMonth === 'all' || (w.date || '').startsWith(filterMonth)) &&
      (filterClient === 'All' || w.clientName === filterClient)
    ).sort((a, b) => new Date(b.date) - new Date(a.date)),
  [workData, activeTab, filterMonth, filterClient]);

  const totalPieces = filtered.reduce((s, w) => s + (Number(w.pieces) || 0), 0);
  const totalAmount = filtered.reduce((s, w) => s + (Number(w.totalPrice) || 0), 0);

  const tabStyle = TAB_STYLES[activeTab] || TAB_STYLES['Not Started'];

  const handleWhatsApp = () => {
    const clientLabel = filterClient === 'All' ? 'All Clients' : filterClient;
    const monthLabel2 = filterMonth === 'all' ? 'All Time' : monthLabel(filterMonth);

    const lines = [
      '*Z. EMBROIDERY*',
      `*${activeTab} Work — Pending Payment*`,
      '',
      `Client: ${clientLabel}`,
      `Period: ${monthLabel2}`,
      '',
      '*Work List:*',
      '',
    ];

    filtered.forEach((w, idx) => {
      const label = w.addaNumber ? `Adda #${w.addaNumber}` : w.designNumber ? `Design #${w.designNumber}` : `Work #${idx + 1}`;
      lines.push(`${idx + 1}. ${label}`);
      if (w.date) lines.push(`   Date: ${w.date}`);
      lines.push(`   Pieces: ${Number(w.pieces || 0).toLocaleString('en-IN')}`);
      if (Number(w.price) > 0) lines.push(`   Rate: ₹${Number(w.price).toLocaleString('en-IN')}`);
      lines.push(`   Amount: ₹${Number(w.totalPrice || 0).toLocaleString('en-IN')}`);
      if (idx < filtered.length - 1) lines.push('');
    });

    lines.push('');
    lines.push('─────────────────────');
    lines.push(`*Total Orders: ${filtered.length}*`);
    lines.push(`*Total Pieces: ${totalPieces.toLocaleString('en-IN')} pcs*`);
    lines.push(`*Total Amount: ₹${totalAmount.toLocaleString('en-IN')}*`);
    lines.push('─────────────────────');
    lines.push('');
    lines.push('Thank you,');
    lines.push('Z. Embroidery');

    const text = lines.join('\n');
    const encoded = encodeURIComponent(text);
    window.open(`https://wa.me/?text=${encoded}`, '_blank');
  };

  return (
    <div className="min-h-screen bg-app-bg pb-28">
      {/* Sticky Header */}
      <div className="bg-app-bg sticky top-0 z-20 px-4 pt-3 pb-3 border-b border-app-surface/60">
        <div className="max-w-2xl mx-auto">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onBack}
              className="w-10 h-10 rounded-full bg-app-surface text-accent flex items-center justify-center active:scale-95 transition-all cursor-pointer shrink-0"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <div className="flex-1 min-w-0">
              <h2 className="text-lg font-bold text-t-primary leading-tight flex items-center gap-2">
                <Calculator className="w-4 h-4 text-accent" />
                Work Calculation
              </h2>
              <p className="text-xs text-t-muted">Status-wise totals · Filter by month</p>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-4 pt-4 space-y-4">

        {/* Status Tabs */}
        <div className="flex gap-2 overflow-x-auto pb-1 -mx-4 px-4 lg:mx-0 lg:px-0">
          {CALC_TABS.map(tab => {
            const style = TAB_STYLES[tab];
            const isActive = activeTab === tab;
            return (
              <button
                key={tab}
                type="button"
                onClick={() => setActiveTab(tab)}
                className={`px-4 py-2 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 transition-all active:scale-95 flex items-center gap-1.5 ${
                  isActive ? style.active : 'bg-field text-t-secondary'
                }`}
              >
                <span className={`w-2 h-2 rounded-full ${isActive ? 'bg-white/70' : style.dot}`} />
                {tab}
              </button>
            );
          })}
        </div>

        {/* Filters Row: Client + Month */}
        <div className="grid grid-cols-2 gap-3">
          <div className="flex flex-col gap-1">
            <label className="text-xs font-semibold text-t-muted">Client</label>
            <select
              value={filterClient}
              onChange={e => setFilterClient(e.target.value)}
              className="bg-field text-t-primary rounded-xl px-3 py-2 text-sm font-medium focus:outline-none appearance-none w-full"
            >
              <option value="All">All Clients</option>
              {clients.map(c => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs font-semibold text-t-muted">Month</label>
            <select
              value={filterMonth}
              onChange={e => setFilterMonth(e.target.value)}
              className="bg-field text-t-primary rounded-xl px-3 py-2 text-sm font-medium focus:outline-none appearance-none w-full"
            >
              <option value="all">All Time</option>
              {monthOptions.map(ym => (
                <option key={ym} value={ym}>{monthLabel(ym)}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Summary Card */}
        <div className={`rounded-2xl p-4 flex items-center justify-between gap-4 ${tabStyle.active}`}>
          <div>
            <p className="text-xs font-medium opacity-80">
              {activeTab} · Unsettled · {filterClient === 'All' ? 'All Clients' : filterClient}
            </p>
            <p className="text-2xl font-bold leading-tight">{formatINR(totalAmount)}</p>
            <p className="text-xs opacity-80 mt-0.5">{filtered.length} orders · {totalPieces.toLocaleString('en-IN')} pcs</p>
          </div>
          <Calculator className="w-10 h-10 opacity-20" />
        </div>

        {/* WhatsApp Share Button */}
        {filtered.length > 0 && (
          <button
            type="button"
            onClick={handleWhatsApp}
            className="w-full flex items-center justify-center gap-2.5 py-3 rounded-2xl bg-[#25D366] text-white text-sm font-bold active:scale-95 transition-all"
          >
            <WhatsAppIcon className="w-5 h-5" />
            Share List on WhatsApp
          </button>
        )}

        {/* Work List */}
        {filtered.length === 0 ? (
          <div className="text-center py-12 text-t-muted text-sm">
            No unsettled {activeTab.toLowerCase()} work found{filterMonth !== 'all' ? ` in ${monthLabel(filterMonth)}` : ''}.
          </div>
        ) : (
          <div className="bg-app-surface rounded-2xl overflow-hidden">
            {filtered.map((w, idx) => (
              <div
                key={w.id}
                className={`flex items-center gap-3 px-4 py-3 ${idx < filtered.length - 1 ? 'border-b border-app-bg' : ''}`}
              >
                {/* Thumbnail */}
                <div className="w-11 h-11 rounded-xl bg-field shrink-0 overflow-hidden">
                  {w.imageUrl ? (
                    <img
                      src={w.imageUrl}
                      alt="design"
                      className="w-full h-full object-cover"
                      loading="lazy"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-t-muted text-[10px] font-semibold">
                      {w.designNumber || '—'}
                    </div>
                  )}
                </div>

                {/* Info */}
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-t-primary truncate">{w.clientName}</p>
                  <div className="flex items-center gap-2 text-xs text-t-muted mt-0.5">
                    <span>Adda: <strong className="text-t-primary">{w.addaNumber || '—'}</strong></span>
                    {w.date && <span className="text-t-muted/60">· {w.date}</span>}
                  </div>
                </div>

                {/* Numbers */}
                <div className="text-right shrink-0">
                  <p className="text-sm font-bold text-t-primary">{formatINR(w.totalPrice)}</p>
                  <p className="text-xs text-t-muted">{Number(w.pieces || 0).toLocaleString('en-IN')} pcs</p>
                </div>
              </div>
            ))}

            {/* Footer Total */}
            <div className="flex items-center justify-between px-4 py-3 bg-tint border-t border-app-bg">
              <span className="text-xs font-bold text-t-secondary uppercase tracking-wide">Total</span>
              <div className="text-right">
                <p className="text-base font-bold text-t-primary">{formatINR(totalAmount)}</p>
                <p className="text-xs text-t-muted">{totalPieces.toLocaleString('en-IN')} pcs · {filtered.length} orders</p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
