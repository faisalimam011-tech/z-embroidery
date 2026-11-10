import React, { useState, useMemo } from 'react';
import { ChevronLeft, TrendingUp, IndianRupee, Users, ShoppingBag, BarChart3, Star, Award, CalendarDays, Wallet } from 'lucide-react';
import { billedAmount } from '../utils/dataIntegrity';

const MONTH_SHORT = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

function formatCurrency(val) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency', currency: 'INR', maximumFractionDigits: 0,
  }).format(val || 0);
}

function getYYYYMM(dateStr) {
  if (!dateStr) return null;
  return dateStr.slice(0, 7); // 'YYYY-MM'
}

function labelFromYYYYMM(yyyymm) {
  if (!yyyymm) return '';
  const [y, m] = yyyymm.split('-');
  return `${MONTH_SHORT[Number(m) - 1]} ${y.slice(2)}`;
}

// Simple horizontal bar using CSS (navy / amber fill on a filled track)
function Bar({ value, max, color = 'bg-accent', label, sublabel }) {
  const pct = max > 0 ? Math.round((value / max) * 100) : 0;
  return (
    <div className="flex items-center gap-3 py-1.5">
      <div className="w-12 text-xs text-t-muted font-medium shrink-0">{label}</div>
      <div className="flex-1 h-3 bg-field rounded-full overflow-hidden">
        <div
          className={`h-full ${color} rounded-full transition-all duration-500`}
          style={{ width: `${Math.max(pct, 2)}%` }}
        />
      </div>
      <div className="w-[72px] text-xs font-semibold text-t-primary text-right shrink-0">{formatCurrency(value)}</div>
      {sublabel && <div className="w-9 text-t11 font-semibold text-t-muted text-right shrink-0">{sublabel}</div>}
    </div>
  );
}

// Section title: icon tile + bold title
function SectionTitle({ icon: Icon, title }) {
  return (
    <div className="flex items-center gap-3 min-w-0">
      <div className="w-10 h-10 rounded-xl bg-tint text-accent flex items-center justify-center shrink-0">
        <Icon className="w-5 h-5" />
      </div>
      <p className="text-base font-bold text-t-primary truncate">{title}</p>
    </div>
  );
}

// Empty note with an icon tile
function EmptyNote({ icon: Icon, text }) {
  return (
    <div className="py-6 text-center">
      <div className="w-12 h-12 rounded-2xl bg-tint text-accent flex items-center justify-center mx-auto mb-2">
        <Icon className="w-5 h-5" />
      </div>
      <p className="text-xs text-t-muted">{text}</p>
    </div>
  );
}

// Client row: rank chip, name + orders, amount, then a full-width bar (top client in amber)
function ClientBar({ rank, name, orders, revenue, pct }) {
  return (
    <div>
      <div className="flex items-center gap-3 mb-1.5">
        <span className={`w-8 h-8 rounded-full flex items-center justify-center text-t11 font-bold shrink-0 ${rank === 0 ? 'bg-pop text-white' : 'bg-field text-t-secondary'}`}>
          #{rank + 1}
        </span>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-t-primary truncate">{name}</p>
          <p className="text-t11 text-t-muted">{orders} orders</p>
        </div>
        <span className="text-sm font-bold text-t-primary shrink-0">{formatCurrency(revenue)}</span>
      </div>
      <div className="h-2 bg-field rounded-full overflow-hidden">
        <div className={`h-full rounded-full transition-all duration-500 ${rank === 0 ? 'bg-pop' : 'bg-accent'}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

const MONTH_FULL = ['January','February','March','April','May','June','July','August','September','October','November','December'];

function periodLabel(dateRange) {
  if (!dateRange?.startDate && !dateRange?.endDate) return 'All Time';
  if (dateRange.startDate && dateRange.endDate) {
    const s = dateRange.startDate.slice(0, 7);
    const e = dateRange.endDate.slice(0, 7);
    if (s === e) {
      const [y, m] = s.split('-');
      return `${MONTH_FULL[Number(m) - 1]} ${y}`;
    }
    return `${dateRange.startDate} – ${dateRange.endDate}`;
  }
  return dateRange.startDate || dateRange.endDate || 'All Time';
}

export default function InsightsPage({
  workData = [],
  paymentData = [],
  labourData = [],
  expenseData = [],
  clientList = [],
  // Period-filtered data — for period-specific metric cards
  selectedWorkData,
  selectedPaymentData,
  selectedLabourData,
  selectedExpenseData,
  dateRange,
  onBack,
}) {
  const [monthCount, setMonthCount] = useState(6);

  // Fall back to unfiltered data if no selected data provided (backward compat)
  const periodWork = selectedWorkData ?? workData;
  const periodPayment = selectedPaymentData ?? paymentData;
  const periodExpense = selectedExpenseData ?? expenseData;
  const periodLabel_ = periodLabel(dateRange);

  // ── overall totals ────────────────────────────────────────────────────────
  const totalRevenue = useMemo(() =>
    workData.reduce((s, w) => s + billedAmount(w), 0),
  [workData]);

  const totalPaid = useMemo(() =>
    paymentData.reduce((s, p) => s + (Number(p.amount) || 0), 0),
  [paymentData]);

  const totalLabour = useMemo(() =>
    labourData.filter(l => !l.isAbsent).reduce((s, l) => s + (Number(l.kharcha) || 0), 0),
  [labourData]);

  const totalExpenses = useMemo(() =>
    expenseData.reduce((s, e) => s + (Number(e.total) || Number(e.price) || 0), 0),
  [expenseData]);

  const netProfit = totalRevenue - totalLabour - totalExpenses;
  const margin = totalRevenue > 0 ? Math.round((netProfit / totalRevenue) * 100) : 0;

  // ── monthly revenue (last N months) ──────────────────────────────────────
  const monthlyRevenue = useMemo(() => {
    const map = {};
    workData.forEach(w => {
      const ym = getYYYYMM(w.date);
      if (!ym) return;
      map[ym] = (map[ym] || 0) + billedAmount(w);
    });
    const keys = Object.keys(map).sort().slice(-monthCount);
    return keys.map(k => ({ ym: k, label: labelFromYYYYMM(k), revenue: map[k] }));
  }, [workData, monthCount]);

  const maxMonthRevenue = Math.max(...monthlyRevenue.map(m => m.revenue), 1);

  // ── monthly expenses ──────────────────────────────────────────────────────
  const monthlyExpenses = useMemo(() => {
    const map = {};
    expenseData.forEach(e => {
      const ym = getYYYYMM(e.date);
      if (!ym) return;
      map[ym] = (map[ym] || 0) + (Number(e.total) || Number(e.price) || 0);
    });
    return map;
  }, [expenseData]);

  const monthlyLabour = useMemo(() => {
    const map = {};
    labourData.filter(l => !l.isAbsent).forEach(l => {
      const ym = getYYYYMM(l.date);
      if (!ym) return;
      map[ym] = (map[ym] || 0) + (Number(l.kharcha) || 0);
    });
    return map;
  }, [labourData]);

  // monthly profit per month in view
  const monthlyProfit = useMemo(() =>
    monthlyRevenue.map(m => ({
      ...m,
      expenses: monthlyExpenses[m.ym] || 0,
      labour: monthlyLabour[m.ym] || 0,
      profit: m.revenue - (monthlyExpenses[m.ym] || 0) - (monthlyLabour[m.ym] || 0),
    })),
  [monthlyRevenue, monthlyExpenses, monthlyLabour]);

  // ── top clients ───────────────────────────────────────────────────────────
  const topClients = useMemo(() => {
    const map = {};
    workData.forEach(w => {
      if (!w.clientName) return;
      if (!map[w.clientName]) map[w.clientName] = { revenue: 0, orders: 0 };
      map[w.clientName].revenue += billedAmount(w);
      map[w.clientName].orders += 1;
    });
    return Object.entries(map)
      .map(([name, d]) => ({ name, ...d }))
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 5);
  }, [workData]);

  const maxClientRevenue = Math.max(...topClients.map(c => c.revenue), 1);

  // ── top months by revenue ─────────────────────────────────────────────────
  const bestMonth = useMemo(() => {
    if (!monthlyRevenue.length) return null;
    return [...monthlyRevenue].sort((a, b) => b.revenue - a.revenue)[0];
  }, [monthlyRevenue]);

  // ── order size distribution ───────────────────────────────────────────────
  const avgOrderValue = workData.length > 0 ? totalRevenue / workData.length : 0;
  const totalPieces = workData.reduce((s, w) => s + (Number(w.pieces) || 0), 0);
  const avgPieceRate = totalPieces > 0 ? totalRevenue / totalPieces : 0;

  return (
    <div className="min-h-screen bg-app-bg pb-28">
      {/* Header */}
      <div className="bg-app-bg sticky top-0 z-20 px-4 pt-3 pb-3">
        <div className="max-w-2xl mx-auto">
          <div className="flex items-center gap-3">
            <button type="button" onClick={onBack} className="w-10 h-10 rounded-full bg-app-surface text-accent flex items-center justify-center active:scale-95 transition-all cursor-pointer">
              <ChevronLeft className="w-5 h-5" />
            </button>
            <div className="flex-1 min-w-0">
              <h2 className="text-lg font-bold text-t-primary leading-tight">Dashboard Insights</h2>
              <p className="text-xs text-t-muted">{periodLabel_} · Revenue · Profit · Trends</p>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-4 pt-1 space-y-5">

        {/* Selected Period Summary */}
        {periodLabel_ !== 'All Time' && (
          <div className="bg-tint rounded-3xl p-4">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 rounded-xl bg-app-surface text-accent flex items-center justify-center shrink-0">
                <CalendarDays className="w-5 h-5" />
              </div>
              <p className="text-base font-bold text-t-primary">Period: {periodLabel_}</p>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div className="bg-app-surface rounded-2xl p-3">
                <p className="text-t11 text-t-muted font-medium">Revenue</p>
                <p className="text-base font-bold text-t-primary mt-0.5 leading-tight">{formatCurrency(periodWork.reduce((s, w) => s + billedAmount(w), 0))}</p>
                <p className="text-t11 text-t-muted mt-0.5">{periodWork.length} orders</p>
              </div>
              <div className="bg-app-surface rounded-2xl p-3">
                <p className="text-t11 text-t-muted font-medium">Collected</p>
                <p className="text-base font-bold text-emerald-600 mt-0.5 leading-tight">{formatCurrency(periodPayment.reduce((s, p) => s + (Number(p.amount) || 0), 0))}</p>
                <p className="text-t11 text-t-muted mt-0.5">{periodPayment.length} payments</p>
              </div>
              <div className="bg-app-surface rounded-2xl p-3">
                <p className="text-t11 text-t-muted font-medium">Expenses</p>
                <p className="text-base font-bold text-rose-600 mt-0.5 leading-tight">{formatCurrency(periodExpense.reduce((s, e) => s + (Number(e.total) || Number(e.price) || 0), 0))}</p>
                <p className="text-t11 text-t-muted mt-0.5">{periodExpense.length} items</p>
              </div>
            </div>
          </div>
        )}

        {/* Top Clients for Selected Period */}
        {periodLabel_ !== 'All Time' && (() => {
          const periodClientMap = {};
          periodWork.forEach(w => {
            if (!w.clientName) return;
            if (!periodClientMap[w.clientName]) periodClientMap[w.clientName] = { revenue: 0, orders: 0 };
            periodClientMap[w.clientName].revenue += billedAmount(w);
            periodClientMap[w.clientName].orders += 1;
          });
          const topPeriodClients = Object.entries(periodClientMap)
            .map(([name, d]) => ({ name, ...d }))
            .sort((a, b) => b.revenue - a.revenue)
            .slice(0, 3);
          if (topPeriodClients.length === 0) return null;
          const maxRev = Math.max(...topPeriodClients.map(c => c.revenue), 1);
          return (
            <div className="bg-app-surface rounded-3xl p-4">
              <SectionTitle icon={Users} title={`Top Clients — ${periodLabel_}`} />
              <div className="space-y-3 mt-3">
                {topPeriodClients.map((c, i) => (
                  <ClientBar key={c.name} rank={i} name={c.name} orders={c.orders} revenue={c.revenue} pct={Math.max((c.revenue / maxRev) * 100, 2)} />
                ))}
              </div>
            </div>
          );
        })()}

        {/* Profit Summary Card */}
        <div className="bg-hero text-hero-text rounded-3xl p-5">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-xl bg-white/10 text-pop flex items-center justify-center shrink-0">
              <TrendingUp className="w-5 h-5" />
            </div>
            <p className="text-base font-bold">All-Time Profit Overview</p>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <p className="text-xs text-white/70 font-medium">Revenue</p>
              <p className="text-xl font-bold mt-0.5">{formatCurrency(totalRevenue)}</p>
              <p className="text-xs text-white/60 mt-0.5">{workData.length} orders</p>
            </div>
            <div>
              <p className="text-xs text-white/70 font-medium">Net Profit</p>
              <p className={`text-xl font-bold mt-0.5 ${netProfit >= 0 ? 'text-emerald-300' : 'text-rose-300'}`}>
                {formatCurrency(netProfit)}
              </p>
              <p className="text-xs text-white/60 mt-0.5">{margin}% margin</p>
            </div>
          </div>
          {/* Cost breakdown bar */}
          <div className="pt-4 mt-4 space-y-2.5">
            {[
              { label: 'Labour', val: totalLabour, color: 'bg-pop' },
              { label: 'Expenses', val: totalExpenses, color: 'bg-rose-300' },
              { label: 'Profit', val: Math.max(netProfit, 0), color: 'bg-emerald-400' },
            ].map(({ label, val, color }) => (
              <div key={label} className="flex items-center gap-3">
                <span className="text-xs text-white/70 w-14 font-medium">{label}</span>
                <div className="flex-1 h-2.5 bg-white/15 rounded-full overflow-hidden">
                  <div
                    className={`h-full ${color} rounded-full transition-all duration-500`}
                    style={{ width: `${totalRevenue > 0 ? Math.max((val / totalRevenue) * 100, 2) : 2}%` }}
                  />
                </div>
                <span className="text-xs font-semibold w-20 text-right shrink-0">{formatCurrency(val)}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Key Metrics Row */}
        <div className="grid grid-cols-3 gap-3">
          <div className="bg-app-surface rounded-2xl p-3 text-center">
            <div className="w-9 h-9 rounded-xl bg-tint text-accent flex items-center justify-center mx-auto mb-2">
              <ShoppingBag className="w-[18px] h-[18px]" />
            </div>
            <p className="text-t11 text-t-muted font-medium">Avg Order</p>
            <p className="text-base font-bold text-t-primary mt-0.5">₹{Math.round(avgOrderValue).toLocaleString('en-IN')}</p>
            <p className="text-t11 text-t-muted">per order</p>
          </div>
          <div className="bg-tint rounded-2xl p-3 text-center">
            <div className="w-9 h-9 rounded-xl bg-app-surface text-pop-dark flex items-center justify-center mx-auto mb-2">
              <Star className="w-[18px] h-[18px]" />
            </div>
            <p className="text-t11 text-t-muted font-medium">Avg/Piece</p>
            <p className="text-base font-bold text-accent mt-0.5">₹{Math.round(avgPieceRate).toLocaleString('en-IN')}</p>
            <p className="text-t11 text-t-muted">{totalPieces.toLocaleString('en-IN')} pcs total</p>
          </div>
          <div className="bg-app-surface rounded-2xl p-3 text-center">
            <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto mb-2">
              <IndianRupee className="w-[18px] h-[18px]" />
            </div>
            <p className="text-t11 text-t-muted font-medium">Collected</p>
            <p className="text-base font-bold text-emerald-600 mt-0.5">{formatCurrency(totalPaid)}</p>
            <p className="text-t11 text-t-muted">of {formatCurrency(totalRevenue)}</p>
          </div>
        </div>

        {/* Best month callout */}
        {bestMonth && (
          <div className="bg-tint rounded-2xl p-4 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-pop text-white flex items-center justify-center shrink-0">
              <Award className="w-5 h-5" />
            </div>
            <div>
              <p className="text-sm font-bold text-t-primary">Best Month: {bestMonth.label}</p>
              <p className="text-xs text-t-secondary">{formatCurrency(bestMonth.revenue)} in revenue</p>
            </div>
          </div>
        )}

        {/* Monthly Revenue Bars */}
        <div className="bg-app-surface rounded-3xl p-4">
          <SectionTitle icon={BarChart3} title="Monthly Revenue" />
          <div className="flex gap-1 bg-field rounded-full p-1 mt-3">
            {[3, 6, 12].map(n => (
              <button
                key={n}
                type="button"
                onClick={() => setMonthCount(n)}
                className={`flex-1 py-2 rounded-full text-xs font-semibold cursor-pointer transition-all active:scale-95 ${
                  monthCount === n ? 'bg-accent text-accent-text' : 'text-t-secondary'
                }`}
              >
                {n}M
              </button>
            ))}
          </div>
          <div className="mt-3">
            {monthlyProfit.length === 0 ? (
              <EmptyNote icon={BarChart3} text="No data yet." />
            ) : (
              <div className="space-y-1">
                {monthlyProfit.map(m => (
                  <div key={m.ym} className="space-y-0.5">
                    <Bar
                      label={m.label}
                      value={m.revenue}
                      max={maxMonthRevenue}
                      color={bestMonth && bestMonth.ym === m.ym ? 'bg-pop' : 'bg-accent'}
                      sublabel={m.profit >= 0 ? `+${Math.round((m.profit / Math.max(m.revenue, 1)) * 100)}%` : `${Math.round((m.profit / Math.max(m.revenue, 1)) * 100)}%`}
                    />
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Monthly Profit Table */}
        {monthlyProfit.length > 0 && (
          <div className="bg-app-surface rounded-3xl p-4">
            <SectionTitle icon={Wallet} title="Month-by-Month P&L" />
            <div className="space-y-2 mt-3">
              {[...monthlyProfit].reverse().map((m, i) => (
                <div key={m.ym} className={`flex items-center gap-3 px-3.5 py-3 rounded-2xl ${i % 2 === 0 ? 'bg-tint' : 'bg-app-bg'}`}>
                  <p className="text-sm font-bold text-t-primary w-14 shrink-0">{m.label}</p>
                  <div className="flex-1 min-w-0">
                    <div className="flex gap-3 text-xs text-t-muted flex-wrap">
                      <span>Rev: <span className="text-t-primary font-semibold">{formatCurrency(m.revenue)}</span></span>
                      <span>Exp: <span className="text-rose-600 font-semibold">{formatCurrency(m.expenses + m.labour)}</span></span>
                    </div>
                  </div>
                  <span className={`text-sm font-bold shrink-0 ${m.profit >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                    {m.profit >= 0 ? '+' : ''}{formatCurrency(m.profit)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Top Clients */}
        <div className="bg-app-surface rounded-3xl p-4">
          <SectionTitle icon={Users} title="Top Clients by Revenue" />
          <div className="mt-3">
            {topClients.length === 0 ? (
              <EmptyNote icon={Users} text="No client data yet." />
            ) : (
              <div className="space-y-3">
                {topClients.map((c, i) => (
                  <ClientBar key={c.name} rank={i} name={c.name} orders={c.orders} revenue={c.revenue} pct={Math.max((c.revenue / maxClientRevenue) * 100, 2)} />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
