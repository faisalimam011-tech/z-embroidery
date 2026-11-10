import React from 'react';
import { X, Smartphone, Share, PlusSquare, CheckCircle, Wifi } from 'lucide-react';

export default function IPhoneInstallGuideModal({ isOpen, onClose }) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/40 overflow-y-auto">
      <div
        className="bg-app-surface rounded-3xl shadow-lg w-full max-w-lg overflow-hidden animate-bounce-in"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 pt-5 pb-2 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-tint text-accent flex items-center justify-center shrink-0">
              <Smartphone className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="font-bold text-base text-t-primary leading-tight">iPhone Me Install Karne Ka Tarika</h3>
              <p className="text-xs text-t-muted">Bina App Store / ₹0 Cost - Progressive Web App (PWA)</p>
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

        {/* Body */}
        <div className="px-5 pt-3 pb-5 space-y-4 text-sm max-h-[75vh] overflow-y-auto">
          <div className="bg-hero text-hero-text rounded-3xl p-4 text-xs">
            <p className="font-bold text-sm mb-1.5">📱 Yeh App iPhone ke liye 100% Ready Hai!</p>
            <p className="text-white/80 leading-relaxed">
              Apple Safari browser ka official feature hota hai jisse koi bhi modern web app bina App Store ke direct iPhone Home Screen par install ho jati hai aur native app ki tarah chalti hai.
            </p>
          </div>

          <div className="space-y-3">
            {/* Step 1 */}
            <div className="flex items-start gap-3 p-4 rounded-2xl bg-app-bg">
              <div className="w-10 h-10 rounded-xl bg-hero text-pop font-bold text-sm flex items-center justify-center shrink-0">
                1
              </div>
              <div className="text-xs">
                <h4 className="font-bold text-t-primary text-sm">Safari Browser Me Open Karein</h4>
                <p className="text-t-secondary mt-0.5 leading-relaxed">
                  Apne iPhone ke <strong>Safari</strong> browser me is app ka link open karein.
                </p>
              </div>
            </div>

            {/* Step 2 */}
            <div className="flex items-start gap-3 p-4 rounded-2xl bg-app-bg">
              <div className="w-10 h-10 rounded-xl bg-hero text-pop flex items-center justify-center shrink-0">
                <Share className="w-5 h-5" />
              </div>
              <div className="text-xs">
                <h4 className="font-bold text-t-primary text-sm">Share Button Par Tap Karein</h4>
                <p className="text-t-secondary mt-0.5 leading-relaxed">
                  Safari me sabse neeche beech me ek <strong>Share Icon (teer wala square ⬆)</strong> hoga, use tap karein.
                </p>
              </div>
            </div>

            {/* Step 3 */}
            <div className="flex items-start gap-3 p-4 rounded-2xl bg-app-bg">
              <div className="w-10 h-10 rounded-xl bg-hero text-pop flex items-center justify-center shrink-0">
                <PlusSquare className="w-5 h-5" />
              </div>
              <div className="text-xs">
                <h4 className="font-bold text-t-primary text-sm">"Add to Home Screen" Chunein</h4>
                <p className="text-t-secondary mt-0.5 leading-relaxed">
                  Menu me neeche scroll karein aur <strong>"Add to Home Screen" (होम स्क्रीन पर जोड़ें)</strong> par tap karein.
                </p>
              </div>
            </div>

            {/* Step 4 */}
            <div className="flex items-start gap-3 p-4 rounded-2xl bg-emerald-50">
              <div className="w-10 h-10 rounded-xl bg-white text-emerald-600 flex items-center justify-center shrink-0">
                <CheckCircle className="w-5 h-5" />
              </div>
              <div className="text-xs">
                <h4 className="font-bold text-t-primary text-sm">"Add" Par Click Karein - Bas Ho Gaya!</h4>
                <p className="text-t-secondary mt-0.5 leading-relaxed">
                  Aapke iPhone screen par <strong>Embroidery App 🧵</strong> ka icon ban jayega. Tap karke full screen me chalayein!
                </p>
              </div>
            </div>
          </div>

          <div className="p-4 bg-tint rounded-2xl text-xs text-t-secondary flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-app-surface text-pop-dark flex items-center justify-center shrink-0">
              <Wifi className="w-5 h-5" />
            </div>
            <div className="leading-relaxed">
              <span className="font-bold text-t-primary block mb-0.5">Abhi apne Mac se iPhone par test kaise karein?</span>
              <span>
                Jab aap Mac par <code className="bg-app-surface px-1.5 py-0.5 rounded-md font-mono">npm run dev</code> chalayenge, to terminal me ek <strong>Network IP</strong> dikhta hai (jaise <code className="bg-app-surface px-1.5 py-0.5 rounded-md font-mono">http://192.168.x.x:5173</code>). Mac aur iPhone same Wi-Fi par hone par ye link iPhone Safari me turant open ho jayega!
              </span>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 pb-5">
          <button
            onClick={onClose}
            className="w-full px-5 py-3 rounded-full text-sm font-semibold bg-accent text-accent-text active:scale-95 transition-all"
          >
            Samajh Gaya (Close)
          </button>
        </div>
      </div>
    </div>
  );
}
