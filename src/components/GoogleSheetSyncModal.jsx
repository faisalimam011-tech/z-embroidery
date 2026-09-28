import React, { useState } from 'react';
import { 
  X, ExternalLink, CloudUpload, CloudDownload, 
  Copy, Check, FileSpreadsheet, AlertCircle, ShieldCheck, Download
} from 'lucide-react';
import { exportToCSV, syncWithGoogleSheets, fetchFromGoogleSheets } from '../utils/googleSheetHelper';
import { APPS_SCRIPT_CODE } from '../google-apps-script/codeString';

export default function GoogleSheetSyncModal({
  isOpen,
  onClose,
  config,
  onSaveConfig,
  workData,
  labourData,
  expenseData = [],
  paymentData = [],
  clientList = [],
  onUpdateAllData,
  onOpenBackupModal
}) {
  const [scriptUrl, setScriptUrl] = useState(config.scriptUrl || '');
  const [copied, setCopied] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncStatus, setSyncStatus] = useState(null);

  const googleSheetUrl = config.sheetUrl || "https://docs.google.com/spreadsheets/d/1cSYbJvgttdnWssJggsQYVAr6BLBQUMaa-NXRXW2aaS8/edit?usp=sharing";

  const handleSave = () => {
    onSaveConfig({
      ...config,
      scriptUrl: scriptUrl.trim()
    });
    setSyncStatus({ type: 'success', message: 'Settings saved successfully!' });
  };

  const handlePushToGoogleSheet = async () => {
    if (!scriptUrl) {
      alert("Please paste your Google Apps Script Web App URL first.");
      return;
    }
    setIsSyncing(true);
    setSyncStatus(null);
    try {
      await syncWithGoogleSheets(scriptUrl, workData, labourData, expenseData, paymentData, 'Manual Push from Modal', clientList);
      setSyncStatus({ 
        type: 'success', 
        message: 'Data & Client tabs synced cleanly to Google Sheets!' 
      });
    } catch (e) {
      setSyncStatus({ 
        type: 'error', 
        message: 'Sync error: ' + (e.message || e.toString()) 
      });
    } finally {
      setIsSyncing(false);
    }
  };

  const handleFetchFromGoogleSheet = async () => {
    if (!scriptUrl) {
      alert("Please paste your Google Apps Script Web App URL first.");
      return;
    }
    setIsSyncing(true);
    setSyncStatus(null);
    try {
      const data = await fetchFromGoogleSheets(scriptUrl);
      if (data && data.success) {
        onUpdateAllData(data.workData || [], data.labourData || [], data.expenseData || [], data.paymentData || []);
        setSyncStatus({ 
          type: 'success', 
          message: `Data loaded from Google Sheets! (${data.workData?.length || 0} work, ${data.labourData?.length || 0} labour records)` 
        });
      } else {
        throw new Error("Invalid response format from Google Sheet script");
      }
    } catch (e) {
      setSyncStatus({ 
        type: 'error', 
        message: 'Fetch error: ' + (e.message || e.toString()) 
      });
    } finally {
      setIsSyncing(false);
    }
  };

  const handleExportAll = () => {
    exportToCSV('Work_Orders_Google_Sheet', workData, [
      'id', 'clientName', 'date', 'addaNumber', 'pieces', 'price', 
      'totalPrice', 'status', 'settled', 'designNumber', 'compDesignNumber', 'notes'
    ]);
    exportToCSV('Dilshad_Data', labourData.filter(i => i.labourName === 'Dilshad'), [
      'id', 'labourName', 'date', 'kharcha', 'details'
    ]);
    exportToCSV('Sahil_Data', labourData.filter(i => i.labourName === 'Sahil'), [
      'id', 'labourName', 'date', 'kharcha', 'details'
    ]);
    if (expenseData && expenseData.length) {
      exportToCSV('Material_Expenses', expenseData, [
        'id', 'date', 'productName', 'quantity', 'price', 'total'
      ]);
    }
    if (paymentData && paymentData.length) {
      exportToCSV('Client_Payments', paymentData, [
        'id', 'clientName', 'date', 'amount', 'paymentMode', 'notes'
      ]);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-sm overflow-y-auto">
      <div 
        className="bg-white rounded-3xl shadow-2xl border border-slate-100 w-full max-w-xl overflow-hidden animate-in fade-in zoom-in-95 duration-200"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 bg-gradient-to-r from-emerald-600 to-teal-700 text-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-white/20 rounded-xl backdrop-blur-sm">
              <FileSpreadsheet className="w-5 h-5 text-white" />
            </div>
            <div>
              <h3 className="font-bold text-lg">Google Sheets Sync & Export</h3>
              <p className="text-xs text-emerald-100">
                Work, Clients, Dilshad, Sahil, Expense & Payments synchronization
              </p>
            </div>
          </div>
          <button 
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-white/20 text-white/90 hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-5 max-h-[80vh] overflow-y-auto text-sm">
          {/* Linked Google Sheet Banner */}
          <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div>
              <span className="text-xs font-bold uppercase text-emerald-800 tracking-wider block">
                Target Google Spreadsheet
              </span>
              <p className="text-xs text-emerald-900 font-medium truncate max-w-xs sm:max-w-sm mt-0.5">
                {googleSheetUrl}
              </p>
            </div>
            <a 
              href={googleSheetUrl} 
              target="_blank" 
              rel="noreferrer"
              className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-sm transition-all whitespace-nowrap"
            >
              <span>Open Sheet</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>

          {/* Backup Snapshot Reminder */}
          <div className="p-3.5 bg-indigo-50 border border-indigo-200 rounded-2xl flex items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2">
              <span className="text-base">🛡️</span>
              <span className="text-indigo-950 font-medium">
                Previous data is always preserved in automated backup snapshots.
              </span>
            </div>
            <button
              onClick={() => {
                onClose();
                if (onOpenBackupModal) onOpenBackupModal();
              }}
              className="px-2.5 py-1 bg-white hover:bg-indigo-100 text-indigo-700 font-bold rounded-lg border border-indigo-200 whitespace-nowrap transition-colors"
            >
              View History
            </button>
          </div>

          {/* Web App URL Configuration */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                Google Apps Script Web App URL
              </label>
              <span className="text-[11px] text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full font-bold flex items-center gap-1">
                <ShieldCheck className="w-3 h-3" /> 100% Free & Direct
              </span>
            </div>

            <div className="flex gap-2">
              <input
                type="url"
                placeholder="https://script.google.com/macros/s/.../exec"
                value={scriptUrl}
                onChange={e => setScriptUrl(e.target.value)}
                className="flex-1 px-4 py-2.5 rounded-xl border border-slate-300 text-xs focus:outline-none focus:border-emerald-500 font-mono"
              />
              <button
                onClick={handleSave}
                className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs"
              >
                Save
              </button>
            </div>

            {syncStatus && (
              <div className={`p-3 rounded-xl text-xs font-semibold flex items-center gap-2 ${
                syncStatus.type === 'success' 
                  ? 'bg-emerald-100 text-emerald-900 border border-emerald-300' 
                  : 'bg-rose-100 text-rose-900 border border-rose-300'
              }`}>
                {syncStatus.type === 'success' ? <Check className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
                <span>{syncStatus.message}</span>
              </div>
            )}

            {/* Cloud Push & Fetch Action Buttons */}
            <div className="grid grid-cols-2 gap-3 pt-1">
              <button
                disabled={isSyncing}
                onClick={handlePushToGoogleSheet}
                className="py-2.5 px-4 rounded-xl font-bold text-xs bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white flex items-center justify-center gap-2 shadow-md shadow-emerald-200 transition-all disabled:opacity-50"
              >
                <CloudUpload className="w-4 h-4" />
                <span>{isSyncing ? 'Syncing...' : 'Push to Google Sheet'}</span>
              </button>

              <button
                disabled={isSyncing}
                onClick={handleFetchFromGoogleSheet}
                className="py-2.5 px-4 rounded-xl font-bold text-xs bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-300 flex items-center justify-center gap-2 transition-all disabled:opacity-50"
              >
                <CloudDownload className="w-4 h-4" />
                <span>Fetch from Google Sheet</span>
              </button>
            </div>
          </div>

          {/* Headers Information for the Tabs */}
          <div className="bg-indigo-50/70 border border-indigo-200 rounded-2xl p-4 text-xs space-y-2.5">
            <h5 className="font-bold text-indigo-950 flex items-center gap-1.5">
              <span>📋 Google Sheet Tabs & Headers Structure</span>
            </h5>
            <div className="space-y-2 text-[11px]">
              <div className="p-2 bg-white rounded-xl border border-indigo-100">
                <span className="font-bold text-indigo-700 block mb-0.5">1. Tab: "Work" & Client Tabs (Munna, Guddu, Shanu, Shera)</span>
                <span className="text-slate-600 font-mono">Work ID, Client Name, Date, Adda Number, Number of Pieces, Cost, Total Price, Status, Settlement, Design Number, Comp. Design Number, Notes</span>
              </div>
              <div className="p-2 bg-white rounded-xl border border-amber-100">
                <span className="font-bold text-amber-700 block mb-0.5">2. Tab: "Dilshad" & "Sahil"</span>
                <span className="text-slate-600 font-mono">Entry ID, Labour Name, Date, Kharcha (₹), Kharcha Details, Cumulative Total (₹)</span>
              </div>
              <div className="p-2 bg-white rounded-xl border border-rose-100">
                <span className="font-bold text-rose-700 block mb-0.5">3. Tab: "Expense" (Material Expenses)</span>
                <span className="text-slate-600 font-mono">Expense ID, Date, Product Name, Quantity, Price (₹), Total (₹)</span>
              </div>
              <div className="p-2 bg-white rounded-xl border border-emerald-200">
                <span className="font-bold text-emerald-800 block mb-0.5">4. Tab: "Payments" (Client Payment Received)</span>
                <span className="text-slate-600 font-mono">Payment ID, Client Name, Date, Amount (₹), Payment Mode, Notes / Ref</span>
              </div>
              <div className="p-2 bg-white rounded-xl border border-slate-200">
                <span className="font-bold text-slate-800 block mb-0.5">5. Tab: "Backup_Log" (Audit History)</span>
                <span className="text-slate-600 font-mono">Backup Timestamp, Trigger Action, Work Count, Labour Count, Expense Count, Payment Count, JSON Snapshots</span>
              </div>
            </div>
          </div>

          {/* Step-by-step Setup Guide */}
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 text-xs space-y-2.5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <h5 className="font-bold text-slate-800">
                How to Update Google Sheet Script:
              </h5>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    navigator.clipboard.writeText(APPS_SCRIPT_CODE);
                    setCopied(true);
                    setTimeout(() => setCopied(false), 3000);
                  }}
                  className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 active:scale-95 text-white font-bold text-xs flex items-center gap-1.5 shadow-sm transition-all"
                >
                  {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copied ? 'Code Copied!' : 'Copy Script Code'}</span>
                </button>

                <button
                  onClick={() => {
                    const blob = new Blob([APPS_SCRIPT_CODE], { type: 'text/javascript;charset=utf-8;' });
                    const url = URL.createObjectURL(blob);
                    const link = document.createElement('a');
                    link.href = url;
                    link.download = 'GoogleSheet_EmbroideryScript.gs';
                    link.click();
                  }}
                  className="px-3 py-1.5 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold text-xs flex items-center gap-1.5 transition-all"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download File</span>
                </button>
              </div>
            </div>
            <ol className="list-decimal pl-4 space-y-1.5 text-slate-600 text-[11px]">
              <li>Open <strong>Extensions &gt; Apps Script</strong> in your Google Spreadsheet.</li>
              <li>Replace existing code with this updated script and click Save (💾).</li>
              <li>Select <strong>createAllSheetHeaders</strong> from the dropdown and click <strong>Run (▶)</strong> to create all client tabs and headers cleanly.</li>
              <li>Click <strong>Deploy &gt; Manage deployments &gt; Edit (pencil icon) &gt; Version: "New version" &gt; Deploy</strong>.</li>
            </ol>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 bg-slate-50 border-t border-slate-100 flex justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-200 transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
