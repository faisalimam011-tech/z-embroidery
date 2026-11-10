import React, { useState, useEffect } from 'react';
import { Timer } from 'lucide-react';

function formatElapsed(totalSeconds) {
  const s = Math.max(0, totalSeconds);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
}

function getWorkerTotalSeconds(worker, idleSessions, today, now) {
  const workerSessions = idleSessions.filter(
    s => s.labourName === worker.name && s.businessDate === today
  );
  const activeSession = workerSessions.find(s => !s.idleEnd);
  const completedSeconds = workerSessions
    .filter(s => s.idleEnd)
    .reduce((sum, s) => sum + Math.floor((new Date(s.idleEnd) - new Date(s.idleStart)) / 1000), 0);
  const activeSeconds = activeSession
    ? Math.floor((now - new Date(activeSession.idleStart)) / 1000)
    : 0;
  return completedSeconds + activeSeconds;
}

export default function IdleTimerPanel({ idleSessions = [], activeWorkers = [] }) {
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const today = new Date().toISOString().slice(0, 10);

  const idleWorkers = activeWorkers.filter(w =>
    idleSessions.some(s => s.labourName === w.name && s.businessDate === today && !s.idleEnd)
  );

  if (idleWorkers.length === 0) return null;

  // Single idle worker — one large centered timer
  if (idleWorkers.length === 1) {
    const totalSeconds = getWorkerTotalSeconds(idleWorkers[0], idleSessions, today, now);
    return (
      <div className="mb-3 sm:mb-4 rounded-2xl bg-rose-50 p-4">
        <div className="flex items-center justify-center gap-3">
          <span className="w-12 h-12 rounded-xl bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
            <Timer className="w-6 h-6" />
          </span>
          <span
            className="font-bold text-rose-600 tabular-nums tracking-tight leading-none"
            style={{ fontSize: 'calc(clamp(2rem, 8vw, 3.5rem) * var(--fs, 1))' }}
          >
            {formatElapsed(totalSeconds)}
          </span>
        </div>
      </div>
    );
  }

  // Multiple idle workers — compact side-by-side tiles with minimal name to prevent ambiguity
  return (
    <div className="mb-3 sm:mb-4 rounded-2xl bg-rose-50 p-2.5">
      <div className="flex items-stretch gap-2">
        {idleWorkers.map(worker => {
          const totalSeconds = getWorkerTotalSeconds(worker, idleSessions, today, now);
          return (
            <div key={worker.name} className="flex-1 min-w-0 flex flex-col items-center justify-center py-3 px-2 gap-1 rounded-xl bg-app-surface">
              <span className="inline-flex items-center gap-1 text-t10 font-semibold text-rose-500 uppercase tracking-wide truncate max-w-full">
                <Timer className="w-3 h-3 shrink-0" />
                {worker.name}
              </span>
              <span
                className="font-bold text-rose-600 tabular-nums tracking-tight leading-none"
                style={{ fontSize: 'calc(clamp(1.1rem, 5vw, 1.75rem) * var(--fs, 1))' }}
              >
                {formatElapsed(totalSeconds)}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
