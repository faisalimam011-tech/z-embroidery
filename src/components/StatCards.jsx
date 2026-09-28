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

  return (
    <div className="mb-4 sm:mb-6">
      {/* Mobile Compact Overview Strip with Expand/Collapse (Rec & Due focused) */}
      <div className="md:hidden bg-app-surface rounded-2xl p-3 shadow-sm border border-app-border mb-2">
        <div className="flex items-start gap-2">
          {/* Left 70%: Client Name + Rec/Due */}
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

          {/* Right: active badge + Cards button stacked */}
          <div className="flex flex-col items-end gap-1.5 flex-1 min-w-0">
            {inProgressCount > 0 && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-[10px] font-bold shadow-2xs">
                <span className="relative flex h-1.5 w-1.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-amber-500"></span>
                </span>
                {inProgressCount} active
              </span>
            )}
            <div className="flex gap-1.5">
              {onOpenInsights && (
                <button
                  type="button"
                  onClick={onOpenInsights}
                  className="text-xs font-semibold text-violet-700 bg-violet-50 hover:bg-violet-100 active:scale-95 px-2.5 py-1.5 rounded-xl flex items-center gap-1 transition-colors cursor-pointer shadow-2xs border border-violet-200"
                >
                  <BarChart3 className="w-3.5 h-3.5" />
                </button>
              )}
              <button
                onClick={() => setIsMobileExpanded(!isMobileExpanded)}
                className="text-xs font-semibold text-accent bg-accent-soft hover:bg-accent/10 active:scale-95 px-3 py-1.5 rounded-xl flex items-center gap-1 transition-colors cursor-pointer shadow-2xs"
              >
                <span>{isMobileExpanded ? 'Hide' : 'Cards'}</span>
                {isMobileExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
              </button>
            </div>
          </div>
        </div>

        {/* Small text detail - full width */}
        <div className="w-full text-[10px] text-slate-500 mt-2 pt-2 border-t border-slate-100 font-medium leading-relaxed">
          Product Cost: {formatCurrency(totalRevenue)} · {totalPieces.toLocaleString('en-IN')} pcs · Exp: {formatCurrency(totalOverallExpenses)}
        </div>
      </div>

      {/* Cards Grid: Always visible on Desktop, collapsible on Mobile */}
      <div className={`${isMobileExpanded ? 'grid' : 'hidden md:grid'} grid-cols-2 md:grid-cols-4 lg:grid-cols-4 xl:grid-cols-8 gap-2.5 sm:gap-3.5`}>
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
