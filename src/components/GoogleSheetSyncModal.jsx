import React, { useState } from 'react';
import { 
  X, ExternalLink, CloudUpload, CloudDownload, 
  Copy, Check, FileSpreadsheet, AlertCircle, ShieldCheck, Download, ClipboardList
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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/40 overflow-y-auto">
      <div
        className="bg-app-surface rounded-3xl shadow-lg w-full max-w-xl overflow-hidden animate-bounce-in"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 pt-5 pb-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-tint text-accent flex items-center justify-center shrink-0">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="font-bold text-base text-t-primary leading-tight">Google Sheets Sync & Export</h3>
              <p className="text-xs text-t-muted">
                Work, Clients, Dilshad, Sahil, Expense & Payments synchronization
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-10 h-10 rounded-full bg-field text-t-secondary flex items-center justify-center shrink-0 active:scale-95 transition-all"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="px-5 pt-2 pb-5 space-y-4 max-h-[78vh] overflow-y-auto text-sm">
          {/* Linked Google Sheet Banner */}
          <div className="bg-hero text-hero-text rounded-3xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div className="min-w-0">
              <span className="text-xs font-semibold text-white/70 block">
                Target Google Spreadsheet
              </span>
              <p className="text-xs text-white font-medium truncate max-w-xs sm:max-w-sm mt-0.5">
                {googleSheetUrl}
              </p>
            </div>
            <a
              href={googleSheetUrl}
              target="_blank"
              rel="noreferrer"
              className="px-5 py-2.5 bg-pop text-white rounded-full text-xs font-semibold flex items-center gap-1.5 active:scale-95 transition-all whitespace-nowrap"
            >
              <span>Open Sheet</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>

          {/* Backup Snapshot Reminder */}
          <div className="p-4 bg-tint rounded-2xl flex items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-app-surface text-accent flex items-center justify-center shrink-0">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <span className="text-t-primary font-medium leading-snug">
                Previous data is always preserved in automated backup snapshots.
              </span>
            </div>
            <button
              onClick={() => {
                onClose();
                if (onOpenBackupModal) onOpenBackupModal();
              }}
              className="px-4 py-2.5 bg-app-surface text-accent font-semibold rounded-full whitespace-nowrap active:scale-95 transition-all"
            >
              View History
            </button>
          </div>

          {/* Web App URL Configuration */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <label className="text-xs font-semibold text-t-muted">
                Google Apps Script Web App URL
              </label>
              <span className="text-t11 text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full font-semibold flex items-center gap-1">
                <ShieldCheck className="w-3 h-3" /> 100% Free & Direct
              </span>
            </div>

            <div className="flex gap-2">
              <input
                type="url"
                placeholder="https://script.google.com/macros/s/.../exec"
                value={scriptUrl}
                onChange={e => setScriptUrl(e.target.value)}
                className="flex-1 min-w-0 px-4 py-3 rounded-xl bg-field text-xs focus:outline-none font-mono"
              />
              <button
                onClick={handleSave}
                className="px-5 py-3 rounded-full bg-accent text-accent-text font-semibold text-xs active:scale-95 transition-all"
              >
                Save
              </button>
            </div>

            {syncStatus && (
              <div className={`p-3.5 rounded-2xl text-xs font-semibold flex items-center gap-2.5 ${
                syncStatus.type === 'success'
                  ? 'bg-emerald-50 text-emerald-700'
                  : 'bg-rose-50 text-rose-700'
              }`}>
                {syncStatus.type === 'success' ? <Check className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}
                <span>{syncStatus.message}</span>
              </div>
            )}

            {/* Cloud Push & Fetch Action Buttons */}
            <div className="grid grid-cols-2 gap-3 pt-1">
              <button
                disabled={isSyncing}
                onClick={handlePushToGoogleSheet}
                className="py-3 px-4 rounded-full font-semibold text-xs bg-accent text-accent-text active:scale-95 flex items-center justify-center gap-2 transition-all disabled:opacity-50"
              >
                <CloudUpload className="w-4 h-4" />
                <span>{isSyncing ? 'Syncing...' : 'Push to Google Sheet'}</span>
              </button>

              <button
                disabled={isSyncing}
                onClick={handleFetchFromGoogleSheet}
                className="py-3 px-4 rounded-full font-semibold text-xs bg-field text-t-primary active:scale-95 flex items-center justify-center gap-2 transition-all disabled:opacity-50"
              >
                <CloudDownload className="w-4 h-4" />
                <span>Fetch from Google Sheet</span>
              </button>
            </div>
          </div>

          {/* Headers Information for the Tabs */}
          <div className="bg-tint rounded-2xl p-4 text-xs space-y-3">
            <h5 className="font-bold text-t-primary text-sm flex items-center gap-2">
              <span className="w-8 h-8 rounded-xl bg-app-surface text-accent flex items-center justify-center shrink-0">
                <ClipboardList className="w-4 h-4" />
              </span>
              <span>Google Sheet Tabs & Headers Structure</span>
            </h5>
            <div className="space-y-2 text-t11">
              <div className="p-3 bg-app-surface rounded-xl">
                <span className="font-bold text-accent block mb-0.5">1. Tab: "Work" & Client Tabs (Munna, Guddu, Shanu, Shera)</span>
                <span className="text-t-secondary font-mono">Work ID, Client Name, Date, Adda Number, Number of Pieces, Cost, Total Price, Status, Settlement, Design Number, Comp. Design Number, Notes</span>
              </div>
              <div className="p-3 bg-app-surface rounded-xl">
                <span className="font-bold text-pop-dark block mb-0.5">2. Tab: "Dilshad" & "Sahil"</span>
                <span className="text-t-secondary font-mono">Entry ID, Labour Name, Date, Kharcha (₹), Kharcha Details, Cumulative Total (₹)</span>
              </div>
              <div className="p-3 bg-app-surface rounded-xl">
                <span className="font-bold text-rose-600 block mb-0.5">3. Tab: "Expense" (Material Expenses)</span>
                <span className="text-t-secondary font-mono">Expense ID, Date, Product Name, Quantity, Price (₹), Total (₹)</span>
              </div>
              <div className="p-3 bg-app-surface rounded-xl">
                <span className="font-bold text-emerald-700 block mb-0.5">4. Tab: "Payments" (Client Payment Received)</span>
                <span className="text-t-secondary font-mono">Payment ID, Client Name, Date, Amount (₹), Payment Mode, Notes / Ref</span>
              </div>
              <div className="p-3 bg-app-surface rounded-xl">
                <span className="font-bold text-t-primary block mb-0.5">5. Tab: "Backup_Log" (Audit History)</span>
                <span className="text-t-secondary font-mono">Backup Timestamp, Trigger Action, Work Count, Labour Count, Expense Count, Payment Count, JSON Snapshots</span>
              </div>
            </div>
          </div>

          {/* Step-by-step Setup Guide */}
          <div className="bg-app-bg rounded-2xl p-4 text-xs space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <h5 className="font-bold text-t-primary text-sm">
                How to Update Google Sheet Script:
              </h5>
              <div className="flex items-center gap-2 flex-wrap">
                <button
                  onClick={() => {
                    navigator.clipboard.writeText(APPS_SCRIPT_CODE);
                    setCopied(true);
                    setTimeout(() => setCopied(false), 3000);
                  }}
                  className="px-4 py-2.5 rounded-full bg-accent text-accent-text font-semibold text-xs flex items-center gap-1.5 active:scale-95 transition-all"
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
                  className="px-4 py-2.5 rounded-full bg-app-surface text-t-primary font-semibold text-xs flex items-center gap-1.5 active:scale-95 transition-all"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download File</span>
                </button>
              </div>
            </div>
            <ol className="list-decimal pl-4 space-y-2 text-t-secondary text-t11 leading-relaxed">
              <li>Open <strong>Extensions &gt; Apps Script</strong> in your Google Spreadsheet.</li>
              <li>Replace existing code with this updated script and click Save (💾).</li>
              <li>Select <strong>createAllSheetHeaders</strong> from the dropdown and click <strong>Run (▶)</strong> to create all client tabs and headers cleanly.</li>
              <li>Click <strong>Deploy &gt; Manage deployments &gt; Edit (pencil icon) &gt; Version: "New version" &gt; Deploy</strong>.</li>
            </ol>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 pb-5 pt-1 flex justify-end">
          <button
            onClick={onClose}
            className="px-6 py-2.5 rounded-full text-sm font-semibold bg-field text-t-primary active:scale-95 transition-all"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
