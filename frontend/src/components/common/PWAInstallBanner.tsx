import React, { useState, useEffect } from 'react';
import { Smartphone, Download, X } from 'lucide-react';
import { soundFX } from '../../services/sound';

export const PWAInstallBanner: React.FC = () => {
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [isDismissed, setIsDismissed] = useState(false);
  const [isInstalled, setIsInstalled] = useState(false);

  useEffect(() => {
    // Check if already installed
    if (window.matchMedia('(display-mode: standalone)').matches) {
      setIsInstalled(true);
      return;
    }

    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };

    window.addEventListener('beforeinstallprompt', handler);

    window.addEventListener('appinstalled', () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
    });

    return () => {
      window.removeEventListener('beforeinstallprompt', handler);
    };
  }, []);

  const handleInstallClick = async () => {
    if (!deferredPrompt) return;
    soundFX.playClick();
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      soundFX.playWin();
      setIsInstalled(true);
    }
    setDeferredPrompt(null);
  };

  if (isInstalled || isDismissed || !deferredPrompt) {
    return null;
  }

  return (
    <aside aria-label="ติดตั้งแอปพลิเคชัน" className="fixed bottom-20 left-4 right-4 sm:left-auto sm:right-6 sm:bottom-6 sm:max-w-md z-40 animate-slideUp">
      <div className="bg-darkbrown/95 backdrop-blur-md text-white p-4 rounded-3xl border border-stone-700 shadow-2xl flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-brand-500/20 text-brand-400 flex items-center justify-center shrink-0 border border-brand-500/30">
            <Smartphone className="w-5 h-5 text-brand-400" />
          </div>
          <div>
            <h5 className="font-extrabold text-xs font-thai text-white leading-tight">
              ติดตั้งแอป กินไรดี บางแสน
            </h5>
            <p className="text-[11px] text-stone-300 mt-0.5">
              ใช้งานเร็วแบบแอปมือถือ สุ่มได้ทันที
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            onClick={handleInstallClick}
            className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-brand-600 to-amber-600 hover:from-brand-700 hover:to-amber-700 text-white font-extrabold text-xs shadow-sm flex items-center gap-1 transition-all"
          >
            <Download className="w-3.5 h-3.5" />
            <span>ติดตั้ง</span>
          </button>
          <button
            onClick={() => {
              soundFX.playClick();
              setIsDismissed(true);
            }}
            className="p-1.5 rounded-xl hover:bg-white/10 text-stone-400 hover:text-white transition-colors"
            title="ปิดการแจ้งเตือน"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
    </aside>
  );
};

