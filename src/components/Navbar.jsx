import React from 'react';
import { RotateCw, Layers, User, Users, ShoppingBag, Filter, Bell, Search, Sparkles } from 'lucide-react';

export default function Navbar({
  activeMainTab,
  setActiveMainTab,
  onOpenWorkModal,
  onOpenClientModal,
  onOpenLabourModal,
  onOpenExpenseModal,
  onOpenSyncModal,
  onOpenSupabaseModal,
  isSupabaseConnected = false,
  onOpenBackupModal,
  onOpenCleanupModal,
  onOpenDateFilterModal,
  isDateFilterActive,
  onHardRefresh,
  inProgressCount,
  onToggleSidebar,
  activeClientTab = 'All',
  notifUnread = 0,
  onBellClick,
  notifPermission = 'default',
  onOpenSearch,
  layout = 'classic',
  onOpenAskZ,
}) {
  const isGlass = layout === 'glass';
  const isExecutive = layout === 'executive';

  return (
    <header
      style={{ paddingTop: 'max(env(safe-area-inset-top, 0px), 8px)' }}
      className={`border-b border-app-border sticky top-0 z-30 transition-all ${isGlass ? 'ze-glass-header' : 'bg-app-surface'}${isExecutive ? ' border-b-2' : ''}`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Row 1: Brand & Utilities */}
        <div className="flex items-center justify-between h-14 md:h-15 gap-3">

          {/* Logo — opens sidebar */}
          <button
            type="button"
            onClick={onToggleSidebar}
            title="Open Client Directory"
            className="flex items-center gap-2.5 shrink-0 text-left p-1 -ml-1 rounded-xl hover:bg-app-bg active:scale-95 transition-all cursor-pointer group"
          >
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-accent flex items-center justify-center text-lg sm:text-xl shadow-sm shrink-0">
              🧵
            </div>
            <div>
              <h1 className="text-sm sm:text-base font-bold text-t-primary leading-none tracking-tight group-hover:text-accent transition-colors">
                Z. Embroidery
              </h1>
              <p className="text-[10px] sm:text-xs text-accent font-semibold mt-0.5 truncate max-w-[130px] sm:max-w-[200px]">
                {activeClientTab === 'All' ? 'All Clients' : activeClientTab}
              </p>
            </div>
          </button>

          {/* Right: Ask Z + Search + Bell + Filter + Refresh */}
          <div className="flex items-center gap-2 shrink-0">
            {/* Ask Z — Business Assistant */}
            {onOpenAskZ && (
              <button
                type="button"
                onClick={onOpenAskZ}
                title="Ask Z — Business Assistant"
                aria-label="Ask Z"
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold bg-accent text-white hover:bg-accent/90 border border-accent/80 transition-all active:scale-95 shrink-0"
              >
                <Sparkles className="w-3.5 h-3.5 shrink-0" />
                <span className="hidden sm:inline">Ask Z</span>
              </button>
            )}
            {/* Search button */}
            {onOpenSearch && (
              <button
                type="button"
                onClick={onOpenSearch}
                title="Search"
                className="p-2 rounded-lg text-t-secondary hover:bg-app-bg border border-app-border transition-colors"
              >
                <Search className="w-3.5 h-3.5" />
              </button>
            )}
            {/* Notification Bell */}
            {onBellClick && (
              <button
                type="button"
                onClick={onBellClick}
                title={notifPermission === 'granted' ? 'Notifications enabled' : 'Enable shift notifications'}
                className="relative p-2 rounded-lg text-t-secondary hover:bg-app-bg border border-app-border transition-colors"
              >
                <Bell className={`w-3.5 h-3.5 ${notifUnread > 0 ? 'text-accent' : ''}`} />
                {notifUnread > 0 && (
                  <span className="absolute top-0.5 right-0.5 w-2 h-2 rounded-full bg-rose-500 border-2 border-app-surface" />
                )}
                {notifPermission === 'default' && notifUnread === 0 && (
                  <span className="absolute top-0.5 right-0.5 w-2 h-2 rounded-full bg-amber-400 border-2 border-app-surface" />
                )}
              </button>
            )}
            {/* Date Filter */}
            <button
              onClick={onOpenDateFilterModal}
              title="Date Range Filter"
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all ${
                isDateFilterActive
                  ? 'bg-accent text-white'
                  : 'bg-app-bg hover:bg-app-border text-t-secondary border border-app-border'
              }`}
            >
              <Filter className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Filter</span>
              {isDateFilterActive && (
                <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
              )}
            </button>

            {/* Refresh */}
            <button
              onClick={onHardRefresh}
              title="Refresh Data from Cloud"
              className="p-2 sm:px-3 sm:py-1.5 rounded-lg text-xs font-semibold bg-accent-soft hover:bg-accent-soft/70 text-accent border border-accent/20 flex items-center gap-1.5 transition-all active:scale-95"
            >
              <RotateCw className="w-3.5 h-3.5" />
              <span className="hidden lg:inline">Refresh</span>
            </button>
          </div>
        </div>

        {/* Row 2: Desktop Main Navigation Tabs */}
        <div className="hidden md:flex items-center justify-between py-2 border-t border-app-border">
          <nav className="flex items-center gap-1 bg-app-bg p-1 rounded-xl border border-app-border">
            {[
              { id: 'work',       label: 'Work Orders',    Icon: Layers,     dot: inProgressCount > 0 },
              { id: 'labour-all', label: 'Labour Summary', Icon: Users },
              { id: 'expense',    label: 'Expenses',       Icon: ShoppingBag },
            ].map(({ id, label, Icon, dot }) => (
              <button
                key={id}
                onClick={() => setActiveMainTab(id)}
                className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center gap-2 ${
                  activeMainTab === id
                    ? 'bg-accent text-white shadow-sm'
                    : 'text-t-secondary hover:text-t-primary hover:bg-app-surface'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{label}</span>
                {dot && (
                  <span className="relative flex h-1.5 w-1.5">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75" />
                    <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-amber-500" />
                  </span>
                )}
              </button>
            ))}
          </nav>

          {/* Active context label */}
          <div className="hidden lg:flex items-center gap-2 text-xs font-medium text-t-muted bg-app-bg border border-app-border px-3 py-1.5 rounded-lg">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span className="text-t-secondary">Active:</span>
            <span className="text-accent font-semibold">
              {activeMainTab === 'work'
                ? 'Work Orders'
                : activeMainTab === 'labour-all'
                ? 'Labour Summary'
                : 'Expenses'}
            </span>
          </div>
        </div>
      </div>
    </header>
  );
}
