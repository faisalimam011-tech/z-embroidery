import React from 'react';
import { X, Smartphone, Share, PlusSquare, CheckCircle, Wifi } from 'lucide-react';

export default function IPhoneInstallGuideModal({ isOpen, onClose }) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-sm overflow-y-auto">
      <div 
        className="bg-white rounded-3xl shadow-2xl border border-slate-100 w-full max-w-lg overflow-hidden animate-in fade-in zoom-in-95 duration-200"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 bg-gradient-to-r from-indigo-600 to-purple-600 text-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-white/20 rounded-xl backdrop-blur-sm">
              <Smartphone className="w-5 h-5 text-white" />
            </div>
            <div>
              <h3 className="font-bold text-lg">iPhone Me Install Karne Ka Tarika</h3>
              <p className="text-xs text-indigo-100">Bina App Store / ₹0 Cost - Progressive Web App (PWA)</p>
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

        {/* Body */}
        <div className="p-6 space-y-4 text-sm max-h-[80vh] overflow-y-auto">
          <div className="bg-indigo-50 border border-indigo-200 rounded-2xl p-4 text-xs text-indigo-900">
            <p className="font-bold mb-1">📱 Yeh App iPhone ke liye 100% Ready Hai!</p>
            <p className="text-indigo-700/90 leading-relaxed">
              Apple Safari browser ka official feature hota hai jisse koi bhi modern web app bina App Store ke direct iPhone Home Screen par install ho jati hai aur native app ki tarah chalti hai.
            </p>
          </div>

          <div className="space-y-3">
            {/* Step 1 */}
            <div className="flex items-start gap-3 p-3 rounded-2xl border border-slate-200 bg-slate-50">
              <div className="p-2 bg-indigo-600 text-white rounded-xl font-bold text-xs">
                1
              </div>
              <div className="text-xs">
                <h4 className="font-bold text-slate-800 text-sm">Safari Browser Me Open Karein</h4>
                <p className="text-slate-600 mt-0.5">
                  Apne iPhone ke <strong>Safari</strong> browser me is app ka link open karein.
                </p>
              </div>
            </div>

            {/* Step 2 */}
            <div className="flex items-start gap-3 p-3 rounded-2xl border border-slate-200 bg-slate-50">
              <div className="p-2 bg-indigo-600 text-white rounded-xl font-bold text-xs flex items-center justify-center">
                <Share className="w-4 h-4" />
              </div>
              <div className="text-xs">
                <h4 className="font-bold text-slate-800 text-sm">Share Button Par Tap Karein</h4>
                <p className="text-slate-600 mt-0.5">
                  Safari me sabse neeche beech me ek <strong>Share Icon (teer wala square ⬆)</strong> hoga, use tap karein.
                </p>
              </div>
            </div>

            {/* Step 3 */}
            <div className="flex items-start gap-3 p-3 rounded-2xl border border-slate-200 bg-slate-50">
              <div className="p-2 bg-indigo-600 text-white rounded-xl font-bold text-xs flex items-center justify-center">
                <PlusSquare className="w-4 h-4" />
              </div>
              <div className="text-xs">
                <h4 className="font-bold text-slate-800 text-sm">"Add to Home Screen" Chunein</h4>
                <p className="text-slate-600 mt-0.5">
                  Menu me neeche scroll karein aur <strong>"Add to Home Screen" (होम स्क्रीन पर जोड़ें)</strong> par tap karein.
                </p>
              </div>
            </div>

            {/* Step 4 */}
            <div className="flex items-start gap-3 p-3 rounded-2xl border border-slate-200 bg-slate-50">
              <div className="p-2 bg-emerald-600 text-white rounded-xl font-bold text-xs flex items-center justify-center">
                <CheckCircle className="w-4 h-4" />
              </div>
              <div className="text-xs">
                <h4 className="font-bold text-slate-800 text-sm">"Add" Par Click Karein - Bas Ho Gaya!</h4>
                <p className="text-slate-600 mt-0.5">
                  Aapke iPhone screen par <strong>Embroidery App 🧵</strong> ka icon ban jayega. Tap karke full screen me chalayein!
                </p>
              </div>
            </div>
          </div>

          <div className="p-3 bg-amber-50 border border-amber-200 rounded-2xl text-xs text-amber-900 flex items-start gap-2">
            <Wifi className="w-4 h-4 text-amber-700 mt-0.5 shrink-0" />
            <div>
              <span className="font-bold block">Abhi apne Mac se iPhone par test kaise karein?</span>
              <span>
                Jab aap Mac par <code className="bg-amber-100 px-1 py-0.5 rounded font-mono">npm run dev</code> chalayenge, to terminal me ek <strong>Network IP</strong> dikhta hai (jaise <code className="bg-amber-100 px-1 py-0.5 rounded font-mono">http://192.168.x.x:5173</code>). Mac aur iPhone same Wi-Fi par hone par ye link iPhone Safari me turant open ho jayega!
              </span>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 bg-slate-50 border-t border-slate-100 flex justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-xl text-xs font-bold bg-indigo-600 text-white hover:bg-indigo-700 transition-colors"
          >
            Samajh Gaya (Close)
          </button>
        </div>
      </div>
    </div>
  );
}
