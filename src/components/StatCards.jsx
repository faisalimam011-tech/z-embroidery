import { billedAmount, isCarryForward } from '../utils/dataIntegrity';
import React, { useState } from 'react';
import {
  IndianRupee, Layers, Users, TrendingUp, Clock,
  CheckCircle2, ChevronDown, ChevronUp, BarChart3, ShoppingBag,
  Wallet, AlertCircle
} from 'lucide-react';

export default function StatCards({
  workData,
  labourData,
  expenseData = [],
  paymentData = [],
  activeClientTab = 'All',
  onStatusFilterClick,
  onExpenseCardClick,
  onOpenInsights,
  layout = 'studio',
}) {
  const [isMobileExpanded, setIsMobileExpanded] = useState(false);

  // Client-specific or All data
  const isClientFiltered = activeClientTab && activeClientTab !== 'All';
  const effectiveWork = isClientFiltered
    ? workData.filter(item => item.clientName === activeClientTab)
    : workData;
  const effectivePayments = isClientFiltered
    ? (paymentData || []).filter(item => item.clientName === activeClientTab)
    : (paymentData || []);

  // Calculations
  const totalRevenue = effectiveWork.reduce((acc, item) => acc + billedAmount(item), 0);
  const totalPieces = effectiveWork.reduce((acc, item) => acc + (isCarryForward(item) ? 0 : Number(item.pieces) || 0), 0);

  const totalPaymentsReceived = effectivePayments.reduce((acc, item) => acc + (Number(item.amount) || 0), 0);
  const totalOutstandingDue = Math.max(0, totalRevenue - totalPaymentsReceived);

  const dilshadTotal = labourData
    .filter(item => item.labourName === 'Dilshad')
    .reduce((acc, item) => acc + (Number(item.kharcha) || 0), 0);

  const sahilTotal = labourData
    .filter(item => item.labourName === 'Sahil')
    .reduce((acc, item) => acc + (Number(item.kharcha) || 0), 0);

  const totalLabourKharcha = dilshadTotal + sahilTotal;
  const totalMaterialExpense = (expenseData || []).reduce((acc, item) => acc + (Number(item.total) || Number(item.price) || 0), 0);
  const totalOverallExpenses = totalLabourKharcha + totalMaterialExpense;
  const netProfit = totalRevenue - totalOverallExpenses;
  const profitMargin = totalRevenue > 0 ? Math.round((netProfit / totalRevenue) * 100) : 0;

  const inProgressCount = effectiveWork.filter(item => item.status === 'In Progress').length;
  const submittedOrders = effectiveWork.filter(item => item.status === 'Submitted');
  const submittedValue = submittedOrders.reduce((acc, item) => acc + billedAmount(item), 0);

  const formatCurrency = (val) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0
    }).format(val);
  };

  // Share of the billed total that has been received (drives the hero progress ring)
  const receivedPct = totalRevenue > 0
    ? Math.max(0, Math.min(100, Math.round((totalPaymentsReceived / totalRevenue) * 100)))
    : 0;
  const RING_R = 40;
  const RING_C = 2 * Math.PI * RING_R;

  const isStudio = layout === 'studio';

  // Studio hero — navy card with total, received/due chips, amber CTA and a progress ring
  const StudioHero = () => (
    <div className="bg-hero text-hero-text rounded-3xl p-5 mb-4 flex items-center gap-4">
      <div className="flex-1 min-w-0">
        <p className="text-xs font-medium text-white/70 truncate">
          {isClientFiltered ? `${activeClientTab} · Product Cost` : 'Total Product Cost'}
        </p>
        <div className="text-t28 sm:text-4xl font-bold leading-tight tracking-tight mt-0.5 truncate">
          {formatCurrency(totalRevenue)}
        </div>
        <p className="text-t11 text-white/60 mt-0.5 truncate">
          {effectiveWork.length} orders · {totalPieces.toLocaleString('en-IN')} pcs
        </p>
        <div className="flex flex-wrap gap-1.5 mt-3">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-t11 font-semibold">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" />
            <span className="text-white/70 font-medium">Received</span>
            {formatCurrency(totalPaymentsReceived)}
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-t11 font-semibold">
            <span className="w-1.5 h-1.5 rounded-full bg-rose-400 shrink-0" />
            <span className="text-white/70 font-medium">Due</span>
            {formatCurrency(totalOutstandingDue)}
          </span>
        </div>
        {onOpenInsights && (
          <button
            type="button"
            onClick={onOpenInsights}
            className="mt-3.5 inline-flex items-center gap-1.5 rounded-full bg-pop text-white px-4 py-2 text-xs font-semibold active:scale-95 transition-transform cursor-pointer"
          >
            <BarChart3 className="w-3.5 h-3.5" />
            Analytics
          </button>
        )}
      </div>
      <div className="relative w-24 h-24 sm:w-28 sm:h-28 shrink-0" role="img" aria-label={`${receivedPct}% received`}>
        <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
          <circle cx="50" cy="50" r={RING_R} fill="none" stroke="currentColor" strokeWidth="9" className="text-white/20" />
          <circle
            cx="50" cy="50" r={RING_R} fill="none" stroke="currentColor" strokeWidth="9" strokeLinecap="round"
            className="text-pop"
            strokeDasharray={RING_C}
            strokeDashoffset={RING_C * (1 - receivedPct / 100)}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center leading-none">
          <span className="text-lg sm:text-xl font-bold">{receivedPct}%</span>
          <span className="text-t9 font-medium text-white/70 mt-1">received</span>
        </div>
      </div>
    </div>
  );

  // Executive Dashboard hero card — shown instead of the mobile strip
  const ExecutiveHero = () => (
    <div className="md:hidden rounded-2xl bg-app-surface p-4 mb-3">
      <p className="text-t10 font-semibold text-t-muted uppercase tracking-wider mb-1">
        {isClientFiltered ? activeClientTab : 'Overview'}
      </p>
      <div className="text-t22 font-bold text-t-primary leading-none mb-3">
        {formatCurrency(totalRevenue)}
        <span className="text-t11 font-normal text-t-muted ml-1.5">product cost</span>
      </div>
      <div className="flex gap-2 mb-3">
        <div className="rounded-xl bg-emerald-50 px-3 py-1.5">
          <p className="text-t10 text-emerald-700 font-medium uppercase tracking-wide">Received</p>
          <p className="text-t15 font-bold text-emerald-700">{formatCurrency(totalPaymentsReceived)}</p>
        </div>
        <div className="rounded-xl bg-rose-50 px-3 py-1.5">
          <p className="text-t10 text-rose-600 font-medium uppercase tracking-wide">Due</p>
          <p className="text-t15 font-bold text-rose-600">{formatCurrency(totalOutstandingDue)}</p>
        </div>
        {inProgressCount > 0 && (
          <div className="ml-auto rounded-xl bg-pop-soft px-3 py-1.5 text-right">
            <p className="text-t10 text-pop-dark font-medium uppercase tracking-wide">Active</p>
            <p className="text-t15 font-bold text-pop-dark">{inProgressCount}</p>
          </div>
        )}
      </div>
      <div className="flex items-center gap-2">
        <span className="text-t10 text-t-muted">{effectiveWork.length} orders · {totalPieces.toLocaleString('en-IN')} pcs</span>
        <div className="ml-auto flex gap-1.5">
          {onOpenInsights && (
            <button onClick={onOpenInsights} className="px-3 py-1.5 rounded-full bg-accent text-accent-text text-t11 font-semibold active:scale-95 transition-all flex items-center gap-1">
              <BarChart3 className="w-3 h-3" />Analytics
            </button>
          )}
        </div>
      </div>
    </div>
  );

  // Modern Cards — 3 metric pills
  const ModernSummary = () => (
    <div className="md:hidden flex gap-2 mb-3">
      {[
        { label: isClientFiltered ? activeClientTab : 'Work', value: formatCurrency(totalRevenue), color: 'text-t-primary', bg: 'bg-app-surface' },
        { label: 'Received', value: formatCurrency(totalPaymentsReceived), color: 'text-emerald-700', bg: 'bg-tint' },
        { label: 'Due', value: formatCurrency(totalOutstandingDue), color: 'text-rose-600', bg: 'bg-app-surface' },
      ].map(({ label, value, color, bg }) => (
        <div key={label} className={`flex-1 rounded-2xl px-2.5 py-2.5 text-center ${bg}`}>
          <p className="text-t9 font-semibold text-t-muted uppercase tracking-wide leading-none mb-1">{label}</p>
          <p className={`text-t12 font-bold ${color} leading-tight`}>{value}</p>
        </div>
      ))}
      {inProgressCount > 0 && (
        <div className="rounded-2xl bg-pop-soft px-3 py-2.5 text-center">
          <p className="text-t9 font-semibold text-pop-dark uppercase tracking-wide leading-none mb-1">Active</p>
          <p className="text-t12 font-bold text-pop-dark">{inProgressCount}</p>
        </div>
      )}
    </div>
  );

  // Compact — ultra-dense single-line strip
  const CompactSummary = () => (
    <div className="md:hidden bg-app-surface rounded-xl px-3 py-2 mb-2 flex items-center gap-2 text-t10">
      <span className="font-semibold text-t-primary truncate">{isClientFiltered ? activeClientTab : 'All'}</span>
      <span className="text-t-muted">·</span>
      <span className="text-emerald-700 font-semibold">{formatCurrency(totalPaymentsReceived)}</span>
      <span className="text-t-muted">·</span>
      <span className="text-rose-600 font-semibold">{formatCurrency(totalOutstandingDue)}</span>
      {inProgressCount > 0 && (
        <>
          <span className="text-t-muted">·</span>
          <span className="inline-flex h-1.5 w-1.5 rounded-full bg-amber-500" />
          <span className="text-pop-dark font-semibold">{inProgressCount}</span>
        </>
      )}
      {onOpenInsights && (
        <button onClick={onOpenInsights} className="ml-auto shrink-0 w-7 h-7 flex items-center justify-center rounded-full bg-accent-soft text-accent active:scale-95 transition-all">
          <BarChart3 className="w-3.5 h-3.5" />
        </button>
      )}
    </div>
  );

  // Classic — collapsible mobile strip
  const ClassicSummary = () => (
    <div className="md:hidden rounded-2xl p-4 mb-3 bg-app-surface">
      <div className="flex items-start gap-2">
        <div className="w-[70%] min-w-0">
          <div>
            <span className="bg-accent text-accent-text text-t11 font-semibold px-2.5 py-0.5 rounded-full tracking-wide inline-block max-w-full truncate">
              {isClientFiltered ? activeClientTab : 'All Clients'}
            </span>
          </div>
          <div className="text-xs font-semibold text-t-primary flex items-center gap-1.5 flex-wrap mt-1.5">
            <span className="text-emerald-700">Rec: {formatCurrency(totalPaymentsReceived)}</span>
            <span className="text-t-muted">|</span>
            <span className="text-rose-600">Due: {formatCurrency(totalOutstandingDue)}</span>
          </div>
        </div>
        <div className="flex flex-col items-end gap-1.5 flex-1 min-w-0">
          {inProgressCount > 0 && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-pop-soft text-pop-dark text-t10 font-bold">
              <span className="inline-flex h-1.5 w-1.5 rounded-full bg-amber-500" />
              {inProgressCount} active
            </span>
          )}
          <div className="flex gap-1.5">
            {onOpenInsights && (
              <button type="button" onClick={onOpenInsights}
                className="text-xs font-semibold text-accent-text bg-accent active:scale-95 w-9 h-9 rounded-full flex items-center justify-center transition-colors cursor-pointer">
                <BarChart3 className="w-4 h-4" />
              </button>
            )}
            <button onClick={() => setIsMobileExpanded(!isMobileExpanded)}
              className="text-xs font-semibold text-accent bg-field active:scale-95 px-3.5 h-9 rounded-full flex items-center gap-1 transition-colors cursor-pointer">
              <span>{isMobileExpanded ? 'Hide' : 'Cards'}</span>
              {isMobileExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>
      </div>
      <div className="w-full text-t10 text-t-muted mt-2.5 font-medium leading-relaxed">
        Product Cost: {formatCurrency(totalRevenue)} · {totalPieces.toLocaleString('en-IN')} pcs · Exp: {formatCurrency(totalOverallExpenses)}
      </div>
    </div>
  );

  // Metric tiles — flat, alternating white / warm tint, 40px icon tile each
  const tiles = [
    {
      key: 'product-cost', tone: 'surface',
      label: isClientFiltered ? `${activeClientTab} Product Cost` : 'Total Product Cost',
      labelClass: 'text-t-secondary',
      value: formatCurrency(totalRevenue), valueClass: 'text-t-primary',
      sub: `${effectiveWork.length} Orders ${isClientFiltered ? `(${activeClientTab})` : ''}`, subClass: 'text-t-muted',
      Icon: IndianRupee, iconClass: 'text-accent',
    },
    {
      key: 'received', tone: 'tint',
      label: isClientFiltered ? `${activeClientTab} Recv` : 'Recv Payment',
      labelClass: 'text-emerald-700',
      value: formatCurrency(totalPaymentsReceived), valueClass: 'text-emerald-700',
      sub: `${effectivePayments.length} Payments ${isClientFiltered ? `(${activeClientTab})` : ''}`, subClass: 'text-emerald-600',
      Icon: Wallet, iconClass: 'text-emerald-600',
    },
    {
      key: 'due', tone: 'tint',
      label: isClientFiltered ? `${activeClientTab} Due` : 'Total Due',
      labelClass: 'text-rose-700',
      value: formatCurrency(totalOutstandingDue), valueClass: 'text-rose-700',
      sub: isClientFiltered ? `${activeClientTab} Pending` : 'Unsettled Balance', subClass: 'text-rose-600',
      Icon: AlertCircle, iconClass: 'text-rose-600',
    },
    {
      key: 'pieces', tone: 'surface',
      label: 'Total Pieces',
      labelClass: 'text-t-secondary',
      value: <>{totalPieces.toLocaleString('en-IN')} <span className="text-xs font-medium text-t-muted">pcs</span></>, valueClass: 'text-t-primary',
      sub: isClientFiltered ? `${activeClientTab} Work` : 'All Clients', subClass: 'text-t-muted',
      Icon: Layers, iconClass: 'text-accent',
    },
    {
      key: 'in-progress', tone: 'surface', highlight: true,
      onClick: () => onStatusFilterClick && onStatusFilterClick('In Progress'),
      label: (
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-flex h-2 w-2 rounded-full bg-amber-500 shrink-0" />
          In Progress
        </span>
      ),
      labelClass: 'text-pop-dark',
      value: <>{inProgressCount} <span className="text-xs font-medium text-pop-dark">active</span></>, valueClass: 'text-t-primary',
      sub: isClientFiltered ? activeClientTab : 'Working right now', subClass: 'text-pop-dark',
      Icon: Clock, iconClass: 'text-pop-dark', iconStyle: { animationDuration: '6s' }, iconSpin: true,
    },
    {
      key: 'submitted', tone: 'tint',
      onClick: () => onStatusFilterClick && onStatusFilterClick('Submitted'),
      label: 'Submitted',
      labelClass: 'text-blue-700',
      value: formatCurrency(submittedValue), valueClass: 'text-blue-800',
      sub: `${submittedOrders.length} submitted order${submittedOrders.length !== 1 ? 's' : ''}${isClientFiltered ? ` (${activeClientTab})` : ''}`, subClass: 'text-t-muted',
      Icon: CheckCircle2, iconClass: 'text-blue-600',
    },
    {
      key: 'labour', tone: 'tint',
      label: 'Labour Wages',
      labelClass: 'text-pop-dark',
      value: formatCurrency(totalLabourKharcha), valueClass: 'text-t-primary',
      sub: (
        <span className="flex justify-between">
          <span>D: ₹{dilshadTotal}</span>
          <span>S: ₹{sahilTotal}</span>
        </span>
      ), subClass: 'text-t-muted',
      Icon: Users, iconClass: 'text-pop-dark',
    },
    {
      key: 'material', tone: 'surface',
      onClick: onExpenseCardClick,
      label: 'Material Exp',
      labelClass: 'text-rose-600',
      value: formatCurrency(totalMaterialExpense), valueClass: 'text-rose-700',
      sub: `${expenseData.length} entries · Workshop`, subClass: 'text-t-muted',
      Icon: ShoppingBag, iconClass: 'text-rose-600',
    },
    {
      key: 'net-profit', tone: 'surface', wide: true,
      onClick: onOpenInsights,
      label: 'Net Profit',
      labelClass: netProfit >= 0 ? 'text-emerald-700' : 'text-rose-700',
      value: formatCurrency(netProfit), valueClass: netProfit >= 0 ? 'text-emerald-700' : 'text-rose-700',
      sub: `${profitMargin}% margin · Tap for insights`, subClass: 'text-t-muted',
      Icon: TrendingUp, iconClass: netProfit >= 0 ? 'text-emerald-600' : 'text-rose-600',
    },
  ];

  const gridClass = isStudio
    ? 'grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3'
    : `${
        layout === 'executive' || layout === 'compact'
          ? 'hidden md:grid'
          : isMobileExpanded ? 'grid' : 'hidden md:grid'
      } grid-cols-2 md:grid-cols-4 lg:grid-cols-4 xl:grid-cols-8 gap-3`;

  return (
    <div className="mb-5">
      {/* Mobile summary — varies by layout */}
      {isStudio && <StudioHero />}
      {layout === 'executive' && <ExecutiveHero />}
      {layout === 'modern' && <ModernSummary />}
      {layout === 'compact' && <CompactSummary />}
      {layout === 'classic' && <ClassicSummary />}

      {/* Cards Grid: studio always shows it; other layouts keep it on desktop and collapsible on mobile
          (executive/compact have their own mobile summary) */}
      <div className={gridClass}>
        {tiles.map(({ key, tone, label, labelClass, value, valueClass, sub, subClass, Icon, iconClass, iconSpin, iconStyle, onClick, wide }) => {
          const onSurface = tone === 'surface';
          const isWide = wide && isStudio; // full-width row on mobile: icon on the left, figures on the right
          return (
            <div
              key={key}
              onClick={onClick}
              className={`rounded-2xl p-4 min-w-0 transition-transform ${onSurface ? 'bg-app-surface' : 'bg-tint'} ${onClick ? 'cursor-pointer active:scale-[0.98]' : ''} ${isWide ? 'col-span-2 sm:col-span-1 lg:col-span-2 flex items-center gap-4 sm:block' : ''}`}
            >
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${isWide ? 'sm:mb-3' : 'mb-3'} ${onSurface ? 'bg-tint' : 'bg-app-surface'} ${iconClass}`}>
                <Icon className={`w-5 h-5 ${iconSpin ? 'animate-spin' : ''}`} style={iconStyle} />
              </div>
              <div className="min-w-0 flex-1">
                <div className={`text-t11 font-semibold uppercase tracking-wide ${isClientFiltered ? 'line-clamp-2 leading-tight' : 'truncate'} ${labelClass}`}>
                  {label}
                </div>
                <div className={`text-lg sm:text-xl font-bold tracking-tight mt-0.5 truncate ${valueClass}`}>
                  {value}
                </div>
                <div className={`text-t11 mt-0.5 truncate ${subClass}`}>
                  {sub}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
