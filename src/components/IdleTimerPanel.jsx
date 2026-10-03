import React, { useState, useEffect } from 'react';
import { Clock, PlayCircle } from 'lucide-react';

function formatElapsed(totalSeconds) {
  const s = Math.max(0, totalSeconds);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
}

export default function IdleTimerPanel({ idleSessions = [], activeWorkers = [], onEndIdle }) {
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const today = new Date().toISOString().slice(0, 10);

  // Only workers who have an active (no idleEnd) session today
  const idleWorkers = activeWorkers.filter(w =>
    idleSessions.some(s => s.labourName === w.name && s.businessDate === today && !s.idleEnd)
  );

  if (idleWorkers.length === 0) return null;

  return (
    <div className="mb-4 rounded-2xl border border-red-200 bg-red-50 shadow-sm overflow-hidden">
      <div className="px-4 py-2 border-b border-red-200/70 flex items-center gap-2">
        <Clock className="w-3.5 h-3.5 text-red-600 shrink-0" />
        <span className="text-xs font-bold text-red-700 uppercase tracking-wide">Workers on Idle</span>
      </div>

      <div className="divide-y divide-red-100">
        {idleWorkers.map(worker => {
          const workerSessions = idleSessions.filter(
            s => s.labourName === worker.name && s.businessDate === today
          );
          const activeSession = workerSessions.find(s => !s.idleEnd);
          const completedSessions = workerSessions.filter(s => s.idleEnd);
          const completedSeconds = completedSessions.reduce((sum, s) => {
            return sum + Math.floor((new Date(s.idleEnd) - new Date(s.idleStart)) / 1000);
          }, 0);
          const activeSeconds = activeSession
            ? Math.floor((now - new Date(activeSession.idleStart)) / 1000)
            : 0;
          const totalSeconds = completedSeconds + activeSeconds;
          const sessionCount = completedSessions.length + 1;

          return (
            <div key={worker.name} className="px-4 py-3 flex items-center justify-between gap-3">
              {/* Worker info + timer */}
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-8 h-8 rounded-full overflow-hidden shrink-0 border-2 border-red-200">
                  {worker.profilePicture
                    ? <img src={worker.profilePicture} alt="" className="w-full h-full object-cover" />
                    : <div className="w-full h-full flex items-center justify-center bg-red-100 text-red-700 font-black text-sm">
                        {worker.name.charAt(0)}
                      </div>
                  }
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-bold text-slate-800">{worker.name}</span>
                    {sessionCount > 1 && (
                      <span className="text-[10px] font-semibold text-slate-400 shrink-0">
                        Session {sessionCount} of {sessionCount} today
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                    <span className="text-xs font-semibold text-red-500">Idle:</span>
                    <span className="text-base font-black text-red-600 tabular-nums leading-none">
                      {formatElapsed(activeSeconds)}
                    </span>
                    {completedSeconds > 0 && (
                      <>
                        <span className="text-[10px] text-slate-300">·</span>
                        <span className="text-[11px] text-slate-500 font-semibold">
                          Total today: {formatElapsed(totalSeconds)}
                        </span>
                      </>
                    )}
                  </div>
                </div>
              </div>

              {/* Resume Work button */}
              <button
                onClick={() => onEndIdle(activeSession.id, worker.name)}
                className="flex items-center gap-1.5 px-3 py-2 bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white text-xs font-bold rounded-xl transition-all shrink-0 shadow-sm cursor-pointer"
              >
                <PlayCircle className="w-3.5 h-3.5" />
                <span>Resume</span>
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
