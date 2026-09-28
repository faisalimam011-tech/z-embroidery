import React, { useState, useEffect } from 'react';
import { 
  X, Database, Check, Copy, ExternalLink, ShieldCheck, 
  UploadCloud, AlertCircle, RefreshCw, Sparkles, Terminal
} from 'lucide-react';
import { 
  getSupabaseConfig, 
  saveSupabaseConfig, 
  isSupabaseConfigured 
} from '../utils/supabaseClient';
import { 
  testSupabaseConnection, 
  migrateAllDataToSupabase, 
  SUPABASE_SQL_SCHEMA 
} from '../utils/supabaseHelper';

export default function SupabaseModal({ 
  isOpen, 
  onClose,
  workData = [],
  labourData = [],
  expenseData = [],
  paymentData = [],
  clientList = [],
  onDataMigrated
}) {
  const [url, setUrl] = useState('');
  const [anonKey, setAnonKey] = useState('');
  const [isConnected, setIsConnected] = useState(false);
  const [isTesting, setIsTesting] = useState(false);
  const [testResult, setTestResult] = useState(null); // { success: bool, message: string }
  const [isMigrating, setIsMigrating] = useState(false);
  const [migrationResult, setMigrationResult] = useState(null);
  const [copiedSql, setCopiedSql] = useState(false);

  useEffect(() => {
    if (isOpen) {
      const config = getSupabaseConfig();
      setUrl(config.url || '');
      setAnonKey(config.anonKey || '');
      setTestResult(null);
      setMigrationResult(null);

      if (config.url && config.anonKey) {
        setIsTesting(true);
        testSupabaseConnection().then(res => {
          setIsConnected(res.success);
          setTestResult(res);
          setIsTesting(false);
        });
      } else {
        setIsConnected(false);
      }
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSaveAndTest = async () => {
    if (!url.trim() || !anonKey.trim()) {
      alert('Please enter both Supabase Project URL and Anon Key.');
      return;
    }

    // Database is shared by this app build, never selected per device.
    setIsTesting(true);
    setTestResult(null);

    const res = await testSupabaseConnection();
    setIsTesting(false);
    setIsConnected(res.success);
    setTestResult(res);
  };

  const handleCopySql = () => {
    navigator.clipboard.writeText(SUPABASE_SQL_SCHEMA);
    setCopiedSql(true);
    setTimeout(() => setCopiedSql(false), 2500);
  };

  const handleMigrate = async () => {
    if (!isConnected) {
      alert('Please connect to Supabase first before migrating data.');
      return;
    }

    if (!window.confirm(`Insert missing records only (existing cloud rows will not change): ${workData.length} work orders, ${paymentData.length} payments, ${labourData.length} labour entries, and ${expenseData.length} expenses to Supabase?`)) {
      return;
    }

    setIsMigrating(true);
    setMigrationResult(null);

    try {
      const res = await migrateAllDataToSupabase({
        workData,
        labourData,
        expenseData,
        paymentData,
        clientList
      });
      setMigrationResult({ success: true, ...res });
      if (onDataMigrated) {
        onDataMigrated({
          workData,
          labourData,
          expenseData,
          paymentData,
          clientList
        });
      }
    } catch (err) {
      setMigrationResult({ success: false, error: err.message });
    } finally {
      setIsMigrating(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto animate-in fade-in duration-200">
      <div className="bg-white rounded-3xl shadow-2xl border border-slate-100 w-full max-w-2xl max-h-[92vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="bg-gradient-to-r from-slate-950 via-indigo-950 to-slate-900 text-white p-4 sm:p-5 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-emerald-500/20 text-emerald-400 rounded-2xl border border-emerald-500/30">
              <Database className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-black tracking-tight flex items-center gap-2">
                <span>Supabase PostgreSQL Setup</span>
                <span className="text-[10px] bg-emerald-400/20 text-emerald-300 px-2 py-0.5 rounded-full border border-emerald-400/30 font-bold">
                  Permanent Database
                </span>
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Zero script deployments · Real-time instant sync · Bank-grade security
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-5 text-sm">
          {/* Connection Status Banner */}
          <div className={`p-4 rounded-2xl border flex items-center justify-between gap-3 ${
            isConnected 
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900' 
              : 'bg-slate-50 border-slate-200 text-slate-700'
          }`}>
            <div className="flex items-center gap-2.5">
              <div className={`w-3 h-3 rounded-full shrink-0 ${isConnected ? 'bg-emerald-500 animate-pulse' : 'bg-slate-300'}`} />
              <div>
                <div className="font-bold text-xs sm:text-sm">
                  {isConnected ? 'Connected to Supabase PostgreSQL 🚀' : 'Not Connected (Using Local Cache)'}
                </div>
                <div className="text-[11px] opacity-80 mt-0.5">
                  {isConnected 
                    ? 'All work orders, payments, labour, and expenses sync live to the database!' 
                    : 'Enter your Supabase URL & Anon Key below to activate cloud database.'}
                </div>
              </div>
            </div>

            {isTesting && (
              <RefreshCw className="w-4 h-4 animate-spin text-slate-400" />
            )}
          </div>

          {/* Configuration Form */}
          <div className="space-y-3 bg-slate-50/70 p-4 rounded-2xl border border-slate-200/80">
            <h3 className="font-black text-xs uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-indigo-600" />
              <span>Shared Database (same on every device)</span>
            </h3>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Project URL
              </label>
              <input
                type="text"
                placeholder="https://xyzabcdefghijkl.supabase.co"
                value={url}
                readOnly
                onChange={e => setUrl(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-white rounded-xl border border-slate-200 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-indigo-100 focus:border-indigo-500 font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Anon Public Key (API Key)
              </label>
              <textarea
                rows={2}
                placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
                value={anonKey}
                readOnly
                onChange={e => setAnonKey(e.target.value)}
                className="w-full px-3.5 py-2 bg-white rounded-xl border border-slate-200 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-indigo-100 focus:border-indigo-500 resize-none"
              />
            </div>

            <div className="flex items-center justify-between gap-2 pt-1">
              <button
                onClick={handleSaveAndTest}
                disabled={isTesting}
                className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 active:scale-95 text-white text-xs font-bold shadow-xs shadow-indigo-200 transition-all flex items-center gap-2"
              >
                {isTesting ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Testing Connection...</span>
                  </>
                ) : (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    <span>Test Connection</span>
                  </>
                )}
              </button>

              <a
                href="https://supabase.com/dashboard"
                target="_blank"
                rel="noreferrer"
                className="text-xs text-indigo-600 hover:text-indigo-800 font-semibold flex items-center gap-1"
              >
                <span>Open Supabase Dashboard</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>

            {testResult && (
              <div className={`p-2.5 rounded-xl text-xs font-medium flex items-center gap-2 ${
                testResult.success 
                  ? 'bg-emerald-100/70 text-emerald-900 border border-emerald-200' 
                  : 'bg-rose-100/70 text-rose-900 border border-rose-200'
              }`}>
                {testResult.success ? <Check className="w-4 h-4 text-emerald-600 shrink-0" /> : <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />}
                <span>{testResult.message || testResult.error}</span>
              </div>
            )}
          </div>

          {/* Step 1: SQL Schema Copy */}
          <div className="border border-slate-200 rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="w-5 h-5 rounded-full bg-slate-900 text-white text-[11px] font-black flex items-center justify-center">1</span>
                <h4 className="font-bold text-slate-800 text-xs sm:text-sm">
                  Create Tables in Supabase (1-Click SQL)
                </h4>
              </div>
              <button
                onClick={handleCopySql}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                  copiedSql 
                    ? 'bg-emerald-600 text-white' 
                    : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                }`}
              >
                {copiedSql ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedSql ? 'SQL Copied! ✅' : 'Copy SQL Code'}</span>
              </button>
            </div>
            <p className="text-xs text-slate-500 leading-relaxed">
              Supabase dashboard me left menu me <strong>SQL Editor</strong> par click karein &rarr; <strong>New Query</strong> dabayein &rarr; Copy kiya hua SQL paste karke <strong>Run (▶)</strong> par click kar dein. Sabhi tables (`work_orders`, `payments`, `labour_entries`, `expenses`, `clients`) automatically ban jayenge.
            </p>
          </div>

          {/* Step 2: Migrate Current App Data to Cloud */}
          <div className="border border-slate-200 rounded-2xl p-4 space-y-3 bg-gradient-to-br from-indigo-50/40 to-slate-50">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="w-5 h-5 rounded-full bg-indigo-600 text-white text-[11px] font-black flex items-center justify-center">2</span>
                <h4 className="font-bold text-slate-800 text-xs sm:text-sm">
                  Upload / Migrate Existing Data to Supabase
                </h4>
              </div>
              <button
                onClick={handleMigrate}
                disabled={!isConnected || isMigrating}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                  isConnected 
                    ? 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-xs active:scale-95' 
                    : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                }`}
              >
                {isMigrating ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Migrating Data...</span>
                  </>
                ) : (
                  <>
                    <UploadCloud className="w-4 h-4" />
                    <span>Migrate to Cloud 🚀</span>
                  </>
                )}
              </button>
            </div>
            <p className="text-xs text-slate-500 leading-relaxed">
              Aapka existing local data ({workData.length} work orders, {paymentData.length} payments, {labourData.length} labour entries) cloud me upload ho jayega taki koi bhi record miss na ho.
            </p>

            {migrationResult && (
              <div className={`p-3 rounded-xl text-xs font-medium ${
                migrationResult.success 
                  ? 'bg-emerald-100 text-emerald-900 border border-emerald-200' 
                  : 'bg-rose-100 text-rose-900 border border-rose-200'
              }`}>
                {migrationResult.success ? (
                  <div>
                    ✅ <strong>Migration Successful!</strong>
                    <div className="mt-1 text-[11px] space-x-2">
                      <span>Orders: {migrationResult.workCount}</span>
                      <span>•</span>
                      <span>Payments: {migrationResult.paymentCount}</span>
                      <span>•</span>
                      <span>Labour: {migrationResult.labourCount}</span>
                      <span>•</span>
                      <span>Expenses: {migrationResult.expenseCount}</span>
                    </div>
                  </div>
                ) : (
                  <div>❌ Migration Error: {migrationResult.error}</div>
                )}
              </div>
            )}
          </div>

          {/* Quick Step by Step Instructions */}
          <div className="p-3.5 bg-slate-50 rounded-2xl text-xs text-slate-600 space-y-1.5 border border-slate-200/60">
            <div className="font-bold text-slate-800 flex items-center gap-1.5 mb-1">
              <Sparkles className="w-3.5 h-3.5 text-amber-500" />
              <span>Free Setup Guide (2 Minutes):</span>
            </div>
            <div>1. <a href="https://supabase.com" target="_blank" rel="noreferrer" className="text-indigo-600 font-bold underline">supabase.com</a> par jayein aur free account banayein (Sign in with Google).</div>
            <div>2. <strong>"New project"</strong> par click karein, project ka naam (e.g. <code>z-embroidery</code>) aur database password daal kar create karein.</div>
            <div>3. Upar Step 1 ka <strong>"Copy SQL Code"</strong> button dabayein, Supabase me <strong>SQL Editor</strong> me paste karke <strong>Run (▶)</strong> karein.</div>
            <div>4. Supabase me <strong>Project Settings &rarr; API</strong> me jayein, <strong>Project URL</strong> aur <strong>anon public key</strong> copy karke yahan paste karein aur <strong>Save</strong> karein!</div>
          </div>
        </div>

        {/* Footer */}
        <div className="bg-slate-50 p-4 border-t border-slate-100 flex items-center justify-end shrink-0">
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-700 text-xs font-bold transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
