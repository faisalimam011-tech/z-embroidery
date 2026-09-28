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
    <div className="space-y-4">
      {/* Top Banner / Card */}
      <div className="bg-white rounded-3xl p-4 sm:p-6 shadow-sm border border-slate-200/80 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 border border-rose-100 flex items-center justify-center shrink-0">
              <ShoppingBag className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-black text-slate-800">
                  Expenses
                </h2>
                <span className="text-xs px-2.5 py-0.5 rounded-full bg-rose-50 text-rose-700 font-bold border border-rose-100 whitespace-nowrap">
                  {expenseData.length} records
                </span>
              </div>
              <p className="text-xs text-slate-500">
                Live synced with "Expense" tab in Google Sheets
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap">
            <button
              onClick={handleExport}
              title="Download Expenses as CSV"
              className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center gap-1.5 transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export CSV</span>
            </button>

            {onOpenExpenseReport && (
              <button
                type="button"
                onClick={onOpenExpenseReport}
                className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-violet-50 hover:bg-violet-100 text-violet-700 border border-violet-200 flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <BarChart3 className="w-3.5 h-3.5" />
                <span>Report</span>
              </button>
            )}

            <button
              onClick={onAddExpense}
              className="w-full sm:w-auto px-4 py-2 rounded-xl text-xs font-bold bg-rose-600 hover:bg-rose-700 active:scale-95 text-white shadow-md shadow-rose-200 transition-all flex items-center justify-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              <span>+ Add Material Expense</span>
            </button>
          </div>
        </div>

        {/* Search and Sort */}
        <div className="flex flex-col sm:flex-row items-center gap-3 pt-1">
          <div className="relative w-full sm:flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search by product name, date..."
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 text-xs sm:text-sm focus:outline-none focus:border-rose-500 focus:ring-2 focus:ring-rose-100"
            />
          </div>

          <div className="w-full sm:w-auto flex items-center gap-2">
            <span className="text-xs text-slate-400 whitespace-nowrap">Sort:</span>
            <select
              value={sortBy}
              onChange={e => setSortBy(e.target.value)}
              className="w-full sm:w-auto px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 bg-white focus:outline-none focus:border-rose-500"
            >
              <option value="date-desc">Newest Date</option>
              <option value="date-asc">Oldest Date</option>
              <option value="amount-desc">Highest Amount</option>
            </select>
          </div>
        </div>
      </div>

      {/* Grand Total Summary Bar */}
      <div className="px-4 py-3 bg-gradient-to-r from-rose-50 to-pink-50 border border-rose-200 rounded-2xl flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="p-1.5 bg-rose-600 text-white rounded-lg">
            <IndianRupee className="w-4 h-4" />
          </div>
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-rose-950 block">
              Total Material Expenses
            </span>
            <span className="text-[11px] text-rose-800">
              Showing {filteredItems.length} items
            </span>
          </div>
        </div>
        <div className="text-xl sm:text-2xl font-black text-rose-700">
          ₹{filteredTotal.toLocaleString('en-IN')}
        </div>
      </div>

      {/* Desktop Table View */}
      <div className="hidden md:block bg-white rounded-3xl shadow-sm border border-slate-200/80 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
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
            <tbody className="divide-y divide-slate-100">
              {filteredItems.length === 0 ? (
                <tr>
                  <td colSpan="7" className="py-12 text-center text-slate-400">
                    <ShoppingBag className="w-8 h-8 mx-auto mb-2 text-slate-300" />
                    <p className="font-semibold text-slate-600">No material expense records found</p>
                    <p className="text-xs mt-1">Click "+ Add Material Expense" above to record an expense</p>
                  </td>
                </tr>
              ) : (
                filteredItems.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3.5 px-4 text-xs text-slate-600 whitespace-nowrap">
                      {item.date || '-'}
                    </td>
                    <td className="py-3.5 px-4 font-bold text-slate-800">
                      {item.productName || <span className="text-slate-300 italic">No name</span>}
                    </td>
                    <td className="py-3.5 px-4">
                      {item.category ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-rose-50 text-rose-700 border border-rose-100">
                          <Tag className="w-2.5 h-2.5" />
                          {item.category}
                        </span>
                      ) : (
                        <span className="text-slate-300 text-xs italic">—</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-right text-slate-600">
                      {item.quantity !== '' && item.quantity !== null && item.quantity !== undefined ? item.quantity : '-'}
                    </td>
                    <td className="py-3.5 px-4 text-right text-slate-600">
                      {item.price !== '' && item.price !== null && item.price !== undefined ? `₹${Number(item.price).toLocaleString('en-IN')}` : '-'}
                    </td>
                    <td className="py-3.5 px-4 text-right font-black text-rose-600">
                      ₹{(Number(item.total) || Number(item.price) || 0).toLocaleString('en-IN')}
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => onEditExpense(item)}
                          title="Edit Expense"
                          className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 transition-colors"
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
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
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
              <tfoot className="bg-rose-50/50 border-t border-rose-100 font-bold text-slate-800 text-xs">
                <tr>
                  <td colSpan="5" className="py-3.5 px-4 text-rose-900 uppercase">
                    Grand Total
                  </td>
                  <td className="py-3.5 px-4 text-right text-rose-700 font-black text-sm">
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
          <div className="bg-white rounded-2xl p-8 text-center text-slate-400 border border-slate-200">
            <ShoppingBag className="w-8 h-8 mx-auto mb-2 text-slate-300" />
            <p className="font-semibold text-slate-600">No material expense records found</p>
            <p className="text-xs mt-1">Click "+ Add Material Expense" above to record an expense</p>
          </div>
        ) : (
          filteredItems.map(item => (
            <div key={item.id} className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200 space-y-2.5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h4 className="font-bold text-slate-800 text-sm">
                    {item.productName || <span className="text-slate-300 italic">No product name</span>}
                  </h4>
                  <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                    <div className="text-xs text-slate-400 flex items-center gap-1">
                      <Calendar className="w-3 h-3" />
                      <span>{item.date || 'No Date'}</span>
                    </div>
                    {item.category && (
                      <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[10px] font-semibold bg-rose-50 text-rose-700 border border-rose-100">
                        <Tag className="w-2.5 h-2.5" />
                        {item.category}
                      </span>
                    )}
                  </div>
                </div>

                <div className="text-right">
                  <span className="text-xs font-black text-rose-600 block">
                    ₹{(Number(item.total) || Number(item.price) || 0).toLocaleString('en-IN')}
                  </span>
                  {(item.quantity || item.price) && (
                    <span className="text-[10px] text-slate-400">
                      {item.quantity ? `${item.quantity} qty ` : ''}
                      {item.price ? `@ ₹${item.price}` : ''}
                    </span>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  onClick={() => onEditExpense(item)}
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 flex items-center gap-1 transition-colors"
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
                    className="px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-500 bg-slate-100 hover:bg-rose-50 hover:text-rose-600 flex items-center gap-1 transition-colors"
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
