import React from 'react';
import { RotateCw, Layers, Users, ShoppingBag, SlidersHorizontal, Bell, Search, Sparkles, Shirt } from 'lucide-react';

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
  layout = 'studio',
  onOpenAskZ,
}) {
  const isCompact = layout === 'compact';
  const isExecutive = layout === 'executive';
  const isModern = layout === 'modern';

  const rowHeight = isCompact ? 'h-12' : isExecutive ? 'h-14' : isModern ? 'h-[72px]' : 'h-16';

  // 40px tinted tile (36px on the narrowest phones so five tiles + the brand still fit one row)
  const tile = 'relative w-9 h-9 sm:w-10 sm:h-10 rounded-xl flex items-center justify-center shrink-0 transition-all active:scale-95 cursor-pointer';

  return (
    <header
      style={{ paddingTop: 'max(env(safe-area-inset-top, 0px), 8px)' }}
      className="sticky top-0 z-30 bg-app-bg pb-2 md:pb-0"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Row 1: Brand & Utilities */}
        <div className={`flex items-center justify-between ${rowHeight} gap-2`}>

          {/* Logo — opens sidebar */}
          <button
            type="button"
            onClick={onToggleSidebar}
            title="Open Client Directory"
            className="flex items-center gap-2.5 min-w-0 text-left rounded-2xl active:scale-95 transition-all cursor-pointer group"
          >
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-hero text-pop flex items-center justify-center shrink-0">
              <Shirt className="w-[18px] h-[18px] sm:w-5 sm:h-5" />
            </div>
            <div className="min-w-0">
              <h1 className="text-sm sm:text-base font-bold text-t-primary leading-tight tracking-tight truncate">
                Z. Embroidery
              </h1>
              <p className="text-t11 sm:text-xs text-pop-dark font-semibold leading-tight mt-0.5 truncate max-w-[120px] sm:max-w-[220px]">
                {activeClientTab === 'All' ? 'All Clients' : activeClientTab}
              </p>
            </div>
          </button>

          {/* Right: Ask Z + Search + Bell + Filter + Refresh */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {/* Ask Z — Business Assistant */}
            {onOpenAskZ && (
              <button
                type="button"
                onClick={onOpenAskZ}
                title="Ask Z — Business Assistant"
                aria-label="Ask Z"
                className={`${tile} bg-hero text-pop sm:w-auto sm:px-3.5 sm:gap-1.5 text-xs font-semibold`}
              >
                <Sparkles className="w-[18px] h-[18px] shrink-0" />
                <span className="hidden sm:inline text-hero-text">Ask Z</span>
              </button>
            )}
            {/* Search button */}
            {onOpenSearch && (
              <button
                type="button"
                onClick={onOpenSearch}
                title="Search"
                className={`${tile} bg-tint text-accent`}
              >
                <Search className="w-[18px] h-[18px]" />
              </button>
            )}
            {/* Notification Bell */}
            {onBellClick && (
              <button
                type="button"
                onClick={onBellClick}
                title={notifPermission === 'granted' ? 'Notifications enabled' : 'Enable shift notifications'}
                className={`${tile} bg-tint text-accent`}
              >
                <Bell className="w-[18px] h-[18px]" />
                {notifUnread > 0 && (
                  <span className="absolute top-1.5 right-1.5 w-2.5 h-2.5 rounded-full bg-rose-500" />
                )}
                {notifPermission === 'default' && notifUnread === 0 && (
                  <span className="absolute top-1.5 right-1.5 w-2.5 h-2.5 rounded-full bg-pop" />
                )}
              </button>
            )}
            {/* Date Filter */}
            <button
              onClick={onOpenDateFilterModal}
              title="Date Range Filter"
              className={`${tile} sm:w-auto sm:px-3.5 sm:gap-1.5 text-xs font-semibold ${
                isDateFilterActive
                  ? 'bg-accent text-accent-text'
                  : 'bg-tint text-accent'
              }`}
            >
              <SlidersHorizontal className="w-[18px] h-[18px] shrink-0" />
              <span className="hidden sm:inline">Filter</span>
              {isDateFilterActive && (
                <span className="absolute top-1.5 right-1.5 sm:static w-2 h-2 rounded-full bg-pop" />
              )}
            </button>

            {/* Refresh */}
            <button
              onClick={onHardRefresh}
              title="Refresh Data from Cloud"
              className={`${tile} bg-pop-soft text-pop-dark lg:w-auto lg:px-3.5 lg:gap-1.5 text-xs font-semibold`}
            >
              <RotateCw className="w-[18px] h-[18px] shrink-0" />
              <span className="hidden lg:inline">Refresh</span>
            </button>
          </div>
        </div>

        {/* Row 2: Desktop Main Navigation Tabs */}
        <div className="hidden md:flex items-center justify-between pt-1 pb-3">
          <nav className="flex items-center gap-1 bg-field p-1 rounded-full">
            {[
              { id: 'work',       label: 'Work Orders',    Icon: Layers,     dot: inProgressCount > 0 },
              { id: 'labour-all', label: 'Labour Summary', Icon: Users },
              { id: 'expense',    label: 'Expenses',       Icon: ShoppingBag },
            ].map(({ id, label, Icon, dot }) => (
              <button
                key={id}
                onClick={() => setActiveMainTab(id)}
                className={`px-4 py-2 rounded-full text-xs font-semibold transition-all flex items-center gap-2 cursor-pointer ${
                  activeMainTab === id
                    ? 'bg-accent text-accent-text'
                    : 'text-t-secondary hover:text-t-primary hover:bg-app-surface'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{label}</span>
                {dot && <span className="w-1.5 h-1.5 rounded-full bg-pop" />}
              </button>
            ))}
          </nav>

          {/* Active context label */}
          <div className="hidden lg:flex items-center gap-2 text-xs font-medium bg-tint px-3.5 py-2 rounded-full">
            <span className="w-2 h-2 rounded-full bg-emerald-500" />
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
