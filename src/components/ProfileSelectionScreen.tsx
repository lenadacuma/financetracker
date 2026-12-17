import React, { useRef, useState } from 'react';
import { Lock, Moon, Plus, Sun, Upload } from 'lucide-react';
import { useFinance } from '../context/FinanceContext';
import { KawaiiAvatar } from './KawaiiAvatars';
import { ProfileFormModal } from './ProfileFormModal';
import { PWAInstallButton } from './PWAComponents';

export const ProfileSelectionScreen: React.FC = () => {
  const {
    profiles,
    selectProfile,
    createProfile,
    restoreBackup,
    settings,
    toggleTheme,
    showToast,
  } = useFinance();
  const [showCreate, setShowCreate] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const handleRestore = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text());
      await restoreBackup(parsed, 'merge');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Invalid backup file.', 'error');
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
          <PWAInstallButton variant="compact" />
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold text-[#75658E] dark:text-[#BEB2D4] hover:bg-[#EAE0F6] dark:hover:bg-[#2C243D] min-h-[40px]"
          >
            <Upload className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Import Backup</span>
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json"
            onChange={handleRestore}
            className="hidden"
          />
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle theme"
            className="flex h-10 w-10 items-center justify-center rounded-xl text-[#514466] dark:text-[#F5F0FC] hover:bg-[#EAE0F6] dark:hover:bg-[#2C243D]"
          >
            {settings.theme === 'light' ? <Moon className="h-5 w-5" /> : <Sun className="h-5 w-5" />}
          </button>
        </div>
      </header>

      <main className="flex-1 flex flex-col items-center justify-center px-4 py-8">
        <div className="w-full max-w-3xl text-center">
          <p className="text-xs font-semibold text-[#A58BCB]">
            Local Offline Profiles · Philippine Peso (₱)
          </p>
          <h1 className="mt-2 font-display text-3xl sm:text-4xl font-bold text-[#514466] dark:text-[#F5F0FC]">
            Who&apos;s using bimoriee today?
          </h1>
          <p className="mt-2 text-sm text-[#75658E] dark:text-[#BEB2D4]">
            Each profile keeps its own private transactions, budgets, savings jars, and reports.
          </p>

          <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            {profiles.map((prof) => (
              <div
                key={prof.id}
                className="kawaii-card p-5 flex flex-col items-center text-center transition hover:-translate-y-0.5"
              >
                <div
                  className="p-1 rounded-full mb-3"
                  style={{ border: `2px solid ${prof.themeColor}` }}
                >
                  <KawaiiAvatar avatarId={prof.avatarId} size={68} />
                </div>
                <h2 className="font-display text-lg font-bold text-[#514466] dark:text-[#F5F0FC] truncate max-w-full">
                  {prof.name}
                </h2>
                <div className="mt-1 flex items-center justify-center gap-1.5 text-xs text-[#75658E] dark:text-[#BEB2D4]">
                  {prof.isDefault && <span>Default</span>}
                  {prof.isDefault && prof.pinHash && <span aria-hidden="true">·</span>}
                  {prof.pinHash && (
                    <span className="inline-flex items-center gap-1">
                      <Lock className="h-3 w-3" />
                      PIN locked
                    </span>
                  )}
                  {!prof.isDefault && !prof.pinHash && <span>Local Diary</span>}
                </div>
                <button
                  type="button"
                  onClick={() => selectProfile(prof)}
                  style={{ backgroundColor: prof.themeColor }}
                  className="mt-4 w-full rounded-xl py-2.5 px-4 text-sm font-semibold text-white transition hover:opacity-90 active:scale-[0.98] min-h-[44px]"
                >
                  Open Profile
                </button>
              </div>
            ))}

            <button
              type="button"
              onClick={() => setShowCreate(true)}
              className="rounded-3xl border-2 border-dashed border-[#A58BCB]/45 bg-[#FFFCFF]/60 dark:bg-[#221C30]/60 p-6 flex flex-col items-center justify-center text-center transition hover:bg-[#FFFCFF] dark:hover:bg-[#221C30] min-h-[210px]"
            >
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#F3EDFA] dark:bg-[#2C243D] text-[#A58BCB] mb-3">
                <Plus className="h-7 w-7" />
              </div>
              <span className="font-display text-base font-bold text-[#514466] dark:text-[#F5F0FC]">
                Create New Profile
              </span>
              <span className="mt-1 text-xs text-[#75658E] dark:text-[#BEB2D4]">
                No email or login required
              </span>
            </button>
          </div>
        </div>
      </main>

      <ProfileFormModal
        open={showCreate}
        onClose={() => setShowCreate(false)}
        onSave={async (data) => {
          await createProfile(data);
        }}
      />
    </div>
  );
};
