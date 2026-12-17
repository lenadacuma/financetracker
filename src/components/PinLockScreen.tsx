import React, { useState } from 'react';
import { ArrowLeft, Delete, Fingerprint, Lock } from 'lucide-react';
import { useFinance } from '../context/FinanceContext';
import { KawaiiAvatar } from './KawaiiAvatars';

export const PinLockScreen: React.FC = () => {
  const { pendingProfile, unlockPendingProfile, unlockPendingWithBiometric, openProfileSelector } =
    useFinance();
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [checking, setChecking] = useState(false);

  if (!pendingProfile) return null;

  const handleVerify = async (code: string) => {
    setChecking(true);
    setError('');
    const ok = await unlockPendingProfile(code);
    setChecking(false);
    if (!ok) {
      setError('Incorrect PIN. Please try again.');
      setPin('');
    }
  };

  const pushDigit = (d: string) => {
    if (pin.length >= 6) return;
    setError('');
    setPin((prev) => prev + d);
  };

  return (
    <div className="min-h-screen bg-[#F3EDFA] dark:bg-[#171320] flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-sm kawaii-card p-6 sm:p-8 text-center">
        <button
          type="button"
          onClick={openProfileSelector}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#75658E] dark:text-[#BEB2D4] hover:text-[#514466] dark:hover:text-[#F5F0FC] mb-5"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Switch Profile</span>
        </button>

        <div className="flex flex-col items-center">
          <KawaiiAvatar avatarId={pendingProfile.avatarId} size={72} />
          <h1 className="mt-3 font-display text-2xl font-bold text-[#514466] dark:text-[#F5F0FC]">
            {pendingProfile.name}
          </h1>
          <p className="mt-1 inline-flex items-center gap-1.5 text-xs text-[#75658E] dark:text-[#BEB2D4]">
            <Lock className="h-3.5 w-3.5" />
            <span>Enter your 4 to 6 digit profile PIN</span>
          </p>
        </div>

        {/* PIN dots */}
        <div className="mt-6 flex items-center justify-center gap-3 min-h-[24px]">
          {Array.from({ length: Math.max(4, pin.length) }).map((_, idx) => (
            <span
              key={idx}
              className={`h-3.5 w-3.5 rounded-full transition-all ${
                idx < pin.length
                  ? 'bg-[#A58BCB] scale-110'
                  : 'bg-[#C8B6E8]/35 dark:bg-[#2C243D]'
              }`}
            />
          ))}
        </div>

        {error && (
          <p className="mt-3 text-xs font-medium text-[#B84A62] dark:text-[#F28FA4]">{error}</p>
        )}

        {/* Numpad */}
        <div className="mt-6 grid grid-cols-3 gap-2.5">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
            <button
              key={digit}
              type="button"
              onClick={() => pushDigit(digit)}
              className="h-13 rounded-2xl bg-[#F3EDFA] dark:bg-[#2C243D] font-numeric text-lg font-semibold text-[#514466] dark:text-[#F5F0FC] transition hover:bg-[#EAE0F6] dark:hover:bg-[#352C49] active:scale-95"
            >
              {digit}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setPin('')}
            className="h-13 rounded-2xl text-xs font-semibold text-[#75658E] dark:text-[#BEB2D4] hover:bg-[#F3EDFA] dark:hover:bg-[#2C243D]"
          >
            Clear
          </button>
          <button
            type="button"
            onClick={() => pushDigit('0')}
            className="h-13 rounded-2xl bg-[#F3EDFA] dark:bg-[#2C243D] font-numeric text-lg font-semibold text-[#514466] dark:text-[#F5F0FC] transition hover:bg-[#EAE0F6] dark:hover:bg-[#352C49] active:scale-95"
          >
            0
          </button>
          <button
            type="button"
            onClick={() => setPin((p) => p.slice(0, -1))}
            aria-label="Backspace"
            className="h-13 rounded-2xl flex items-center justify-center text-[#514466] dark:text-[#F5F0FC] hover:bg-[#F3EDFA] dark:hover:bg-[#2C243D]"
          >
            <Delete className="h-5 w-5" />
          </button>
        </div>

        <button
          type="button"
          disabled={pin.length < 4 || checking}
          onClick={() => handleVerify(pin)}
          className="mt-5 w-full rounded-xl bg-[#A58BCB] py-3 text-sm font-semibold text-white transition hover:bg-[#8E72B8] disabled:opacity-45 min-h-[48px]"
        >
          {checking ? 'Checking...' : 'Unlock Profile'}
        </button>

        {pendingProfile.biometricEnabled && (
          <button
            type="button"
            onClick={unlockPendingWithBiometric}
            className="mt-3 w-full inline-flex items-center justify-center gap-2 rounded-xl border border-[#A58BCB]/40 py-2.5 text-sm font-semibold text-[#514466] dark:text-[#F5F0FC] hover:bg-[#F3EDFA] dark:hover:bg-[#2C243D] min-h-[44px]"
          >
            <Fingerprint className="h-4 w-4 text-[#A58BCB]" />
            <span>Use Device Biometrics</span>
          </button>
        )}
      </div>
    </div>
  );
};
