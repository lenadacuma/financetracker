import React, { useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Moon, Sun, Upload } from 'lucide-react';
import { ILLUSTRATIONS } from '../assets/illustrations';
import { KAWAII_AVATARS, KawaiiAvatar } from './KawaiiAvatars';
import { PROFILE_THEME_COLORS } from '../db/defaults';
import { useFinance } from '../context/FinanceContext';
import { addMonthsISO, todayISO } from '../utils/finance';

export const OnboardingFlow: React.FC = () => {
  const { createProfile, restoreBackup, settings, toggleTheme, showToast } = useFinance();
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [name, setName] = useState('');
  const [avatarId, setAvatarId] = useState('bunny');
  const [themeColor, setThemeColor] = useState<string>(PROFILE_THEME_COLORS[0].hex);
  const [pin, setPin] = useState('');
  const [monthlyBudget, setMonthlyBudget] = useState('');
  const [dailyLimit, setDailyLimit] = useState('');
  const [goalName, setGoalName] = useState('');
  const [goalTarget, setGoalTarget] = useState('');
  const [goalDate, setGoalDate] = useState(addMonthsISO(todayISO(), 6));
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const handleNextFromProfile = () => {
    setError('');
    if (!name.trim()) {
      setError('Please enter your display name to continue.');
      return;
    }
    if (pin && !/^\d{4,6}$/.test(pin)) {
      setError('Optional PIN must be 4 to 6 numbers.');
      return;
    }
    setStep(3);
  };

  const handleFinish = async (skipOptional = false) => {
    setError('');
    setSubmitting(true);
    try {
      const mBudget = !skipOptional && monthlyBudget ? Number(monthlyBudget) : 0;
      const dLimit = !skipOptional && dailyLimit ? Number(dailyLimit) : 0;
      const gTarget = !skipOptional && goalTarget ? Number(goalTarget) : 0;

      if (mBudget < 0 || dLimit < 0 || gTarget < 0) {
        setError('Amounts must be positive numbers.');
        setSubmitting(false);
        return;
      }

      await createProfile({
        name: name.trim(),
        avatarId,
        themeColor,
        isDefault: true,
        pin: pin || undefined,
        dailySpendingLimit: dLimit,
        initialMonthlyBudget: mBudget > 0 ? mBudget : undefined,
        initialGoal:
          !skipOptional && goalName.trim() && gTarget > 0
            ? { name: goalName.trim(), targetAmount: gTarget, targetDate: goalDate }
            : undefined,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create profile.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRestoreFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      await restoreBackup(parsed, 'merge');
      window.location.reload();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Invalid backup JSON file.', 'error');
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div className="min-h-screen bg-[#F3EDFA] dark:bg-[#171320] flex flex-col">
      <header className="w-full max-w-5xl mx-auto px-6 py-4 flex items-center justify-between gap-4">
        <span className="font-display text-2xl font-bold tracking-tight text-[#514466] dark:text-[#F5F0FC]">
          bimoriee
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold text-[#75658E] dark:text-[#BEB2D4] hover:bg-[#EAE0F6] dark:hover:bg-[#2C243D] transition min-h-[40px]"
          >
            <Upload className="h-3.5 w-3.5" />
            <span>Restore Backup</span>
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json"
            onChange={handleRestoreFile}
            className="hidden"
          />
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle theme"
            className="flex h-10 w-10 items-center justify-center rounded-xl text-[#514466] dark:text-[#F5F0FC] hover:bg-[#EAE0F6] dark:hover:bg-[#2C243D] transition"
          >
            {settings.theme === 'light' ? <Moon className="h-5 w-5" /> : <Sun className="h-5 w-5" />}
          </button>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-6">
        <div className="w-full max-w-3xl kawaii-card p-6 sm:p-10">
          {/* Progress indicator */}
          <div className="flex items-center justify-between mb-6 text-xs text-[#75658E] dark:text-[#BEB2D4]">
            <span>Step {step} of 3</span>
            <div className="flex items-center gap-2">
              {[1, 2, 3].map((n) => (
                <span
                  key={n}
                  className={`h-2 rounded-full transition-all ${
                    step >= n ? 'w-8 bg-[#A58BCB]' : 'w-3 bg-[#C8B6E8]/40 dark:bg-[#2C243D]'
                  }`}
                />
              ))}
            </div>
          </div>

          {step === 1 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
              <div className="flex justify-center">
                <div className="w-60 h-60 sm:w-64 sm:h-64 rounded-3xl overflow-hidden bg-[#F3EDFA] dark:bg-[#2C243D] border border-[#514466]/10 dark:border-[#C8B6E8]/15">
                  <img
                    src={ILLUSTRATIONS.mascotPiggy}
                    alt="bimoriee kawaii bunny mascot with pastel lavender piggy bank"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                </div>
              </div>
              <div>
                <p className="text-xs font-semibold text-[#A58BCB] mb-2">
                  Offline-First Personal Finance Diary
                </p>
                <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#514466] dark:text-[#F5F0FC] leading-tight">
                  Welcome to bimoriee
                </h1>
                <p className="mt-3 text-sm sm:text-base text-[#75658E] dark:text-[#BEB2D4] leading-relaxed">
                  A little space for your money, your goals, and your growth. Track Philippine Peso
                  income, expenses, budgets, savings jars, and mindful challenges right on your
                  device.
                </p>
                <ul className="mt-5 space-y-2 text-sm text-[#514466] dark:text-[#F5F0FC]">
                  <li className="flex items-center gap-2.5">
                    <Check className="h-4 w-4 text-[#3E8E6E] dark:text-[#7EDAB2] shrink-0" />
                    <span>No email, password, or internet needed</span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <Check className="h-4 w-4 text-[#3E8E6E] dark:text-[#7EDAB2] shrink-0" />
                    <span>Multiple isolated local profiles on one device</span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <Check className="h-4 w-4 text-[#3E8E6E] dark:text-[#7EDAB2] shrink-0" />
                    <span>Export real PDF, Excel, CSV, and JSON backups</span>
                  </li>
                </ul>
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="mt-7 w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-[#A58BCB] px-7 py-3 text-sm font-semibold text-white transition hover:bg-[#8E72B8] active:scale-[0.98] min-h-[48px]"
                >
                  <span>Create My Profile</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-6">
              <div>
                <h2 className="font-display text-2xl font-bold text-[#514466] dark:text-[#F5F0FC]">
                  Set up your local profile
                </h2>
                <p className="mt-1 text-sm text-[#75658E] dark:text-[#BEB2D4]">
                  Your profile stays strictly on this device. You can add more profiles anytime.
                </p>
              </div>

              <div className="flex items-center gap-4">
                <KawaiiAvatar avatarId={avatarId} size={68} />
                <div className="flex-1">
                  <label className="block text-xs font-semibold text-[#75658E] dark:text-[#BEB2D4] mb-1.5">
                    What should bimoriee call you?
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    maxLength={32}
                    placeholder="Enter your display name"
                    className="w-full rounded-xl border border-[#514466]/15 dark:border-[#C8B6E8]/20 bg-[#F3EDFA]/50 dark:bg-[#2C243D] px-4 py-3 text-sm text-[#514466] dark:text-[#F5F0FC] focus:outline-none focus:ring-2 focus:ring-[#A58BCB]"
                    autoFocus
                  />
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold text-[#75658E] dark:text-[#BEB2D4] mb-2">
                  Pick a kawaii avatar
                </p>
                <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
                  {KAWAII_AVATARS.map((av) => (
                    <button
                      key={av.id}
                      type="button"
                      onClick={() => setAvatarId(av.id)}
                      className={`flex flex-col items-center gap-1 rounded-2xl p-2 transition border ${
                        avatarId === av.id
                          ? 'border-[#A58BCB] bg-[#F3EDFA] dark:bg-[#352C49] ring-2 ring-[#A58BCB]/40'
                          : 'border-transparent hover:bg-[#F3EDFA]/60 dark:hover:bg-[#2C243D]'
                      }`}
                    >
                      <KawaiiAvatar avatarId={av.id} size={40} />
                      <span className="text-[10px] font-medium text-[#514466] dark:text-[#F5F0FC]">
                        {av.label.split(' ')[1]}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <p className="text-xs font-semibold text-[#75658E] dark:text-[#BEB2D4] mb-2">
                    Profile color
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {PROFILE_THEME_COLORS.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => setThemeColor(c.hex)}
                        className={`flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium border transition min-h-[40px] ${
                          themeColor === c.hex
                            ? 'border-[#514466] dark:border-[#F5F0FC] bg-[#F3EDFA] dark:bg-[#352C49]'
                            : 'border-[#514466]/12 dark:border-[#C8B6E8]/15'
                        }`}
                      >
                        <span
                          className="h-3.5 w-3.5 rounded-full"
                          style={{ backgroundColor: c.hex }}
                        />
                        <span>{c.name.split(' ')[1]}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#75658E] dark:text-[#BEB2D4] mb-2">
                    Optional Profile PIN (4–6 digits)
                  </label>
                  <input
                    type="password"
                    inputMode="numeric"
                    maxLength={6}
                    value={pin}
                    onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))}
                    placeholder="Optional lock code"
                    className="w-full rounded-xl border border-[#514466]/15 dark:border-[#C8B6E8]/20 bg-[#F3EDFA]/50 dark:bg-[#2C243D] px-3.5 py-2.5 text-sm font-numeric text-[#514466] dark:text-[#F5F0FC] focus:outline-none focus:ring-2 focus:ring-[#A58BCB]"
                  />
                </div>
              </div>

              {error && (
                <p className="text-xs font-medium text-[#B84A62] dark:text-[#F28FA4]">{error}</p>
              )}

              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-sm font-semibold text-[#75658E] dark:text-[#BEB2D4] hover:bg-[#F3EDFA] dark:hover:bg-[#2C243D] min-h-[44px]"
                >
                  <ArrowLeft className="h-4 w-4" />
                  <span>Back</span>
                </button>
                <button
                  type="button"
                  onClick={handleNextFromProfile}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#A58BCB] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#8E72B8] min-h-[44px]"
                >
                  <span>Continue</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-6">
              <div>
                <h2 className="font-display text-2xl font-bold text-[#514466] dark:text-[#F5F0FC]">
                  Currency & optional starter plan
                </h2>
                <p className="mt-1 text-sm text-[#75658E] dark:text-[#BEB2D4]">
                  Currency is set to Philippine Peso (PHP · ₱). Everything below is optional—skip
                  anytime.
                </p>
              </div>

              <div className="rounded-2xl bg-[#F3EDFA] dark:bg-[#2C243D] p-4 flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium text-[#75658E] dark:text-[#BEB2D4]">
                    Active Currency
                  </p>
                  <p className="font-display text-base font-bold text-[#514466] dark:text-[#F5F0FC]">
                    Philippine Peso (PHP · ₱)
                  </p>
                </div>
                <span className="font-numeric text-lg font-bold text-[#A58BCB]">₱1,000.00</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#75658E] dark:text-[#BEB2D4] mb-1.5">
                    Optional Monthly Budget (₱)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={monthlyBudget}
                    onChange={(e) => setMonthlyBudget(e.target.value)}
                    placeholder="e.g., 15000"
                    className="w-full rounded-xl border border-[#514466]/15 dark:border-[#C8B6E8]/20 bg-[#F3EDFA]/50 dark:bg-[#2C243D] px-3.5 py-2.5 text-sm font-numeric text-[#514466] dark:text-[#F5F0FC] focus:outline-none focus:ring-2 focus:ring-[#A58BCB]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#75658E] dark:text-[#BEB2D4] mb-1.5">
                    Optional Daily Spending Limit (₱)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={dailyLimit}
                    onChange={(e) => setDailyLimit(e.target.value)}
                    placeholder="e.g., 400"
                    className="w-full rounded-xl border border-[#514466]/15 dark:border-[#C8B6E8]/20 bg-[#F3EDFA]/50 dark:bg-[#2C243D] px-3.5 py-2.5 text-sm font-numeric text-[#514466] dark:text-[#F5F0FC] focus:outline-none focus:ring-2 focus:ring-[#A58BCB]"
                  />
                </div>
              </div>

              <div className="pt-2 border-t border-[#514466]/10 dark:border-[#C8B6E8]/12 space-y-3">
                <p className="text-xs font-semibold text-[#75658E] dark:text-[#BEB2D4]">
                  Optional First Savings Goal
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <input
                    type="text"
                    value={goalName}
                    onChange={(e) => setGoalName(e.target.value)}
                    placeholder="Goal name (e.g., Emergency Fund)"
                    className="rounded-xl border border-[#514466]/15 dark:border-[#C8B6E8]/20 bg-[#F3EDFA]/50 dark:bg-[#2C243D] px-3.5 py-2.5 text-sm text-[#514466] dark:text-[#F5F0FC] focus:outline-none focus:ring-2 focus:ring-[#A58BCB]"
                  />
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={goalTarget}
                    onChange={(e) => setGoalTarget(e.target.value)}
                    placeholder="Target amount (₱)"
                    className="rounded-xl border border-[#514466]/15 dark:border-[#C8B6E8]/20 bg-[#F3EDFA]/50 dark:bg-[#2C243D] px-3.5 py-2.5 text-sm font-numeric text-[#514466] dark:text-[#F5F0FC] focus:outline-none focus:ring-2 focus:ring-[#A58BCB]"
                  />
                  <input
                    type="date"
                    value={goalDate}
                    onChange={(e) => setGoalDate(e.target.value)}
                    className="rounded-xl border border-[#514466]/15 dark:border-[#C8B6E8]/20 bg-[#F3EDFA]/50 dark:bg-[#2C243D] px-3.5 py-2.5 text-sm text-[#514466] dark:text-[#F5F0FC] focus:outline-none focus:ring-2 focus:ring-[#A58BCB]"
                  />
                </div>
              </div>

              {error && (
                <p className="text-xs font-medium text-[#B84A62] dark:text-[#F28FA4]">{error}</p>
              )}

              <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-sm font-semibold text-[#75658E] dark:text-[#BEB2D4] hover:bg-[#F3EDFA] dark:hover:bg-[#2C243D] min-h-[44px]"
                >
                  <ArrowLeft className="h-4 w-4" />
                  <span>Back</span>
                </button>
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => handleFinish(true)}
                    className="rounded-xl border border-[#514466]/15 dark:border-[#C8B6E8]/20 px-5 py-2.5 text-sm font-semibold text-[#75658E] dark:text-[#BEB2D4] hover:bg-[#F3EDFA] dark:hover:bg-[#2C243D] min-h-[44px]"
                  >
                    Skip Optional Setup
                  </button>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => handleFinish(false)}
                    className="rounded-xl bg-[#A58BCB] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#8E72B8] disabled:opacity-50 min-h-[44px]"
                  >
                    {submitting ? 'Opening Diary...' : 'Start Using bimoriee'}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
};
