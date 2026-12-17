import React, { useRef, useState } from 'react';
import {
  Award,
  CalendarDays,
  Check,
  Download,
  Edit2,
  Eye,
  EyeOff,
  Fingerprint,
  FolderCog,
  Heart,
  Lock,
  Moon,
  Plus,
  Settings,
  Shield,
  Star,
  Sun,
  Trash2,
  Upload,
  Users,
  X,
} from 'lucide-react';
import { useFinance } from '../context/FinanceContext';
import { CalendarView } from './CalendarView';
import { WishlistView } from './WishlistView';
import { KawaiiAvatar } from '../components/KawaiiAvatars';
import { CategoryIcon } from '../components/CategoryIcon';
import { ProfileFormModal } from '../components/ProfileFormModal';
import { PWAInstallButton } from '../components/PWAComponents';
import { ILLUSTRATIONS } from '../assets/illustrations';
import { CATEGORY_COLORS, CATEGORY_ICONS } from '../db/defaults';
import { Category, CategoryType, DateFormatOption, UserProfile } from '../db/types';
import { ImportSummary } from '../db/database';
import { formatDateDisplay } from '../utils/finance';

export const MoreHubView: React.FC = () => {
  const {
    bundle,
    profiles,
    settings,
    openProfileSelector,
    selectProfile,
    createProfile,
    updateProfile,
    deleteProfile,
    toggleTheme,
    toggleHideAmounts,
    updateAppSettings,
    saveCategory,
    deleteCategory,
    downloadBackup,
    restoreBackup,
    showToast,
    askConfirm,
  } = useFinance();

  const [section, setSection] = useState<
    'calendar' | 'wishlist' | 'achievements' | 'categories' | 'settings'
  >('settings');

  // Profile modals
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [editingProfile, setEditingProfile] = useState<UserProfile | null>(null);

  // PIN management
  const [pinInput, setPinInput] = useState('');
  const [pinConfirm, setPinConfirm] = useState('');

  // Custom category modal
  const [catModalOpen, setCatModalOpen] = useState(false);
  const [editingCat, setEditingCat] = useState<Category | null>(null);
  const [catName, setCatName] = useState('');
  const [catType, setCatType] = useState<CategoryType>('expense');
  const [catIcon, setCatIcon] = useState('Tag');
  const [catColor, setCatColor] = useState<string>(CATEGORY_COLORS[0]);

  // Reassign modal for deleting in-use categories
  const [reassignState, setReassignState] = useState<{
    category: Category;
    inUseCount: number;
    targetId: string;
  } | null>(null);

  // Backup restore
  const [importMode, setImportMode] = useState<'merge' | 'duplicate_as_new'>('merge');
  const [importSummary, setImportSummary] = useState<ImportSummary | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  if (!bundle) return null;
  const { profile } = bundle;

  const openCatModal = (existing?: Category) => {
    if (existing) {
      setEditingCat(existing);
      setCatName(existing.name);
      setCatType(existing.type);
      setCatIcon(existing.icon);
      setCatColor(existing.color);
    } else {
      setEditingCat(null);
      setCatName('');
      setCatType('expense');
      setCatIcon('Tag');
      setCatColor(CATEGORY_COLORS[0]);
    }
    setCatModalOpen(true);
  };

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!catName.trim()) return;
    await saveCategory(
      { name: catName, type: catType, icon: catIcon, color: catColor },
      editingCat?.id
    );
    setCatModalOpen(false);
  };

  const handleDeleteCategoryAttempt = async (cat: Category) => {
    const res = await deleteCategory(cat.id);
    if (res.inUseCount > 0) {
      const sameTypeOthers = bundle.categories.filter(
        (c) => c.type === cat.type && c.id !== cat.id
      );
      if (sameTypeOthers.length === 0) {
        showToast('Cannot delete the last category of this type while records reference it.', 'error');
        return;
      }
      setReassignState({
        category: cat,
        inUseCount: res.inUseCount,
        targetId: sameTypeOthers[0].id,
      });
    }
  };

  const handleSetPin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\d{4,6}$/.test(pinInput)) {
      showToast('PIN must be 4 to 6 digits.', 'error');
      return;
    }
    if (pinInput !== pinConfirm) {
      showToast('PINs do not match.', 'error');
      return;
    }
    await updateProfile(profile.id, { newPin: pinInput });
    setPinInput('');
    setPinConfirm('');
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text());
      const summary = await restoreBackup(parsed, importMode);
      setImportSummary(summary);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Invalid backup file.', 'error');
    } finally {
      e.target.value = '';
    }
  };

  const handleToggleNotifications = async () => {
    if (!settings.notificationsEnabled && typeof Notification !== 'undefined') {
      const perm = await Notification.requestPermission();
      if (perm !== 'granted') {
        showToast('Browser notifications were not granted.', 'info');
        return;
      }
    }
    await updateAppSettings({ notificationsEnabled: !settings.notificationsEnabled });
    showToast(
      !settings.notificationsEnabled
        ? 'Bill reminder notifications enabled.'
        : 'Notifications paused.',
      'info'
    );
  };

  const unlockedCount = bundle.achievements.filter((a) => a.unlocked).length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#514466] dark:text-[#F5F0FC]">
          More & Settings
        </h1>
        <p className="text-xs text-[#75658E] dark:text-[#BEB2D4] mt-0.5">
          Calendar, wishlist, achievements, categories, profiles, security, and backups
        </p>
      </div>

      {/* Sub-navigation */}
      <div className="flex items-center gap-1 p-1 rounded-2xl bg-[#EAE0F6]/70 dark:bg-[#221C30] overflow-x-auto">
        {(
          [
            ['settings', 'Settings & Profiles', Settings],
            ['calendar', 'Calendar', CalendarDays],
            ['wishlist', 'Wishlist', Heart],
            ['achievements', `Achievements (${unlockedCount}/${bundle.achievements.length})`, Award],
            ['categories', 'Categories', FolderCog],
          ] as const
        ).map(([id, label, Icon]) => (
          <button
            key={id}
            type="button"
            onClick={() => setSection(id)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition whitespace-nowrap shrink-0 min-h-[40px] ${
              section === id
                ? 'bg-[#FFFCFF] dark:bg-[#352C49] text-[#514466] dark:text-[#F5F0FC] shadow-sm'
                : 'text-[#75658E] dark:text-[#BEB2D4] hover:text-[#514466] dark:hover:text-[#F5F0FC]'
            }`}
          >
            <Icon className="h-3.5 w-3.5" />
            <span>{label}</span>
          </button>
        ))}
      </div>

      {/* CALENDAR */}
      {section === 'calendar' && <CalendarView />}

      {/* WISHLIST */}
      {section === 'wishlist' && <WishlistView />}

      {/* ACHIEVEMENTS */}
      {section === 'achievements' && (
        <div className="space-y-5">
          <div className="kawaii-card p-6 flex flex-col sm:flex-row items-center gap-5">
            <div className="h-24 w-24 rounded-3xl overflow-hidden bg-[#F3EDFA] dark:bg-[#2C243D] shrink-0">
              <img
                src={ILLUSTRATIONS.celebrationMedal}
                alt="bimoriee achievement medal"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
            </div>
            <div className="text-center sm:text-left">
              <p className="text-xs font-semibold text-[#A58BCB]">Gamified Finance Milestones</p>
              <h2 className="font-display text-2xl font-bold text-[#514466] dark:text-[#F5F0FC]">
                {unlockedCount} of {bundle.achievements.length} Badges Unlocked
              </h2>
              <p className="text-xs text-[#75658E] dark:text-[#BEB2D4] mt-1">
                Every badge unlocks automatically based on your real saved transactions, budgets,
                savings, and no-spend streaks.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {bundle.achievements.map((ach) => {
              const pct = Math.min(100, Math.round((ach.progress / ach.target) * 100));
              return (
                <div
                  key={ach.id}
                  className={`kawaii-card p-5 flex items-start gap-4 ${
                    ach.unlocked ? '' : 'opacity-80'
                  }`}
                >
                  <div
                    className={`h-12 w-12 rounded-2xl flex items-center justify-center shrink-0 ${
                      ach.unlocked
                        ? 'bg-[#A58BCB] text-white'
                        : 'bg-[#EAE0F6] dark:bg-[#2C243D] text-[#75658E] dark:text-[#BEB2D4]'
                    }`}
                  >
                    <CategoryIcon name={ach.icon} className="h-5 w-5" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-display text-base font-bold text-[#514466] dark:text-[#F5F0FC]">
                        {ach.title}
                      </h3>
                      <Star
                        className={`h-4 w-4 shrink-0 ${
                          ach.unlocked
                            ? 'text-[#E5B472] fill-[#E5B472]'
                            : 'text-[#C8B6E8]/50 dark:text-[#3A3050]'
                        }`}
                      />
                    </div>
                    <p className="text-xs text-[#75658E] dark:text-[#BEB2D4] mt-0.5">
                      {ach.description}
                    </p>
                    <div className="mt-3 h-2 w-full rounded-full bg-[#EAE0F6] dark:bg-[#2C243D] overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{
                          width: `${pct}%`,
                          backgroundColor: ach.unlocked ? '#3E8E6E' : '#A58BCB',
                        }}
                      />
                    </div>
                    <p className="mt-1.5 text-[11px] text-[#75658E] dark:text-[#BEB2D4]">
                      {ach.unlocked && ach.unlockedAt
                        ? `Unlocked on ${formatDateDisplay(ach.unlockedAt.slice(0, 10), settings.dateFormat)}`
                        : `Progress: ${ach.progress} / ${ach.target}`}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* CUSTOM CATEGORIES */}
      {section === 'categories' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-[#75658E] dark:text-[#BEB2D4]">
              Customize icons, colors, and add your own income or expense categories.
            </p>
            <button
              type="button"
              onClick={() => openCatModal()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#A58BCB] px-4 py-2 text-xs font-semibold text-white hover:bg-[#8E72B8] min-h-[40px]"
            >
              <Plus className="h-4 w-4" />
              <span>Add Category</span>
            </button>
          </div>

          {(['expense', 'income'] as const).map((ctype) => (
            <div key={ctype} className="kawaii-card p-5 space-y-3">
              <h2 className="font-display text-base font-bold text-[#514466] dark:text-[#F5F0FC] capitalize">
                {ctype} Categories
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {bundle.categories
                  .filter((c) => c.type === ctype)
                  .map((cat) => (
                    <div
                      key={cat.id}
                      className="rounded-2xl border border-[#514466]/10 dark:border-[#C8B6E8]/12 p-3 flex items-center justify-between gap-2"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div
                          className="h-9 w-9 rounded-xl flex items-center justify-center text-white shrink-0"
                          style={{ backgroundColor: cat.color }}
                        >
                          <CategoryIcon name={cat.icon} className="h-4 w-4" />
                        </div>
                        <span className="text-sm font-semibold text-[#514466] dark:text-[#F5F0FC] truncate">
                          {cat.name}
                        </span>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => openCatModal(cat)}
                          aria-label={`Edit ${cat.name}`}
                          className="p-1.5 rounded-lg text-[#75658E] hover:bg-[#F3EDFA] dark:hover:bg-[#2C243D]"
                        >
                          <Edit2 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteCategoryAttempt(cat)}
                          aria-label={`Delete ${cat.name}`}
                          className="p-1.5 rounded-lg text-[#B84A62] hover:bg-[#FCE9EE] dark:hover:bg-[#3A1E26]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* PROFILES, SECURITY, APP SETTINGS & BACKUP/RESTORE */}
      {section === 'settings' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Profile Management */}
          <section className="kawaii-card p-5 sm:p-6 space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-[#514466] dark:text-[#F5F0FC] flex items-center gap-2">
                <Users className="h-5 w-5 text-[#A58BCB]" />
                <span>Local Profiles</span>
              </h2>
              <button
                type="button"
                onClick={() => {
                  setEditingProfile(null);
                  setProfileModalOpen(true);
                }}
                className="inline-flex items-center gap-1 rounded-xl bg-[#A58BCB] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#8E72B8] min-h-[38px]"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>New Profile</span>
              </button>
            </div>

            {/* Active profile highlight */}
            <div className="rounded-2xl bg-[#F3EDFA]/80 dark:bg-[#2C243D] p-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <KawaiiAvatar avatarId={profile.avatarId} size={52} />
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold text-[#A58BCB]">Active Profile</p>
                  <p className="font-display text-base font-bold text-[#514466] dark:text-[#F5F0FC] truncate">
                    {profile.name}
                  </p>
                  <p className="text-xs text-[#75658E] dark:text-[#BEB2D4]">
                    {profile.isDefault ? 'Default profile · ' : ''}
                    {profile.pinHash ? 'PIN protected' : 'No PIN set'}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setEditingProfile(profile);
                    setProfileModalOpen(true);
                  }}
                  className="rounded-xl border border-[#514466]/15 dark:border-[#C8B6E8]/20 px-3 py-2 text-xs font-semibold min-h-[38px]"
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={openProfileSelector}
                  className="rounded-xl bg-[#A58BCB] px-3 py-2 text-xs font-semibold text-white min-h-[38px]"
                >
                  Switch
                </button>
              </div>
            </div>

            {/* All local profiles list */}
            <div className="divide-y divide-[#514466]/8 dark:divide-[#C8B6E8]/10">
              {profiles.map((p) => {
                const isActive = p.id === profile.id;
                return (
                  <div key={p.id} className="py-3 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <KawaiiAvatar avatarId={p.avatarId} size={38} />
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#514466] dark:text-[#F5F0FC] truncate">
                          {p.name} {isActive ? '(Current)' : ''}
                        </p>
                        <p className="text-xs text-[#75658E] dark:text-[#BEB2D4]">
                          {p.isDefault ? 'Default' : 'Local Profile'}
                          {p.pinHash ? ' · PIN locked' : ''}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      {!isActive && (
                        <button
                          type="button"
                          onClick={() => selectProfile(p)}
                          className="rounded-lg px-2.5 py-1.5 text-xs font-semibold text-[#A58BCB] hover:bg-[#F3EDFA] dark:hover:bg-[#2C243D]"
                        >
                          Open
                        </button>
                      )}
                      {!p.isDefault && (
                        <button
                          type="button"
                          onClick={() => updateProfile(p.id, { isDefault: true })}
                          className="rounded-lg px-2 py-1.5 text-xs text-[#75658E] hover:bg-[#F3EDFA] dark:hover:bg-[#2C243D]"
                        >
                          Make Default
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          askConfirm({
                            title: `Delete "${p.name}"?`,
                            message:
                              'Deleting this profile will permanently remove all of its transactions, budgets, savings goals, jars, wishlist items, and reports from this device. You can download a backup first.',
                            confirmLabel: 'Delete Profile',
                            danger: true,
                            secondaryActionLabel: 'Download Profile Backup First',
                            onSecondaryAction: () => downloadBackup([p.id]),
                            onConfirm: () => deleteProfile(p.id),
                          })
                        }
                        aria-label={`Delete ${p.name}`}
                        className="p-2 rounded-lg text-[#B84A62] hover:bg-[#FCE9EE] dark:hover:bg-[#3A1E26]"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Security Settings */}
          <section className="kawaii-card p-5 sm:p-6 space-y-5">
            <h2 className="font-display text-lg font-bold text-[#514466] dark:text-[#F5F0FC] flex items-center gap-2">
              <Shield className="h-5 w-5 text-[#A58BCB]" />
              <span>Security & Privacy ({profile.name})</span>
            </h2>

            <form onSubmit={handleSetPin} className="space-y-3">
              <p className="text-xs font-semibold text-[#75658E] dark:text-[#BEB2D4] flex items-center gap-1.5">
                <Lock className="h-3.5 w-3.5" />
                <span>{profile.pinHash ? 'Change Profile PIN' : 'Enable Profile PIN Protection'}</span>
              </p>
              <div className="grid grid-cols-2 gap-2.5">
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={6}
                  value={pinInput}
                  onChange={(e) => setPinInput(e.target.value.replace(/\D/g, ''))}
                  placeholder="New 4-6 digit PIN"
                  className="rounded-xl border border-[#514466]/15 dark:border-[#C8B6E8]/20 bg-[#F3EDFA]/50 dark:bg-[#2C243D] px-3 py-2 text-sm font-numeric"
                />
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={6}
                  value={pinConfirm}
                  onChange={(e) => setPinConfirm(e.target.value.replace(/\D/g, ''))}
                  placeholder="Confirm PIN"
                  className="rounded-xl border border-[#514466]/15 dark:border-[#C8B6E8]/20 bg-[#F3EDFA]/50 dark:bg-[#2C243D] px-3 py-2 text-sm font-numeric"
                />
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="submit"
                  className="rounded-xl bg-[#A58BCB] px-4 py-2 text-xs font-semibold text-white hover:bg-[#8E72B8] min-h-[40px]"
                >
                  {profile.pinHash ? 'Update PIN' : 'Enable PIN'}
                </button>
                {profile.pinHash && (
                  <button
                    type="button"
                    onClick={() => updateProfile(profile.id, { newPin: null, biometricEnabled: false })}
                    className="rounded-xl border border-[#B84A62]/30 px-4 py-2 text-xs font-semibold text-[#B84A62] dark:text-[#F28FA4] min-h-[40px]"
                  >
                    Remove PIN
                  </button>
                )}
              </div>
            </form>

            <div className="space-y-3 pt-3 border-t border-[#514466]/8 dark:border-[#C8B6E8]/10">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <Fingerprint className="h-4 w-4 text-[#A58BCB]" />
                  <div>
                    <p className="text-sm font-semibold text-[#514466] dark:text-[#F5F0FC]">
                      Biometric Unlock
                    </p>
                    <p className="text-xs text-[#75658E] dark:text-[#BEB2D4]">
                      Offer device biometric verification when PIN is enabled
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={!profile.pinHash}
                  onClick={() =>
                    updateProfile(profile.id, { biometricEnabled: !profile.biometricEnabled })
                  }
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition min-h-[36px] disabled:opacity-40 ${
                    profile.biometricEnabled
                      ? 'bg-[#3E8E6E] text-white'
                      : 'bg-[#EAE0F6] dark:bg-[#2C243D] text-[#514466] dark:text-[#F5F0FC]'
                  }`}
                >
                  {profile.biometricEnabled ? 'Enabled' : 'Off'}
                </button>
              </div>

              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  {settings.hideAmounts ? (
                    <EyeOff className="h-4 w-4 text-[#A58BCB]" />
                  ) : (
                    <Eye className="h-4 w-4 text-[#A58BCB]" />
                  )}
                  <div>
                    <p className="text-sm font-semibold text-[#514466] dark:text-[#F5F0FC]">
                      Hide Financial Amounts
                    </p>
                    <p className="text-xs text-[#75658E] dark:text-[#BEB2D4]">
                      Mask balances with ₱•••••• for privacy in public
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={toggleHideAmounts}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition min-h-[36px] ${
                    settings.hideAmounts
                      ? 'bg-[#A58BCB] text-white'
                      : 'bg-[#EAE0F6] dark:bg-[#2C243D] text-[#514466] dark:text-[#F5F0FC]'
                  }`}
                >
                  {settings.hideAmounts ? 'Hidden' : 'Visible'}
                </button>
              </div>
            </div>
          </section>

          {/* Application Settings */}
          <section className="kawaii-card p-5 sm:p-6 space-y-4">
            <h2 className="font-display text-lg font-bold text-[#514466] dark:text-[#F5F0FC]">
              Application Settings
            </h2>

            <div className="flex items-center justify-between py-2">
              <div className="flex items-center gap-2.5">
                {settings.theme === 'dark' ? (
                  <Moon className="h-4 w-4 text-[#A58BCB]" />
                ) : (
                  <Sun className="h-4 w-4 text-[#A58BCB]" />
                )}
                <div>
                  <p className="text-sm font-semibold">Theme</p>
                  <p className="text-xs text-[#75658E] dark:text-[#BEB2D4]">
                    {settings.theme === 'dark' ? 'Dark Lavender' : 'Light Pastel Lavender'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={toggleTheme}
                className="rounded-xl bg-[#EAE0F6] dark:bg-[#2C243D] px-4 py-2 text-xs font-semibold min-h-[40px]"
              >
                Switch to {settings.theme === 'dark' ? 'Light' : 'Dark'}
              </button>
            </div>

            <div className="flex items-center justify-between py-2 border-t border-[#514466]/8 dark:border-[#C8B6E8]/10">
              <div>
                <p className="text-sm font-semibold">Currency</p>
                <p className="text-xs text-[#75658E] dark:text-[#BEB2D4]">
                  Philippine Peso (PHP · ₱)
                </p>
              </div>
              <span className="font-numeric text-sm font-bold text-[#A58BCB]">PHP (₱)</span>
            </div>

            <div className="flex items-center justify-between py-2 border-t border-[#514466]/8 dark:border-[#C8B6E8]/10 gap-3">
              <div>
                <p className="text-sm font-semibold">Date Format</p>
                <p className="text-xs text-[#75658E] dark:text-[#BEB2D4]">
                  Used across history, bills, and calendar
                </p>
              </div>
              <select
                value={settings.dateFormat}
                onChange={(e) =>
                  updateAppSettings({ dateFormat: e.target.value as DateFormatOption })
                }
                className="rounded-xl border border-[#514466]/15 dark:border-[#C8B6E8]/20 bg-[#F3EDFA]/50 dark:bg-[#2C243D] px-3 py-2 text-xs font-semibold min-h-[40px]"
              >
                <option value="MMM d, yyyy">Dec 17, 2026</option>
                <option value="MM/dd/yyyy">12/17/2026</option>
                <option value="yyyy-MM-dd">2026-12-17</option>
              </select>
            </div>

            <div className="flex items-center justify-between py-2 border-t border-[#514466]/8 dark:border-[#C8B6E8]/10">
              <div>
                <p className="text-sm font-semibold">Bill Notifications</p>
                <p className="text-xs text-[#75658E] dark:text-[#BEB2D4]">
                  Device alerts when supported
                </p>
              </div>
              <button
                type="button"
                onClick={handleToggleNotifications}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold min-h-[36px] ${
                  settings.notificationsEnabled
                    ? 'bg-[#3E8E6E] text-white'
                    : 'bg-[#EAE0F6] dark:bg-[#2C243D]'
                }`}
              >
                {settings.notificationsEnabled ? 'Enabled' : 'Off'}
              </button>
            </div>

            <div className="pt-2">
              <PWAInstallButton variant="card" />
            </div>

            <div className="rounded-2xl bg-[#F3EDFA]/70 dark:bg-[#2C243D] p-4 text-xs text-[#75658E] dark:text-[#BEB2D4]">
              <p className="font-display text-sm font-bold text-[#514466] dark:text-[#F5F0FC]">
                About bimoriee
              </p>
              <p className="mt-1">
                bimoriee. A little space for your money, your goals, and your growth. All financial
                data is stored locally in IndexedDB on your device with strict per-profile
                isolation.
              </p>
            </div>
          </section>

          {/* Backup & Restore */}
          <section className="kawaii-card p-5 sm:p-6 space-y-4">
            <h2 className="font-display text-lg font-bold text-[#514466] dark:text-[#F5F0FC]">
              Backup & Restore
            </h2>
            <p className="text-xs text-[#75658E] dark:text-[#BEB2D4] leading-relaxed">
              Export your local database into a validated JSON backup file to keep a personal copy
              or transfer between devices while preserving profile separation.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => downloadBackup()}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#A58BCB] px-4 py-3 text-xs font-semibold text-white hover:bg-[#8E72B8] min-h-[44px]"
              >
                <Download className="h-4 w-4" />
                <span>Backup All Profiles</span>
              </button>
              <button
                type="button"
                onClick={() => downloadBackup([profile.id])}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#514466]/15 dark:border-[#C8B6E8]/20 px-4 py-3 text-xs font-semibold text-[#514466] dark:text-[#F5F0FC] hover:bg-[#F3EDFA] dark:hover:bg-[#2C243D] min-h-[44px]"
              >
                <Download className="h-4 w-4" />
                <span>Backup {profile.name}</span>
              </button>
            </div>

            <div className="pt-4 border-t border-[#514466]/8 dark:border-[#C8B6E8]/10 space-y-3">
              <p className="text-xs font-semibold text-[#514466] dark:text-[#F5F0FC]">
                Restore from Backup (.json)
              </p>
              <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#F3EDFA] dark:bg-[#2C243D]">
                <button
                  type="button"
                  onClick={() => setImportMode('merge')}
                  className={`rounded-lg py-2 text-xs font-semibold ${
                    importMode === 'merge'
                      ? 'bg-[#FFFCFF] dark:bg-[#3A3050] shadow-sm'
                      : 'text-[#75658E]'
                  }`}
                >
                  Safe Merge (Skip Duplicates)
                </button>
                <button
                  type="button"
                  onClick={() => setImportMode('duplicate_as_new')}
                  className={`rounded-lg py-2 text-xs font-semibold ${
                    importMode === 'duplicate_as_new'
                      ? 'bg-[#FFFCFF] dark:bg-[#3A3050] shadow-sm'
                      : 'text-[#75658E]'
                  }`}
                >
                  Import as Separate Copy
                </button>
              </div>

              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-dashed border-[#A58BCB] py-3 text-xs font-semibold text-[#514466] dark:text-[#F5F0FC] hover:bg-[#F3EDFA]/70 dark:hover:bg-[#2C243D] min-h-[46px]"
              >
                <Upload className="h-4 w-4 text-[#A58BCB]" />
                <span>Choose bimoriee Backup JSON File</span>
              </button>
              <input
                ref={fileRef}
                type="file"
                accept="application/json"
                onChange={handleImportFile}
                className="hidden"
              />

              {importSummary && (
                <div className="rounded-2xl bg-[#E5F6EE] dark:bg-[#1E352B] p-3.5 text-xs text-[#28634B] dark:text-[#A4E8C9] flex items-start gap-2">
                  <Check className="h-4 w-4 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold">Import completed successfully</p>
                    <p className="mt-0.5">
                      Profiles processed: {importSummary.profilesImported} · New transactions:{' '}
                      {importSummary.transactionsAdded} · Total records added:{' '}
                      {importSummary.recordsAdded}
                    </p>
                  </div>
                </div>
              )}
            </div>
          </section>
        </div>
      )}

      {/* Profile Create / Edit Modal */}
      <ProfileFormModal
        open={profileModalOpen}
        existing={editingProfile}
        onClose={() => setProfileModalOpen(false)}
        onSave={async (data) => {
          if (editingProfile) {
            await updateProfile(editingProfile.id, {
              name: data.name,
              avatarId: data.avatarId,
              themeColor: data.themeColor,
              isDefault: data.isDefault,
              dailySpendingLimit: data.dailySpendingLimit,
            });
          } else {
            await createProfile(data);
          }
        }}
      />

      {/* Category Modal */}
      {catModalOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#171320]/60 backdrop-blur-sm sm:p-4">
          <div className="w-full max-w-md max-h-[90vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-[#FFFCFF] dark:bg-[#221C30] p-6 shadow-2xl border border-[#514466]/12 dark:border-[#C8B6E8]/15">
            <div className="flex items-center justify-between pb-3 border-b border-[#514466]/10 dark:border-[#C8B6E8]/12">
              <h3 className="font-display text-lg font-bold">
                {editingCat ? 'Edit Category' : 'Add Custom Category'}
              </h3>
              <button type="button" onClick={() => setCatModalOpen(false)} className="p-2">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSaveCategory} className="mt-4 space-y-4">
              {!editingCat && (
                <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#F3EDFA] dark:bg-[#2C243D]">
                  {(['expense', 'income'] as const).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setCatType(t)}
                      className={`rounded-lg py-2 text-xs font-semibold capitalize ${
                        catType === t ? 'bg-[#FFFCFF] dark:bg-[#3A3050] shadow-sm' : 'text-[#75658E]'
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              )}
              <input
                type="text"
                required
                value={catName}
                onChange={(e) => setCatName(e.target.value)}
                placeholder="Category name (e.g., Milk Tea, Pets, Tutoring)"
                className="w-full rounded-xl border border-[#514466]/15 dark:border-[#C8B6E8]/20 bg-[#F3EDFA]/50 dark:bg-[#2C243D] px-3.5 py-2.5 text-sm"
              />
              <div>
                <p className="text-[11px] text-[#75658E] dark:text-[#BEB2D4] mb-1.5">Icon</p>
                <div className="flex flex-wrap gap-1.5">
                  {CATEGORY_ICONS.map((ic) => (
                    <button
                      key={ic}
                      type="button"
                      onClick={() => setCatIcon(ic)}
                      className={`h-9 w-9 rounded-xl flex items-center justify-center border ${
                        catIcon === ic
                          ? 'bg-[#A58BCB] text-white border-[#A58BCB]'
                          : 'border-[#514466]/12 dark:border-[#C8B6E8]/15'
                      }`}
                    >
                      <CategoryIcon name={ic} className="h-4 w-4" />
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <p className="text-[11px] text-[#75658E] dark:text-[#BEB2D4] mb-1.5">Color</p>
                <div className="flex flex-wrap gap-2">
                  {CATEGORY_COLORS.map((col) => (
                    <button
                      key={col}
                      type="button"
                      onClick={() => setCatColor(col)}
                      className={`h-7 w-7 rounded-full ${catColor === col ? 'ring-2 ring-offset-2 ring-[#514466]' : ''}`}
                      style={{ backgroundColor: col }}
                    />
                  ))}
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCatModalOpen(false)}
                  className="rounded-xl px-4 py-2 text-sm font-semibold text-[#75658E]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-[#A58BCB] px-5 py-2 text-sm font-semibold text-white min-h-[42px]"
                >
                  Save Category
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Reassign Category Before Delete Modal */}
      {reassignState && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#171320]/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-3xl bg-[#FFFCFF] dark:bg-[#221C30] p-6 shadow-2xl border border-[#514466]/12 dark:border-[#C8B6E8]/15">
            <h3 className="font-display text-lg font-bold">Category is currently in use</h3>
            <p className="mt-2 text-sm text-[#75658E] dark:text-[#BEB2D4]">
              &ldquo;{reassignState.category.name}&rdquo; is linked to {reassignState.inUseCount}{' '}
              record(s). Choose a replacement category before deleting it:
            </p>
            <select
              value={reassignState.targetId}
              onChange={(e) =>
                setReassignState((prev) => (prev ? { ...prev, targetId: e.target.value } : null))
              }
              className="mt-4 w-full rounded-xl border border-[#514466]/15 dark:border-[#C8B6E8]/20 bg-[#F3EDFA]/50 dark:bg-[#2C243D] px-3.5 py-2.5 text-sm"
            >
              {bundle.categories
                .filter(
                  (c) =>
                    c.type === reassignState.category.type && c.id !== reassignState.category.id
                )
                .map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
            </select>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setReassignState(null)}
                className="rounded-xl px-4 py-2 text-sm font-semibold text-[#75658E]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  await deleteCategory(reassignState.category.id, reassignState.targetId);
                  setReassignState(null);
                }}
                className="rounded-xl bg-[#C4556E] px-5 py-2 text-sm font-semibold text-white min-h-[42px]"
              >
                Reassign & Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
