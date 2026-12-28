import React from 'react';
import { Layers, User, Plus, ShoppingBag } from 'lucide-react';

export default function MobileBottomNav({
  activeMainTab,
  setActiveMainTab,
  onOpenWorkModal,
  onOpenLabourModal,
  onOpenSupabaseModal,
  inProgressCount,
  activeWorkers = [],
  layout = 'studio',
}) {
  const isCompact = layout === 'compact';
  const isModern = layout === 'modern';
  const isExecutive = layout === 'executive';

  const iconSize = isCompact ? 'w-[18px] h-[18px]' : 'w-5 h-5';
  const labelSize = isCompact ? 'text-t9' : 'text-t10';
  const slotPy = isCompact ? 'py-1' : 'py-1.5';
  const fabSize = isCompact ? 'w-12 h-12 -mt-5' : isExecutive ? 'w-[52px] h-[52px] -mt-5' : 'w-14 h-14 -mt-6';

  // Modern layout: soft pill behind the active slot instead of the dot
  const modernActiveClass = 'bg-accent-soft';

  const slotClass = (isActive) =>
    `flex flex-col items-center justify-center ${slotPy} px-1 rounded-2xl transition-colors relative ${
      isActive
        ? `text-accent font-semibold${isModern ? ` ${modernActiveClass}` : ''}`
        : 'text-t-muted'
    }`;

  // Small amber dot under the active slot (kept in the layout when inactive so slots do not jump)
  const activeDot = (active) => (
    <span className={`mt-1 w-1.5 h-1.5 rounded-full ${active && !isModern ? 'bg-pop' : 'bg-transparent'}`} />
  );

  const renderWorkerSlot = (index) => {
    const worker = activeWorkers[index];
    if (!worker) return <div aria-hidden="true" />;
    const tabKey = worker.name.toLowerCase();
    const isActive = activeMainTab === tabKey;
    return (
      <button
        key={worker.id}
        onClick={() => setActiveMainTab(tabKey)}
        className={slotClass(isActive)}
      >
        <User className={iconSize} />
        <span className={`${labelSize} mt-0.5 max-w-[56px] truncate`}>{worker.name}</span>
        {activeDot(isActive)}
      </button>
    );
  };

  const workerCount = activeWorkers.length;

  // 3-worker layout: Work | W0 | W1 | + | W2 | Expense  (6 cols)
  if (workerCount >= 3) {
    return (
      <div
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-app-surface rounded-t-3xl shadow-lg px-2 pt-2"
        style={{
          paddingBottom: 'max(env(safe-area-inset-bottom, 0px), 8px)',
          boxShadow: '0 -10px 28px -14px rgb(var(--p-900) / 0.30)',
        }}
      >
        <div className="grid grid-cols-6 items-end">
          {/* Work Tab */}
          <button
            onClick={() => setActiveMainTab('work')}
            className={slotClass(activeMainTab === 'work')}
          >
            <div className="relative">
              <Layers className={iconSize} />
              {inProgressCount > 0 && (
                <span className="absolute -top-0.5 -right-1.5 w-2 h-2 rounded-full bg-pop" />
              )}
            </div>
            <span className={`${labelSize} mt-0.5`}>Work</span>
            {activeDot(activeMainTab === 'work')}
          </button>

          {renderWorkerSlot(0)}
          {renderWorkerSlot(1)}

          {/* Center + Add Work Button */}
          <div className="flex justify-center">
            <button
              onClick={() => onOpenWorkModal()}
              aria-label="Add Work"
              className={`${fabSize} rounded-full bg-pop text-white flex items-center justify-center shadow-lg active:scale-95 transition-transform`}
            >
              <Plus className="w-6 h-6" strokeWidth={2.5} />
            </button>
          </div>

          {renderWorkerSlot(2)}

          {/* Expense Tab */}
          <button
            onClick={() => setActiveMainTab('expense')}
            className={slotClass(activeMainTab === 'expense')}
          >
            <ShoppingBag className={iconSize} />
            <span className={`${labelSize} mt-0.5`}>Expense</span>
            {activeDot(activeMainTab === 'expense')}
          </button>
        </div>
      </div>
    );
  }

  // Default 2-worker layout (5 cols)
  return (
    <div
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-app-surface rounded-t-3xl shadow-lg px-3 pt-2"
      style={{
        paddingBottom: 'max(env(safe-area-inset-bottom, 0px), 8px)',
        boxShadow: '0 -10px 28px -14px rgb(var(--p-900) / 0.30)',
      }}
    >
      <div className="grid grid-cols-5 items-end">

        {/* Work Tab */}
        <button
          onClick={() => setActiveMainTab('work')}
          className={slotClass(activeMainTab === 'work')}
        >
          <div className="relative">
            <Layers className={iconSize} />
            {inProgressCount > 0 && (
              <span className="absolute -top-0.5 -right-1.5 w-2 h-2 rounded-full bg-pop" />
            )}
          </div>
          <span className={`${labelSize} mt-0.5`}>Work</span>
          {activeDot(activeMainTab === 'work')}
        </button>

        {/* First worker tab */}
        {renderWorkerSlot(0)}

        {/* Center + Add Work Button */}
        <div className="flex justify-center">
          <button
            onClick={() => onOpenWorkModal()}
            aria-label="Add Work"
            className={`${fabSize} rounded-full bg-pop text-white flex items-center justify-center shadow-lg active:scale-95 transition-transform`}
          >
            <Plus className="w-6 h-6" strokeWidth={2.5} />
          </button>
        </div>

        {/* Second worker tab */}
        {renderWorkerSlot(1)}

        {/* Expense Tab */}
        <button
          onClick={() => setActiveMainTab('expense')}
          className={slotClass(activeMainTab === 'expense')}
        >
          <ShoppingBag className={iconSize} />
          <span className={`${labelSize} mt-0.5`}>Expense</span>
          {activeDot(activeMainTab === 'expense')}
        </button>

      </div>
    </div>
  );
}
