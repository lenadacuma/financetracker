import React, { useState } from 'react';
import { Lock, X } from 'lucide-react';
import { KAWAII_AVATARS, KawaiiAvatar } from './KawaiiAvatars';
import { PROFILE_THEME_COLORS } from '../db/defaults';
import { UserProfile } from '../db/types';

interface ProfileFormModalProps {
  open: boolean;
  existing?: UserProfile | null;
  onClose: () => void;
  onSave: (data: {
    name: string;
    avatarId: string;
    themeColor: string;
    isDefault: boolean;
    pin?: string;
    dailySpendingLimit?: number;
  }) => Promise<void>;
}

export const ProfileFormModal: React.FC<ProfileFormModalProps> = ({
  open,
  existing,
  onClose,
  onSave,
}) => {
  const [name, setName] = useState(existing?.name ?? '');
  const [avatarId, setAvatarId] = useState(existing?.avatarId ?? 'bunny');
  const [themeColor, setThemeColor] = useState(existing?.themeColor ?? PROFILE_THEME_COLORS[0].hex);
  const [isDefault, setIsDefault] = useState(existing?.isDefault ?? false);
  const [dailyLimit, setDailyLimit] = useState(
    existing?.dailySpendingLimit ? String(existing.dailySpendingLimit) : ''
  );
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!name.trim()) {
      setError('Please enter a display name.');
      return;
    }
    if (pin && !/^\d{4,6}$/.test(pin)) {
      setError('PIN must be 4 to 6 digits.');
      return;
    }
    const parsedDaily = dailyLimit ? Number(dailyLimit) : 0;
    if (Number.isNaN(parsedDaily) || parsedDaily < 0) {
      setError('Daily spending limit must be zero or a positive number.');
      return;
    }

    setSaving(true);
    try {
      await onSave({
        name: name.trim(),
        avatarId,
        themeColor,
        isDefault,
        pin: pin || undefined,
        dailySpendingLimit: parsedDaily,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#171320]/60 backdrop-blur-sm sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="profile-modal-title"
    >
      <div className="w-full max-w-lg max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-[#FFFCFF] dark:bg-[#221C30] p-6 shadow-2xl border border-[#514466]/12 dark:border-[#C8B6E8]/15">
        <div className="flex items-center justify-between gap-2 pb-4 border-b border-[#514466]/10 dark:border-[#C8B6E8]/12">
          <h2
            id="profile-modal-title"
            className="font-display text-xl font-bold text-[#514466] dark:text-[#F5F0FC]"
          >
            {existing ? 'Edit Profile' : 'Create New Profile'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="flex h-10 w-10 items-center justify-center rounded-xl text-[#75658E] hover:bg-[#F3EDFA] dark:text-[#BEB2D4] dark:hover:bg-[#2C243D]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-5">
          <div className="flex items-center gap-4">
            <KawaiiAvatar avatarId={avatarId} size={64} />
            <div className="flex-1">
              <label className="block text-xs font-semibold text-[#75658E] dark:text-[#BEB2D4] mb-1.5">
                Display Name
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={32}
                placeholder="e.g., Hana, Personal, School Allowance"
                className="w-full rounded-xl border border-[#514466]/15 dark:border-[#C8B6E8]/20 bg-[#F3EDFA]/50 dark:bg-[#2C243D] px-3.5 py-2.5 text-sm text-[#514466] dark:text-[#F5F0FC] placeholder:text-[#75658E]/60 focus:outline-none focus:ring-2 focus:ring-[#A58BCB]"
                autoFocus
              />
            </div>
          </div>

          <div>
            <p className="text-xs font-semibold text-[#75658E] dark:text-[#BEB2D4] mb-2">
              Choose an Avatar
            </p>
            <div className="grid grid-cols-4 gap-2.5">
              {KAWAII_AVATARS.map((av) => {
                const selected = avatarId === av.id;
                return (
                  <button
                    key={av.id}
                    type="button"
                    onClick={() => setAvatarId(av.id)}
                    className={`flex flex-col items-center gap-1 rounded-2xl p-2 transition min-h-[68px] border ${
                      selected
                        ? 'border-[#A58BCB] bg-[#F3EDFA] dark:bg-[#352C49] ring-2 ring-[#A58BCB]/40'
                        : 'border-transparent hover:bg-[#F3EDFA]/60 dark:hover:bg-[#2C243D]'
                    }`}
                  >
                    <KawaiiAvatar avatarId={av.id} size={40} />
                    <span className="text-[11px] font-medium text-[#514466] dark:text-[#F5F0FC] truncate max-w-full">
                      {av.label.split(' ')[1]}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <p className="text-xs font-semibold text-[#75658E] dark:text-[#BEB2D4] mb-2">
              Profile Accent Color
            </p>
            <div className="flex flex-wrap gap-2.5">
              {PROFILE_THEME_COLORS.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setThemeColor(c.hex)}
                  title={c.name}
                  className={`flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium transition min-h-[40px] border ${
                    themeColor === c.hex
                      ? 'border-[#514466] dark:border-[#F5F0FC] bg-[#F3EDFA] dark:bg-[#352C49] text-[#514466] dark:text-[#F5F0FC]'
                      : 'border-[#514466]/12 dark:border-[#C8B6E8]/15 text-[#75658E] dark:text-[#BEB2D4]'
                  }`}
                >
                  <span
                    className="h-4 w-4 rounded-full shrink-0"
                    style={{ backgroundColor: c.hex }}
                  />
                  <span>{c.name.split(' ')[1]}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#75658E] dark:text-[#BEB2D4] mb-1.5">
                Daily Spending Limit (PHP, optional)
              </label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={dailyLimit}
                onChange={(e) => setDailyLimit(e.target.value)}
                placeholder="e.g., 500"
                className="w-full rounded-xl border border-[#514466]/15 dark:border-[#C8B6E8]/20 bg-[#F3EDFA]/50 dark:bg-[#2C243D] px-3.5 py-2.5 text-sm font-numeric text-[#514466] dark:text-[#F5F0FC] focus:outline-none focus:ring-2 focus:ring-[#A58BCB]"
              />
            </div>

            {!existing && (
              <div>
                <label className="flex items-center gap-1.5 text-xs font-semibold text-[#75658E] dark:text-[#BEB2D4] mb-1.5">
                  <Lock className="h-3.5 w-3.5" />
                  <span>Optional PIN (4-6 digits)</span>
                </label>
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={6}
                  value={pin}
                  onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))}
                  placeholder="Leave blank for no PIN"
                  className="w-full rounded-xl border border-[#514466]/15 dark:border-[#C8B6E8]/20 bg-[#F3EDFA]/50 dark:bg-[#2C243D] px-3.5 py-2.5 text-sm font-numeric text-[#514466] dark:text-[#F5F0FC] focus:outline-none focus:ring-2 focus:ring-[#A58BCB]"
                />
              </div>
            )}
          </div>

          <label className="flex items-center gap-3 cursor-pointer select-none min-h-[40px]">
            <input
              type="checkbox"
              checked={isDefault}
              onChange={(e) => setIsDefault(e.target.checked)}
              className="h-4 w-4 rounded accent-[#A58BCB]"
            />
            <span className="text-sm text-[#514466] dark:text-[#F5F0FC]">
              Set as default profile on this device
            </span>
          </label>

          {error && (
            <p className="text-xs font-medium text-[#B84A62] dark:text-[#F28FA4]">{error}</p>
          )}

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl px-4 py-2.5 text-sm font-semibold text-[#75658E] dark:text-[#BEB2D4] hover:bg-[#F3EDFA] dark:hover:bg-[#2C243D] min-h-[44px]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-[#A58BCB] px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-[#8E72B8] disabled:opacity-50 min-h-[44px]"
            >
              {saving ? 'Saving...' : existing ? 'Save Changes' : 'Create Profile'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
