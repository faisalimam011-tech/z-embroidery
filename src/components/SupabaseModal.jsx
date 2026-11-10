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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/40 overflow-y-auto">
      <div className="bg-app-surface rounded-3xl shadow-lg w-full max-w-2xl max-h-[92vh] flex flex-col overflow-hidden animate-bounce-in">
        {/* Header */}
        <div className="p-5 pb-3 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-start gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-hero text-pop flex items-center justify-center shrink-0">
              <Database className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base font-bold text-t-primary leading-tight flex items-center gap-2 flex-wrap">
                <span>Supabase PostgreSQL Setup</span>
                <span className="text-t11 bg-emerald-50 text-emerald-700 px-2.5 py-0.5 rounded-full font-semibold">
                  Permanent Database
                </span>
              </h2>
              <p className="text-xs text-t-muted mt-0.5">
                Zero script deployments · Real-time instant sync · Bank-grade security
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-10 h-10 rounded-full bg-field text-t-secondary flex items-center justify-center shrink-0 active:scale-95 transition-all"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="px-5 pt-2 pb-5 overflow-y-auto space-y-4 text-sm">
          {/* Connection Status Banner */}
          <div className={`p-4 rounded-2xl flex items-center justify-between gap-3 ${
            isConnected
              ? 'bg-emerald-50 text-emerald-900'
              : 'bg-tint text-t-secondary'
          }`}>
            <div className="flex items-center gap-3">
              <div className={`w-10 h-10 rounded-xl bg-app-surface flex items-center justify-center shrink-0 ${isConnected ? 'text-emerald-600' : 'text-t-muted'}`}>
                <Database className="w-5 h-5" />
              </div>
              <div>
                <div className="font-bold text-sm">
                  {isConnected ? 'Connected to Supabase PostgreSQL 🚀' : 'Not Connected (Using Local Cache)'}
                </div>
                <div className="text-xs opacity-80 mt-0.5">
                  {isConnected
                    ? 'All work orders, payments, labour, and expenses sync live to the database!'
                    : 'Enter your Supabase URL & Anon Key below to activate cloud database.'}
                </div>
              </div>
            </div>

            {isTesting && (
              <RefreshCw className="w-4 h-4 animate-spin text-t-muted shrink-0" />
            )}
          </div>

          {/* Configuration Form */}
          <div className="space-y-3 bg-app-bg p-4 rounded-2xl">
            <h3 className="font-bold text-sm text-t-primary flex items-center gap-2">
              <span className="w-8 h-8 rounded-xl bg-app-surface text-accent flex items-center justify-center shrink-0">
                <ShieldCheck className="w-4 h-4" />
              </span>
              <span>Shared Database (same on every device)</span>
            </h3>

            <div>
              <label className="block text-xs font-semibold text-t-muted mb-1.5">
                Project URL
              </label>
              <input
                type="text"
                placeholder="https://xyzabcdefghijkl.supabase.co"
                value={url}
                readOnly
                onChange={e => setUrl(e.target.value)}
                className="w-full px-4 py-3 rounded-xl text-xs sm:text-sm focus:outline-none font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-t-muted mb-1.5">
                Anon Public Key (API Key)
              </label>
              <textarea
                rows={2}
                placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
                value={anonKey}
                readOnly
                onChange={e => setAnonKey(e.target.value)}
                className="w-full px-4 py-3 rounded-xl text-xs font-mono focus:outline-none resize-none"
              />
            </div>

            <div className="flex items-center justify-between gap-2 pt-1 flex-wrap">
              <button
                onClick={handleSaveAndTest}
                disabled={isTesting}
                className="px-5 py-2.5 rounded-full bg-accent text-accent-text active:scale-95 text-xs font-semibold transition-all flex items-center gap-2"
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
                className="text-xs text-pop-dark font-semibold flex items-center gap-1"
              >
                <span>Open Supabase Dashboard</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>

            {testResult && (
              <div className={`p-3 rounded-2xl text-xs font-semibold flex items-center gap-2.5 ${
                testResult.success
                  ? 'bg-emerald-50 text-emerald-700'
                  : 'bg-rose-50 text-rose-700'
              }`}>
                {testResult.success ? <Check className="w-4 h-4 text-emerald-600 shrink-0" /> : <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />}
                <span>{testResult.message || testResult.error}</span>
              </div>
            )}
          </div>

          {/* Step 1: SQL Schema Copy */}
          <div className="bg-tint rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2.5">
                <span className="w-7 h-7 rounded-full bg-hero text-pop text-xs font-bold flex items-center justify-center shrink-0">1</span>
                <h4 className="font-bold text-t-primary text-sm">
                  Create Tables in Supabase (1-Click SQL)
                </h4>
              </div>
              <button
                onClick={handleCopySql}
                className={`px-4 py-2.5 rounded-full text-xs font-semibold transition-all active:scale-95 flex items-center gap-1.5 ${
                  copiedSql
                    ? 'bg-emerald-600 text-white'
                    : 'bg-app-surface text-t-primary'
                }`}
              >
                {copiedSql ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedSql ? 'SQL Copied! ✅' : 'Copy SQL Code'}</span>
              </button>
            </div>
            <p className="text-xs text-t-secondary leading-relaxed">
              Supabase dashboard me left menu me <strong>SQL Editor</strong> par click karein &rarr; <strong>New Query</strong> dabayein &rarr; Copy kiya hua SQL paste karke <strong>Run (▶)</strong> par click kar dein. Sabhi tables (`work_orders`, `payments`, `labour_entries`, `expenses`, `clients`) automatically ban jayenge.
            </p>
          </div>

          {/* Step 2: Migrate Current App Data to Cloud */}
          <div className="bg-app-bg rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2.5">
                <span className="w-7 h-7 rounded-full bg-pop text-white text-xs font-bold flex items-center justify-center shrink-0">2</span>
                <h4 className="font-bold text-t-primary text-sm">
                  Upload / Migrate Existing Data to Supabase
                </h4>
              </div>
              <button
                onClick={handleMigrate}
                disabled={!isConnected || isMigrating}
                className={`px-5 py-2.5 rounded-full text-xs font-semibold transition-all flex items-center gap-1.5 ${
                  isConnected
                    ? 'bg-accent text-accent-text active:scale-95'
                    : 'bg-field text-t-muted cursor-not-allowed'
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
            <p className="text-xs text-t-secondary leading-relaxed">
              Aapka existing local data ({workData.length} work orders, {paymentData.length} payments, {labourData.length} labour entries) cloud me upload ho jayega taki koi bhi record miss na ho.
            </p>

            {migrationResult && (
              <div className={`p-3.5 rounded-2xl text-xs font-medium ${
                migrationResult.success
                  ? 'bg-emerald-50 text-emerald-800'
                  : 'bg-rose-50 text-rose-700'
              }`}>
                {migrationResult.success ? (
                  <div>
                    ✅ <strong>Migration Successful!</strong>
                    <div className="mt-1 text-t11 space-x-2">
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
          <div className="p-4 bg-tint rounded-2xl text-xs text-t-secondary space-y-2 leading-relaxed">
            <div className="font-bold text-t-primary text-sm flex items-center gap-2 mb-1">
              <span className="w-8 h-8 rounded-xl bg-app-surface text-pop-dark flex items-center justify-center shrink-0">
                <Sparkles className="w-4 h-4" />
              </span>
              <span>Free Setup Guide (2 Minutes):</span>
            </div>
            <div>1. <a href="https://supabase.com" target="_blank" rel="noreferrer" className="text-pop-dark font-bold underline">supabase.com</a> par jayein aur free account banayein (Sign in with Google).</div>
            <div>2. <strong>"New project"</strong> par click karein, project ka naam (e.g. <code>z-embroidery</code>) aur database password daal kar create karein.</div>
            <div>3. Upar Step 1 ka <strong>"Copy SQL Code"</strong> button dabayein, Supabase me <strong>SQL Editor</strong> me paste karke <strong>Run (▶)</strong> karein.</div>
            <div>4. Supabase me <strong>Project Settings &rarr; API</strong> me jayein, <strong>Project URL</strong> aur <strong>anon public key</strong> copy karke yahan paste karein aur <strong>Save</strong> karein!</div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 pb-5 pt-1 flex items-center justify-end shrink-0">
          <button
            onClick={onClose}
            className="px-6 py-2.5 rounded-full bg-field text-t-primary text-sm font-semibold active:scale-95 transition-all"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
