import React, { useState, useEffect, useMemo, useRef } from 'react';
import Navbar from './components/Navbar';
import StatCards from './components/StatCards';
import WorkSection from './components/WorkSection';
import WorkModal from './components/WorkModal';
import PaymentModal from './components/PaymentModal';
import LabourSection from './components/LabourSection';
import LabourTracker from './components/LabourTracker';
import LabourWorkerModal from './components/LabourWorkerModal';
import StitchModal from './components/StitchModal';
import StitchHistoryPage from './components/StitchHistoryPage';
import UpdateProgressModal from './components/UpdateProgressModal';
import GlobalSearch from './components/GlobalSearch';
import { useLabourWorkers } from './utils/useLabourWorkers';
import LabourModal from './components/LabourModal';
import GoogleSheetSyncModal from './components/GoogleSheetSyncModal';
import BackupManagerModal from './components/BackupManagerModal';
import ExpenseSection from './components/ExpenseSection';
import ExpenseModal from './components/ExpenseModal';
import DateFilterModal from './components/DateFilterModal';
import MonthRecordBanner from './components/MonthRecordBanner';
import { getMonthRange, getShiftedMonthRange, getMonthRangeFromParts, identifyMonthFromRange, formatRangeLabel, resolveSubmittedDate } from './utils/dateHelper';
import IPhoneInstallGuideModal from './components/IPhoneInstallGuideModal';
import MobileBottomNav from './components/MobileBottomNav';
import ClientSidebarDrawer from './components/ClientSidebarDrawer';
import ClientModal from './components/ClientModal';
import { version as appVersion } from '../package.json';
import { ProcessingProvider as _PP, useProcessing } from './contexts/ProcessingContext';
import GlobalProcessingOverlay from './components/GlobalProcessingOverlay';
import AbsentModal from './components/AbsentModal';
import DataCleanupModal from './components/DataCleanupModal';
import InProgressBanner from './components/InProgressBanner';
import AddaCuttingBanner from './components/AddaCuttingBanner';
import SupabaseModal from './components/SupabaseModal';
import NotificationPermissionPrompt from './components/NotificationPermissionPrompt';
import ShiftNotificationToast from './components/ShiftNotificationToast';
import { getNotificationPermission, requestNotificationPermission, subscribeToPush, triggerShiftPush, syncShiftConfig } from './utils/pushNotifications';
import { getSupabaseClient } from './utils/supabaseClient';
import { fetchAllFromSupabase, fetchWorkOrderFull, repository, toDbLabourSettlement, fromDbLabourSettlement, fromDbWorkOrder } from './utils/supabaseHelper';
import { unpackNotesWithImage } from './utils/imageHelper';
import SettlementHistoryPage from './components/SettlementHistoryPage';
import ClientLedgerPage from './components/ClientLedgerPage';
import AttendanceCalendarPage from './components/AttendanceCalendarPage';
import DesignLibraryPage from './components/DesignLibraryPage';
import InsightsPage from './components/InsightsPage';
import ExpenseReportPage from './components/ExpenseReportPage';
import WorkCalculationPage from './components/WorkCalculationPage';
import TrashPage from './components/TrashPage';
import StorageOptimizePage from './components/StorageOptimizePage';
import DesignStudioPage from './components/DesignStudioPage';
import AskZPanel from './components/AskZPanel';
import BonusModal from './components/BonusModal';
import IdleTimerPanel from './components/IdleTimerPanel';
import IdleConfirmModal from './components/IdleConfirmModal';
import EditIdleSessionModal from './components/EditIdleSessionModal';
import { createReadGate, validateSettlement, billedAmount, canOrderBeSettled } from './utils/dataIntegrity';
import { getDayStatuses, setDayStatus } from './utils/dayStatus';

import { 
  getStoredWorkData, saveWorkData, 
  getStoredLabourData, saveLabourData,
  getStoredExpenseData, saveExpenseData,
  getStoredPaymentData, savePaymentData,
  getStoredClientList, saveClientList,
  getStoredClientPhotos, saveClientPhotos,
  getStoredClientMeta, saveClientMeta,
  getSheetConfig, saveSheetConfig,
  createBackupSnapshot
} from './utils/storage';
import { Cloud, CloudOff, RefreshCw, CheckCircle, ShieldCheck, ShoppingBag, Calendar, Filter, X, Trash2, CheckSquare, Palette, Check, UserPlus, Scissors, ListChecks, UserX, Settings2, Archive, Database, Eraser, CalendarX, Wallet, ArrowUp, FileSpreadsheet, LayoutTemplate, Gift, Sparkles, ChevronRight, Shirt, Type, Minus, Plus } from 'lucide-react';

import {
  THEMES, THEME_STORAGE_KEY, applyTheme, readStoredTheme,
  FONT_SCALE_KEY, applyFontScale, readStoredFontScale, stepFontScale,
} from './utils/themes';
import { DeleteModeContext } from './contexts/DeleteModeContext';

// Biometric (Face ID / Touch ID) auth via WebAuthn platform authenticator
const BIOMETRIC_CRED_KEY = 'zemb_bio_cred_v1';
async function tryBiometricAuth() {
  try {
    if (!window.PublicKeyCredential) return true; // Not supported → allow through
    const available = await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
    if (!available) return true; // No face/fingerprint sensor → allow through

    const stored = localStorage.getItem(BIOMETRIC_CRED_KEY);
    if (!stored) {
      // First time: register a platform credential (triggers Face ID / Touch ID setup)
      const cred = await navigator.credentials.create({
        publicKey: {
          challenge: crypto.getRandomValues(new Uint8Array(32)),
          rp: { name: 'Z. Embroidery', id: window.location.hostname },
          user: { id: crypto.getRandomValues(new Uint8Array(16)), name: 'admin', displayName: 'Admin' },
          pubKeyCredParams: [{ type: 'public-key', alg: -7 }],
          authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required' },
          timeout: 60000
        }
      });
      localStorage.setItem(BIOMETRIC_CRED_KEY, btoa(String.fromCharCode(...new Uint8Array(cred.rawId))));
      return true;
    } else {
      // Subsequent times: verify with Face ID / Touch ID
      const credIdBytes = Uint8Array.from(atob(stored), c => c.charCodeAt(0));
      await navigator.credentials.get({
        publicKey: {
          challenge: crypto.getRandomValues(new Uint8Array(32)),
          rpId: window.location.hostname,
          allowCredentials: [{ type: 'public-key', id: credIdBytes }],
          userVerification: 'required',
          timeout: 60000
        }
      });
      return true;
    }
  } catch (_) {
    return false; // User cancelled or auth failed
  }
}

// Backup status helpers — defined outside component to avoid recreation on render
function formatBackupTime(isoStr) {
  if (!isoStr) return null;
  try {
    const ISTms = 5.5 * 60 * 60 * 1000;
    const dateIST = new Date(new Date(isoStr).getTime() + ISTms);
    const nowIST  = new Date(Date.now() + ISTms);
    const diff = Math.floor(nowIST.getTime() / 86400000) - Math.floor(dateIST.getTime() / 86400000);
    const h = dateIST.getUTCHours(), m = dateIST.getUTCMinutes();
    const hh = h % 12 || 12;
    const mm = String(m).padStart(2, '0');
    const ampm = h < 12 ? 'AM' : 'PM';
    const t = `${hh}:${mm} ${ampm}`;
    if (diff === 0) return `Today, ${t}`;
    if (diff === 1) return `Yesterday, ${t}`;
    const d = dateIST.getUTCDate();
    const mo = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][dateIST.getUTCMonth()];
    return `${d} ${mo}, ${t}`;
  } catch { return null; }
}

function getNextBackupLabel() {
  // Cron fires at 00:00 UTC = 18:00 UTC → 23:30 IST
  const ISTms = 5.5 * 60 * 60 * 1000;
  const nowIST = new Date(Date.now() + ISTms);
  const h = nowIST.getUTCHours(), mn = nowIST.getUTCMinutes();
  const pastTonight = h > 23 || (h === 23 && mn >= 30);
  return pastTonight ? 'Tomorrow, 11:30 PM' : 'Today, 11:30 PM';
}

export default function App() {
  // State
  const [workData, setWorkData] = useState(() => getStoredWorkData());
  const [labourData, setLabourData] = useState(() => getStoredLabourData());
  const [expenseData, setExpenseData] = useState(() => getStoredExpenseData());
  const [paymentData, setPaymentData] = useState(() => getStoredPaymentData());
  const [clientList, setClientList] = useState(() => getStoredClientList());
  const [clientPhotos, setClientPhotos] = useState(() => getStoredClientPhotos());
  const [clientMeta, setClientMeta] = useState(() => getStoredClientMeta());
  const [sheetConfig, setSheetConfigState] = useState(() => getSheetConfig());
  const [isCloudSyncing, setIsCloudSyncing] = useState(false);
  const [lastSyncTime, setLastSyncTime] = useState(null);

  // Supabase Database State
  const [isSupabaseModalOpen, setIsSupabaseModalOpen] = useState(false);
  const [isSupabaseConnected, setIsSupabaseConnected] = useState(false);

  // Global processing overlay
  const { showProcessing, showSuccess, showError, hide: hideOverlay } = useProcessing();

  // Google Sheets backup sync
  const [isSyncSheetConfirmOpen, setIsSyncSheetConfirmOpen] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [backupStatus, setBackupStatus] = useState(null); // { lastSyncISO, triggeredBy }

  // Client Management & Cleanup Modals
  const [isClientModalOpen, setIsClientModalOpen] = useState(false);
  const [editingClient, setEditingClient] = useState(null);
  const [isCleanupModalOpen, setIsCleanupModalOpen] = useState(false);

  // Navigation & Filtering
  const [activeMainTab, setActiveMainTab] = useState('work'); // 'work' | 'dilshad' | 'sahil' | 'labour-all' | 'expense'
  const [statusFilter, setStatusFilter] = useState('Active');
  const [activeClientTab, setActiveClientTab] = useState('All'); // 'All' | 'Munna Bhai' | 'Guddu Bhai' | 'Shanu Bhai' | 'Shera'
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  // Scroll-to-order: {id, ts} triggers WorkSection to scroll+highlight that order
  const [scrollToOrderId, setScrollToOrderId] = useState(null);
  // Scroll-to-top button visibility
  const [showScrollTop, setShowScrollTop] = useState(false);
  const [isAskZOpen, setIsAskZOpen] = useState(false);

  // Business-level day statuses (Machine Closed) — stored in localStorage, not Supabase
  const [dayStatuses, setDayStatusesState] = useState(() => getDayStatuses());

  // Push notifications
  const [notifPermission, setNotifPermission] = useState(() => getNotificationPermission());
  const [notifPromptDismissed, setNotifPromptDismissed] = useState(
    () => localStorage.getItem('ze_notif_prompt_dismissed') === '1'
  );
  const [showNotifPrompt, setShowNotifPrompt] = useState(false);
  const [notifUnread, setNotifUnread] = useState(0);
  const [shiftToast, setShiftToast] = useState(null);
  const lastShiftRef = useRef(null); // null | 'day' | 'night'

  // Auto-scroll: which section ID to scroll to after next render
  const pendingScrollTab = useRef(null);
  const [scrollVersion, setScrollVersion] = useState(0);

  // IDLE Labour Sessions
  const [idleSessions, setIdleSessions] = useState([]);
  const idleSessionsRef = useRef([]);
  const [idleConfirmData, setIdleConfirmData] = useState(null); // { mode:'start'|'end', workerName, sessionId? }
  const [isIdleConfirmOpen, setIsIdleConfirmOpen] = useState(false);

  // Modals
  const [isWorkModalOpen, setIsWorkModalOpen] = useState(false);
  const [editingWorkItem, setEditingWorkItem] = useState(null);
  const [defaultClientForModal, setDefaultClientForModal] = useState('Munna Bhai');
  const [workModalScrollToDesign, setWorkModalScrollToDesign] = useState(false);

  // Payment Modal
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [editingPaymentItem, setEditingPaymentItem] = useState(null);

  const [isLabourModalOpen, setIsLabourModalOpen] = useState(false);
  const [editingLabourItem, setEditingLabourItem] = useState(null);
  const [defaultLabourForModal, setDefaultLabourForModal] = useState('Dilshad');

  // Absent Modal (triggered from LabourSection or sidebar)
  const [isAbsentModalOpen, setIsAbsentModalOpen] = useState(false);
  const [absentTargetName, setAbsentTargetName] = useState('');
  const [editingAbsentItem, setEditingAbsentItem] = useState(null);

  // Bonus / Incentive Modal
  const [isBonusModalOpen, setIsBonusModalOpen] = useState(false);
  const [editingBonusItem, setEditingBonusItem] = useState(null);

  // Edit Idle Session Modal
  const [editingIdleSession, setEditingIdleSession] = useState(null);
  const [isEditIdleOpen, setIsEditIdleOpen] = useState(false);

  // Labour Workers Management
  const { workers, activeWorkers, addWorker, updateWorker, toggleActive: toggleWorkerActive, removeWorker } = useLabourWorkers();
  const [isLabourWorkerModalOpen, setIsLabourWorkerModalOpen] = useState(false);
  const [editingWorker, setEditingWorker] = useState(null);

  // Stitch Records
  const [stitchData, setStitchData] = useState([]);
  const [isStitchModalOpen, setIsStitchModalOpen] = useState(false);

  // Settlement History
  const [settlementData, setSettlementData] = useState([]);

  // Delete Mode (triple-tap to reveal delete buttons)
  const [deleteMode, setDeleteMode] = useState(false);
  const [checkboxMode, setCheckboxMode] = useState(false);
  // 'pick' | 'hide-delete' | 'hide-checkbox' | null
  const [actionModalReason, setActionModalReason] = useState(null);
  // Refs so the touchend event handler can read current mode without stale closure
  const deleteModeRef = useRef(false);
  const checkboxModeRef = useRef(false);
  const [editingStitchItem, setEditingStitchItem] = useState(null);
  const [defaultStitchWorker, setDefaultStitchWorker] = useState('');
  const [stitchHistoryInitialWorker, setStitchHistoryInitialWorker] = useState('');

  const [isExpenseModalOpen, setIsExpenseModalOpen] = useState(false);
  const [editingExpenseItem, setEditingExpenseItem] = useState(null);

  // Order Progress
  const [isProgressModalOpen, setIsProgressModalOpen] = useState(false);
  const [progressModalItem, setProgressModalItem] = useState(null);

  // Repeat Order
  const [repeatWorkValues, setRepeatWorkValues] = useState(null);

  // Global Search
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [ledgerInitialClient, setLedgerInitialClient] = useState('');

  // Global Date Filter State (Defaults to Current Month: 1st to 30th/31st)
  const [isDateFilterModalOpen, setIsDateFilterModalOpen] = useState(false);
  const [dateRange, setDateRange] = useState(() => {
    const cur = getMonthRange();
    return { startDate: cur.startDate, endDate: cur.endDate };
  });
  const isDateFilterActive = Boolean(dateRange.startDate || dateRange.endDate);

  const isFilterChanging = false; // global overlay handles filter loading state
  const filterPendingRef = useRef(false);

  // Scroll-to-top button — show when scrolled more than 400px
  useEffect(() => {
    const onScroll = () => setShowScrollTop(window.scrollY > 400);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Show notification prompt automatically on first visit (not on dismissal/grant)
  useEffect(() => {
    if (notifPermission === 'default' && !notifPromptDismissed) {
      const t = setTimeout(() => setShowNotifPrompt(true), 2000);
      return () => clearTimeout(t);
    }
  }, []); // eslint-disable-line

  // In-app shift change detection (every 30 seconds while app is open)
  useEffect(() => {
    const getShift = () => {
      const h = new Date().getHours();
      return h >= 9 && h < 21 ? 'day' : 'night';
    };
    lastShiftRef.current = getShift(); // initialize without notification

    const check = () => {
      const current = getShift();
      if (lastShiftRef.current !== null && lastShiftRef.current !== current) {
        lastShiftRef.current = current;
        const isDay = current === 'day';
        const activeWorkersList = activeWorkers.length > 0 ? activeWorkers : [{ name: 'Dilshad', shift: 'night' }, { name: 'Sahil', shift: 'day' }];
        const dayWorkerName   = (activeWorkersList.find(w => w.shift === 'day')   ?? activeWorkersList[1] ?? activeWorkersList[0])?.name || 'Sahil';
        const nightWorkerName = (activeWorkersList.find(w => w.shift === 'night') ?? activeWorkersList[0])?.name || 'Dilshad';

        // Auto-close any IDLE session belonging to the shift that just ended.
        // The ended shift's worker is the OPPOSITE of the new (current) shift.
        const endedWorker = isDay ? nightWorkerName : dayWorkerName;
        // Use the precise boundary time (9 AM or 9 PM today), not Date.now(), so that
        // session duration is correct even if the check fires a few seconds late.
        const boundary = new Date();
        if (isDay) { boundary.setHours(9, 0, 0, 0); } else { boundary.setHours(21, 0, 0, 0); }
        autoCloseIdleForWorker(endedWorker, boundary.toISOString()); // fire-and-forget

        const workerName = isDay ? dayWorkerName : nightWorkerName;
        const shiftLabel = isDay ? 'Morning Shift' : 'Evening Shift';
        const shiftEmoji = isDay ? '🌅' : '🌙';
        const shiftGreeting = isDay ? 'Good morning!' : 'Good evening!';
        setShiftToast({ title: `Shift Change — ${shiftLabel} Started! ${shiftEmoji}`, body: `${workerName} is now on shift. ${shiftGreeting}`, isDay, workerName });
        setNotifUnread(n => n + 1);
        triggerShiftPush({ workerName, isDay });
      }
    };

    const interval = setInterval(check, 30000);
    return () => clearInterval(interval);
  }, [activeWorkers]); // eslint-disable-line

  // Listen for push events relayed from service worker (app open when push arrives)
  useEffect(() => {
    if (!('serviceWorker' in navigator)) return;
    const handler = (e) => {
      if (e.data?.type === 'SHIFT_CHANGE') {
        const { data } = e.data;
        setShiftToast(data);
        setNotifUnread(n => n + 1);
      }
    };
    navigator.serviceWorker.addEventListener('message', handler);
    return () => navigator.serviceWorker.removeEventListener('message', handler);
  }, []);

  // Re-sync shift config when workers change and notifications are granted
  useEffect(() => {
    if (notifPermission !== 'granted' || activeWorkers.length === 0) return;
    const dayWorkerName   = (activeWorkers.find(w => w.shift === 'day')   ?? activeWorkers[1] ?? activeWorkers[0])?.name || 'Sahil';
    const nightWorkerName = (activeWorkers.find(w => w.shift === 'night') ?? activeWorkers[0])?.name || 'Dilshad';
    syncShiftConfig({ dayWorkerName, nightWorkerName });
  }, [activeWorkers, notifPermission]); // eslint-disable-line

  // Navigate from InProgressBanner to the matching order card in WorkSection
  const handleNavigateToOrder = (orderId) => {
    const order = workData.find(w => String(w.id) === String(orderId));
    if (!order) return;

    // Clear date filter if it would exclude the target order
    if (dateRange.startDate || dateRange.endDate) {
      const outOfRange =
        (dateRange.startDate && order.date < dateRange.startDate) ||
        (dateRange.endDate && order.date > dateRange.endDate);
      if (outOfRange) setDateRange({ startDate: '', endDate: '' });
    }

    // Switch to work tab
    if (activeMainTab !== 'work') setActiveMainTab('work');

    // Always set In Progress — live orders are always In Progress
    setStatusFilter('In Progress');

    // If client tab filters out this order, reset to All
    if (activeClientTab !== 'All' && activeClientTab !== order.clientName) {
      setActiveClientTab('All');
    }

    // Tell WorkSection to scroll to this order (ts makes it re-trigger even for same id)
    setScrollToOrderId({ id: orderId, ts: Date.now() });
  };

  const handleBellClick = () => {
    setNotifUnread(0);
    if (notifPermission === 'default') {
      setShowNotifPrompt(prev => !prev);
    }
  };

  const handleEnableNotifications = async () => {
    const permission = await requestNotificationPermission();
    setNotifPermission(permission);
    if (permission === 'granted') {
      try {
        const activeWorkersList = activeWorkers.length > 0 ? activeWorkers : [{ name: 'Dilshad' }, { name: 'Sahil' }];
        const dayWorkerName = (activeWorkersList[1] || activeWorkersList[0])?.name || 'Sahil';
        const nightWorkerName = activeWorkersList[0]?.name || 'Dilshad';
        await subscribeToPush({ dayWorkerName, nightWorkerName });
      } catch (err) {
        console.warn('[push] Subscribe failed:', err);
      }
    }
    setShowNotifPrompt(false);
    setNotifPromptDismissed(true);
    localStorage.setItem('ze_notif_prompt_dismissed', '1');
  };

  const handleDismissNotifPrompt = () => {
    setShowNotifPrompt(false);
    setNotifPromptDismissed(true);
    localStorage.setItem('ze_notif_prompt_dismissed', '1');
  };

  const applyFilter = async (newRange) => {
    if (filterPendingRef.current) return;
    filterPendingRef.current = true;
    const isAllTime = !newRange.startDate && !newRange.endDate;
    const monthInfo = identifyMonthFromRange(newRange.startDate, newRange.endDate);
    const label = isAllTime
      ? 'All Records'
      : monthInfo
        ? `${monthInfo.monthName} ${monthInfo.year}`
        : formatRangeLabel(newRange.startDate, newRange.endDate);
    showProcessing('Loading Records', label);
    await new Promise(r => requestAnimationFrame(r));
    setDateRange(newRange);
    await new Promise(r => requestAnimationFrame(r));
    showSuccess('Records Loaded', label);
    setTimeout(() => { filterPendingRef.current = false; }, 700);
  };

  const handleShiftMonth = (offset) => {
    const target = getShiftedMonthRange(dateRange.startDate, offset);
    applyFilter({ startDate: target.startDate, endDate: target.endDate });
  };

  const handleSetCurrentMonth = () => {
    const cur = getMonthRange();
    applyFilter({ startDate: cur.startDate, endDate: cur.endDate });
  };

  const handleClearDateFilter = () => {
    applyFilter({ startDate: '', endDate: '' });
  };

  const handleSelectPeriod = (monthIndex, year) => {
    const range = getMonthRangeFromParts(monthIndex, year);
    applyFilter({ startDate: range.startDate, endDate: range.endDate });
  };

  const [isSyncModalOpen, setIsSyncModalOpen] = useState(false);
  const [isBackupModalOpen, setIsBackupModalOpen] = useState(false);
  const [isIPhoneGuideOpen, setIsIPhoneGuideOpen] = useState(false);

  // Theme
  const [theme, setTheme] = useState(readStoredTheme);
  const [isThemeOpen, setIsThemeOpen] = useState(false);

  useEffect(() => {
    localStorage.setItem(THEME_STORAGE_KEY, theme);
    applyTheme(theme);
  }, [theme]);

  // Text size for the whole app (A- / A+)
  const [fontScale, setFontScale] = useState(readStoredFontScale);
  useEffect(() => {
    localStorage.setItem(FONT_SCALE_KEY, String(fontScale));
    applyFontScale(fontScale);
  }, [fontScale]);
  const changeFontScale = (direction) => setFontScale(current => stepFontScale(current, direction));

  // Design Layout — independent of theme, controls structure & spacing.
  // 'studio' is the flat default; stored values from retired layouts (e.g. glass) fall back to it.
  const [designLayout, setDesignLayout] = useState(() => {
    const stored = localStorage.getItem('zemb-layout-v2');
    return ['studio', 'classic', 'modern', 'executive', 'compact'].includes(stored) ? stored : 'studio';
  });
  const [previewLayout, setPreviewLayout] = useState(null);
  const activeLayout = previewLayout ?? designLayout;

  useEffect(() => {
    localStorage.setItem('zemb-layout-v2', designLayout);
    document.documentElement.setAttribute('data-layout', activeLayout);
  }, [designLayout, activeLayout]);

  // Filtered Data Sets based on Date Range
  const filteredWorkData = useMemo(() => {
    if (!dateRange.startDate && !dateRange.endDate) return workData;
    return workData.filter(item => {
      if (!item.date) return false;
      if (dateRange.startDate && item.date < dateRange.startDate) return false;
      if (dateRange.endDate && item.date > dateRange.endDate) return false;
      return true;
    });
  }, [workData, dateRange]);

  const filteredLabourData = useMemo(() => {
    if (!dateRange.startDate && !dateRange.endDate) return labourData;
    return labourData.filter(item => {
      if (!item.date) return false;
      if (dateRange.startDate && item.date < dateRange.startDate) return false;
      if (dateRange.endDate && item.date > dateRange.endDate) return false;
      return true;
    });
  }, [labourData, dateRange]);

  const filteredStitchData = useMemo(() => {
    if (!dateRange.startDate && !dateRange.endDate) return stitchData;
    return stitchData.filter(item => {
      if (!item.date) return false;
      if (dateRange.startDate && item.date < dateRange.startDate) return false;
      if (dateRange.endDate && item.date > dateRange.endDate) return false;
      return true;
    });
  }, [stitchData, dateRange]);

  const filteredExpenseData = useMemo(() => {
    if (!dateRange.startDate && !dateRange.endDate) return expenseData;
    return expenseData.filter(item => {
      if (!item.date) return false;
      if (dateRange.startDate && item.date < dateRange.startDate) return false;
      if (dateRange.endDate && item.date > dateRange.endDate) return false;
      return true;
    });
  }, [expenseData, dateRange]);

  const filteredPaymentData = useMemo(() => {
    if (!dateRange.startDate && !dateRange.endDate) return paymentData;
    return paymentData.filter(item => {
      if (!item.date) return false;
      if (dateRange.startDate && item.date < dateRange.startDate) return false;
      if (dateRange.endDate && item.date > dateRange.endDate) return false;
      return true;
    });
  }, [paymentData, dateRange]);

  // Workers currently IDLE (active session for today with no idleEnd)
  const activeIdleWorkerNames = useMemo(() => {
    const today = new Date().toISOString().slice(0, 10);
    return new Set(
      idleSessions
        .filter(sess => sess.businessDate === today && !sess.idleEnd)
        .map(sess => sess.labourName)
    );
  }, [idleSessions]);

  // Toast notifications
  const [toastMessage, setToastMessage] = useState(null);

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 3200);
  };

  const [syncError, setSyncError] = useState('');
  const [hasLoaded, setHasLoaded] = useState(false);
  const [databaseRevision, setDatabaseRevision] = useState(0);
  const busy = useRef(false);
  const loaded = useRef(false);
  const readGate = useRef(createReadGate());
  const refreshRef = useRef(null);

  // Keep refs in sync with state so the touchend handler reads current values
  useEffect(() => { deleteModeRef.current = deleteMode; }, [deleteMode]);
  useEffect(() => { checkboxModeRef.current = checkboxMode; }, [checkboxMode]);

  const fromDbIdleSession = (row) => ({
    id: row.id,
    labourName: row.labour_name,
    businessDate: row.business_date,
    idleStart: row.idle_start,
    idleEnd: row.idle_end || null,
    note: row.note || null,
  });

  // Keep ref in sync so shift-change handler can read current sessions without stale closure
  useEffect(() => { idleSessionsRef.current = idleSessions; }, [idleSessions]);

  // Auto-close active IDLE sessions for a worker at the precise shift boundary.
  // Called when a shift transition is detected while the app is open.
  const autoCloseIdleForWorker = async (workerName, boundaryISO) => {
    const toClose = idleSessionsRef.current.filter(
      s => s.labourName === workerName && !s.idleEnd
    );
    if (toClose.length === 0) return;

    // Optimistically update UI immediately
    setIdleSessions(prev => prev.map(s =>
      (s.labourName === workerName && !s.idleEnd) ? { ...s, idleEnd: boundaryISO } : s
    ));

    // Persist to Supabase (idempotent: only updates rows still open)
    const supabase = getSupabaseClient();
    if (!supabase) return;
    const updatedAt = new Date().toISOString();
    for (const sess of toClose) {
      try {
        await supabase
          .from('worker_idle_sessions')
          .update({ idle_end: boundaryISO, updated_at: updatedAt })
          .eq('id', sess.id)
          .is('idle_end', null);
      } catch (err) {
        console.warn('[IDLE] Auto-close (shift change) failed for', sess.id, err.message);
      }
    }
  };

  // On app open: close any sessions whose shift ended while the app was closed.
  // Fetches ALL open sessions (not just today) and closes those started before the
  // current shift began, using the shift boundary as idle_end.
  const reconcileOrphanedIdleSessions = async () => {
    const supabase = getSupabaseClient();
    if (!supabase) return;
    try {
      const { data: orphans } = await supabase
        .from('worker_idle_sessions')
        .select('*')
        .is('idle_end', null)
        .is('deleted_at', null);

      if (!orphans || orphans.length === 0) return;

      // Calculate when the current shift started
      const now = new Date();
      const hour = now.getHours();
      const isDay = hour >= 9 && hour < 21;
      const shiftStart = new Date(now);
      if (isDay) {
        // Day shift started at 9 AM today
        shiftStart.setHours(9, 0, 0, 0);
      } else if (hour >= 21) {
        // Night shift started at 9 PM today
        shiftStart.setHours(21, 0, 0, 0);
      } else {
        // Early morning (0–8): Night shift started at 9 PM yesterday
        shiftStart.setDate(shiftStart.getDate() - 1);
        shiftStart.setHours(21, 0, 0, 0);
      }
      const shiftStartISO = shiftStart.toISOString();

      // Any session that started before the current shift start belongs to the previous shift
      const stale = orphans.filter(row => row.idle_start < shiftStartISO);
      if (stale.length === 0) return;

      const updatedAt = new Date().toISOString();
      for (const row of stale) {
        try {
          await supabase
            .from('worker_idle_sessions')
            .update({ idle_end: shiftStartISO, updated_at: updatedAt })
            .eq('id', row.id)
            .is('idle_end', null);
        } catch (err) {
          console.warn('[IDLE] Reconcile failed for', row.id, err.message);
        }
      }
    } catch (err) {
      console.warn('[IDLE] Reconcile error:', err.message);
    }
  };

  const fetchIdleSessionsForToday = async () => {
    try {
      const supabase = getSupabaseClient();
      if (!supabase) return;
      const today = new Date().toISOString().slice(0, 10);
      const { data } = await supabase
        .from('worker_idle_sessions')
        .select('*')
        .eq('business_date', today)
        .is('deleted_at', null)
        .order('idle_start', { ascending: true });
      if (data) setIdleSessions(data.map(fromDbIdleSession));
    } catch (_) {}
  };

  const fetchSettlements = async () => {
    try {
      const supabase = getSupabaseClient();
      if (!supabase) return;
      const { data } = await supabase
        .from('labour_settlements')
        .select('*')
        .order('settled_date', { ascending: false });
      if (data) setSettlementData(data.map(fromDbLabourSettlement));
    } catch (_) {}
  };

  const applySnapshot = result => {
    const cloudTotal = (result.workData?.length || 0) + (result.labourData?.length || 0) + (result.paymentData?.length || 0);
    const localTotal = getStoredWorkData().length + getStoredLabourData().length + getStoredPaymentData().length;
    // Never wipe local data with an empty cloud — protects against fresh-DB overwriting device cache
    if (cloudTotal === 0 && localTotal > 0) {
      loaded.current = true;
      setHasLoaded(true);
      setIsSupabaseConnected(true);
      setSyncError('');
      setLastSyncTime(new Date().toLocaleTimeString());
      return;
    }
    // Preserve lazy-loaded notes/images in memory — cloud skips notes column for perf.
    // Without this, every 2-min poll wipes any images the user already loaded.
    setWorkData(prev => {
      const notesCache = {};
      for (const w of prev) {
        if (w.notes || w.imageUrl || w.imageUrls?.length) {
          notesCache[w.id] = { notes: w.notes, imageUrl: w.imageUrl, imageUrls: w.imageUrls, thumbnailIndex: w.thumbnailIndex };
        }
      }
      return result.workData.map(w => notesCache[w.id] ? { ...w, ...notesCache[w.id] } : w);
    });
    setLabourData(result.labourData);
    setExpenseData(result.expenseData);
    setPaymentData(result.paymentData);
    setStitchData(result.stitchData || []);
    setClientList(result.clientList);
    setClientPhotos(result.clientPhotos || {});
    saveWorkData(result.workData); // save without notes (notes fetched lazily)
    saveLabourData(result.labourData);
    saveExpenseData(result.expenseData);
    savePaymentData(result.paymentData);
    saveClientList(result.clientList);
    saveClientPhotos(result.clientPhotos || {});
    loaded.current = true;
    setHasLoaded(true);
    setIsSupabaseConnected(true);
    setSyncError('');
    setLastSyncTime(new Date().toLocaleTimeString());
  };

  const refresh = async ({ silent = false } = {}) => {
    if (busy.current) return false;
    const token = readGate.current.begin();
    if (!silent) setIsCloudSyncing(true);
    try {
      const result = await fetchAllFromSupabase();
      if (!readGate.current.current(token)) return false;
      applySnapshot(result);
      fetchSettlements();
      return true;
    } catch (error) {
      if (readGate.current.current(token)) {
        setSyncError('Cloud read failed. Showing the last saved data. ' + error.message);
        setIsSupabaseConnected(false);
      }
      return false;
    } finally {
      if (!silent && readGate.current.current(token)) setIsCloudSyncing(false);
    }
  };
  refreshRef.current = refresh;

  // After first sync, batch-load notes in background (3 orders at a time) so images appear in
  // the Design Library and work-order thumbnails without the user having to open each order.
  useEffect(() => {
    if (!hasLoaded) return;
    const ids = workData.filter(w => !w.imageUrl && !w.notes).map(w => w.id);
    if (!ids.length) return;
    let cancelled = false;
    const run = async () => {
      const supabase = getSupabaseClient();
      if (!supabase) return;
      for (let i = 0; i < ids.length; i += 3) {
        if (cancelled) break;
        const batchIds = ids.slice(i, i + 3);
        try {
          const { data, error } = await supabase.from('work_orders').select('id,notes').in('id', batchIds);
          if (!error && data?.length && !cancelled) {
            const map = Object.fromEntries(data.map(r => [r.id, r.notes || '']));
            setWorkData(prev => prev.map(w => {
              if (!Object.hasOwn(map, w.id) || w.notes || w.imageUrl) return w;
              const rawNotes = map[w.id];
              if (!rawNotes) return w;
              const { notes, imageUrl, imageUrls, thumbnailIndex } = unpackNotesWithImage(rawNotes, '');
              return { ...w, notes, imageUrl, imageUrls, thumbnailIndex };
            }));
          }
        } catch (_) {}
        if (i + 3 < ids.length) await new Promise(r => setTimeout(r, 300));
      }
    };
    // Small delay so the UI renders before we start the heavy batch fetch
    const timer = setTimeout(run, 1000);
    return () => { cancelled = true; clearTimeout(timer); };
  }, [hasLoaded]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    // Preserve each device's old cache for recovery before the first cloud read.
    createBackupSnapshot(getStoredWorkData(), getStoredLabourData(), 'Device cache before verified cloud load', {}, getStoredExpenseData(), getStoredPaymentData());
    const onConfigChange = () => {
      readGate.current.invalidate();
      loaded.current = false;
      setHasLoaded(false);
      setDatabaseRevision(v => v + 1);
    };
    window.addEventListener('database-config-changed', onConfigChange);
    return () => window.removeEventListener('database-config-changed', onConfigChange);
  }, []);

  useEffect(() => {
    let active = true;
    const pull = () => { if (active && document.visibilityState === 'visible') refreshRef.current({ silent: true }); };
    const supabase = getSupabaseClient();
    const channel = supabase?.channel('ledger-' + crypto.randomUUID())
      .on('postgres_changes', { event: '*', schema: 'public' }, pull)
      .subscribe(status => { if (status === 'SUBSCRIBED') pull(); });
    pull();
    const timer = setInterval(pull, 120000); // Poll every 2 min — realtime WebSocket handles live updates.
    document.addEventListener('visibilitychange', pull);
    window.addEventListener('focus', pull);
    window.addEventListener('online', pull);
    return () => {
      active = false;
      readGate.current.invalidate();
      clearInterval(timer);
      document.removeEventListener('visibilitychange', pull);
      window.removeEventListener('focus', pull);
      window.removeEventListener('online', pull);
      if (channel) supabase.removeChannel(channel);
    };
  }, [databaseRevision]);

  // IDLE sessions: initial fetch + realtime subscription (separate from main channel)
  useEffect(() => {
    // Reconcile any sessions whose shift ended while the app was closed, then fetch fresh state
    reconcileOrphanedIdleSessions().finally(() => fetchIdleSessionsForToday());
    const supabase = getSupabaseClient();
    if (!supabase) return;
    const idleChannel = supabase
      .channel('idle-sessions-' + crypto.randomUUID())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'worker_idle_sessions' }, (payload) => {
        const today = new Date().toISOString().slice(0, 10);
        if (payload.eventType === 'INSERT' && payload.new?.business_date === today) {
          setIdleSessions(prev => {
            const without = prev.filter(s => s.id !== payload.new.id);
            return [...without, fromDbIdleSession(payload.new)];
          });
        } else if (payload.eventType === 'UPDATE' && payload.new?.business_date === today) {
          if (payload.new.deleted_at) {
            setIdleSessions(prev => prev.filter(s => s.id !== payload.new.id));
          } else {
            setIdleSessions(prev => prev.map(s => s.id === payload.new.id ? fromDbIdleSession(payload.new) : s));
          }
        } else if (payload.eventType === 'DELETE') {
          setIdleSessions(prev => prev.filter(s => s.id !== payload.old.id));
        }
      })
      .subscribe();
    return () => { supabase.removeChannel(idleChannel); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Triple-tap anywhere → action picker (biometric required to turn ON, not to hide)
  useEffect(() => {
    const times = [];
    const onTouchEnd = () => {
      const now = Date.now();
      times.push(now);
      if (times.length > 3) times.shift();
      if (times.length === 3 && now - times[0] < 700) {
        times.length = 0;
        if (deleteModeRef.current) {
          setActionModalReason('hide-delete');
        } else if (checkboxModeRef.current) {
          setActionModalReason('hide-checkbox');
        } else {
          tryBiometricAuth().then(ok => { if (ok) setActionModalReason('pick'); });
        }
      }
    };
    document.addEventListener('touchend', onTouchEnd, { passive: true });
    return () => document.removeEventListener('touchend', onTouchEnd);
  }, []);

  // Fetch real backup status from Google Sheet when admin tools opens
  useEffect(() => {
    if (actionModalReason === 'pick') {
      fetch('/api/backup-status')
        .then(r => r.json())
        .then(d => { if (d.lastSyncISO || d.triggeredBy) setBackupStatus(d); })
        .catch(() => {});
    }
  }, [actionModalReason]);

  // Scroll to target section after React renders the new activeMainTab
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => {
    const sectionId = pendingScrollTab.current;
    if (!sectionId) return;
    pendingScrollTab.current = null;
    const el = document.getElementById(sectionId);
    if (!el) return;
    const header = document.querySelector('.sticky.top-0');
    const headerH = header ? header.getBoundingClientRect().height : 64;
    const y = el.getBoundingClientRect().top + window.scrollY - headerH - 16;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: Math.max(0, y), behavior: reduced ? 'auto' : 'smooth' });
  }, [activeMainTab, scrollVersion]); // eslint-disable-line react-hooks/exhaustive-deps

  const navigateTo = (tab, opts = {}) => {
    const isWorkerTab = activeWorkers.some(w => w.name.toLowerCase() === tab);
    pendingScrollTab.current = (tab === 'labour-all' || isWorkerTab) ? 'section-labour' : `section-${tab}`;
    setScrollVersion(v => v + 1);
    setActiveMainTab(tab);
    if (!opts.keepSidebar) setIsSidebarOpen(false);
  };

  const runMutation = async (operation, successMessage, loadingTitle = 'Processing', applyLocally = null) => {
    if (busy.current) return false;
    if (!loaded.current) { showToast('Load cloud data first — tap Sync Now.'); return false; }
    busy.current = true;
    readGate.current.invalidate();
    showProcessing(loadingTitle, 'Please wait...');
    setIsCloudSyncing(true);
    let committed = false;
    try {
      createBackupSnapshot(workData, labourData, 'Before ' + successMessage, {}, expenseData, paymentData);
      const savedItem = await operation(repository());
      if (applyLocally && savedItem) {
        // Fast path: update only the relevant slice of state, no full re-fetch.
        applyLocally(savedItem);
      } else {
        // A failed refresh does not mean a confirmed insert should be retried.
        try { applySnapshot(await fetchAllFromSupabase()); fetchSettlements(); }
        catch (error) {
          setSyncError('Changes saved, but refresh failed. Use Sync Now. ' + error.message);
          setIsSupabaseConnected(false);
        }
      }
      committed = true;
      showSuccess(successMessage.replace(/\.$/, ''));
    } catch (error) {
      // Also reconcile a timeout/partial bulk action without silently retrying writes.
      try { applySnapshot(await fetchAllFromSupabase()); } catch { setIsSupabaseConnected(false); }
      const message = 'Action not completed: ' + error.message + ' Review cloud data before retrying.';
      setSyncError(message);
      showToast(message);
      showError('Action Failed', 'Please try again');
    } finally {
      busy.current = false;
      setIsCloudSyncing(false);
    }
    return committed;
  };
  const handleHardRefresh = async () => {
    showProcessing('Refreshing Data', 'Syncing with cloud...');
    const ok = await refresh();
    if (ok) {
      showSuccess('Data Refreshed', 'All records up to date');
    } else {
      showError('Refresh Failed', 'Check your connection');
    }
  };
  const handleOpenAddWork = clientName => {
    setEditingWorkItem(null);
    setDefaultClientForModal(clientName && clientName !== 'All' ? clientName : activeClientTab !== 'All' ? activeClientTab : clientList[0] || '');
    setIsWorkModalOpen(true);
  };
  const handleOpenEditWork = async item => {
    setEditingWorkItem(item);
    setIsWorkModalOpen(true);
    // Lazy-load full notes + images (skipped in initial sync to avoid 6+ MB payload)
    if (!item.notes && !item.imageUrl) {
      try {
        const full = await fetchWorkOrderFull(item.id);
        if (full) {
          const decoded = fromDbWorkOrder(full);
          setEditingWorkItem(decoded);
          setWorkData(prev => prev.map(w => w.id === item.id ? decoded : w));
        }
      } catch (_) {}
    }
  };
  const handleOpenEditWorkDesign = async item => {
    setEditingWorkItem(item);
    setWorkModalScrollToDesign(true);
    setIsWorkModalOpen(true);
    if (!item.notes && !item.imageUrl) {
      try {
        const full = await fetchWorkOrderFull(item.id);
        if (full) {
          const decoded = fromDbWorkOrder(full);
          setEditingWorkItem(decoded);
          setWorkData(prev => prev.map(w => w.id === item.id ? decoded : w));
        }
      } catch (_) {}
    }
  };
  const handleSaveWork = item => {
    // Use the freshest copy from workData as `previous` — intermediate saves (thumbnail, status)
    // update the DB's updated_at, making editingWorkItem stale and causing false conflict errors.
    const previous = editingWorkItem ? (workData.find(w => w.id === item.id) ?? editingWorkItem) : null;
    const isNew = !previous;
    return runMutation(
      db => db.save('work', item, previous),
      'Work order saved.',
      editingWorkItem ? 'Updating Work' : 'Adding Work',
      (saved) => setWorkData(prev => {
        const next = isNew ? [...prev, saved] : prev.map(w => w.id === saved.id ? saved : w);
        saveWorkData(next);
        return next;
      })
    );
  };
  const handleSetWorkThumbnail = (orderId, thumbIdx, imageUrls) => {
    const currentItem = workData.find(w => w.id === orderId);
    if (!currentItem) return;
    const thumbnailUrl = imageUrls[thumbIdx] || imageUrls[0] || '';
    const updated = { ...currentItem, thumbnailIndex: thumbIdx, imageUrl: thumbnailUrl, imageUrls };
    runMutation(
      db => db.save('work', updated, currentItem),
      'Thumbnail Updated',
      'Updating Thumbnail',
      (saved) => setWorkData(prev => { const next = prev.map(w => w.id === saved.id ? saved : w); saveWorkData(next); return next; })
    );
  };
  const handleDeleteWork = id => runMutation(db => db.remove('work', workData.find(w => w.id === id)), 'Work order deleted.', 'Deleting Work');
  const handleUpdateProgress = async (orderId, completedPieces) => {
    const current = workData.find(w => w.id === orderId);
    if (!current) return false;
    const updated = { ...current, completedPieces };
    return runMutation(
      db => db.save('work', updated, current),
      'Progress Updated',
      'Updating Progress',
      (saved) => setWorkData(prev => { const next = prev.map(w => w.id === saved.id ? saved : w); saveWorkData(next); return next; })
    );
  };
  const handleRepeatWork = (item) => {
    setRepeatWorkValues({
      clientName: item.clientName,
      designNumber: item.designNumber,
      compDesignNumber: item.compDesignNumber,
      price: item.price,
      imageUrls: item.imageUrls,
      imageUrl: item.imageUrl,
      thumbnailIndex: item.thumbnailIndex
    });
    setEditingWorkItem(null);
    setDefaultClientForModal(item.clientName);
    setIsWorkModalOpen(true);
  };
  const handleQuickStatusChange = (id, status) => {
    const item = workData.find(w => w.id === id);
    const submittedDate = resolveSubmittedDate({
      status,
      previousStatus: item.status,
      previousSubmittedDate: item.submittedDate
    });
    return runMutation(
      db => db.save('work', { ...item, status, submittedDate }, item),
      'Work status saved.',
      'Updating Status',
      (saved) => setWorkData(prev => { const next = prev.map(w => w.id === saved.id ? saved : w); saveWorkData(next); return next; })
    );
  };
  const handleSettle = item => {
    if (!canOrderBeSettled(item)) {
      showToast('Price ₹0 par order settle nahi ho sakta. Pehle edit karke price enter karein.');
      return;
    }
    const today = new Date().toISOString().split('T')[0];
    return runMutation(db => db.setSettlement([item], true, today), 'Order marked as Settled.', 'Settling Order');
  };
  const handleUnsettle = item => {
    return runMutation(db => db.setSettlement([item], false, null), 'Order moved to Unsettled.', 'Moving to Unsettled');
  };
  const handleToggleCleared = item =>
    runMutation(
      db => db.save('work', { ...item, isCleared: !item.isCleared }, item),
      item.isCleared ? 'Amount marked as Unpaid.' : 'Amount marked as Paid / Cleared.',
      'Updating'
    );
  const handleOpenAddPayment = clientName => {
    setEditingPaymentItem(null);
    setDefaultClientForModal(clientName && clientName !== 'All' ? clientName : activeClientTab !== 'All' ? activeClientTab : clientList[0] || '');
    setIsPaymentModalOpen(true);
  };
  const handleSavePayment = item => runMutation(db => db.save('payment', item, editingPaymentItem), 'Payment saved.', editingPaymentItem ? 'Updating Payment' : 'Recording Payment');
  const handleDeletePayment = id => runMutation(db => db.remove('payment', paymentData.find(p => p.id === id)), 'Payment deleted.', 'Deleting Payment');
  const handleOpenAddLabour = (name) => { setEditingLabourItem(null); setDefaultLabourForModal(name || activeWorkers[0]?.name || ''); setIsLabourModalOpen(true); };
  const handleOpenEditLabour = item => { setEditingLabourItem(item); setDefaultLabourForModal(item.labourName); setIsLabourModalOpen(true); };
  const handleSaveLabour = item => runMutation(db => db.save('labour', item, editingLabourItem), 'Labour entry saved.', editingLabourItem ? 'Updating Labour' : 'Adding Kharcha');
  const handleDeleteLabour = id => runMutation(db => db.remove('labour', labourData.find(w => w.id === id)), 'Labour entry deleted.', 'Deleting Labour');
  const handleAddAbsent = ({ labourName, date, reason, dayType = 'FULL', id: existingId }) => {
    if (dayType === 'MACHINE_CLOSED') {
      setDayStatus(date, 'MACHINE_CLOSED', reason);
      setDayStatusesState(getDayStatuses());
      showToast(`Machine Closed marked for ${date}.`);
      return Promise.resolve(true);
    }
    const isHoliday = dayType === 'HOLIDAY';
    const previous = existingId ? labourData.find(e => e.id === existingId) || null : null;
    const item = {
      id: existingId || `${labourName.toLowerCase()}-${isHoliday ? 'holiday' : 'absent'}-${crypto.randomUUID()}`,
      labourName,
      date,
      kharcha: 0,
      details: isHoliday
        ? `[HOLIDAY]${reason ? ' ' + reason : ''}`
        : `[ABSENT:${dayType}]${reason ? ' ' + reason : ''}`,
      settled: previous?.settled || false,
      settledDate: previous?.settledDate || null,
    };
    const label = isHoliday ? 'holiday' : dayType === 'HALF' ? 'half day' : 'full day';
    const msg = isHoliday
      ? `${labourName} — Holiday updated for ${date}.`
      : `${labourName} absence updated (${label}) for ${date}.`;
    if (existingId) {
      return runMutation(db => db.save('labour', item, previous), msg, 'Updating Attendance');
    }
    const addLabel = isHoliday ? 'holiday' : dayType === 'HALF' ? 'half day' : 'full day';
    const addMsg = isHoliday
      ? `${labourName} — Holiday marked on ${date}.`
      : `${labourName} marked absent (${addLabel}) on ${date}.`;
    return runMutation(db => db.save('labour', item, null), addMsg, isHoliday ? 'Recording Holiday' : 'Recording Absence');
  };
  const handleOpenAddStitch = (workerName) => {
    setEditingStitchItem(null);
    setDefaultStitchWorker(workerName || activeWorkers[0]?.name || '');
    setIsStitchModalOpen(true);
  };
  const handleSaveStitch = (item, previous) => runMutation(
    db => db.save('stitch', item, previous),
    'Stitch entry saved.',
    previous ? 'Updating Stitch' : 'Adding Stitch'
  );
  const handleDeleteStitch = (id) => runMutation(
    db => db.remove('stitch', stitchData.find(s => s.id === id)),
    'Stitch deleted.',
    'Deleting Stitch'
  );

  const handleSettleLabourDue = (labourName, pendingItems, totals = {}) => {
    if (!pendingItems || !pendingItems.length) return false;
    const today = new Date().toISOString().slice(0, 10);
    const workerObj = activeWorkers.find(w => w.name === labourName);
    const salary = Number(totals.salary ?? workerObj?.salary ?? 0);
    const totalKharcha = Number(totals.kharcha ?? 0);
    const absentDeduction = Math.round(Number(totals.absentDeduction ?? 0));
    const bonusTotal = Math.round(Number(totals.bonusTotal ?? 0));
    const previousCarryForward = Math.round(Number(totals.previousCarryForward ?? 0));
    const netPaid = Math.round(salary + previousCarryForward + bonusTotal - totalKharcha - absentDeduction);
    const paidAmount = totals.paidAmount != null ? Math.round(Number(totals.paidAmount)) : Math.max(0, netPaid);
    const carryForward = Math.max(0, netPaid - paidAmount);
    return runMutation(async db => {
      for (const item of pendingItems) {
        // Absent entries encode their day-type inside `details` ([ABSENT:FULL/HALF]) —
        // re-add that tag since `item.details` here is already the cleaned reason text.
        const details = item.isAbsent
          ? `[ABSENT:${item.isHalfDay ? 'HALF' : 'FULL'}]${item.absenceReason ? ' ' + item.absenceReason : ''}`
          : item.isHoliday
            ? `[HOLIDAY]${item.holidayReason ? ' ' + item.holidayReason : ''}`
            : item.details;
        await db.save('labour', { ...item, details, settled: true, settledDate: today }, item);
      }
      // Save settlement history record (non-critical — if table missing, settle still works)
      try {
        const supabase = getSupabaseClient();
        if (supabase) {
          await supabase.from('labour_settlements').insert(toDbLabourSettlement({
            id: `settle-${labourName.toLowerCase()}-${Date.now()}`,
            labourName,
            settledDate: today,
            salary,
            totalKharcha,
            absentDeduction,
            netPaid,
            paidAmount,
            carryForward,
            fromDate: totals.fromDate || null,
            toDate: totals.toDate || null,
            description: totals.description || null,
            kharchaEntries: pendingItems
              .filter(i => !i.isAbsent && !i.isHoliday && !i.isBonus)
              .map(i => ({ date: i.date, amount: i.kharcha, details: i.details || '' })),
            absentEntries: [
              ...pendingItems
                .filter(i => i.isAbsent)
                .map(i => ({
                  date: i.date,
                  type: i.isHalfDay ? 'HALF' : 'FULL',
                  deduction: Math.round((salary / 30) * (i.isHalfDay ? 0.5 : 1))
                })),
              ...pendingItems
                .filter(i => i.isHoliday)
                .map(i => ({ date: i.date, type: 'HOLIDAY', deduction: 0 }))
            ]
          }));
        }
      } catch (_) {}
    }, `${labourName}'s dues settled.`, 'Settling Dues');
  };
  const handleAddBonus = ({ worker, date, amount, reason, id: existingId }) => {
    if (!worker || !date || !amount || amount <= 0) return Promise.resolve(false);
    const previous = existingId ? labourData.find(e => e.id === existingId) || null : null;
    const entry = {
      id: existingId || `bonus-${Date.now()}`,
      labourName: worker,
      date,
      kharcha: Number(amount),
      details: `[BONUS]${reason ? ' ' + reason : ''}`,
      settled: previous?.settled || false,
      settledDate: previous?.settledDate || null,
    };
    if (existingId) {
      return runMutation(db => db.save('labour', entry, previous), `Bonus updated to ₹${amount} for ${worker}.`, 'Updating Bonus');
    }
    return runMutation(db => db.save('labour', entry, null), `Bonus of ₹${amount} added for ${worker}.`, 'Adding Bonus');
  };

  const handleSaveEditedIdle = async ({ id, idleStart, idleEnd, note }) => {
    const supabase = getSupabaseClient();
    if (!supabase) return;
    const now = new Date().toISOString();
    const { data } = await supabase
      .from('worker_idle_sessions')
      .update({ idle_start: idleStart, idle_end: idleEnd, note: note || null, updated_at: now })
      .eq('id', id)
      .select()
      .single();
    if (data) {
      setIdleSessions(prev => prev.map(s => s.id === id ? fromDbIdleSession(data) : s));
    }
    setIsEditIdleOpen(false);
    setEditingIdleSession(null);
  };

  const handleDeleteIdleSession = async (id) => {
    const supabase = getSupabaseClient();
    if (!supabase) return;
    const now = new Date().toISOString();
    await supabase
      .from('worker_idle_sessions')
      .update({ deleted_at: now, updated_at: now })
      .eq('id', id);
    setIdleSessions(prev => prev.filter(s => s.id !== id));
  };

  // IDLE Labour Tracking handlers
  const handleStartIdle = (workerName) => {
    setIdleConfirmData({ mode: 'start', workerName });
    setIsIdleConfirmOpen(true);
  };

  const handleEndIdle = (sessionId, workerName) => {
    setIdleConfirmData({ mode: 'end', workerName, sessionId });
    setIsIdleConfirmOpen(true);
  };

  const handleConfirmIdle = async () => {
    setIsIdleConfirmOpen(false);
    if (!idleConfirmData) return;
    const { mode, workerName, sessionId } = idleConfirmData;
    const supabase = getSupabaseClient();
    if (!supabase) return;
    try {
      if (mode === 'start') {
        const today = new Date().toISOString().slice(0, 10);
        const id = `idle-${workerName.toLowerCase().replace(/\s+/g, '-')}-${Date.now()}`;
        const now = new Date().toISOString();
        const { data } = await supabase
          .from('worker_idle_sessions')
          .insert({ id, labour_name: workerName, business_date: today, idle_start: now, idle_end: null })
          .select()
          .single();
        if (data) setIdleSessions(prev => [...prev.filter(s => s.id !== data.id), fromDbIdleSession(data)]);
      } else {
        const now = new Date().toISOString();
        const { data } = await supabase
          .from('worker_idle_sessions')
          .update({ idle_end: now, updated_at: now })
          .eq('id', sessionId)
          .select()
          .single();
        if (data) setIdleSessions(prev => prev.map(s => s.id === sessionId ? fromDbIdleSession(data) : s));
      }
    } catch (err) {
      console.error('[IDLE] Failed to update idle session:', err.message);
    }
  };

  const handleBulkSettle = (items) => {
    if (!items || !items.length) return false;
    const today = new Date().toISOString().split('T')[0];
    const clientName = items[0].clientName;
    return runMutation(
      db => db.setSettlement(items, true, today),
      `${items.length} order${items.length > 1 ? 's' : ''} settled for ${clientName}.`,
      'Bulk Settlement'
    );
  };
  const handleOpenAddExpense = () => { setEditingExpenseItem(null); setIsExpenseModalOpen(true); };
  const handleOpenEditExpense = item => { setEditingExpenseItem(item); setIsExpenseModalOpen(true); };
  const handleSaveExpense = item => runMutation(db => db.save('expense', item, editingExpenseItem), 'Expense saved.', editingExpenseItem ? 'Updating Expense' : 'Adding Expense');
  const handleDeleteExpense = id => runMutation(db => db.remove('expense', expenseData.find(w => w.id === id)), 'Expense deleted.', 'Deleting Expense');

  // Trash / Restore handlers
  const handleFetchTrashed = () => repository().fetchTrashed();
  const handleRestoreItem = (kind, id) => runMutation(db => db.restore(kind, id), 'Item restored.', 'Restoring');
  const handlePermanentDelete = (kind, id) => runMutation(db => db.permanentDelete(kind, id), 'Permanently deleted.', 'Deleting Forever');
  const handleAddClient = async (input) => {
    const data = typeof input === 'string' ? { name: input } : (input || {});
    const name = (data.name || '').trim();
    if (!name) return false;
    const ok = await runMutation(async db => {
      await db.addClient(name, data.photo || '');
      setActiveMainTab('work');
      setActiveClientTab(name);
    }, 'Client saved.', 'Adding Client');
    if (ok) {
      setClientMeta(prev => {
        const next = { ...prev, [name]: { phone: (data.phone || '').trim(), notes: (data.notes || '').trim() } };
        saveClientMeta(next);
        return next;
      });
    }
    return ok;
  };
  const handleDeleteClient = name => {
    if (workData.some(w => w.clientName === name) || paymentData.some(p => p.clientName === name)) {
      showToast('This client has work or payments. Remove or reassign those records first.');
      return false;
    }
    if (!window.confirm(`Delete client "${name}"?`)) return false;
    return runMutation(async db => { await db.deleteClient(name); setActiveClientTab('All'); }, 'Client deleted.', 'Deleting Client').then(ok => {
      if (ok) {
        setClientMeta(prev => {
          if (!(name in prev)) return prev;
          const next = { ...prev };
          delete next[name];
          saveClientMeta(next);
          return next;
        });
      }
      return ok;
    });
  };
  const handleUpdateClient = (oldName, data) => {
    const trimmed = (data.name || '').trim();
    if (!trimmed) return false;
    const renaming = trimmed !== oldName;
    if (renaming && clientList.some(c => c.toLowerCase() === trimmed.toLowerCase())) {
      showToast(`Client "${trimmed}" is already registered.`);
      return false;
    }
    const meta = { phone: (data.phone || '').trim(), notes: (data.notes || '').trim() };

    // Photo lives in Supabase now, so even a same-name edit needs a cloud round-trip.
    return runMutation(async db => {
      await db.addClient(trimmed, data.photo || '');
      if (renaming) {
        await db.renameClientInRecords(oldName, trimmed);
        await db.deleteClient(oldName);
        setWorkData(prev => prev.map(w => w.clientName === oldName ? { ...w, clientName: trimmed } : w));
        setPaymentData(prev => prev.map(p => p.clientName === oldName ? { ...p, clientName: trimmed } : p));
        setClientList(prev => {
          const next = prev.map(c => c === oldName ? trimmed : c);
          saveClientList(next);
          return next;
        });
        if (activeClientTab === oldName) setActiveClientTab(trimmed);
      }
      setClientMeta(prev => {
        const next = { ...prev };
        if (renaming) delete next[oldName];
        next[trimmed] = meta;
        saveClientMeta(next);
        return next;
      });
    }, renaming ? `Client "${oldName}" renamed to "${trimmed}".` : 'Client updated.', renaming ? 'Renaming Client' : 'Updating Client');
  };
  const handleDateRangeDelete = ({ startDate, endDate, isAllData }) => runMutation(async db => {
    if (!isAllData && !startDate && !endDate) throw new Error('Select a date range.');
    // Delete only the exact rows the user reviewed. Never sweep in new remote records.
    const groups = { work: workData, labour: labourData, expense: expenseData, payment: paymentData };
    for (const [kind, items] of Object.entries(groups)) {
      for (const item of items) {
        if (isAllData || (item.date && (!startDate || item.date >= startDate) && (!endDate || item.date <= endDate))) await db.remove(kind, item);
      }
    }
  }, 'Selected records deleted. Safety backup saved.', 'Deleting Records');
  const handleRestoreTargeted = (mode, snapshot, targetName) => runMutation(async db => {
    // Recovery adds missing IDs only. Restoring a stale browser snapshot must never
    // overwrite another device's newer edits, settlements, or payments.
    let data = {};
    if (mode === 'single' && snapshot.deletedItem) {
      const kind = snapshot.targetType === 'client' ? 'work' : snapshot.targetType;
      data[kind + 'Data'] = [snapshot.deletedItem];
    } else if (mode === 'client_only') data.workData = (snapshot.workData || []).filter(w => w.clientName === targetName);
    else if (mode === 'labour_only') data.labourData = (snapshot.labourData || []).filter(w => w.labourName === targetName);
    else if (mode === 'expense_only') data.expenseData = snapshot.expenseData || [];
    else data = snapshot;
    await db.importMissing(data);
  }, 'Missing records restored. Existing cloud records left unchanged.', 'Restoring Records');
  const handleSyncToGoogleSheet = async () => {
    if (isSyncing) return;
    setIsSyncing(true);
    setIsSyncSheetConfirmOpen(false);
    setActionModalReason(null);
    showProcessing('Syncing Data to Google Sheet', 'Preparing and syncing your latest business data...');
    try {
      const resp = await fetch('/api/sync-google-sheets', { method: 'POST' });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'Sync failed. Please try again.');
      const { counts, spreadsheetId, syncedAtISO } = data;
      if (syncedAtISO) setBackupStatus({ lastSyncISO: syncedAtISO, triggeredBy: 'Manual' });
      const sheetUrl = `https://docs.google.com/spreadsheets/d/${spreadsheetId}/edit`;
      const lines = [
        counts.clients > 0 ? `${counts.clients} clients` : null,
        counts.workOrdersActive > 0 ? `${counts.workOrdersActive} work orders` : null,
        counts.payments > 0 ? `${counts.payments} client payments` : null,
        counts.stitch > 0 ? `${counts.stitch} stitch records` : null,
        counts.expenses > 0 ? `${counts.expenses} expenses` : null,
      ].filter(Boolean).join('\n');
      showSuccess('Google Sheet Backup Complete', `${lines}\n\nsynced successfully.`, {
        actions: [
          { label: 'Open Google Sheet', onClick: () => { window.open(sheetUrl, '_blank'); hideOverlay(); }, primary: true },
          { label: 'Done', onClick: hideOverlay },
        ],
      });
    } catch (err) {
      const msg = err.message || 'Please try again.';
      console.error('[Sync Now] Backup failed:', msg);
      showError('Backup Failed', msg);
    } finally {
      setIsSyncing(false);
    }
  };

  const handleSaveSheetConfig = config => { setSheetConfigState(config); saveSheetConfig(config); };
  const handleUpdateAllData = () => showToast('Google Sheets cannot overwrite the live database. Use a reviewed backup to recover missing records.');
  const inProgressCount = workData.filter(item => item.status === 'In Progress').length;

  return (
    <DeleteModeContext.Provider value={deleteMode}>
    <div className="min-h-screen bg-app-bg text-t-primary flex flex-col" data-theme={theme}>
      {/* Global Processing Overlay — portals to document.body, above all UI */}
      <GlobalProcessingOverlay />

      {/* Design Layout Preview Banner */}
      {previewLayout && (
        <div className="fixed bottom-24 left-4 right-4 z-[45] animate-slide-up pointer-events-none">
          <div className="pointer-events-auto mx-auto w-full max-w-[420px] bg-hero text-hero-text rounded-3xl shadow-lg flex items-center gap-3 pl-4 pr-3 py-3">
            <div className="flex flex-col min-w-0 flex-1">
              <span className="text-t11 font-semibold text-white/70 leading-none mb-1">Previewing</span>
              <span className="text-sm font-bold leading-tight truncate">
                {({ studio: 'Flat Studio', classic: 'Classic', modern: 'Modern Cards', executive: 'Executive Dashboard', compact: 'Compact Pro' })[previewLayout] || previewLayout}
              </span>
            </div>
            <div className="flex gap-2 ml-auto shrink-0">
              <button
                onClick={() => setPreviewLayout(null)}
                className="min-h-[40px] px-4 rounded-full bg-white/10 text-hero-text text-xs font-semibold active:scale-95 transition-all">
                Cancel
              </button>
              <button
                onClick={() => {
                  const layoutName = ({ studio: 'Flat Studio', classic: 'Classic', modern: 'Modern Cards', executive: 'Executive Dashboard', compact: 'Compact Pro' })[previewLayout] || previewLayout;
                  setDesignLayout(previewLayout);
                  setPreviewLayout(null);
                  showToast(`Design updated: ${layoutName} is now applied to the whole app`);
                }}
                className="min-h-[40px] px-4 rounded-full bg-pop text-white text-xs font-semibold active:scale-95 transition-all">
                Keep Design
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Info Toast */}
      {toastMessage && (
        <div className="fixed top-4 right-4 z-[500] ze-toast-enter">
          <div className="bg-hero text-hero-text text-xs sm:text-sm font-medium pl-3 pr-5 py-3 rounded-3xl shadow-lg flex items-center gap-3 max-w-xs">
            <span className="w-8 h-8 rounded-xl bg-white/10 text-pop flex items-center justify-center shrink-0">
              <Sparkles className="w-4 h-4" />
            </span>
            <span>{toastMessage}</span>
          </div>
        </div>
      )}

      {/* Header / Navbar */}
      <Navbar
        activeMainTab={activeMainTab}
        setActiveMainTab={navigateTo}
        onOpenWorkModal={handleOpenAddWork}
        onOpenClientModal={() => setIsClientModalOpen(true)}
        onOpenLabourModal={() => handleOpenAddLabour('Dilshad')}
        onOpenExpenseModal={handleOpenAddExpense}
        onOpenSupabaseModal={() => setIsSupabaseModalOpen(true)}
        isSupabaseConnected={isSupabaseConnected}
        onOpenBackupModal={() => setIsBackupModalOpen(true)}
        onOpenCleanupModal={() => setIsCleanupModalOpen(true)}
        onOpenDateFilterModal={() => setIsDateFilterModalOpen(true)}
        isDateFilterActive={isDateFilterActive}
        onHardRefresh={handleHardRefresh}
        inProgressCount={inProgressCount}
        onToggleSidebar={() => setIsSidebarOpen(prev => !prev)}
        activeClientTab={activeClientTab}
        notifUnread={notifUnread}
        onBellClick={handleBellClick}
        notifPermission={notifPermission}
        onOpenSearch={() => setIsSearchOpen(true)}
        layout={activeLayout}
        onOpenAskZ={() => setIsAskZOpen(true)}
      />

      {/* Notification permission prompt */}
      {showNotifPrompt && notifPermission === 'default' && (
        <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-1 pb-1">
          <NotificationPermissionPrompt
            onEnable={handleEnableNotifications}
            onDismiss={handleDismissNotifPrompt}
          />
        </div>
      )}

      {/* Client Sidebar Drawer (Opened by clicking Logo) */}
      <ClientSidebarDrawer
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
        activeClientTab={activeClientTab}
        setActiveClientTab={(client) => {
          setActiveClientTab(client);
          navigateTo('work');
        }}
        clientList={clientList}
        onOpenClientModal={() => {
          setIsSidebarOpen(false);
          setEditingClient(null);
          setIsClientModalOpen(true);
        }}
        onDeleteClient={handleDeleteClient}
        onEditClient={(name) => {
          setIsSidebarOpen(false);
          const meta = clientMeta[name] || {};
          setEditingClient({ name, phone: meta.phone || '', notes: meta.notes || '', photo: clientPhotos[name] || '' });
          setIsClientModalOpen(true);
        }}
        workData={workData}
        paymentData={paymentData}
        workers={workers}
        onOpenTrash={() => navigateTo('trash')}
        onOpenStorageOptimize={() => navigateTo('storage-optimize')}
        onAddWorker={() => { setIsSidebarOpen(false); setEditingWorker(null); setIsLabourWorkerModalOpen(true); }}
        onAddStitch={() => { setIsSidebarOpen(false); handleOpenAddStitch(activeWorkers[0]?.name || ''); }}
        onToggleWorker={toggleWorkerActive}
        onEditWorker={(worker) => { setIsSidebarOpen(false); setEditingWorker(worker); setIsLabourWorkerModalOpen(true); }}
        onDeleteWorker={(id) => {
          removeWorker(id);
          showToast('Worker deleted & safety backup stored.');
        }}
        clientPhotos={clientPhotos}
      />

      {/* Main Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-1 sm:pt-2 pb-24 md:pb-10">
        {/* Real-time Cloud Sync Live Connected Banner */}
        <div className="mb-4 p-3 bg-emerald-50 rounded-2xl flex items-center justify-between gap-2 text-xs text-emerald-900">
          <div className="flex items-center gap-3 min-w-0">
            <span className="relative w-10 h-10 rounded-xl bg-app-surface text-emerald-600 flex items-center justify-center shrink-0">
              <Cloud className="w-5 h-5" />
              <span className="absolute top-1.5 right-1.5 w-2.5 h-2.5 rounded-full bg-emerald-500"></span>
            </span>
            <div className="min-w-0">
              <span className="block font-bold text-t-primary text-sm leading-tight">
                Cloud Sync Live Connected
              </span>
              {lastSyncTime && (
                <span className="text-emerald-700 text-t11 hidden sm:block font-medium mt-0.5">
                  (Auto-synced: {lastSyncTime})
                </span>
              )}
            </div>
          </div>

          <button
            onClick={handleHardRefresh}
            disabled={isCloudSyncing}
            className="min-h-[40px] px-4 py-2 bg-app-surface text-emerald-700 text-xs font-semibold rounded-full flex items-center gap-1.5 shrink-0 transition-all active:scale-95 disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isCloudSyncing ? 'animate-spin' : ''}`} />
            <span>{isCloudSyncing ? 'Syncing...' : 'Sync Now'}</span>
          </button>
        </div>

        {/* IDLE Labour Timer Panel — workers currently idle */}
        <IdleTimerPanel
          idleSessions={idleSessions}
          activeWorkers={activeWorkers}
          onEndIdle={handleEndIdle}
        />

        {/* Top In-Progress Live Banner (Maal chal raha hai item status) */}
        <InProgressBanner
          workData={workData}
          labourData={labourData}
          dayStatuses={dayStatuses}
          onNavigateToOrder={handleNavigateToOrder}
          onUpdateProgress={(item) => { setProgressModalItem(item); setIsProgressModalOpen(true); }}
        />

        {/* Labour Shift Tracker — just below Live Orders In Progress */}
        <LabourTracker
          labourData={labourData}
          workers={activeWorkers}
          dayStatuses={dayStatuses}
          idleSessions={idleSessions}
          activeIdleWorkerNames={activeIdleWorkerNames}
          onStartIdle={handleStartIdle}
          onEndIdle={handleEndIdle}
        />

        {/* Adda Cutting live queue — orders currently in Cutting status */}
        <AddaCuttingBanner
          workData={workData}
          onNavigateToOrder={handleNavigateToOrder}
        />

        {/* Month Record Top Heading & Quick Navigation */}
        <MonthRecordBanner
          dateRange={dateRange}
          onShiftMonth={handleShiftMonth}
          onSetCurrentMonth={handleSetCurrentMonth}
          onClearFilter={handleClearDateFilter}
          onSelectPeriod={handleSelectPeriod}
          workCount={filteredWorkData.length}
          labourCount={filteredLabourData.length}
          expenseCount={filteredExpenseData.length}
          isLoading={isFilterChanging}
        />

        {/* Executive Stats Cards */}
        <StatCards
          workData={filteredWorkData}
          labourData={filteredLabourData}
          expenseData={filteredExpenseData}
          paymentData={filteredPaymentData}
          activeClientTab={activeClientTab}
          onStatusFilterClick={(status) => {
            navigateTo('work');
            setStatusFilter(status);
          }}
          onExpenseCardClick={() => navigateTo('expense')}
          onOpenInsights={() => navigateTo('insights')}
          layout={activeLayout}
        />

        {/* Dynamic Section based on selected Tab */}
        {activeMainTab === 'work' && (
          <div id="section-work"><WorkSection
            workData={filteredWorkData}
            paymentData={filteredPaymentData}
            allWorkData={workData}
            allPaymentData={paymentData}
            dateRange={dateRange}
            clientList={clientList}
            onAddWork={handleOpenAddWork}
            onEditWork={handleOpenEditWork}
            onOpenDesignEdit={handleOpenEditWorkDesign}
            onSettle={handleSettle}
            onUnsettle={handleUnsettle}
            onDeleteWork={handleDeleteWork}
            onQuickStatusChange={handleQuickStatusChange}
            statusFilter={statusFilter}
            setStatusFilter={setStatusFilter}
            activeClientTab={activeClientTab}
            setActiveClientTab={setActiveClientTab}
            onOpenPaymentModal={handleOpenAddPayment}
            onDeletePayment={handleDeletePayment}
            onDeleteClient={handleDeleteClient}
            clientPhotos={clientPhotos}
            checkboxMode={checkboxMode}
            onBulkSettle={handleBulkSettle}
            onExitCheckboxMode={() => setCheckboxMode(false)}
            scrollToOrderId={scrollToOrderId}
            onUpdateProgress={(item) => { setProgressModalItem(item); setIsProgressModalOpen(true); }}
            onRepeatWork={handleRepeatWork}
            onOpenKhata={() => { setLedgerInitialClient(activeClientTab !== 'All' ? activeClientTab : clientList[0] || ''); setActiveMainTab('client-ledger'); }}
            onOpenDesignLibrary={() => setActiveMainTab('design-library')}
            onOpenCalculation={() => setActiveMainTab('work-calculation')}
            layout={activeLayout}
            clientMeta={clientMeta}
          /></div>
        )}

        {activeMainTab === 'work-calculation' && (
          <WorkCalculationPage
            workData={workData}
            clientList={clientList}
            onBack={() => setActiveMainTab('work')}
          />
        )}

        {(activeMainTab === 'labour-all' || activeWorkers.some(w => w.name.toLowerCase() === activeMainTab)) && (
          <div id="section-labour"><LabourSection
            labourData={filteredLabourData}
            onAddLabour={handleOpenAddLabour}
            onEditLabour={handleOpenEditLabour}
            onDeleteLabour={handleDeleteLabour}
            onAddAbsent={handleAddAbsent}
            onOpenAbsent={(name) => { setAbsentTargetName(name || activeWorkers[0]?.name || 'Dilshad'); setIsAbsentModalOpen(true); }}
            onViewStitch={(name) => { setStitchHistoryInitialWorker(name || activeWorkers[0]?.name || ''); setActiveMainTab('stitch-history'); }}
            onViewSettlement={() => setActiveMainTab('settlement-history')}
            onViewAttendance={() => setActiveMainTab('attendance')}
            onSettleLabour={handleSettleLabourDue}
            activeLabourTab={
              activeMainTab === 'labour-all'
                ? 'All'
                : activeWorkers.find(w => w.name.toLowerCase() === activeMainTab)?.name || 'All'
            }
            setActiveLabourTab={(tab) => {
              if (tab === 'All') setActiveMainTab('labour-all');
              else setActiveMainTab(tab.toLowerCase());
            }}
            workers={activeWorkers}
            settlementData={settlementData}
            idleSessions={idleSessions}
            activeIdleWorkerNames={activeIdleWorkerNames}
            onEditAbsent={(item) => { setEditingAbsentItem(item); setAbsentTargetName(item.labourName); setIsAbsentModalOpen(true); }}
            onEditBonus={(item) => { setEditingBonusItem(item); setIsBonusModalOpen(true); }}
            onEditIdleSession={(sess) => { setEditingIdleSession(sess); setIsEditIdleOpen(true); }}
            onDeleteIdleSession={handleDeleteIdleSession}
          /></div>
        )}

        {activeMainTab === 'expense' && (
          <div id="section-expense"><ExpenseSection
            expenseData={filteredExpenseData}
            onAddExpense={handleOpenAddExpense}
            onEditExpense={handleOpenEditExpense}
            onDeleteExpense={handleDeleteExpense}
            onOpenExpenseReport={() => setActiveMainTab('expense-report')}
          /></div>
        )}

        {activeMainTab === 'settlement-history' && (
          <div id="section-settlement-history"><SettlementHistoryPage
            settlementData={settlementData}
            workers={workers}
            labourData={filteredLabourData}
            dateRange={dateRange}
            onShiftMonth={handleShiftMonth}
            onSetCurrentMonth={handleSetCurrentMonth}
            onSelectPeriod={handleSelectPeriod}
            onClearFilter={handleClearDateFilter}
            isLoading={isFilterChanging}
            onBack={() => setActiveMainTab('labour-all')}
          /></div>
        )}

        {activeMainTab === 'stitch-history' && (
          <div id="section-stitch-history"><StitchHistoryPage
            stitchData={filteredStitchData}
            workers={activeWorkers}
            dateRange={dateRange}
            onShiftMonth={handleShiftMonth}
            onSetCurrentMonth={handleSetCurrentMonth}
            onSelectPeriod={handleSelectPeriod}
            onClearFilter={handleClearDateFilter}
            isLoading={isFilterChanging}
            onBack={() => setActiveMainTab('labour-all')}
            onEdit={(entry) => { setEditingStitchItem(entry); setDefaultStitchWorker(entry.labourName || ''); setIsStitchModalOpen(true); }}
            onDelete={handleDeleteStitch}
            defaultWorkerName={stitchHistoryInitialWorker}
          /></div>
        )}

        {activeMainTab === 'client-ledger' && (
          <div id="section-client-ledger"><ClientLedgerPage
            workData={filteredWorkData}
            paymentData={filteredPaymentData}
            clientList={clientList}
            clientPhotos={clientPhotos}
            dateRange={dateRange}
            onShiftMonth={handleShiftMonth}
            onSetCurrentMonth={handleSetCurrentMonth}
            onSelectPeriod={handleSelectPeriod}
            onClearFilter={handleClearDateFilter}
            isLoading={isFilterChanging}
            onBack={() => setActiveMainTab('work')}
            defaultClientName={ledgerInitialClient || activeClientTab}
            onToggleCleared={handleToggleCleared}
            allWorkData={workData}
            allPaymentData={paymentData}
          /></div>
        )}

        {activeMainTab === 'attendance' && (
          <div id="section-attendance"><AttendanceCalendarPage
            labourData={labourData}
            workers={activeWorkers}
            onBack={() => setActiveMainTab('labour-all')}
            onDeleteAbsent={handleDeleteLabour}
            onAddAbsent={handleAddAbsent}
          /></div>
        )}

        {activeMainTab === 'design-library' && (
          <div id="section-design-library"><DesignLibraryPage
            workData={workData}
            clientList={clientList}
            onBack={() => setActiveMainTab('work')}
            onNavigateToOrder={handleNavigateToOrder}
            onDataRefresh={async () => {
              try { applySnapshot(await fetchAllFromSupabase()); } catch {}
            }}
          /></div>
        )}

        {activeMainTab === 'insights' && (
          <div id="section-insights"><InsightsPage
            workData={workData}
            paymentData={paymentData}
            labourData={labourData}
            expenseData={expenseData}
            clientList={clientList}
            selectedWorkData={filteredWorkData}
            selectedPaymentData={filteredPaymentData}
            selectedLabourData={filteredLabourData}
            selectedExpenseData={filteredExpenseData}
            dateRange={dateRange}
            onBack={() => setActiveMainTab('work')}
          /></div>
        )}

        {activeMainTab === 'expense-report' && (
          <div id="section-expense-report"><ExpenseReportPage
            expenseData={filteredExpenseData}
            onBack={() => setActiveMainTab('expense')}
          /></div>
        )}

        {activeMainTab === 'trash' && (
          <div id="section-trash"><TrashPage
            onBack={() => setActiveMainTab('work')}
            onFetchTrashed={handleFetchTrashed}
            onRestore={handleRestoreItem}
            onPermanentDelete={handlePermanentDelete}
          /></div>
        )}

        {activeMainTab === 'storage-optimize' && (
          <div id="section-storage-optimize"><StorageOptimizePage
            workData={workData}
            clientPhotos={clientPhotos}
            onBack={() => setActiveMainTab('work')}
            onRefreshData={refresh}
          /></div>
        )}

        {activeMainTab === 'design-studio' && (
          <div id="section-design-studio"><DesignStudioPage
            currentLayout={designLayout}
            previewLayout={previewLayout}
            onApply={(layoutId) => {
              setDesignLayout(layoutId);
              setPreviewLayout(null);
              setActiveMainTab('work');
              const layoutName = ({ studio: 'Flat Studio', classic: 'Classic', modern: 'Modern Cards', executive: 'Executive Dashboard', compact: 'Compact Pro' })[layoutId] || layoutId;
              showToast(`Design updated: ${layoutName} is now applied to the whole app`);
            }}
            onPreview={(layoutId) => setPreviewLayout(layoutId)}
            onBack={() => setActiveMainTab('work')}
            fontScale={fontScale}
            onFontScaleChange={changeFontScale}
            onFontScaleReset={() => setFontScale(1)}
          /></div>
        )}
      </main>

      {/* Modals */}
      <WorkModal
        isOpen={isWorkModalOpen}
        onClose={() => { setIsWorkModalOpen(false); setRepeatWorkValues(null); setWorkModalScrollToDesign(false); }}
        onSave={handleSaveWork}
        onSetThumbnail={handleSetWorkThumbnail}
        editingItem={editingWorkItem}
        repeatValues={repeatWorkValues}
        defaultClient={defaultClientForModal}
        clientList={clientList}
        scrollToDesign={workModalScrollToDesign}
        workData={workData}
      />

      <PaymentModal
        isOpen={isPaymentModalOpen}
        onClose={() => setIsPaymentModalOpen(false)}
        onSave={handleSavePayment}
        editingItem={editingPaymentItem}
        defaultClient={defaultClientForModal}
        clientList={clientList}
      />

      <LabourModal
        isOpen={isLabourModalOpen}
        onClose={() => setIsLabourModalOpen(false)}
        onSave={handleSaveLabour}
        editingItem={editingLabourItem}
        defaultLabour={defaultLabourForModal}
        workers={activeWorkers}
      />

      <ExpenseModal
        isOpen={isExpenseModalOpen}
        onClose={() => setIsExpenseModalOpen(false)}
        onSave={handleSaveExpense}
        editingItem={editingExpenseItem}
      />

      <DateFilterModal
        isOpen={isDateFilterModalOpen}
        onClose={() => setIsDateFilterModalOpen(false)}
        dateRange={dateRange}
        onApplyFilter={(newRange) => {
          setDateRange(newRange);
          if (newRange.startDate || newRange.endDate) {
            showToast(`Filter applied: ${newRange.startDate || 'Start'} to ${newRange.endDate || 'Till Now'}`);
          } else {
            showToast('Date filter cleared (All Time data)');
          }
        }}
        onClearFilter={() => {
          setDateRange({ startDate: '', endDate: '' });
          showToast('Date filter cleared!');
        }}
      />

      <GoogleSheetSyncModal
        isOpen={isSyncModalOpen}
        onClose={() => setIsSyncModalOpen(false)}
        config={sheetConfig}
        onSaveConfig={handleSaveSheetConfig}
        workData={workData}
        labourData={labourData}
        expenseData={expenseData}
        paymentData={paymentData}
        clientList={clientList}
        onUpdateAllData={(newWork, newLabour, newExpense, newPayment) => {
          handleUpdateAllData(newWork, newLabour, newExpense, newPayment);
        }}
        onOpenBackupModal={() => setIsBackupModalOpen(true)}
      />

      <BackupManagerModal
        isOpen={isBackupModalOpen}
        onClose={() => setIsBackupModalOpen(false)}
        workData={workData}
        labourData={labourData}
        expenseData={expenseData}
        paymentData={paymentData}
        onRestoreTargeted={handleRestoreTargeted}
        onShowToast={showToast}
      />

      <IPhoneInstallGuideModal
        isOpen={isIPhoneGuideOpen}
        onClose={() => setIsIPhoneGuideOpen(false)}
      />

      <ClientModal
        isOpen={isClientModalOpen}
        onClose={() => { setIsClientModalOpen(false); setEditingClient(null); }}
        onAdd={handleAddClient}
        onUpdate={handleUpdateClient}
        onDeleteClient={handleDeleteClient}
        existingClients={clientList}
        editClient={editingClient}
      />

      <DataCleanupModal
        isOpen={isCleanupModalOpen}
        onClose={() => setIsCleanupModalOpen(false)}
        onConfirmDelete={handleDateRangeDelete}
        workData={workData}
        labourData={labourData}
        expenseData={expenseData}
        paymentData={paymentData}
      />

      <SupabaseModal
        isOpen={isSupabaseModalOpen}
        onClose={() => setIsSupabaseModalOpen(false)}
        workData={workData}
        labourData={labourData}
        expenseData={expenseData}
        paymentData={paymentData}
        clientList={clientList}
        onDataMigrated={() => refreshRef.current()}
      />

      {/* Google Sheets sync confirmation */}
      {isSyncSheetConfirmOpen && (
        <div
          className="fixed inset-0 z-[9990] flex items-end justify-center bg-black/40"
          onClick={() => setIsSyncSheetConfirmOpen(false)}
        >
          <div
            className="bg-app-surface w-full max-w-sm rounded-t-3xl px-5 pt-3 pb-8 shadow-lg animate-slide-up"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex justify-center pb-4">
              <div className="w-10 h-1 rounded-full bg-field" />
            </div>
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                <FileSpreadsheet className="w-5 h-5" />
              </div>
              <div>
                <p className="text-base font-bold text-t-primary leading-snug">Sync Data to Google Sheet?</p>
                <p className="text-xs text-t-muted leading-snug">Create/update a Google Sheets backup</p>
              </div>
            </div>
            <p className="text-sm text-t-secondary mb-5 leading-relaxed">
              Your latest Z. Embroidery business data will be synced to Google Sheets. Supabase data will not be changed.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setIsSyncSheetConfirmOpen(false)}
                className="flex-1 min-h-[44px] py-2.5 rounded-full text-sm font-semibold text-t-primary bg-field active:scale-95 transition-all"
              >
                Cancel
              </button>
              <button
                onClick={handleSyncToGoogleSheet}
                className="flex-1 min-h-[44px] py-2.5 rounded-full text-sm font-semibold bg-accent text-accent-text active:scale-95 transition-all"
              >
                Sync Now
              </button>
            </div>
          </div>
        </div>
      )}

      <UpdateProgressModal
        isOpen={isProgressModalOpen}
        onClose={() => { setIsProgressModalOpen(false); setProgressModalItem(null); }}
        item={progressModalItem}
        onSave={handleUpdateProgress}
      />

      <GlobalSearch
        isOpen={isSearchOpen}
        onClose={() => setIsSearchOpen(false)}
        workData={workData}
        clientList={clientList}
        workers={workers}
        onSelectClient={(name) => { setActiveMainTab('work'); setActiveClientTab(name); setIsSearchOpen(false); }}
        onNavigateToOrder={(id) => { handleNavigateToOrder(id); setIsSearchOpen(false); }}
        onSelectWorker={(name) => { setActiveMainTab(name.toLowerCase()); setIsSearchOpen(false); }}
      />

      {/* App Footer */}
      <footer
        className="bg-app-surface rounded-t-3xl md:pb-6"
        style={{ paddingBottom: 'calc(80px + env(safe-area-inset-bottom, 0px))' }}
      >
        <div className="max-w-7xl mx-auto px-5 py-6">

          {/* Brand + version row */}
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-hero text-pop flex items-center justify-center shrink-0">
                <Shirt className="w-5 h-5" />
              </div>
              <div>
                <p className="text-sm font-bold text-t-primary leading-tight">Z. Embroidery</p>
                <p className="text-xs text-t-secondary font-medium mt-0.5">Pro Management System</p>
              </div>
            </div>
            <span className="text-xs font-semibold text-pop-dark bg-pop-soft px-2.5 py-0.5 rounded-full shrink-0">
              v{appVersion}
            </span>
          </div>

          {/* Tagline */}
          <p className="mt-4 text-xs text-t-muted">
            Work · Labour · Expense Management
          </p>

          {/* Copyright */}
          <p className="mt-1 text-xs text-t-muted">
            © {new Date().getFullYear()} Z. Embroidery · All rights reserved
          </p>

        </div>
      </footer>

      {/* In-app shift change toast */}
      <ShiftNotificationToast
        notification={shiftToast}
        onDismiss={() => setShiftToast(null)}
      />

      {/* Scroll-to-Top floating button */}
      <button
        aria-label="Scroll to top"
        onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
        className="w-11 h-11 rounded-full bg-accent text-accent-text shadow-lg flex items-center justify-center cursor-pointer"
        style={{
          position: 'fixed',
          right: 16,
          bottom: 'calc(84px + env(safe-area-inset-bottom, 0px) + 12px)',
          zIndex: 38,
          opacity: showScrollTop ? 1 : 0,
          transform: showScrollTop ? 'scale(1) translateY(0)' : 'scale(0.75) translateY(8px)',
          pointerEvents: showScrollTop ? 'auto' : 'none',
          transition: 'opacity 0.18s ease, transform 0.18s ease',
        }}
      >
        <ArrowUp style={{ width: 18, height: 18 }} />
      </button>

      {/* Ask Z — Business Assistant */}
      <AskZPanel
        isOpen={isAskZOpen}
        onClose={() => setIsAskZOpen(false)}
        workData={workData}
        paymentData={paymentData}
        labourData={labourData}
        expenseData={expenseData}
        stitchData={stitchData}
        clientList={clientList}
        workers={workers}
        showScrollTop={showScrollTop}
        onNavigate={(tab, opts) => {
          if (tab === 'client-ledger') setLedgerInitialClient(opts?.client || '');
          if (tab === 'stitch-history') setStitchHistoryInitialWorker(opts?.worker || '');
          setIsAskZOpen(false);
          navigateTo(tab);
        }}
      />

      {/* Mobile Bottom Navigation for iPhone */}
      <MobileBottomNav
        activeMainTab={activeMainTab}
        setActiveMainTab={navigateTo}
        onOpenWorkModal={handleOpenAddWork}
        onOpenLabourModal={() => handleOpenAddLabour(activeWorkers[0]?.name || 'Dilshad')}
        onOpenSupabaseModal={() => setIsSupabaseModalOpen(true)}
        inProgressCount={inProgressCount}
        activeWorkers={activeWorkers}
        layout={activeLayout}
      />

      {/* Add Labour Worker Modal */}
      <LabourWorkerModal
        isOpen={isLabourWorkerModalOpen}
        onClose={() => { setIsLabourWorkerModalOpen(false); setEditingWorker(null); }}
        onAdd={addWorker}
        onUpdate={updateWorker}
        editWorker={editingWorker}
      />

      {/* Stitch Modal (Add / Edit) */}
      <StitchModal
        isOpen={isStitchModalOpen}
        onClose={() => { setIsStitchModalOpen(false); setEditingStitchItem(null); }}
        onSave={handleSaveStitch}
        editStitch={editingStitchItem}
        workers={activeWorkers}
        defaultWorkerName={defaultStitchWorker}
        stitchData={stitchData}
      />


{/* Absent Modal (triggered from LabourSection) */}
      <AbsentModal
        isOpen={isAbsentModalOpen}
        onClose={() => { setIsAbsentModalOpen(false); setEditingAbsentItem(null); }}
        labourName={absentTargetName || activeWorkers[0]?.name || 'Dilshad'}
        workers={activeWorkers}
        onSave={handleAddAbsent}
        editingItem={editingAbsentItem}
      />

      {/* Bonus / Incentive Modal */}
      <BonusModal
        isOpen={isBonusModalOpen}
        onClose={() => { setIsBonusModalOpen(false); setEditingBonusItem(null); }}
        workers={activeWorkers}
        onSave={handleAddBonus}
        editingItem={editingBonusItem}
      />

      {/* Edit Idle Session Modal */}
      <EditIdleSessionModal
        isOpen={isEditIdleOpen}
        onClose={() => { setIsEditIdleOpen(false); setEditingIdleSession(null); }}
        onSave={handleSaveEditedIdle}
        session={editingIdleSession}
      />

      {/* IDLE Confirm Modal */}
      <IdleConfirmModal
        isOpen={isIdleConfirmOpen}
        onClose={() => setIsIdleConfirmOpen(false)}
        onConfirm={handleConfirmIdle}
        mode={idleConfirmData?.mode}
        workerName={idleConfirmData?.workerName || ''}
      />

      {/* Floating mode indicators */}
      {deleteMode && (
        <div className="fixed bottom-24 right-4 z-[150] bg-rose-600 text-white text-xs font-semibold px-4 py-2 rounded-full shadow-lg flex items-center gap-1.5 pointer-events-none">
          <Trash2 className="w-3.5 h-3.5" /> Delete Mode ON
        </div>
      )}
      {checkboxMode && (
        <div className="fixed bottom-24 right-4 z-[90] bg-accent text-accent-text text-xs font-semibold px-4 py-2 rounded-full shadow-lg flex items-center gap-1.5 pointer-events-none">
          <CheckSquare className="w-3.5 h-3.5" /> Settlement Mode ON
        </div>
      )}

      {/* Admin Tools bottom sheet (triple-tap → biometric → here) */}
      {actionModalReason === 'pick' && (
        <div
          className="fixed inset-0 z-[200] flex items-end sm:items-center justify-center sm:p-4 bg-black/40"
          onClick={() => setActionModalReason(null)}
        >
          <div
            className="bg-app-surface w-full sm:max-w-sm rounded-t-3xl sm:rounded-3xl shadow-lg animate-bounce-in flex flex-col max-h-[88vh] sm:max-h-[80vh]"
            onClick={e => e.stopPropagation()}
          >
            {/* Drag handle (mobile only) */}
            <div className="flex justify-center pt-3 pb-1 sm:hidden shrink-0">
              <div className="w-10 h-1 bg-field rounded-full" />
            </div>

            {/* Header */}
            <div className="px-5 pt-3 pb-4 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-hero text-pop flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-t-primary leading-tight">Admin Tools</h3>
                  <p className="text-xs text-t-muted font-normal leading-tight mt-0.5">Administrative actions</p>
                </div>
              </div>
              <button
                onClick={() => setActionModalReason(null)}
                className="w-10 h-10 flex items-center justify-center rounded-full bg-field text-t-muted transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Scrollable sections */}
            <div
              className="flex-1 overflow-y-auto px-5 space-y-5 min-h-0"
              style={{ paddingBottom: 'max(env(safe-area-inset-bottom, 0px), 24px)' }}
            >

              {/* CREATE */}
              <div>
                <div className="mb-3">
                  <p className="text-base font-bold text-t-primary">Create</p>
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <button
                    onClick={() => { setActionModalReason(null); setEditingClient(null); setIsClientModalOpen(true); }}
                    className="flex flex-col items-center gap-2 p-3 rounded-2xl bg-tint active:scale-95 transition-all"
                  >
                    <div className="w-10 h-10 rounded-xl bg-app-surface text-accent flex items-center justify-center shrink-0">
                      <UserPlus className="w-5 h-5" />
                    </div>
                    <span className="text-xs font-semibold text-t-primary text-center leading-tight">Add Client</span>
                  </button>
                  <button
                    onClick={() => { setActionModalReason(null); setEditingWorker(null); setIsLabourWorkerModalOpen(true); }}
                    className="flex flex-col items-center gap-2 p-3 rounded-2xl bg-tint active:scale-95 transition-all"
                  >
                    <div className="w-10 h-10 rounded-xl bg-app-surface text-accent flex items-center justify-center shrink-0">
                      <UserPlus className="w-5 h-5" />
                    </div>
                    <span className="text-xs font-semibold text-t-primary text-center leading-tight">Add Labour</span>
                  </button>
                  <button
                    onClick={() => { setActionModalReason(null); handleOpenAddStitch(activeWorkers[0]?.name || ''); }}
                    className="flex flex-col items-center gap-2 p-3 rounded-2xl bg-tint active:scale-95 transition-all"
                  >
                    <div className="w-10 h-10 rounded-xl bg-app-surface text-accent flex items-center justify-center shrink-0">
                      <Scissors className="w-5 h-5" />
                    </div>
                    <span className="text-xs font-semibold text-t-primary text-center leading-tight">Add Stitch</span>
                  </button>
                </div>
              </div>

              {/* WORK MANAGEMENT */}
              <div>
                <div className="mb-3">
                  <p className="text-base font-bold text-t-primary">Work Management</p>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    onClick={() => {
                      setCheckboxMode(true);
                      setDeleteMode(false);
                      setActionModalReason(null);
                      if (activeMainTab !== 'work') setActiveMainTab('work');
                    }}
                    className={`flex items-center gap-3 p-3 rounded-2xl transition-all active:scale-95 text-left ${
                      checkboxMode
                        ? 'bg-accent text-accent-text'
                        : 'bg-field'
                    }`}
                  >
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${checkboxMode ? 'bg-white/20 text-accent-text' : 'bg-app-surface text-accent'}`}>
                      <ListChecks className="w-5 h-5" />
                    </div>
                    <span className={`text-xs font-semibold leading-tight ${checkboxMode ? 'text-accent-text' : 'text-t-primary'}`}>
                      {checkboxMode ? 'Settlement ON' : 'Settle Work'}
                    </span>
                  </button>
                  <button
                    onClick={() => { setDeleteMode(true); setCheckboxMode(false); setActionModalReason(null); }}
                    className={`flex items-center gap-3 p-3 rounded-2xl transition-all active:scale-95 text-left ${
                      deleteMode
                        ? 'bg-rose-600 text-white'
                        : 'bg-rose-50'
                    }`}
                  >
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${deleteMode ? 'bg-white/20 text-white' : 'bg-app-surface text-rose-600'}`}>
                      <Trash2 className="w-5 h-5" />
                    </div>
                    <span className={`text-xs font-semibold leading-tight ${deleteMode ? 'text-white' : 'text-t-primary'}`}>
                      {deleteMode ? 'Delete Mode ON' : 'Delete Controls'}
                    </span>
                  </button>
                </div>
              </div>

              {/* LABOUR */}
              <div>
                <div className="mb-3">
                  <p className="text-base font-bold text-t-primary">Labour</p>
                </div>
                <div className="grid grid-cols-4 gap-2">
                  <button
                    onClick={() => { setActionModalReason(null); setAbsentTargetName(activeWorkers[0]?.name || ''); setIsAbsentModalOpen(true); }}
                    className="flex flex-col items-center gap-2 px-1.5 py-3 rounded-2xl bg-tint active:scale-95 transition-all text-center"
                  >
                    <div className="w-10 h-10 rounded-xl bg-app-surface text-pop-dark flex items-center justify-center shrink-0">
                      <CalendarX className="w-5 h-5" />
                    </div>
                    <span className="text-t11 font-semibold text-t-primary leading-tight">Mark Absent</span>
                  </button>
                  <button
                    onClick={() => { setActionModalReason(null); handleOpenAddLabour(activeWorkers[0]?.name || 'Dilshad'); }}
                    className="flex flex-col items-center gap-2 px-1.5 py-3 rounded-2xl bg-tint active:scale-95 transition-all text-center"
                  >
                    <div className="w-10 h-10 rounded-xl bg-app-surface text-pop-dark flex items-center justify-center shrink-0">
                      <Wallet className="w-5 h-5" />
                    </div>
                    <span className="text-t11 font-semibold text-t-primary leading-tight">Add Kharcha</span>
                  </button>
                  <button
                    onClick={() => { setActionModalReason(null); setIsBonusModalOpen(true); }}
                    className="flex flex-col items-center gap-2 px-1.5 py-3 rounded-2xl bg-tint active:scale-95 transition-all text-center"
                  >
                    <div className="w-10 h-10 rounded-xl bg-app-surface text-emerald-600 flex items-center justify-center shrink-0">
                      <Gift className="w-5 h-5" />
                    </div>
                    <span className="text-t11 font-semibold text-t-primary leading-tight">Add Bonus</span>
                  </button>
                  <button
                    onClick={() => { setActionModalReason(null); setActiveMainTab('labour-all'); }}
                    className="flex flex-col items-center gap-2 px-1.5 py-3 rounded-2xl bg-tint active:scale-95 transition-all text-center"
                  >
                    <div className="w-10 h-10 rounded-xl bg-app-surface text-accent flex items-center justify-center shrink-0">
                      <Settings2 className="w-5 h-5" />
                    </div>
                    <span className="text-t11 font-semibold text-t-primary leading-tight">Manage Labour</span>
                  </button>
                </div>
              </div>

              {/* APPEARANCE */}
              <div>
                <div className="mb-3">
                  <p className="text-base font-bold text-t-primary">Appearance</p>
                </div>
                <div className="space-y-3">
                  <button
                    onClick={() => { setActionModalReason(null); setIsThemeOpen(true); }}
                    className="w-full flex items-center gap-3 p-3 rounded-2xl bg-field active:scale-95 transition-all text-left"
                  >
                    <div className="w-10 h-10 rounded-xl bg-app-surface text-accent flex items-center justify-center shrink-0">
                      <Palette className="w-5 h-5" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <span className="text-sm font-semibold text-t-primary block leading-tight">Change Theme</span>
                      <span className="text-xs text-t-muted block mt-0.5">{THEMES.find(t => t.id === theme)?.name || 'Navy & Amber'}</span>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <div className="w-4 h-4 rounded-full" style={{ backgroundColor: THEMES.find(t => t.id === theme)?.primary || '#1F4A5F' }} />
                      <div className="w-4 h-4 rounded-full" style={{ backgroundColor: THEMES.find(t => t.id === theme)?.pop || '#F2A950' }} />
                    </div>
                    <ChevronRight className="w-4 h-4 text-t-muted shrink-0" />
                  </button>
                  <button
                    onClick={() => { setActionModalReason(null); setActiveMainTab('design-studio'); }}
                    className="w-full flex items-center gap-3 p-3 rounded-2xl bg-field active:scale-95 transition-all text-left"
                  >
                    <div className="w-10 h-10 rounded-xl bg-app-surface text-accent flex items-center justify-center shrink-0">
                      <LayoutTemplate className="w-5 h-5" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <span className="text-sm font-semibold text-t-primary block leading-tight">Design Studio</span>
                      <span className="text-xs text-t-muted block mt-0.5">
                        {({ studio: 'Flat Studio', classic: 'Classic', modern: 'Modern Cards', executive: 'Executive Dashboard', compact: 'Compact Pro' })[designLayout] || 'Flat Studio'} layout
                      </span>
                    </div>
                    <div className="flex gap-1 shrink-0">
                      {['accent', 'emerald', 'rose'].map((c, i) => (
                        <div key={i} className={`w-2.5 h-2.5 rounded-full ${i===0?'bg-accent':i===1?'bg-emerald-500':'bg-rose-500'}`} />
                      ))}
                    </div>
                    <ChevronRight className="w-4 h-4 text-t-muted shrink-0" />
                  </button>
                  <div className="w-full flex items-center gap-3 p-3 rounded-2xl bg-field">
                    <div className="w-10 h-10 rounded-xl bg-app-surface text-accent flex items-center justify-center shrink-0">
                      <Type className="w-5 h-5" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <span className="text-sm font-semibold text-t-primary block leading-tight">Text Size</span>
                      <span className="text-xs text-t-muted block mt-0.5">{Math.round(fontScale * 100)}% of normal</span>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => changeFontScale(-1)}
                        aria-label="Decrease text size"
                        className="w-9 h-9 rounded-full bg-app-surface text-accent flex items-center justify-center active:scale-90 transition-transform"
                      >
                        <Minus className="w-4 h-4" strokeWidth={2.5} />
                      </button>
                      <button
                        type="button"
                        onClick={() => changeFontScale(1)}
                        aria-label="Increase text size"
                        className="w-9 h-9 rounded-full bg-accent text-accent-text flex items-center justify-center active:scale-90 transition-transform"
                      >
                        <Plus className="w-4 h-4" strokeWidth={2.5} />
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* SYSTEM */}
              <div>
                <div className="mb-3">
                  <p className="text-base font-bold text-t-primary">System</p>
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <button
                    onClick={() => { setActionModalReason(null); setIsCleanupModalOpen(true); }}
                    className="flex flex-col items-center gap-2 p-3 rounded-2xl bg-rose-50 active:scale-95 transition-all"
                  >
                    <div className="w-10 h-10 rounded-xl bg-app-surface text-rose-600 flex items-center justify-center shrink-0">
                      <Eraser className="w-5 h-5" />
                    </div>
                    <span className="text-xs font-semibold text-t-primary text-center leading-tight">Cleanup</span>
                  </button>
                  <button
                    onClick={() => { setActionModalReason(null); setIsBackupModalOpen(true); }}
                    className="flex flex-col items-center gap-2 p-3 rounded-2xl bg-tint active:scale-95 transition-all"
                  >
                    <div className="w-10 h-10 rounded-xl bg-app-surface text-accent flex items-center justify-center shrink-0">
                      <Archive className="w-5 h-5" />
                    </div>
                    <span className="text-xs font-semibold text-t-primary text-center leading-tight">Backup</span>
                  </button>
                  <button
                    onClick={() => { setActionModalReason(null); setIsSupabaseModalOpen(true); }}
                    className="flex flex-col items-center gap-2 p-3 rounded-2xl bg-tint active:scale-95 transition-all"
                  >
                    <div className="w-10 h-10 rounded-xl bg-app-surface text-accent flex items-center justify-center shrink-0">
                      <Database className="w-5 h-5" />
                    </div>
                    <span className="text-xs font-semibold text-t-primary text-center leading-tight">Database</span>
                  </button>
                </div>
                {/* Google Sheets backup card */}
                <div className="mt-3 p-4 rounded-3xl bg-hero text-hero-text">
                  <div className="flex items-center gap-3 mb-3">
                    <div className="w-10 h-10 rounded-xl bg-white/10 text-pop flex items-center justify-center shrink-0">
                      <FileSpreadsheet className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-hero-text leading-tight">Sync Data to Google Sheet</p>
                      <p className="text-xs text-white/70 leading-tight mt-0.5">Backup current business data</p>
                    </div>
                  </div>
                  <div className="space-y-0.5 mb-3.5">
                    {backupStatus?.lastSyncISO ? (
                      <>
                        <p className="text-xs text-white/70 leading-snug">
                          <span className="font-semibold text-hero-text">Last Backup: </span>
                          {formatBackupTime(backupStatus.lastSyncISO)}
                          {backupStatus.triggeredBy ? <span className="text-white/70"> · {backupStatus.triggeredBy}</span> : null}
                        </p>
                        <p className="text-xs text-white/70 leading-snug">
                          <span className="font-semibold text-hero-text">Next Automatic: </span>
                          {getNextBackupLabel()}
                        </p>
                      </>
                    ) : (
                      <p className="text-xs text-white/70">No backup on record</p>
                    )}
                  </div>
                  <button
                    onClick={() => setIsSyncSheetConfirmOpen(true)}
                    disabled={isSyncing}
                    className="w-full min-h-[44px] py-2.5 rounded-full bg-pop text-white text-sm font-semibold active:scale-95 transition-all disabled:opacity-60 disabled:cursor-not-allowed"
                  >
                    {isSyncing ? 'Syncing...' : 'Sync Now'}
                  </button>
                </div>
              </div>

            </div>
            {/* No bottom close button — use X in header or backdrop tap */}
          </div>
        </div>
      )}

      {/* Hide delete buttons confirmation */}
      {actionModalReason === 'hide-delete' && (
        <div
          className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-black/40"
          onClick={() => setActionModalReason(null)}
        >
          <div
            className="bg-app-surface rounded-3xl p-5 max-w-xs w-full shadow-lg animate-bounce-in"
            onClick={e => e.stopPropagation()}
          >
            <div className="w-14 h-14 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto mb-4">
              <Trash2 className="w-7 h-7" />
            </div>
            <h3 className="text-base font-bold text-t-primary text-center mb-1">Hide Delete Buttons?</h3>
            <p className="text-xs text-t-muted text-center mb-5">Delete buttons will be hidden again for safety.</p>
            <div className="flex gap-2">
              <button onClick={() => setActionModalReason(null)} className="flex-1 min-h-[44px] py-2.5 rounded-full text-sm font-semibold text-t-primary bg-field active:scale-95 transition-all">
                Cancel
              </button>
              <button
                onClick={() => { setDeleteMode(false); setActionModalReason(null); }}
                className="flex-1 min-h-[44px] py-2.5 rounded-full text-sm font-semibold bg-accent text-accent-text active:scale-95 transition-all"
              >
                Hide
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Theme Selector bottom sheet */}
      {isThemeOpen && (
        <div
          className="fixed inset-0 z-[200] flex items-end sm:items-center justify-center sm:p-4 bg-black/40"
          onClick={() => setIsThemeOpen(false)}
        >
          <div
            className="bg-app-surface w-full sm:max-w-sm rounded-t-3xl sm:rounded-3xl shadow-lg animate-bounce-in flex flex-col max-h-[88vh]"
            onClick={e => e.stopPropagation()}
          >
            {/* Drag handle */}
            <div className="flex justify-center pt-3 pb-1 sm:hidden shrink-0">
              <div className="w-10 h-1 bg-field rounded-full" />
            </div>

            {/* Header */}
            <div className="px-5 pt-3 pb-4 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-hero text-pop flex items-center justify-center shrink-0">
                  <Palette className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-t-primary leading-tight">Choose Theme</h3>
                  <p className="text-xs text-t-muted font-normal leading-tight mt-0.5">Changes instantly</p>
                </div>
              </div>
              <button onClick={() => setIsThemeOpen(false)} className="w-10 h-10 flex items-center justify-center rounded-full bg-field text-t-muted transition-colors">
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Theme grid — 2 columns */}
            <div
              className="flex-1 overflow-y-auto px-5 min-h-0"
              style={{ paddingBottom: 'max(env(safe-area-inset-bottom, 0px), 24px)' }}
            >
              <div className="grid grid-cols-2 gap-3">
                {THEMES.map(t => (
                  <button
                    key={t.id}
                    onClick={() => setTheme(t.id)}
                    className={`flex flex-col gap-3 p-3.5 rounded-2xl transition-all active:scale-[0.97] text-left ${
                      theme === t.id ? 'bg-tint' : 'bg-field'
                    }`}
                  >
                    {/* Palette preview swatches: primary / pop / tint */}
                    <div className="flex items-center gap-1.5">
                      <div className="w-6 h-6 rounded-full shrink-0" style={{ backgroundColor: t.primary }} />
                      <div className="w-6 h-6 rounded-full shrink-0" style={{ backgroundColor: t.pop }} />
                      <div className="w-6 h-6 rounded-full shrink-0 border border-slate-300" style={{ backgroundColor: t.tint }} data-keep-border />
                      {theme === t.id && (
                        <span className="w-6 h-6 rounded-full bg-accent text-accent-text flex items-center justify-center ml-auto shrink-0">
                          <Check className="w-3.5 h-3.5" strokeWidth={3} />
                        </span>
                      )}
                    </div>
                    <div>
                      <p className={`text-sm font-semibold leading-tight ${theme === t.id ? 'text-accent' : 'text-t-primary'}`}>{t.name}</p>
                      <p className="text-xs text-t-muted mt-0.5">{t.desc}</p>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Hide checkbox / settlement mode confirmation */}
      {actionModalReason === 'hide-checkbox' && (
        <div
          className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-black/40"
          onClick={() => setActionModalReason(null)}
        >
          <div
            className="bg-app-surface rounded-3xl p-5 max-w-xs w-full shadow-lg animate-bounce-in"
            onClick={e => e.stopPropagation()}
          >
            <div className="w-14 h-14 rounded-2xl bg-tint text-accent flex items-center justify-center mx-auto mb-4">
              <CheckSquare className="w-7 h-7" />
            </div>
            <h3 className="text-base font-bold text-t-primary text-center mb-1">Exit Settlement Mode?</h3>
            <p className="text-xs text-t-muted text-center mb-5">Checkboxes will be hidden and selection will be cleared.</p>
            <div className="flex gap-2">
              <button onClick={() => setActionModalReason(null)} className="flex-1 min-h-[44px] py-2.5 rounded-full text-sm font-semibold text-t-primary bg-field active:scale-95 transition-all">
                Cancel
              </button>
              <button
                onClick={() => { setCheckboxMode(false); setActionModalReason(null); }}
                className="flex-1 min-h-[44px] py-2.5 rounded-full text-sm font-semibold bg-accent text-accent-text active:scale-95 transition-all"
              >
                Exit
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
    </DeleteModeContext.Provider>
  );
}
