/**
 * Ask Z — Business Assistant Panel + Floating Button.
 * Zero paid AI. All answers come from existing app data.
 */
import React, { useState, useRef, useEffect, useCallback } from 'react';
import { X, Send, Sparkles, Trash2, ChevronRight, ArrowRight, Inbox } from 'lucide-react';
import { processQuestion, fmtINR, fmtNum } from '../utils/askZ.js';

// ─────────────────────────────────────────────────────────────────────────────
// Formatters / helpers (UI-only)
// ─────────────────────────────────────────────────────────────────────────────

const MONTH_NAMES = ['January','February','March','April','May','June','July','August','September','October','November','December'];
function fmtDate(iso) {
  if (!iso) return '';
  const [y, m, d] = iso.split('-');
  return `${d} ${MONTH_NAMES[+m - 1]?.slice(0,3)} ${y}`;
}

// ─────────────────────────────────────────────────────────────────────────────
// Result card components
// ─────────────────────────────────────────────────────────────────────────────

function MetaRow({ label, value, accent }) {
  return (
    <div className="flex items-baseline justify-between gap-4 py-0.5">
      <span className="text-xs text-t-secondary shrink-0">{label}</span>
      <span className={`text-t13 font-bold tabular-nums ${accent ? 'text-accent' : 'text-t-primary'}`}>{value}</span>
    </div>
  );
}

function ActionBtn({ children, onClick }) {
  return (
    <button type="button" onClick={onClick}
      className="inline-flex items-center gap-1 text-xs font-semibold text-accent-text bg-accent px-4 py-2 rounded-full active:scale-95 transition-all cursor-pointer">
      {children} <ChevronRight className="w-3 h-3" />
    </button>
  );
}

function CardWrap({ header, subheader, badge, badgeColor, children, actions }) {
  return (
    <div className="bg-app-surface rounded-2xl overflow-hidden mt-1 max-w-xs">
      <div className="px-4 pt-4 pb-3">
        {badge && (
          <span className={`text-t11 font-semibold px-2.5 py-0.5 rounded-full ${badgeColor || 'bg-tint text-accent'}`}>
            {badge}
          </span>
        )}
        <p className="text-base font-bold text-t-primary mt-1.5 leading-tight">{header}</p>
        {subheader && <p className="text-xs text-t-muted leading-tight mt-0.5">{subheader}</p>}
      </div>
      {children && <div className="mx-3 mb-3 px-3 py-2.5 space-y-0.5 bg-tint rounded-xl">{children}</div>}
      {actions?.length > 0 && (
        <div className="flex flex-wrap gap-2 px-4 pb-4">
          {actions}
        </div>
      )}
    </div>
  );
}

function NoDataCard({ result }) {
  const name = result.entity || '';
  const period = result.period;
  return (
    <div className="bg-app-surface rounded-2xl p-4 mt-1 max-w-xs flex items-center gap-3">
      <div className="w-10 h-10 rounded-xl bg-tint text-accent flex items-center justify-center shrink-0">
        <Inbox className="w-5 h-5" />
      </div>
      <div className="min-w-0">
        <p className="text-sm font-bold text-t-primary">No records found</p>
        <p className="text-xs text-t-muted mt-0.5">
          {name && `${name}${period ? ` · ` : ''}`}{period?.label ? period.label : ''}
        </p>
      </div>
    </div>
  );
}

function ClientWorkCard({ result, onNavigate }) {
  return (
    <CardWrap
      header={result.clientName}
      subheader={result.period?.label}
      badge="Work Summary"
      actions={[
        <ActionBtn key="khata" onClick={() => onNavigate('client-ledger', { client: result.clientName })}>View Khata</ActionBtn>
      ]}
    >
      <MetaRow label="Orders" value={result.count} />
      <MetaRow label="Pieces" value={fmtNum(result.pieces)} />
      <MetaRow label="Billed" value={fmtINR(result.billed)} accent />
      {result.completed > 0 && <MetaRow label="Completed" value={result.completed} />}
      {result.inProgress > 0 && <MetaRow label="In Progress" value={result.inProgress} />}
    </CardWrap>
  );
}

function ClientAccountCard({ result, onNavigate }) {
  const isAdvance = result.balance < 0;
  const isClear = result.balance === 0;
  const balanceLabel = isAdvance ? 'Advance' : isClear ? 'Clear' : 'Due';
  const badgeColor = isAdvance ? 'bg-emerald-50 text-emerald-700' : isClear ? 'bg-field text-t-secondary' : 'bg-rose-50 text-rose-600';
  return (
    <CardWrap
      header={result.clientName}
      subheader="Account · All Time"
      badge={balanceLabel}
      badgeColor={badgeColor}
      actions={[
        <ActionBtn key="khata" onClick={() => onNavigate('client-ledger', { client: result.clientName })}>View Khata</ActionBtn>
      ]}
    >
      <MetaRow label="Total Work" value={fmtINR(result.billed)} />
      <MetaRow label="Received" value={fmtINR(result.paid)} />
      <MetaRow label={balanceLabel} value={fmtINR(Math.abs(result.balance))} accent />
      <MetaRow label="Work Settled" value={fmtINR(result.settled)} />
      {result.lastPayment && (
        <p className="text-t11 text-t-muted pt-0.5">Last payment: {fmtDate(result.lastPayment.date)}</p>
      )}
    </CardWrap>
  );
}

function SettlementSummaryCard({ result }) {
  return (
    <CardWrap header="All Clients" subheader="Settlement · All Time" badge="Overview">
      <MetaRow label="Total Work" value={fmtINR(result.totalWork)} />
      <MetaRow label="Work Settled" value={fmtINR(result.settled)} accent />
      <MetaRow label="Unsettled Work" value={fmtINR(result.unsettled)} />
      <MetaRow label="Payment Received" value={fmtINR(result.received)} />
      <MetaRow label={result.balance < 0 ? 'Advance' : 'Due'} value={fmtINR(Math.abs(result.balance))} />
    </CardWrap>
  );
}

function PaymentCard({ result }) {
  return (
    <CardWrap
      header={result.clientName ? `${result.clientName} · Payments` : 'Payments Received'}
      subheader={result.period?.label}
      badge="Received"
      badgeColor="bg-emerald-50 text-emerald-700"
    >
      <MetaRow label="Total Received" value={fmtINR(result.total)} accent />
      <MetaRow label="Transactions" value={result.count} />
      {Object.entries(result.byMode || {}).map(([mode, amt]) => (
        <MetaRow key={mode} label={mode} value={fmtINR(amt)} />
      ))}
    </CardWrap>
  );
}

function StitchCard({ result, onNavigate }) {
  return (
    <CardWrap
      header={result.workerName}
      subheader={result.period?.label}
      badge="Stitches"
      badgeColor="bg-tint text-accent"
      actions={[
        <ActionBtn key="s" onClick={() => onNavigate('stitch-history', { worker: result.workerName })}>View Stitch</ActionBtn>
      ]}
    >
      <MetaRow label="Total Stitches" value={fmtNum(result.total)} accent />
      <MetaRow label="Entry Days" value={result.entryCount} />
    </CardWrap>
  );
}

function AttendanceCard({ result, onNavigate }) {
  const totalAbsent = result.fullAbsents + result.halfAbsents;
  const holidays = result.holidays || 0;
  const presentApprox = result.totalDays > 0
    ? result.totalDays - result.fullAbsents - result.halfAbsents - holidays
    : null;
  return (
    <CardWrap
      header={result.workerName}
      subheader={result.period?.label}
      badge="Attendance"
      badgeColor="bg-pop-soft text-pop-dark"
      actions={[
        <ActionBtn key="a" onClick={() => onNavigate('attendance', {})}>View Calendar</ActionBtn>
      ]}
    >
      {result.fullAbsents > 0 && <MetaRow label="Full-day Absent" value={result.fullAbsents} />}
      {result.halfAbsents > 0 && <MetaRow label="Half-day Absent" value={result.halfAbsents} />}
      {totalAbsent === 0 && holidays === 0 && <MetaRow label="Absent Days" value="0" />}
      {holidays > 0 && (
        <div className="flex items-center justify-between py-0.5">
          <span className="text-xs text-blue-600 font-semibold">Holiday</span>
          <span className="text-t13 font-bold text-blue-600">{holidays}</span>
        </div>
      )}
      {presentApprox !== null && presentApprox >= 0 && <MetaRow label="Est. Present" value={presentApprox} accent />}
      {result.absentDates?.length > 0 && (
        <div className="pt-1">
          <p className="text-t11 text-t-muted font-semibold mb-1">Absent dates</p>
          <div className="flex flex-wrap gap-1.5">
            {result.absentDates.map(d => (
              <span key={d} className="text-t11 font-semibold bg-app-surface text-pop-dark px-2 py-0.5 rounded-full">{fmtDate(d)}</span>
            ))}
          </div>
        </div>
      )}
    </CardWrap>
  );
}

function LabourKharchaCard({ result }) {
  return (
    <CardWrap
      header={result.workerName || 'All Workers'}
      subheader={result.period?.label}
      badge="Kharcha"
      badgeColor="bg-pop-soft text-pop-dark"
    >
      <MetaRow label="Total Kharcha" value={fmtINR(result.total)} accent />
      <MetaRow label="Entries" value={result.count} />
      {!result.workerName && Object.entries(result.byWorker || {}).map(([name, amt]) => (
        <MetaRow key={name} label={name} value={fmtINR(amt)} />
      ))}
    </CardWrap>
  );
}

function ExpenseCard({ result, onNavigate }) {
  return (
    <CardWrap
      header="Expenses"
      subheader={result.period?.label}
      badge="Expense"
      badgeColor="bg-rose-50 text-rose-600"
      actions={[
        <ActionBtn key="e" onClick={() => onNavigate('expense-report', {})}>View Report</ActionBtn>
      ]}
    >
      <MetaRow label="Total Expense" value={fmtINR(result.total)} accent />
      <MetaRow label="Entries" value={result.count} />
      {result.topCategories?.slice(0, 3).map(([cat, amt]) => (
        <MetaRow key={cat} label={cat} value={fmtINR(amt)} />
      ))}
    </CardWrap>
  );
}

function RunningOrdersCard({ result, onNavigate }) {
  return (
    <CardWrap
      header="Running Orders"
      subheader={`${result.count} In Progress`}
      badge="In Progress"
      badgeColor="bg-tint text-accent"
      actions={[
        <ActionBtn key="w" onClick={() => onNavigate('running', {})}>View Work</ActionBtn>
      ]}
    >
      <MetaRow label="Orders" value={result.count} accent />
      <MetaRow label="Total Pieces" value={fmtNum(result.totalPieces)} />
      {result.orders?.slice(0, 5).map(o => (
        <div key={o.id} className="flex items-center justify-between py-0.5">
          <div className="min-w-0">
            <p className="text-xs font-semibold text-t-primary truncate">{o.clientName}</p>
            <p className="text-t11 text-t-muted">{o.addaNumber ? `Adaa #${o.addaNumber} · ` : ''}{o.pieces} pcs</p>
          </div>
          <button type="button" onClick={() => onNavigate('order', { orderId: o.id })}
            className="ml-2 w-8 h-8 rounded-full bg-app-surface text-accent flex items-center justify-center cursor-pointer shrink-0 active:scale-95 transition-all">
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      ))}
    </CardWrap>
  );
}

function CompletedOrdersCard({ result }) {
  return (
    <CardWrap
      header="Completed Orders"
      subheader={result.period?.label}
      badge="Completed"
      badgeColor="bg-emerald-50 text-emerald-700"
    >
      <MetaRow label="Orders" value={result.count} accent />
      <MetaRow label="Pieces" value={fmtNum(result.totalPieces)} />
      {result.totalBilled > 0 && <MetaRow label="Total Billed" value={fmtINR(result.totalBilled)} />}
    </CardWrap>
  );
}

function PendingDuesCard({ result, onNavigate }) {
  return (
    <CardWrap
      header="Pending Client Dues"
      subheader={`${result.dues.length} client${result.dues.length !== 1 ? 's' : ''} with balance`}
      badge="Due"
      badgeColor="bg-rose-50 text-rose-600"
    >
      {result.dues.slice(0, 8).map(d => (
        <div key={d.clientName} className="flex items-center justify-between py-0.5">
          <span className="text-t12 font-semibold text-t-primary truncate">{d.clientName}</span>
          <div className="flex items-center gap-2 ml-2 shrink-0">
            <span className="text-t12 font-bold text-rose-600 tabular-nums">{fmtINR(d.balance)}</span>
            <button type="button" onClick={() => onNavigate('client-ledger', { client: d.clientName })}
              className="w-7 h-7 rounded-full bg-app-surface text-accent flex items-center justify-center cursor-pointer active:scale-95 transition-all">
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      ))}
      {result.dues.length > 8 && (
        <p className="text-t11 text-t-muted pt-1">+{result.dues.length - 8} more clients</p>
      )}
    </CardWrap>
  );
}

function TopClientCard({ result }) {
  return (
    <CardWrap
      header="Top Clients"
      subheader={result.period?.label}
      badge="By Work Value"
      badgeColor="bg-pop-soft text-pop-dark"
    >
      {result.clients.map((c, i) => (
        <div key={c.clientName} className="flex items-baseline justify-between py-0.5">
          <div className="flex items-center gap-1.5 min-w-0">
            <span className="text-t11 font-bold text-pop-dark w-4 shrink-0">{i + 1}.</span>
            <span className="text-t12 font-semibold text-t-primary truncate">{c.clientName}</span>
          </div>
          <span className="text-t12 font-bold text-accent tabular-nums ml-2 shrink-0">{fmtINR(c.billed)}</span>
        </div>
      ))}
    </CardWrap>
  );
}

function BusinessSummaryCard({ result }) {
  const outstanding = result.outstanding;
  return (
    <CardWrap
      header="Business Summary"
      subheader={result.period?.label}
      badge="Overview"
    >
      <MetaRow label="Work Billed" value={fmtINR(result.totalBilled)} accent />
      <MetaRow label="Received" value={fmtINR(result.totalPaid)} />
      {outstanding !== 0 && <MetaRow label={outstanding > 0 ? 'Outstanding' : 'Advance'} value={fmtINR(Math.abs(outstanding))} />}
      <MetaRow label="Expenses" value={fmtINR(result.totalExpense)} />
      <MetaRow label="Orders" value={result.orderCount} />
      {result.completed > 0 && <MetaRow label="Completed" value={result.completed} />}
      {result.running > 0 && <MetaRow label="Running" value={result.running} />}
      <MetaRow label="Total Pieces" value={fmtNum(result.totalPieces)} />
    </CardWrap>
  );
}

function UnknownCard({ onChipClick }) {
  const SUGGESTIONS = [
    "Today's work summary",
    "This month summary",
    "Running orders",
    "Pending dues",
    "This month expenses",
  ];
  return (
    <div className="mt-1 max-w-xs">
      <p className="text-xs text-t-secondary leading-relaxed">
        I can answer questions about <b>work</b>, <b>clients</b>, <b>payments</b>, <b>labour stitches</b>, <b>attendance</b>, <b>expenses</b>, and <b>orders</b>.
      </p>
      <div className="flex flex-wrap gap-2 mt-2.5">
        {SUGGESTIONS.map(s => (
          <button key={s} type="button" onClick={() => onChipClick(s)}
            className="text-xs font-semibold bg-app-surface text-t-primary px-3.5 py-2 rounded-full active:scale-95 transition-all cursor-pointer">
            {s}
          </button>
        ))}
      </div>
    </div>
  );
}

function AmbiguousClientCard({ result, onChipClick }) {
  return (
    <div className="mt-1 max-w-xs">
      <p className="text-xs text-t-secondary">Multiple clients found. Which one?</p>
      <div className="flex flex-wrap gap-2 mt-2.5">
        {result.matches.map(c => (
          <button key={c} type="button"
            onClick={() => onChipClick(`${c} ka ${result.originalText}`)}
            className="text-xs font-semibold bg-app-surface text-t-primary px-3.5 py-2 rounded-full active:scale-95 transition-all cursor-pointer">
            {c}
          </button>
        ))}
      </div>
    </div>
  );
}

function NeedWorkerCard({ result, onChipClick }) {
  return (
    <div className="mt-1 max-w-xs">
      <p className="text-xs text-t-secondary">{result.message}</p>
      {result.suggestions?.length > 0 && (
        <div className="flex flex-wrap gap-2 mt-2.5">
          {result.suggestions.map(s => (
            <button key={s} type="button" onClick={() => onChipClick(s)}
              className="text-xs font-semibold bg-app-surface text-t-primary px-3.5 py-2 rounded-full active:scale-95 transition-all cursor-pointer">
              {s}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function ResultCard({ result, onNavigate, onChipClick }) {
  const nav = useCallback((tab, opts) => onNavigate(tab, opts), [onNavigate]);

  switch (result.type) {
    case 'client_work':      return <ClientWorkCard result={result} onNavigate={nav} />;
    case 'client_account':   return <ClientAccountCard result={result} onNavigate={nav} />;
    case 'settlement_summary': return <SettlementSummaryCard result={result} />;
    case 'payment_received': return <PaymentCard result={result} />;
    case 'labour_stitches':  return <StitchCard result={result} onNavigate={nav} />;
    case 'attendance':       return <AttendanceCard result={result} onNavigate={nav} />;
    case 'labour_kharcha':   return <LabourKharchaCard result={result} />;
    case 'general_expense':  return <ExpenseCard result={result} onNavigate={nav} />;
    case 'running_orders':   return <RunningOrdersCard result={result} onNavigate={nav} />;
    case 'completed_orders': return <CompletedOrdersCard result={result} />;
    case 'pending_dues':     return <PendingDuesCard result={result} onNavigate={nav} />;
    case 'top_client':       return <TopClientCard result={result} />;
    case 'business_summary': return <BusinessSummaryCard result={result} />;
    case 'no_data':          return <NoDataCard result={result} />;
    case 'ambiguous_client': return <AmbiguousClientCard result={result} onChipClick={onChipClick} />;
    case 'need_worker':      return <NeedWorkerCard result={result} onChipClick={onChipClick} />;
    default:                 return <UnknownCard onChipClick={onChipClick} />;
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Quick suggestions (welcome screen)
// ─────────────────────────────────────────────────────────────────────────────

const QUICK_CHIPS = [
  { label: "Today's Work", q: "today work summary" },
  { label: "This Month", q: "this month summary" },
  { label: "Client Due", q: "pending dues" },
  { label: "Labour Stitches", q: "this month stitches" },
  { label: "Attendance", q: "this month attendance" },
  { label: "Expenses", q: "this month expenses" },
  { label: "Running Orders", q: "running orders" },
];

// ─────────────────────────────────────────────────────────────────────────────
// Main component
// ─────────────────────────────────────────────────────────────────────────────

let msgId = 0;
function uid() { return ++msgId; }

export default function AskZPanel({
  isOpen,
  onClose,
  onNavigate: onNavigateProp,
  workData = [],
  paymentData = [],
  labourData = [],
  expenseData = [],
  stitchData = [],
  clientList = [],
  workers = [],
  showScrollTop = false,
}) {
  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const sessionCtx = useRef({ client: null, worker: null, period: null, lastIntent: null });
  const chatEndRef = useRef(null);
  const inputRef = useRef(null);

  // Scroll chat to bottom whenever messages change
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isOpen]);

  // Focus input when panel opens
  useEffect(() => {
    if (isOpen) setTimeout(() => inputRef.current?.focus(), 120);
  }, [isOpen]);

  // Prevent body scroll when panel is open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => { document.body.style.overflow = ''; };
  }, [isOpen]);

  const submitQuestion = useCallback((text) => {
    const q = text.trim();
    if (!q || isProcessing) return;

    setInputText('');
    const userMsg = { id: uid(), role: 'user', text: q };
    setMessages(prev => [...prev, userMsg]);
    setIsProcessing(true);

    // Run synchronously (no async needed — all in-memory)
    setTimeout(() => {
      const data = { workData, paymentData, labourData, expenseData, stitchData, clientList, workers };
      const { result, updatedContext } = processQuestion(q, data, sessionCtx.current);
      sessionCtx.current = updatedContext;
      const assistantMsg = { id: uid(), role: 'assistant', result };
      setMessages(prev => [...prev, assistantMsg]);
      setIsProcessing(false);
    }, 120); // tiny delay for natural feel
  }, [isProcessing, workData, paymentData, labourData, expenseData, stitchData, clientList, workers]);

  const handleChipClick = useCallback((q) => {
    submitQuestion(q);
  }, [submitQuestion]);

  const handleNavigate = useCallback((tab, opts) => {
    if (tab === 'running') {
      // Show running orders by switching to work tab with In Progress filter
      onNavigateProp('work-in-progress', opts);
    } else if (tab === 'order') {
      onNavigateProp('navigate-order', opts);
    } else {
      onNavigateProp(tab, opts);
    }
  }, [onNavigateProp]);

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      submitQuestion(inputText);
    }
  };

  const clearChat = () => {
    setMessages([]);
    sessionCtx.current = { client: null, worker: null, period: null, lastIntent: null };
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex flex-col sm:flex-row sm:justify-end">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/50 sm:block"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Panel */}
      <div className="relative z-10 flex flex-col bg-app-bg w-full sm:w-96 sm:max-w-full h-full sm:h-full sm:rounded-l-3xl overflow-hidden shadow-lg">

        {/* Header */}
        <div className="flex items-center gap-3 px-4 py-4 shrink-0">
          <div className="w-10 h-10 rounded-xl bg-hero text-pop flex items-center justify-center shrink-0">
            <Sparkles className="w-5 h-5" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-base font-bold text-t-primary leading-tight">Ask Z</p>
            <p className="text-xs text-t-muted leading-tight">Business Assistant · Answers from your data</p>
          </div>
          <div className="flex items-center gap-2">
            {messages.length > 0 && (
              <button type="button" onClick={clearChat}
                className="w-10 h-10 rounded-full bg-app-surface text-t-secondary flex items-center justify-center active:scale-95 transition-all cursor-pointer"
                aria-label="Clear chat">
                <Trash2 className="w-4 h-4" />
              </button>
            )}
            <button type="button" onClick={onClose}
              className="w-10 h-10 rounded-full bg-app-surface text-t-secondary flex items-center justify-center active:scale-95 transition-all cursor-pointer"
              aria-label="Close">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Chat area */}
        <div className="flex-1 overflow-y-auto px-4 pt-1 pb-4 space-y-4">

          {/* Welcome screen */}
          {messages.length === 0 && (
            <div className="space-y-4">
              <div className="bg-hero text-hero-text rounded-3xl p-5">
                <p className="text-lg font-bold leading-snug mb-1">
                  Hi! What would you like to know?
                </p>
                <p className="text-xs text-white/70 leading-relaxed">
                  Ask about work, clients, payments, stitches, attendance or expenses.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                {QUICK_CHIPS.map(chip => (
                  <button key={chip.label} type="button" onClick={() => handleChipClick(chip.q)}
                    className="text-xs font-semibold bg-app-surface text-t-primary px-4 py-2.5 rounded-full active:scale-95 transition-all cursor-pointer">
                    {chip.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Messages */}
          {messages.map(msg => (
            <div key={msg.id} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              {msg.role === 'user' ? (
                <div className="max-w-[80%] bg-accent text-accent-text text-sm font-medium px-4 py-2.5 rounded-2xl rounded-tr-md">
                  {msg.text}
                </div>
              ) : (
                <div className="w-full">
                  {isProcessing && msg === messages[messages.length - 1] ? (
                    <div className="flex items-center gap-2 text-t-muted text-xs">
                      <div className="flex gap-1">
                        {[0, 1, 2].map(i => (
                          <div key={i} className="w-1.5 h-1.5 bg-t-muted rounded-full animate-bounce"
                            style={{ animationDelay: `${i * 0.15}s` }} />
                        ))}
                      </div>
                      Checking your data…
                    </div>
                  ) : (
                    <ResultCard
                      result={msg.result}
                      onNavigate={handleNavigate}
                      onChipClick={handleChipClick}
                    />
                  )}
                </div>
              )}
            </div>
          ))}

          {/* Processing indicator */}
          {isProcessing && (
            <div className="flex justify-start">
              <div className="flex items-center gap-2 text-t-muted text-xs">
                <div className="flex gap-1">
                  {[0, 1, 2].map(i => (
                    <div key={i} className="w-1.5 h-1.5 bg-pop rounded-full animate-bounce"
                      style={{ animationDelay: `${i * 0.15}s` }} />
                  ))}
                </div>
                Checking your data…
              </div>
            </div>
          )}

          <div ref={chatEndRef} />
        </div>

        {/* Input area */}
        <div className="shrink-0 bg-app-surface rounded-t-3xl shadow-lg px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          <div className="flex items-center gap-2 bg-field rounded-full pl-4 pr-1.5 py-1.5">
            <input
              ref={inputRef}
              type="text"
              value={inputText}
              onChange={e => setInputText(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Ask about your business…"
              disabled={isProcessing}
              className="flex-1 bg-transparent text-sm text-t-primary placeholder:text-t-muted focus:outline-none disabled:opacity-50 min-w-0"
            />
            <button
              type="button"
              onClick={() => submitQuestion(inputText)}
              disabled={!inputText.trim() || isProcessing}
              className="w-10 h-10 rounded-full bg-pop text-white flex items-center justify-center transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed shrink-0 active:scale-95"
              aria-label="Send">
              <Send className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
