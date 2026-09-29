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
  layout = 'classic',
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
  const submittedCount = effectiveWork.filter(item => item.status === 'Submitted' || item.status === 'Complete').length;

  const formatCurrency = (val) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0
    }).format(val);
  };

  const isGlass = layout === 'glass';
  const glassClass = isGlass ? 'ze-glass' : '';

  // Executive Dashboard hero card — shown instead of the mobile strip
  const ExecutiveHero = () => (
    <div className={`md:hidden rounded-xl border border-app-border p-3.5 mb-3 shadow-sm ${glassClass}`}
      style={{ background: isGlass ? undefined : 'var(--app-surface)' }}>
      <p className="text-[10px] font-semibold text-t-muted uppercase tracking-wider mb-1">
        {isClientFiltered ? activeClientTab : 'Overview'}
      </p>
      <div className="text-[22px] font-bold text-t-primary leading-none mb-2">
        {formatCurrency(totalRevenue)}
        <span className="text-[11px] font-normal text-t-muted ml-1.5">product cost</span>
      </div>
      <div className="flex gap-4 mb-2.5">
        <div>
          <p className="text-[10px] text-t-muted font-medium uppercase tracking-wide">Received</p>
          <p className="text-[15px] font-bold text-emerald-700">{formatCurrency(totalPaymentsReceived)}</p>
        </div>
        <div>
          <p className="text-[10px] text-t-muted font-medium uppercase tracking-wide">Due</p>
          <p className="text-[15px] font-bold text-rose-600">{formatCurrency(totalOutstandingDue)}</p>
        </div>
        {inProgressCount > 0 && (
          <div className="ml-auto text-right">
            <p className="text-[10px] text-t-muted font-medium uppercase tracking-wide">Active</p>
            <p className="text-[15px] font-bold text-amber-600">{inProgressCount}</p>
          </div>
        )}
      </div>
      <div className="flex items-center gap-2 pt-2 border-t border-app-border">
        <span className="text-[10px] text-t-muted">{effectiveWork.length} orders · {totalPieces.toLocaleString('en-IN')} pcs</span>
        <div className="ml-auto flex gap-1.5">
          {onOpenInsights && (
            <button onClick={onOpenInsights} className="px-2.5 py-1 rounded-lg bg-violet-50 text-violet-700 text-[10px] font-semibold border border-violet-200 active:scale-95 transition-all flex items-center gap-1">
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
        { label: isClientFiltered ? activeClientTab : 'Work', value: formatCurrency(totalRevenue), color: 'text-t-primary', borderColor: 'border-app-border', bg: glassClass },
        { label: 'Received', value: formatCurrency(totalPaymentsReceived), color: 'text-emerald-700', borderColor: 'border-emerald-200/60', bg: glassClass },
        { label: 'Due', value: formatCurrency(totalOutstandingDue), color: 'text-rose-600', borderColor: 'border-rose-200/60', bg: glassClass },
      ].map(({ label, value, color, borderColor, bg }) => (
        <div key={label} className={`flex-1 rounded-2xl border ${borderColor} px-2.5 py-2 text-center shadow-sm ${bg || 'bg-app-surface'}`}>
          <p className="text-[9px] font-semibold text-t-muted uppercase tracking-wide leading-none mb-1">{label}</p>
          <p className={`text-[12px] font-bold ${color} leading-tight`}>{value}</p>
        </div>
      ))}
      {inProgressCount > 0 && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50/80 px-2.5 py-2 text-center shadow-sm">
          <p className="text-[9px] font-semibold text-amber-700 uppercase tracking-wide leading-none mb-1">Active</p>
          <p className="text-[12px] font-bold text-amber-600">{inProgressCount}</p>
        </div>
      )}
    </div>
  );

  // Compact — ultra-dense single-line strip
  const CompactSummary = () => (
    <div className="md:hidden bg-app-surface border border-app-border rounded-lg px-3 py-1.5 mb-1.5 flex items-center gap-2 text-[10px]">
      <span className="font-semibold text-t-primary truncate">{isClientFiltered ? activeClientTab : 'All'}</span>
      <span className="text-t-muted">·</span>
      <span className="text-emerald-700 font-semibold">{formatCurrency(totalPaymentsReceived)}</span>
      <span className="text-t-muted">·</span>
      <span className="text-rose-600 font-semibold">{formatCurrency(totalOutstandingDue)}</span>
      {inProgressCount > 0 && (
        <>
          <span className="text-t-muted">·</span>
          <span className="relative flex h-1.5 w-1.5">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75" />
            <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-amber-500" />
          </span>
          <span className="text-amber-700 font-semibold">{inProgressCount}</span>
        </>
      )}
      {onOpenInsights && (
        <button onClick={onOpenInsights} className="ml-auto shrink-0 p-1 rounded text-violet-600 hover:bg-violet-50 active:scale-95 transition-all">
          <BarChart3 className="w-3 h-3" />
        </button>
      )}
    </div>
  );

  // Classic / Glass — current collapsible strip
  const ClassicSummary = () => (
    <div className={`md:hidden rounded-2xl p-3 shadow-sm border border-app-border mb-2 ${glassClass || 'bg-app-surface'}`}>
      <div className="flex items-start gap-2">
        <div className="w-[70%] min-w-0">
          <div>
            <span className="bg-t-primary text-white text-[11px] font-semibold px-2 py-0.5 rounded shadow-2xs tracking-wide inline-block max-w-full truncate">
              {isClientFiltered ? activeClientTab : 'All Clients'}
            </span>
          </div>
          <div className="text-xs font-semibold text-t-primary flex items-center gap-1.5 flex-wrap mt-1">
            <span className="text-emerald-700">Rec: {formatCurrency(totalPaymentsReceived)}</span>
            <span className="text-t-muted">|</span>
            <span className="text-rose-600">Due: {formatCurrency(totalOutstandingDue)}</span>
          </div>
        </div>
        <div className="flex flex-col items-end gap-1.5 flex-1 min-w-0">
          {inProgressCount > 0 && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-[10px] font-bold shadow-2xs">
              <span className="relative flex h-1.5 w-1.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-amber-500" />
              </span>
              {inProgressCount} active
            </span>
          )}
          <div className="flex gap-1.5">
            {onOpenInsights && (
              <button type="button" onClick={onOpenInsights}
                className="text-xs font-semibold text-violet-700 bg-violet-50 hover:bg-violet-100 active:scale-95 px-2.5 py-1.5 rounded-xl flex items-center gap-1 transition-colors cursor-pointer shadow-2xs border border-violet-200">
                <BarChart3 className="w-3.5 h-3.5" />
              </button>
            )}
            <button onClick={() => setIsMobileExpanded(!isMobileExpanded)}
              className="text-xs font-semibold text-accent bg-accent-soft hover:bg-accent/10 active:scale-95 px-3 py-1.5 rounded-xl flex items-center gap-1 transition-colors cursor-pointer shadow-2xs">
              <span>{isMobileExpanded ? 'Hide' : 'Cards'}</span>
              {isMobileExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>
      </div>
      <div className="w-full text-[10px] text-slate-500 mt-2 pt-2 border-t border-slate-100 font-medium leading-relaxed">
        Product Cost: {formatCurrency(totalRevenue)} · {totalPieces.toLocaleString('en-IN')} pcs · Exp: {formatCurrency(totalOverallExpenses)}
      </div>
    </div>
  );

  return (
    <div className="mb-4 sm:mb-6">
      {/* Mobile summary — varies by layout */}
      {layout === 'executive' && <ExecutiveHero />}
      {layout === 'modern' && <ModernSummary />}
      {layout === 'compact' && <CompactSummary />}
      {(layout === 'classic' || layout === 'glass') && <ClassicSummary />}

      {/* Cards Grid: Always visible on Desktop, collapsible on Mobile (hidden for executive/compact which have their own summary) */}
      <div className={`${
        layout === 'executive' || layout === 'compact'
          ? 'hidden md:grid'
          : isMobileExpanded ? 'grid' : 'hidden md:grid'
      } grid-cols-2 md:grid-cols-4 lg:grid-cols-4 xl:grid-cols-8 gap-2.5 sm:gap-3.5`}>
        {/* 1. Total Product Cost */}
        <div className="bg-app-surface rounded-2xl p-3 sm:p-4 shadow-sm border border-app-border hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between text-slate-500 mb-1 sm:mb-2">
            <span className="text-[10px] sm:text-xs font-semibold uppercase tracking-wider truncate">
              {isClientFiltered ? `${activeClientTab} Product Cost` : 'Total Product Cost'}
            </span>
            <div className="p-1.5 sm:p-2 bg-accent-soft text-accent rounded-xl shrink-0">
              <IndianRupee className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </div>
          </div>
          <div className="text-base sm:text-2xl font-bold text-t-primary tracking-tight">
            {formatCurrency(totalRevenue)}
          </div>
          <div className="text-[10px] sm:text-xs text-t-muted mt-0.5 sm:mt-1 truncate">
            {effectiveWork.length} Orders {isClientFiltered ? `(${activeClientTab})` : ''}
          </div>
        </div>

        {/* 2. Recv Total Payment */}
        <div className="bg-app-surface rounded-2xl p-3 sm:p-4 shadow-sm border border-emerald-200/80 hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between text-slate-500 mb-1 sm:mb-2">
            <span className="text-[10px] sm:text-xs font-semibold uppercase tracking-wider text-emerald-700 truncate">
              {isClientFiltered ? `${activeClientTab} Recv` : 'Recv Payment'}
            </span>
            <div className="p-1.5 sm:p-2 bg-emerald-50 text-emerald-600 rounded-xl shrink-0">
              <Wallet className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </div>
          </div>
          <div className="text-base sm:text-2xl font-bold text-emerald-800 tracking-tight">
            {formatCurrency(totalPaymentsReceived)}
          </div>
          <div className="text-[10px] sm:text-xs text-emerald-600 font-medium mt-0.5 sm:mt-1 truncate">
            {effectivePayments.length} Payments {isClientFiltered ? `(${activeClientTab})` : ''}
          </div>
        </div>

        {/* 3. Total Due */}
        <div className="bg-app-surface rounded-2xl p-3 sm:p-4 shadow-sm border border-rose-200/80 hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between text-slate-500 mb-1 sm:mb-2">
            <span className="text-[10px] sm:text-xs font-semibold uppercase tracking-wider text-rose-700 truncate">
              {isClientFiltered ? `${activeClientTab} Due` : 'Total Due'}
            </span>
            <div className="p-1.5 sm:p-2 bg-rose-50 text-rose-600 rounded-xl shrink-0">
              <AlertCircle className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </div>
          </div>
          <div className="text-base sm:text-2xl font-bold text-rose-800 tracking-tight">
            {formatCurrency(totalOutstandingDue)}
          </div>
          <div className="text-[10px] sm:text-xs text-rose-600 font-medium mt-0.5 sm:mt-1 truncate">
            {isClientFiltered ? `${activeClientTab} Pending` : 'Unsettled Balance'}
          </div>
        </div>

        {/* 4. Total Pieces */}
        <div className="bg-app-surface rounded-2xl p-3 sm:p-4 shadow-sm border border-app-border hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between text-slate-500 mb-1 sm:mb-2">
            <span className="text-[10px] sm:text-xs font-semibold uppercase tracking-wider">Total Pieces</span>
            <div className="p-1.5 sm:p-2 bg-purple-50 text-purple-600 rounded-xl shrink-0">
              <Layers className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </div>
          </div>
          <div className="text-base sm:text-2xl font-bold text-t-primary tracking-tight">
            {totalPieces.toLocaleString('en-IN')} <span className="text-xs font-normal text-t-muted">pcs</span>
          </div>
          <div className="text-[10px] sm:text-xs text-t-muted mt-0.5 sm:mt-1 truncate">
            {isClientFiltered ? `${activeClientTab} Work` : 'All Clients'}
          </div>
        </div>

        {/* 5. In Progress Card with Blinking Effect */}
        <div 
          onClick={() => onStatusFilterClick && onStatusFilterClick('In Progress')}
          className="bg-amber-50/70 border border-amber-300 rounded-2xl p-3 sm:p-4 shadow-sm hover:shadow-md transition-all cursor-pointer relative overflow-hidden group"
        >
          <div className="flex items-center justify-between mb-1 sm:mb-2">
            <span className="text-[10px] sm:text-xs font-semibold uppercase tracking-wider text-amber-900 flex items-center gap-1.5">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-500 shadow-[0_0_8px_#f59e0b]"></span>
              </span>
              In Progress
            </span>
            <div className="p-1.5 sm:p-2 bg-amber-200/60 text-amber-800 rounded-xl shrink-0">
              <Clock className="w-3.5 h-3.5 sm:w-4 sm:h-4 animate-spin" style={{ animationDuration: '6s' }} />
            </div>
          </div>
          <div className="text-base sm:text-2xl font-bold text-amber-950 tracking-tight flex items-baseline gap-1.5">
            {inProgressCount}
            <span className="text-[10px] sm:text-xs font-medium text-amber-700">active</span>
          </div>
          <div className="text-[10px] sm:text-xs text-amber-700/80 mt-0.5 sm:mt-1 flex items-center gap-1 font-medium truncate">
            {isClientFiltered ? activeClientTab : 'Working right now ⚡'}
          </div>
        </div>

        {/* 6. Submitted (previously Completed) */}
        <div 
          onClick={() => onStatusFilterClick && onStatusFilterClick('Complete')}
          className="bg-app-surface rounded-2xl p-3 sm:p-4 shadow-sm border border-app-border hover:shadow-md transition-shadow cursor-pointer"
        >
          <div className="flex items-center justify-between text-slate-500 mb-1 sm:mb-2">
            <span className="text-[10px] sm:text-xs font-semibold uppercase tracking-wider text-blue-700">Submitted</span>
            <div className="p-1.5 sm:p-2 bg-blue-50 text-blue-600 rounded-xl shrink-0">
              <CheckCircle2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </div>
          </div>
          <div className="text-base sm:text-2xl font-bold text-blue-800 tracking-tight">
            {submittedCount}
          </div>
          <div className="text-[10px] sm:text-xs text-slate-500 mt-0.5 sm:mt-1 truncate">
            {isClientFiltered ? `${activeClientTab} done` : 'Finished orders'}
          </div>
        </div>

        {/* 7. Labour Wages */}
        <div className="bg-app-surface rounded-2xl p-3 sm:p-4 shadow-sm border border-app-border hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between text-slate-500 mb-1 sm:mb-2">
            <span className="text-[10px] sm:text-xs font-semibold uppercase tracking-wider text-amber-700">Labour Wages</span>
            <div className="p-1.5 sm:p-2 bg-amber-50 text-amber-700 rounded-xl shrink-0">
              <Users className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </div>
          </div>
          <div className="text-base sm:text-2xl font-bold text-amber-800 tracking-tight">
            {formatCurrency(totalLabourKharcha)}
          </div>
          <div className="text-[10px] sm:text-xs text-slate-500 mt-0.5 sm:mt-1 flex justify-between">
            <span>D: ₹{dilshadTotal}</span>
            <span>S: ₹{sahilTotal}</span>
          </div>
        </div>

        {/* 8. Material Expense */}
        <div 
          onClick={onExpenseCardClick}
          className="bg-app-surface rounded-2xl p-3 sm:p-4 shadow-sm border border-app-border hover:shadow-md transition-shadow cursor-pointer hover:border-rose-300"
        >
          <div className="flex items-center justify-between text-slate-500 mb-1 sm:mb-2">
            <span className="text-[10px] sm:text-xs font-semibold uppercase tracking-wider text-rose-600">Material Exp</span>
            <div className="p-1.5 sm:p-2 bg-rose-50 text-rose-600 rounded-xl shrink-0">
              <ShoppingBag className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </div>
          </div>
          <div className="text-base sm:text-2xl font-bold text-rose-700 tracking-tight">
            {formatCurrency(totalMaterialExpense)}
          </div>
          <div className="text-[10px] sm:text-xs text-slate-500 mt-0.5 sm:mt-1 truncate">
            {expenseData.length} entries · Workshop
          </div>
        </div>

        {/* 9. Net Profit */}
        <div
          onClick={onOpenInsights}
          className={`bg-app-surface rounded-2xl p-3 sm:p-4 shadow-sm border hover:shadow-md transition-all ${onOpenInsights ? 'cursor-pointer' : ''} ${
            netProfit >= 0 ? 'border-emerald-200/80' : 'border-rose-200/80'
          }`}
        >
          <div className="flex items-center justify-between text-slate-500 mb-1 sm:mb-2">
            <span className={`text-[10px] sm:text-xs font-semibold uppercase tracking-wider ${netProfit >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
              Net Profit
            </span>
            <div className={`p-1.5 sm:p-2 rounded-xl shrink-0 ${netProfit >= 0 ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600'}`}>
              <TrendingUp className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </div>
          </div>
          <div className={`text-base sm:text-2xl font-bold tracking-tight ${netProfit >= 0 ? 'text-emerald-800' : 'text-rose-700'}`}>
            {formatCurrency(netProfit)}
          </div>
          <div className="text-[10px] sm:text-xs text-slate-500 mt-0.5 sm:mt-1">
            {profitMargin}% margin · Tap for insights
          </div>
        </div>
      </div>
    </div>
  );
}
