import React, { useState, useMemo, useEffect } from 'react';
import { X, CheckSquare, Square, Calculator, CheckCircle2, AlertTriangle, ArrowRight, IndianRupee } from 'lucide-react';
import { canOrderBeSettled } from '../utils/dataIntegrity';

export default function SettlementModal({
  isOpen,
  onClose,
  clientName,
  unsettledOrders = [],
  clientPayments = [],
  accountBalance = 0,
  onConfirmSettlement
}) {
  // Only orders with a positive decided price (> 0) can EVER be settled
  const settleableOrders = useMemo(() => {
    return (unsettledOrders || []).filter(canOrderBeSettled);
  }, [unsettledOrders]);

  const unpricedOrders = useMemo(() => {
    return (unsettledOrders || []).filter(o => !canOrderBeSettled(o));
  }, [unsettledOrders]);

  // Sort settleable orders by date ascending (oldest first, like notepad)
  const sortedOrders = useMemo(() => {
    return [...settleableOrders].sort((a, b) => new Date(a.date) - new Date(b.date));
  }, [settleableOrders]);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectedIds, setSelectedIds] = useState(() => new Set());

  // Automatically sync selection to current client's settleable orders when modal opens
  useEffect(() => {
    if (isOpen) {
      setSelectedIds(new Set(settleableOrders.map(o => o.id)));
      setIsSubmitting(false);
    }
  }, [isOpen, clientName, settleableOrders]);

  // Calculate totals
  const totalBilledSelected = useMemo(() => {
    return sortedOrders
      .filter(o => selectedIds.has(o.id))
      .reduce((sum, o) => sum + (Number(o.totalPrice) || (Number(o.pieces) * Number(o.price)) || 0), 0);
  }, [sortedOrders, selectedIds]);

  const totalPaymentsReceived = useMemo(() => {
    return clientPayments.reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
  }, [clientPayments]);

  // Remaining balance after paying for selected orders
  const balanceDifference = accountBalance;

  // Toggle selection
  const handleToggleOrder = (id) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleSelectAll = () => {
    setSelectedIds(new Set(sortedOrders.map(o => o.id)));
  };

  const handleDeselectAll = () => {
    setSelectedIds(new Set());
  };

  const handleConfirm = async () => {
    if (isSubmitting) return;
    if (selectedIds.size === 0) {
      alert('Please select at least one priced order to settle.');
      return;
    }

    setIsSubmitting(true);
    const saved = await onConfirmSettlement({
      selectedOrders: settleableOrders,
      clientName,
      selectedOrderIds: Array.from(selectedIds),
      totalBilled: totalBilledSelected,
      totalPaid: totalPaymentsReceived,
      remainingBalance: balanceDifference,
      settlementDate: new Date().toISOString().slice(0, 10)
    });
    setIsSubmitting(false);
    if (saved) onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/40 flex items-start sm:items-center justify-center p-3 sm:p-4">
      <div
        className="bg-app-surface rounded-3xl w-full max-w-xl shadow-lg overflow-hidden my-auto max-h-[92vh] flex flex-col animate-in fade-in zoom-in-95 duration-200"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-hero text-hero-text p-4 sm:p-5 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/10 text-pop flex items-center justify-center shrink-0">
              <Calculator className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold">
                Settle / Clear Bill ({clientName})
              </h2>
              <p className="text-xs text-white/70">
                Mark only the selected orders as settled
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            aria-label="Close"
            className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 text-hero-text flex items-center justify-center transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-4 sm:p-5 space-y-4 overflow-y-auto flex-1">
          {/* Summary Box */}
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="p-3 bg-tint rounded-2xl">
              <span className="text-t10 font-semibold text-t-muted uppercase block">Selected Orders</span>
              <span className="text-xs sm:text-sm font-bold text-t-primary">
                ₹{totalBilledSelected.toLocaleString('en-IN')}
              </span>
              <span className="text-t10 text-t-muted block mt-0.5">({selectedIds.size} orders)</span>
            </div>

            <div className="p-3 bg-emerald-50 rounded-2xl">
              <span className="text-t10 font-semibold text-emerald-600 uppercase block">Total Payment</span>
              <span className="text-xs sm:text-sm font-bold text-emerald-700">
                ₹{totalPaymentsReceived.toLocaleString('en-IN')}
              </span>
              <span className="text-t10 text-t-muted block mt-0.5">({clientPayments.length} entries)</span>
            </div>

            <div className={`p-3 rounded-2xl ${
              balanceDifference > 0
                ? 'bg-rose-50 text-rose-700'
                : balanceDifference < 0
                  ? 'bg-blue-50 text-blue-800'
                  : 'bg-emerald-50 text-emerald-800'
            }`}>
              <span className="text-t10 font-semibold uppercase block opacity-80">
                {balanceDifference > 0 ? 'Account Balance Due' : balanceDifference < 0 ? 'Advance Surplus' : 'Fully Cleared (₹0)'}
              </span>
              <span className="text-xs sm:text-sm font-bold">
                ₹{Math.abs(balanceDifference).toLocaleString('en-IN')}
              </span>
              <span className="text-t10 block opacity-80 mt-0.5">
                {'unchanged by settlement'}
              </span>
            </div>
          </div>

          {/* Selection Actions */}
          <div className="flex items-center justify-between text-xs px-1">
            <span className="font-bold text-t-primary">
              Select orders to mark as settled:
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleSelectAll}
                className="px-3 py-1.5 rounded-full bg-accent text-accent-text font-semibold active:scale-95 transition-all"
              >
                Select All
              </button>
              <button
                type="button"
                onClick={handleDeselectAll}
                className="px-3 py-1.5 rounded-full bg-field text-t-secondary font-semibold active:scale-95 transition-all"
              >
                Deselect All
              </button>
            </div>
          </div>

          {/* Unpriced Orders Alert (₹0 or not decided) */}
          {unpricedOrders.length > 0 && (
            <div className="p-3.5 bg-pop-soft rounded-2xl text-xs text-pop-dark flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-app-surface text-pop-dark flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div className="pt-0.5">
                <strong className="font-bold block">
                  {unpricedOrders.length} Order(s) Have Price ₹0 (Not Decided)
                </strong>
                <p className="text-t11 mt-0.5">
                  Orders without a decided rate cannot be settled. They safely remain in <strong>Unsettled</strong> until priced.
                </p>
              </div>
            </div>
          )}

          {/* Orders Checklist */}
          {sortedOrders.length === 0 ? (
            <div className="py-8 text-center bg-tint rounded-2xl text-t-muted text-xs">
              <div className="w-12 h-12 mx-auto mb-2 rounded-xl bg-app-surface text-emerald-600 flex items-center justify-center">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <p className="font-bold text-t-primary">
                {unpricedOrders.length > 0
                  ? `No settleable priced orders found for ${clientName}`
                  : 'All orders are already settled!'}
              </p>
              <p className="mt-0.5 text-t-secondary">
                {unpricedOrders.length > 0
                  ? 'All remaining orders are currently unpriced (₹0). Please edit and set their price first to settle.'
                  : 'No unsettled orders remaining.'}
              </p>
            </div>
          ) : (
            <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1">
              {sortedOrders.map((order, idx) => {
                const isSelected = selectedIds.has(order.id);
                const orderAmt = Number(order.totalPrice) || (Number(order.pieces) * Number(order.price)) || 0;
                return (
                  <div
                    key={order.id}
                    onClick={() => handleToggleOrder(order.id)}
                    className={`p-3.5 rounded-2xl transition-all cursor-pointer flex items-center justify-between text-xs ${
                      isSelected
                        ? 'bg-tint'
                        : 'bg-field opacity-70'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${isSelected ? 'bg-app-surface text-accent' : 'bg-app-surface text-t-muted'}`}>
                        {isSelected ? <CheckSquare className="w-5 h-5" /> : <Square className="w-5 h-5" />}
                      </div>
                      <div>
                        <div className="flex items-center gap-1.5 font-bold text-t-primary flex-wrap">
                          <span>#{idx + 1}</span>
                          <span>{order.date}</span>
                          {order.addaNumber && (
                            <span className="bg-pop-soft text-pop-dark px-2 py-0.5 rounded-full text-t10 font-semibold">
                              Adda #{order.addaNumber}
                            </span>
                          )}
                        </div>
                        <div className="text-t11 text-t-secondary mt-0.5">
                          {order.pieces} pcs × ₹{order.price} {order.designNumber ? `· Design: ${order.designNumber}` : ''}
                        </div>
                      </div>
                    </div>

                    <div className="text-right font-bold text-t-primary text-sm">
                      ₹{orderAmt.toLocaleString('en-IN')}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* How this works explanation banner */}
          <div className="p-3.5 bg-tint rounded-2xl text-t11 text-t-secondary flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-app-surface text-pop-dark flex items-center justify-center shrink-0">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div className="pt-0.5">
              <strong className="font-bold text-t-primary">Automated Ledger Balance:</strong> Selected orders will be marked as "Settled". Settlement changes only the selected orders’ label. Your invoices and payments keep the outstanding balance; no duplicate bill or payment is created.
            </div>
          </div>
        </div>

        {/* Action Buttons Footer */}
        <div className="p-4 sm:p-5 flex items-center justify-between gap-3 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 rounded-full bg-field text-xs sm:text-sm font-semibold text-t-primary active:scale-95 transition-all"
          >
            Cancel
          </button>

          <button
            type="button"
            onClick={handleConfirm}
            disabled={isSubmitting || selectedIds.size === 0}
            className="px-5 py-2.5 rounded-full bg-accent text-accent-text active:scale-95 text-xs sm:text-sm font-semibold flex items-center gap-1.5 transition-all disabled:opacity-50"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>Confirm & Settle ({selectedIds.size} Orders)</span>
          </button>
        </div>
      </div>
    </div>
  );
}
