import React from 'react';
import { Layers, User, Plus, ShoppingBag } from 'lucide-react';

const WORKER_COLORS = [
  { active: 'text-amber-600' },
  { active: 'text-sky-600'   },
  { active: 'text-violet-600' },
  { active: 'text-emerald-600' },
];

export default function MobileBottomNav({
  activeMainTab,
  setActiveMainTab,
  onOpenWorkModal,
  onOpenLabourModal,
  onOpenSupabaseModal,
  inProgressCount,
  activeWorkers = []
}) {
  return (
    <div className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-app-surface border-t border-app-border px-2 py-1.5 pb-safe shadow-sm">
      <div className="flex items-center justify-around">

        {/* Work Tab */}
        <button
          onClick={() => setActiveMainTab('work')}
          className={`flex flex-col items-center py-1 px-3 rounded-xl transition-colors relative ${
            activeMainTab === 'work' ? 'text-accent font-semibold' : 'text-t-muted'
          }`}
        >
          <div className="relative">
            <Layers className="w-5 h-5" />
            {inProgressCount > 0 && (
              <span className="absolute -top-1 -right-1 flex h-1.5 w-1.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-amber-500" />
              </span>
            )}
          </div>
          <span className="text-[10px] mt-0.5">Work</span>
          {activeMainTab === 'work' && (
            <span className="absolute bottom-0 left-1/2 -translate-x-1/2 w-4 h-0.5 rounded-full bg-accent" />
          )}
        </button>

        {/* First worker tab */}
        {activeWorkers[0] && (() => {
          const worker = activeWorkers[0];
          const tabKey = worker.name.toLowerCase();
          const isActive = activeMainTab === tabKey;
          return (
            <button
              key={worker.id}
              onClick={() => setActiveMainTab(tabKey)}
              className={`flex flex-col items-center py-1 px-3 rounded-xl transition-colors relative ${
                isActive ? `${WORKER_COLORS[0].active} font-semibold` : 'text-t-muted'
              }`}
            >
              <User className="w-5 h-5" />
              <span className="text-[10px] mt-0.5 max-w-[52px] truncate">{worker.name}</span>
              {isActive && <span className="absolute bottom-0 left-1/2 -translate-x-1/2 w-4 h-0.5 rounded-full bg-amber-500" />}
            </button>
          );
        })()}

        {/* Center + Add Work Button */}
        <button
          onClick={onOpenWorkModal}
          className="w-11 h-11 -mt-4 rounded-full bg-accent text-white flex items-center justify-center shadow-md active:scale-95 transition-transform"
        >
          <Plus className="w-5 h-5" />
        </button>

        {/* Second worker tab */}
        {activeWorkers[1] && (() => {
          const worker = activeWorkers[1];
          const tabKey = worker.name.toLowerCase();
          const isActive = activeMainTab === tabKey;
          return (
            <button
              key={worker.id}
              onClick={() => setActiveMainTab(tabKey)}
              className={`flex flex-col items-center py-1 px-3 rounded-xl transition-colors relative ${
                isActive ? `${WORKER_COLORS[1].active} font-semibold` : 'text-t-muted'
              }`}
            >
              <User className="w-5 h-5" />
              <span className="text-[10px] mt-0.5 max-w-[52px] truncate">{worker.name}</span>
              {isActive && <span className="absolute bottom-0 left-1/2 -translate-x-1/2 w-4 h-0.5 rounded-full bg-sky-500" />}
            </button>
          );
        })()}

        {/* Expense Tab */}
        <button
          onClick={() => setActiveMainTab('expense')}
          className={`flex flex-col items-center py-1 px-3 rounded-xl transition-colors relative ${
            activeMainTab === 'expense' ? 'text-rose-600 font-semibold' : 'text-t-muted'
          }`}
        >
          <ShoppingBag className="w-5 h-5" />
          <span className="text-[10px] mt-0.5">Expense</span>
          {activeMainTab === 'expense' && (
            <span className="absolute bottom-0 left-1/2 -translate-x-1/2 w-4 h-0.5 rounded-full bg-rose-500" />
          )}
        </button>

      </div>
    </div>
  );
}
