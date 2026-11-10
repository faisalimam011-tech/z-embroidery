import React, { useState, useMemo } from 'react';
import {
  ShoppingBag, Plus, Search, Edit2, Trash2, Calendar,
  Download, Tag, IndianRupee, Layers, BarChart3
} from 'lucide-react';
import { exportToCSV } from '../utils/googleSheetHelper';
import { useDeleteMode } from '../contexts/DeleteModeContext';

export default function ExpenseSection({
  expenseData,
  onAddExpense,
  onEditExpense,
  onDeleteExpense,
  onOpenExpenseReport,
}) {
  const deleteMode = useDeleteMode();
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState('date-desc');

  const filteredItems = useMemo(() => {
    return expenseData.filter(item => {
      const term = searchTerm.toLowerCase();
      return (
        item.productName?.toLowerCase().includes(term) ||
        item.date?.includes(term) ||
        (item.category || '').toLowerCase().includes(term)
      );
    }).sort((a, b) => {
      if (sortBy === 'date-desc') return new Date(b.date || 0) - new Date(a.date || 0);
      if (sortBy === 'date-asc') return new Date(a.date || 0) - new Date(b.date || 0);
      if (sortBy === 'amount-desc') return (Number(b.total || b.price) || 0) - (Number(a.total || a.price) || 0);
      return 0;
    });
  }, [expenseData, searchTerm, sortBy]);

  const grandTotal = useMemo(() => {
    return expenseData.reduce((acc, it) => acc + (Number(it.total) || Number(it.price) || 0), 0);
  }, [expenseData]);

  const filteredTotal = useMemo(() => {
    return filteredItems.reduce((acc, it) => acc + (Number(it.total) || Number(it.price) || 0), 0);
  }, [filteredItems]);

  const handleExport = () => {
    exportToCSV('Material_Expenses', filteredItems, [
      'id', 'date', 'productName', 'quantity', 'price', 'total'
    ]);
  };

  return (
    <div className="space-y-5">
      {/* Top Banner / Card */}
      <div className="bg-app-surface rounded-3xl p-4 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-tint text-accent flex items-center justify-center shrink-0">
              <ShoppingBag className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-lg font-bold text-t-primary">
                  Expenses
                </h2>
                <span className="text-xs px-2.5 py-0.5 rounded-full bg-pop-soft text-pop-dark font-semibold whitespace-nowrap">
                  {expenseData.length} records
                </span>
              </div>
              <p className="text-xs text-t-muted">
                Live synced with "Expense" tab in Google Sheets
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap">
            <button
              onClick={handleExport}
              title="Download Expenses as CSV"
              className="px-4 py-2.5 rounded-full text-xs font-semibold bg-field text-t-primary flex items-center gap-1.5 active:scale-95 transition-all"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export CSV</span>
            </button>

            {onOpenExpenseReport && (
              <button
                type="button"
                onClick={onOpenExpenseReport}
                className="px-4 py-2.5 rounded-full text-xs font-semibold bg-tint text-accent flex items-center gap-1.5 active:scale-95 transition-all cursor-pointer"
              >
                <BarChart3 className="w-3.5 h-3.5" />
                <span>Report</span>
              </button>
            )}

            <button
              onClick={onAddExpense}
              className="w-full sm:w-auto px-5 py-2.5 rounded-full text-sm font-semibold bg-accent text-accent-text active:scale-95 transition-all flex items-center justify-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              <span>+ Add Material Expense</span>
            </button>
          </div>
        </div>

        {/* Search and Sort */}
        <div className="flex flex-col sm:flex-row items-center gap-3 pt-1">
          <div className="relative w-full sm:flex-1">
            <Search className="w-4 h-4 text-t-muted absolute left-4 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search by product name, date..."
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              className="w-full pl-11 pr-4 py-3 rounded-xl bg-field text-sm focus:outline-none"
            />
          </div>

          <div className="w-full sm:w-auto flex items-center gap-2">
            <span className="text-xs font-semibold text-t-muted whitespace-nowrap">Sort:</span>
            <select
              value={sortBy}
              onChange={e => setSortBy(e.target.value)}
              className="w-full sm:w-auto px-4 py-3 rounded-xl bg-field text-xs font-semibold text-t-primary focus:outline-none"
            >
              <option value="date-desc">Newest Date</option>
              <option value="date-asc">Oldest Date</option>
              <option value="amount-desc">Highest Amount</option>
            </select>
          </div>
        </div>
      </div>

      {/* Grand Total Summary Bar */}
      <div className="p-4 bg-hero text-hero-text rounded-3xl flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-white/10 text-pop flex items-center justify-center shrink-0">
            <IndianRupee className="w-5 h-5" />
          </div>
          <div>
            <span className="text-sm font-bold block">
              Total Material Expenses
            </span>
            <span className="text-xs text-white/70">
              Showing {filteredItems.length} items
            </span>
          </div>
        </div>
        <div className="text-xl sm:text-2xl font-bold text-white shrink-0">
          ₹{filteredTotal.toLocaleString('en-IN')}
        </div>
      </div>

      {/* Desktop Table View */}
      <div className="hidden md:block bg-app-surface rounded-3xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-tint text-xs font-semibold text-t-secondary">
              <tr>
                <th className="py-3.5 px-4">Date</th>
                <th className="py-3.5 px-4">Product Name</th>
                <th className="py-3.5 px-4">Category</th>
                <th className="py-3.5 px-4 text-right">Quantity</th>
                <th className="py-3.5 px-4 text-right">Price (₹)</th>
                <th className="py-3.5 px-4 text-right">Total Amount (₹)</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredItems.length === 0 ? (
                <tr>
                  <td colSpan="7" className="py-12 text-center text-t-muted">
                    <div className="w-14 h-14 rounded-2xl bg-tint text-accent flex items-center justify-center mx-auto mb-3">
                      <ShoppingBag className="w-6 h-6" />
                    </div>
                    <p className="font-bold text-t-primary">No material expense records found</p>
                    <p className="text-xs mt-1">Click "+ Add Material Expense" above to record an expense</p>
                  </td>
                </tr>
              ) : (
                filteredItems.map((item, idx) => (
                  <tr key={item.id} className={`transition-colors ${idx % 2 ? 'bg-app-bg' : ''}`}>
                    <td className="py-3.5 px-4 text-xs text-t-secondary whitespace-nowrap">
                      {item.date || '-'}
                    </td>
                    <td className="py-3.5 px-4 font-bold text-t-primary">
                      {item.productName || <span className="text-t-muted italic font-normal">No name</span>}
                    </td>
                    <td className="py-3.5 px-4">
                      {item.category ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-pop-soft text-pop-dark">
                          <Tag className="w-3 h-3" />
                          {item.category}
                        </span>
                      ) : (
                        <span className="text-t-muted text-xs italic">—</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-right text-t-secondary">
                      {item.quantity !== '' && item.quantity !== null && item.quantity !== undefined ? item.quantity : '-'}
                    </td>
                    <td className="py-3.5 px-4 text-right text-t-secondary">
                      {item.price !== '' && item.price !== null && item.price !== undefined ? `₹${Number(item.price).toLocaleString('en-IN')}` : '-'}
                    </td>
                    <td className="py-3.5 px-4 text-right font-bold text-rose-600">
                      ₹{(Number(item.total) || Number(item.price) || 0).toLocaleString('en-IN')}
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => onEditExpense(item)}
                          title="Edit Expense"
                          className="w-9 h-9 rounded-full bg-field text-accent flex items-center justify-center active:scale-95 transition-all"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        {deleteMode && (
                          <button
                            onClick={() => {
                              if (window.confirm(`Are you sure you want to delete "${item.productName || 'Expense'}"?`)) {
                                onDeleteExpense(item.id);
                              }
                            }}
                            title="Delete Expense"
                            className="w-9 h-9 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center active:scale-95 transition-all"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
            {filteredItems.length > 0 && (
              <tfoot className="bg-tint font-bold text-t-primary text-xs">
                <tr>
                  <td colSpan="5" className="py-3.5 px-4 text-t-secondary uppercase">
                    Grand Total
                  </td>
                  <td className="py-3.5 px-4 text-right text-rose-600 font-bold text-sm">
                    ₹{filteredTotal.toLocaleString('en-IN')}
                  </td>
                  <td></td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </div>

      {/* Mobile Card View */}
      <div className="md:hidden space-y-3">
        {filteredItems.length === 0 ? (
          <div className="bg-tint rounded-3xl p-8 text-center text-t-muted">
            <div className="w-14 h-14 rounded-2xl bg-app-surface text-accent flex items-center justify-center mx-auto mb-3">
              <ShoppingBag className="w-6 h-6" />
            </div>
            <p className="font-bold text-t-primary">No material expense records found</p>
            <p className="text-xs mt-1">Click "+ Add Material Expense" above to record an expense</p>
          </div>
        ) : (
          filteredItems.map(item => (
            <div key={item.id} className="bg-app-surface rounded-2xl p-4 space-y-3">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-tint text-accent flex items-center justify-center shrink-0">
                  <ShoppingBag className="w-5 h-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <h4 className="font-bold text-t-primary text-sm">
                    {item.productName || <span className="text-t-muted italic font-normal">No product name</span>}
                  </h4>
                  <div className="flex items-center gap-2 mt-1 flex-wrap">
                    <div className="text-xs text-t-muted flex items-center gap-1">
                      <Calendar className="w-3 h-3" />
                      <span>{item.date || 'No Date'}</span>
                    </div>
                    {item.category && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-t11 font-semibold bg-pop-soft text-pop-dark">
                        <Tag className="w-2.5 h-2.5" />
                        {item.category}
                      </span>
                    )}
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <span className="text-sm font-bold text-rose-600 block">
                    ₹{(Number(item.total) || Number(item.price) || 0).toLocaleString('en-IN')}
                  </span>
                  {(item.quantity || item.price) && (
                    <span className="text-t11 text-t-muted">
                      {item.quantity ? `${item.quantity} qty ` : ''}
                      {item.price ? `@ ₹${item.price}` : ''}
                    </span>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-end gap-2">
                <button
                  onClick={() => onEditExpense(item)}
                  className="px-4 py-2.5 min-h-[40px] rounded-full text-xs font-semibold text-accent bg-field flex items-center gap-1.5 active:scale-95 transition-all"
                >
                  <Edit2 className="w-3.5 h-3.5" />
                  <span>Edit</span>
                </button>
                {deleteMode && (
                  <button
                    onClick={() => {
                      if (window.confirm(`Delete "${item.productName || 'Expense'}"?`)) {
                        onDeleteExpense(item.id);
                      }
                    }}
                    className="px-4 py-2.5 min-h-[40px] rounded-full text-xs font-semibold text-rose-600 bg-rose-50 flex items-center gap-1.5 active:scale-95 transition-all"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete</span>
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
