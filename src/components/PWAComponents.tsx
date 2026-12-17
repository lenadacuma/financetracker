import React, { useState } from 'react';
import { Download, Smartphone, WifiOff, X } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC<{ variant?: 'compact' | 'card' }> = ({
  variant = 'compact',
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) return null;

  const handleClick = async () => {
    if (isInstallable) {
      await install();
    } else {
      setShowGuide(true);
    }
  };

  return (
    <>
      {variant === 'card' ? (
        <button
          type="button"
          onClick={handleClick}
          className="w-full flex items-center justify-between gap-3 rounded-2xl bg-[#EAE0F6]/70 dark:bg-[#2C243D] px-4 py-3.5 text-left transition hover:bg-[#EAE0F6] dark:hover:bg-[#352C49] min-h-[48px]"
        >
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#A58BCB] text-white">
              <Smartphone className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-semibold text-[#514466] dark:text-[#F5F0FC]">
                {isInstallable ? 'Install bimoriee on Device' : 'Add bimoriee to Home Screen'}
              </p>
              <p className="text-xs text-[#75658E] dark:text-[#BEB2D4]">
                Works offline as a standalone mobile app
              </p>
            </div>
          </div>
          <Download className="h-4 w-4 shrink-0 text-[#A58BCB]" />
        </button>
      ) : (
        <button
          type="button"
          onClick={handleClick}
          className="inline-flex items-center gap-2 rounded-xl bg-[#A58BCB] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#8E72B8] whitespace-nowrap shrink-0 min-h-[40px]"
        >
          <Download className="h-3.5 w-3.5" />
          <span>Install App</span>
        </button>
      )}

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#171320]/60 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-guide-title"
        >
          <div className="w-full max-w-sm rounded-3xl bg-[#FFFCFF] dark:bg-[#221C30] p-6 shadow-xl border border-[#514466]/10 dark:border-[#C8B6E8]/15">
            <div className="flex items-center justify-between gap-2">
              <h3
                id="pwa-guide-title"
                className="font-display text-lg font-bold text-[#514466] dark:text-[#F5F0FC]"
              >
                {isIOS ? 'Install on iPhone or iPad' : 'Install on Android or Desktop'}
              </h3>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="Close install guide"
                className="flex h-10 w-10 items-center justify-center rounded-xl text-[#75658E] hover:bg-[#F3EDFA] dark:text-[#BEB2D4] dark:hover:bg-[#2C243D]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {isIOS ? (
              <ol className="mt-3 space-y-2 text-sm text-[#75658E] dark:text-[#BEB2D4] list-decimal pl-5">
                <li>Tap the Share button in Safari.</li>
                <li>Scroll down and tap Add to Home Screen.</li>
                <li>Tap Add to launch bimoriee offline like a native app.</li>
              </ol>
            ) : (
              <ol className="mt-3 space-y-2 text-sm text-[#75658E] dark:text-[#BEB2D4] list-decimal pl-5">
                <li>Open your browser menu (three dots in Chrome or Edge on Android).</li>
                <li>Choose Install app or Add to Home screen.</li>
                <li>bimoriee runs offline with all profiles saved locally on your device.</li>
              </ol>
            )}
            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-5 w-full rounded-xl bg-[#A58BCB] py-2.5 text-sm font-semibold text-white transition hover:bg-[#8E72B8] min-h-[44px]"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-20 lg:bottom-5 left-4 z-50 flex items-center gap-2 rounded-xl bg-[#514466] dark:bg-[#C8B6E8] px-3.5 py-2 text-xs font-medium text-white dark:text-[#171320] shadow-lg"
    >
      <WifiOff className="h-3.5 w-3.5" />
      <span>Offline mode · Local storage active</span>
    </div>
  );
};
