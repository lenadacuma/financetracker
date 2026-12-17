import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  createId,
  createProfileWithDefaults,
  db,
  deleteProfileCascade,
  evaluateProfileAchievements,
  exportBackupPayload,
  getOrCreateAppSettings,
  hashPin,
  importBackupPayload,
  ImportSummary,
  loadProfileBundle,
  processRecurringTransactions,
} from '../db/database';
import {
  AppSettings,
  BillReminder,
  Budget,
  Category,
  DateFormatOption,
  NoSpendChallenge,
  ProfileDataBundle,
  RecurringTransaction,
  SavingsChallenge,
  SavingsGoal,
  SavingsJar,
  Transaction,
  UserProfile,
  WishlistItem,
} from '../db/types';
import { roundCurrency, todayISO } from '../utils/finance';
import { ConfirmModal, ConfirmState, ToastContainer, ToastItem } from '../components/FeedbackUI';

interface FinanceContextValue {
  loading: boolean;
  profiles: UserProfile[];
  settings: AppSettings;
  bundle: ProfileDataBundle | null;
  screenMode: 'onboarding' | 'profile_select' | 'pin_lock' | 'app';
  pendingProfile: UserProfile | null;
  celebrationMessage: string | null;
  clearCelebration: () => void;

  // Navigation & Profile lifecycle
  openProfileSelector: () => void;
  selectProfile: (profile: UserProfile) => Promise<void>;
  unlockPendingProfile: (pin: string) => Promise<boolean>;
  unlockPendingWithBiometric: () => Promise<boolean>;
  createProfile: (params: Parameters<typeof createProfileWithDefaults>[0]) => Promise<UserProfile>;
  updateProfile: (
    profileId: string,
    updates: Partial<Pick<UserProfile, 'name' | 'avatarId' | 'themeColor' | 'isDefault' | 'dailySpendingLimit' | 'biometricEnabled'>> & {
      newPin?: string | null;
    }
  ) => Promise<void>;
  deleteProfile: (profileId: string) => Promise<void>;
  refreshActiveProfile: () => Promise<void>;

  // App Settings
  toggleTheme: () => Promise<void>;
  toggleHideAmounts: () => Promise<void>;
  updateAppSettings: (updates: Partial<Pick<AppSettings, 'dateFormat' | 'notificationsEnabled' | 'theme' | 'hideAmounts'>>) => Promise<void>;

  // Transactions (Income & Expense)
  saveTransaction: (tx: Omit<Transaction, 'id' | 'profileId' | 'createdAt' | 'updatedAt'>, editId?: string) => Promise<void>;
  deleteTransaction: (txId: string) => Promise<void>;

  // Categories
  saveCategory: (cat: Omit<Category, 'id' | 'profileId' | 'isDefault'>, editId?: string) => Promise<void>;
  deleteCategory: (categoryId: string, reassignToId?: string) => Promise<{ inUseCount: number }>;

  // Budgets
  saveBudget: (budget: Omit<Budget, 'id' | 'profileId' | 'createdAt' | 'updatedAt'>, editId?: string) => Promise<void>;
  deleteBudget: (budgetId: string) => Promise<void>;

  // Savings Goals & Jars
  saveSavingsGoal: (goal: Omit<SavingsGoal, 'id' | 'profileId' | 'createdAt' | 'completedAt'>, editId?: string) => Promise<void>;
  deleteSavingsGoal: (goalId: string) => Promise<void>;
  transactSavingsGoal: (goalId: string, action: 'deposit' | 'withdraw', amount: number, note?: string) => Promise<void>;
  saveSavingsJar: (jar: Omit<SavingsJar, 'id' | 'profileId' | 'createdAt'>, editId?: string) => Promise<void>;
  deleteSavingsJar: (jarId: string) => Promise<void>;
  transactSavingsJar: (jarId: string, action: 'deposit' | 'withdraw', amount: number, note?: string) => Promise<void>;

  // Recurring & Bills
  saveRecurring: (rule: Omit<RecurringTransaction, 'id' | 'profileId' | 'createdAt' | 'lastGeneratedDate'>, editId?: string) => Promise<void>;
  toggleRecurring: (ruleId: string, active: boolean) => Promise<void>;
  deleteRecurring: (ruleId: string) => Promise<void>;
  saveBill: (bill: Omit<BillReminder, 'id' | 'profileId' | 'createdAt'>, editId?: string) => Promise<void>;
  markBillPaid: (billId: string, alsoRecordExpense: boolean) => Promise<void>;
  deleteBill: (billId: string) => Promise<void>;

  // Wishlist
  saveWishlistItem: (item: Omit<WishlistItem, 'id' | 'profileId' | 'createdAt'>, editId?: string) => Promise<void>;
  toggleWishlistPurchased: (itemId: string, recordAsExpense?: boolean) => Promise<void>;
  deleteWishlistItem: (itemId: string) => Promise<void>;

  // Challenges
  createNoSpendChallenge: (data: Omit<NoSpendChallenge, 'id' | 'profileId' | 'createdAt' | 'completedDates' | 'active'>) => Promise<void>;
  toggleNoSpendDay: (challengeId: string, dateISO: string) => Promise<void>;
  deleteNoSpendChallenge: (challengeId: string) => Promise<void>;
  createSavingsChallenge: (data: Omit<SavingsChallenge, 'id' | 'profileId' | 'createdAt'>) => Promise<void>;
  toggleSavingsChallengeStep: (challengeId: string, stepIndex: number) => Promise<void>;
  deleteSavingsChallenge: (challengeId: string) => Promise<void>;

  // Backup & Restore
  downloadBackup: (profileIds?: string[]) => Promise<void>;
  restoreBackup: (raw: unknown, mode: 'merge' | 'duplicate_as_new') => Promise<ImportSummary>;

  // UI helpers
  showToast: (message: string, type?: ToastItem['type']) => void;
  askConfirm: (config: ConfirmState) => void;
}

const FinanceContext = createContext<FinanceContextValue | null>(null);

const DEFAULT_SETTINGS: AppSettings = {
  id: 'global',
  theme: 'light',
  hideAmounts: false,
  dateFormat: 'MMM d, yyyy',
  notificationsEnabled: false,
  onboardingCompleted: false,
};

export const FinanceProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [loading, setLoading] = useState(true);
  const [profiles, setProfiles] = useState<UserProfile[]>([]);
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [bundle, setBundle] = useState<ProfileDataBundle | null>(null);
  const [screenMode, setScreenMode] = useState<'onboarding' | 'profile_select' | 'pin_lock' | 'app'>('onboarding');
  const [pendingProfile, setPendingProfile] = useState<UserProfile | null>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [confirmState, setConfirmState] = useState<ConfirmState | null>(null);
  const [celebrationMessage, setCelebrationMessage] = useState<string | null>(null);

  const showToast = useCallback((message: string, type: ToastItem['type'] = 'success') => {
    const id = createId('toast');
    setToasts((prev) => [...prev, { id, message, type }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3800);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const askConfirm = useCallback((config: ConfirmState) => {
    setConfirmState(config);
  }, []);

  // Sync dark mode class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (settings.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [settings.theme]);

  const enterProfile = useCallback(
    async (profile: UserProfile) => {
      const generated = await processRecurringTransactions(profile.id);
      await evaluateProfileAchievements(profile.id);
      const loaded = await loadProfileBundle(profile.id);
      const currentSettings = await getOrCreateAppSettings();
      const updatedSettings: AppSettings = {
        ...currentSettings,
        activeProfileId: profile.id,
        onboardingCompleted: true,
      };
      await db.appSettings.put(updatedSettings);
      setSettings(updatedSettings);
      setBundle(loaded);
      setPendingProfile(null);
      setScreenMode('app');
      if (generated > 0) {
        showToast(
          `Recorded ${generated} scheduled recurring transaction${generated === 1 ? '' : 's'}.`,
          'info'
        );
      }
    },
    [showToast]
  );

  // Initial database bootstrap
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [allProfiles, appSettings] = await Promise.all([
          db.profiles.toArray(),
          getOrCreateAppSettings(),
        ]);
        if (!active) return;
        setProfiles(allProfiles);
        setSettings(appSettings);

        if (allProfiles.length === 0) {
          setScreenMode('onboarding');
        } else {
          // Always show the adorable "Who's using bimoriee today?" selector on launch
          setScreenMode('profile_select');
        }
      } catch (err) {
        console.error('Database initialization error:', err);
        showToast('Could not open local database storage.', 'error');
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [showToast]);

  const reloadProfilesList = useCallback(async () => {
    const all = await db.profiles.toArray();
    setProfiles(all);
    return all;
  }, []);

  const refreshActiveProfile = useCallback(async () => {
    if (!bundle?.profile.id) return;
    await evaluateProfileAchievements(bundle.profile.id);
    const loaded = await loadProfileBundle(bundle.profile.id);
    setBundle(loaded);
    await reloadProfilesList();
  }, [bundle?.profile.id, reloadProfilesList]);

  const openProfileSelector = useCallback(() => {
    setPendingProfile(null);
    setScreenMode('profile_select');
  }, []);

  const selectProfile = useCallback(
    async (profile: UserProfile) => {
      if (profile.pinHash) {
        setPendingProfile(profile);
        setScreenMode('pin_lock');
      } else {
        await enterProfile(profile);
      }
    },
    [enterProfile]
  );

  const unlockPendingProfile = useCallback(
    async (pin: string) => {
      if (!pendingProfile?.pinHash) return false;
      const hashed = await hashPin(pin.trim());
      if (hashed === pendingProfile.pinHash) {
        await enterProfile(pendingProfile);
        return true;
      }
      return false;
    },
    [pendingProfile, enterProfile]
  );

  const unlockPendingWithBiometric = useCallback(async () => {
    if (!pendingProfile) return false;
    try {
      if (
        typeof window !== 'undefined' &&
        window.PublicKeyCredential &&
        (await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable())
      ) {
        // Trigger local device platform verification when supported
        const challenge = new Uint8Array(16);
        crypto.getRandomValues(challenge);
        await navigator.credentials.create({
          publicKey: {
            challenge,
            rp: { name: 'bimoriee' },
            user: {
              id: new TextEncoder().encode(pendingProfile.id),
              name: pendingProfile.name,
              displayName: pendingProfile.name,
            },
            pubKeyCredParams: [{ alg: -7, type: 'public-key' }],
            authenticatorSelection: {
              authenticatorAttachment: 'platform',
              userVerification: 'required',
            },
            timeout: 30000,
          },
        });
        await enterProfile(pendingProfile);
        return true;
      }
      showToast('Device biometrics are not available in this browser. Please use your PIN.', 'info');
      return false;
    } catch {
      showToast('Biometric check cancelled. Please enter your PIN.', 'info');
      return false;
    }
  }, [pendingProfile, enterProfile, showToast]);

  const createProfile = useCallback(
    async (params: Parameters<typeof createProfileWithDefaults>[0]) => {
      const created = await createProfileWithDefaults(params);
      await reloadProfilesList();
      await enterProfile(created);
      showToast(`Welcome to bimoriee, ${created.name}!`);
      return created;
    },
    [enterProfile, reloadProfilesList, showToast]
  );

  const updateProfile: FinanceContextValue['updateProfile'] = useCallback(
    async (profileId, updates) => {
      const existing = await db.profiles.get(profileId);
      if (!existing) return;

      let pinHash = existing.pinHash;
      if (updates.newPin === null) {
        pinHash = undefined;
      } else if (typeof updates.newPin === 'string' && updates.newPin.trim().length >= 4) {
        pinHash = await hashPin(updates.newPin.trim());
      }

      await db.transaction('rw', db.profiles, async () => {
        if (updates.isDefault) {
          await db.profiles.toCollection().modify({ isDefault: false });
        }
        await db.profiles.update(profileId, {
          name: updates.name !== undefined ? updates.name.trim() : existing.name,
          avatarId: updates.avatarId ?? existing.avatarId,
          themeColor: updates.themeColor ?? existing.themeColor,
          isDefault: updates.isDefault ?? existing.isDefault,
          dailySpendingLimit:
            updates.dailySpendingLimit !== undefined
              ? roundCurrency(updates.dailySpendingLimit)
              : existing.dailySpendingLimit,
          biometricEnabled: updates.biometricEnabled ?? existing.biometricEnabled,
          pinHash,
          updatedAt: new Date().toISOString(),
        });
      });

      await reloadProfilesList();
      if (bundle?.profile.id === profileId) {
        const loaded = await loadProfileBundle(profileId);
        setBundle(loaded);
      }
      showToast('Profile settings saved.');
    },
    [bundle?.profile.id, reloadProfilesList, showToast]
  );

  const deleteProfile = useCallback(
    async (profileId: string) => {
      await deleteProfileCascade(profileId);
      const remaining = await reloadProfilesList();
      if (remaining.length === 0) {
        setBundle(null);
        setScreenMode('onboarding');
      } else if (bundle?.profile.id === profileId) {
        setBundle(null);
        setScreenMode('profile_select');
      }
      showToast('Profile and its local records were deleted.', 'info');
    },
    [bundle?.profile.id, reloadProfilesList, showToast]
  );

  const updateAppSettings: FinanceContextValue['updateAppSettings'] = useCallback(
    async (updates) => {
      const merged: AppSettings = { ...settings, ...updates };
      await db.appSettings.put(merged);
      setSettings(merged);
    },
    [settings]
  );

  const toggleTheme = useCallback(async () => {
    await updateAppSettings({ theme: settings.theme === 'light' ? 'dark' : 'light' });
  }, [settings.theme, updateAppSettings]);

  const toggleHideAmounts = useCallback(async () => {
    await updateAppSettings({ hideAmounts: !settings.hideAmounts });
  }, [settings.hideAmounts, updateAppSettings]);

  const requireProfileId = () => {
    if (!bundle?.profile.id) throw new Error('No active profile selected.');
    return bundle.profile.id;
  };

  // Transactions
  const saveTransaction: FinanceContextValue['saveTransaction'] = useCallback(
    async (tx, editId) => {
      const profileId = requireProfileId();
      const now = new Date().toISOString();
      if (editId) {
        await db.transactions.update(editId, {
          ...tx,
          amount: roundCurrency(tx.amount),
          updatedAt: now,
        });
        showToast('Transaction updated.');
      } else {
        await db.transactions.add({
          ...tx,
          id: createId('tx'),
          profileId,
          amount: roundCurrency(tx.amount),
          createdAt: now,
          updatedAt: now,
        });
        showToast(tx.type === 'income' ? 'Income recorded!' : 'Expense recorded!');
      }
      await refreshActiveProfile();
    },
    [bundle?.profile.id, refreshActiveProfile, showToast]
  );

  const deleteTransaction = useCallback(
    async (txId: string) => {
      requireProfileId();
      await db.transactions.delete(txId);
      await refreshActiveProfile();
      showToast('Transaction deleted.', 'info');
    },
    [bundle?.profile.id, refreshActiveProfile, showToast]
  );

  // Categories
  const saveCategory: FinanceContextValue['saveCategory'] = useCallback(
    async (cat, editId) => {
      const profileId = requireProfileId();
      if (editId) {
        await db.categories.update(editId, { ...cat, name: cat.name.trim() });
        showToast('Category updated.');
      } else {
        await db.categories.add({
          ...cat,
          id: createId('cat'),
          profileId,
          name: cat.name.trim(),
          isDefault: false,
        });
        showToast('Custom category added.');
      }
      await refreshActiveProfile();
    },
    [bundle?.profile.id, refreshActiveProfile, showToast]
  );

  const deleteCategory: FinanceContextValue['deleteCategory'] = useCallback(
    async (categoryId, reassignToId) => {
      const profileId = requireProfileId();
      const [txCount, bdgCount, recCount, billCount, wishCount] = await Promise.all([
        db.transactions.where('profileId').equals(profileId).filter((t) => t.categoryId === categoryId).count(),
        db.budgets.where('profileId').equals(profileId).filter((b) => b.categoryId === categoryId).count(),
        db.recurringTransactions.where('profileId').equals(profileId).filter((r) => r.categoryId === categoryId).count(),
        db.billReminders.where('profileId').equals(profileId).filter((b) => b.categoryId === categoryId).count(),
        db.wishlistItems.where('profileId').equals(profileId).filter((w) => w.categoryId === categoryId).count(),
      ]);
      const inUseCount = txCount + bdgCount + recCount + billCount + wishCount;

      if (inUseCount > 0 && !reassignToId) {
        return { inUseCount };
      }

      await db.transaction(
        'rw',
        [db.categories, db.transactions, db.budgets, db.recurringTransactions, db.billReminders, db.wishlistItems],
        async () => {
          if (reassignToId) {
            await db.transactions
              .where('profileId')
              .equals(profileId)
              .filter((t) => t.categoryId === categoryId)
              .modify({ categoryId: reassignToId });
            await db.budgets
              .where('profileId')
              .equals(profileId)
              .filter((b) => b.categoryId === categoryId)
              .modify({ categoryId: reassignToId });
            await db.recurringTransactions
              .where('profileId')
              .equals(profileId)
              .filter((r) => r.categoryId === categoryId)
              .modify({ categoryId: reassignToId });
            await db.billReminders
              .where('profileId')
              .equals(profileId)
              .filter((b) => b.categoryId === categoryId)
              .modify({ categoryId: reassignToId });
            await db.wishlistItems
              .where('profileId')
              .equals(profileId)
              .filter((w) => w.categoryId === categoryId)
              .modify({ categoryId: reassignToId });
          }
          await db.categories.delete(categoryId);
        }
      );

      await refreshActiveProfile();
      showToast('Category deleted.', 'info');
      return { inUseCount: 0 };
    },
    [bundle?.profile.id, refreshActiveProfile, showToast]
  );

  // Budgets
  const saveBudget: FinanceContextValue['saveBudget'] = useCallback(
    async (budget, editId) => {
      const profileId = requireProfileId();
      const now = new Date().toISOString();
      if (editId) {
        await db.budgets.update(editId, {
          ...budget,
          amount: roundCurrency(budget.amount),
          updatedAt: now,
        });
        showToast('Budget updated.');
      } else {
        // Prevent duplicate overall monthly/weekly or same-category budgets
        const existing = await db.budgets
          .where('profileId')
          .equals(profileId)
          .filter(
            (b) =>
              b.period === budget.period &&
              (budget.period !== 'category' || b.categoryId === budget.categoryId)
          )
          .first();

        if (existing) {
          await db.budgets.update(existing.id, {
            amount: roundCurrency(budget.amount),
            updatedAt: now,
          });
          showToast('Existing budget limit updated.');
        } else {
          await db.budgets.add({
            ...budget,
            id: createId('bdg'),
            profileId,
            amount: roundCurrency(budget.amount),
            createdAt: now,
            updatedAt: now,
          });
          showToast('Budget created!');
        }
      }
      await refreshActiveProfile();
    },
    [bundle?.profile.id, refreshActiveProfile, showToast]
  );

  const deleteBudget = useCallback(
    async (budgetId: string) => {
      requireProfileId();
      await db.budgets.delete(budgetId);
      await refreshActiveProfile();
      showToast('Budget removed.', 'info');
    },
    [bundle?.profile.id, refreshActiveProfile, showToast]
  );

  // Savings Goals
  const saveSavingsGoal: FinanceContextValue['saveSavingsGoal'] = useCallback(
    async (goal, editId) => {
      const profileId = requireProfileId();
      const now = new Date().toISOString();
      if (editId) {
        const prev = await db.savingsGoals.get(editId);
        const target = roundCurrency(goal.targetAmount);
        const current = roundCurrency(goal.currentAmount);
        await db.savingsGoals.update(editId, {
          ...goal,
          name: goal.name.trim(),
          targetAmount: target,
          currentAmount: current,
          completedAt: current >= target ? prev?.completedAt ?? now : undefined,
        });
        showToast('Savings goal updated.');
      } else {
        await db.savingsGoals.add({
          ...goal,
          id: createId('goal'),
          profileId,
          name: goal.name.trim(),
          targetAmount: roundCurrency(goal.targetAmount),
          currentAmount: roundCurrency(goal.currentAmount),
          completedAt: goal.currentAmount >= goal.targetAmount ? now : undefined,
          createdAt: now,
        });
        showToast('Savings goal created!');
      }
      await refreshActiveProfile();
    },
    [bundle?.profile.id, refreshActiveProfile, showToast]
  );

  const deleteSavingsGoal = useCallback(
    async (goalId: string) => {
      requireProfileId();
      await db.savingsGoals.delete(goalId);
      await refreshActiveProfile();
      showToast('Savings goal deleted.', 'info');
    },
    [bundle?.profile.id, refreshActiveProfile, showToast]
  );

  const transactSavingsGoal: FinanceContextValue['transactSavingsGoal'] = useCallback(
    async (goalId, action, amount, note) => {
      const profileId = requireProfileId();
      const goal = await db.savingsGoals.get(goalId);
      if (!goal || goal.profileId !== profileId) return;
      const cleanAmt = roundCurrency(amount);
      if (cleanAmt <= 0) return;

      if (action === 'withdraw' && cleanAmt > goal.currentAmount) {
        showToast('Withdrawal exceeds current goal savings.', 'error');
        return;
      }

      const nextAmount = roundCurrency(
        action === 'deposit' ? goal.currentAmount + cleanAmt : goal.currentAmount - cleanAmt
      );
      const justCompleted =
        action === 'deposit' &&
        goal.currentAmount < goal.targetAmount &&
        nextAmount >= goal.targetAmount;
      const now = new Date().toISOString();
      const today = todayISO();

      await db.transaction('rw', [db.savingsGoals, db.savingsActivities, db.transactions], async () => {
        await db.savingsGoals.update(goalId, {
          currentAmount: nextAmount,
          completedAt: nextAmount >= goal.targetAmount ? goal.completedAt ?? now : undefined,
        });
        await db.savingsActivities.add({
          id: createId('sact'),
          profileId,
          targetType: 'goal',
          targetId: goalId,
          targetName: goal.name,
          action,
          amount: cleanAmt,
          date: today,
          note: note?.trim() || undefined,
          createdAt: now,
        });
        // Log in Transaction History as savings_deposit / savings_withdraw (NOT income or expense!)
        await db.transactions.add({
          id: createId('tx'),
          profileId,
          type: action === 'deposit' ? 'savings_deposit' : 'savings_withdraw',
          amount: cleanAmt,
          categoryId: '',
          date: today,
          description: `${action === 'deposit' ? 'Saved to' : 'Withdrew from'} ${goal.name}`,
          notes: note?.trim() || 'Savings goal transfer (does not alter income/expense totals)',
          relatedGoalId: goalId,
          createdAt: now,
          updatedAt: now,
        });
      });

      await refreshActiveProfile();
      if (justCompleted) {
        setCelebrationMessage(`You completed your "${goal.name}" savings goal!`);
      } else {
        showToast(
          action === 'deposit'
            ? `Added to ${goal.name}!`
            : `Withdrew from ${goal.name}.`
        );
      }
    },
    [bundle?.profile.id, refreshActiveProfile, showToast]
  );

  // Savings Jars
  const saveSavingsJar: FinanceContextValue['saveSavingsJar'] = useCallback(
    async (jar, editId) => {
      const profileId = requireProfileId();
      if (editId) {
        await db.savingsJars.update(editId, {
          ...jar,
          name: jar.name.trim(),
          balance: roundCurrency(jar.balance),
        });
        showToast('Savings jar updated.');
      } else {
        await db.savingsJars.add({
          ...jar,
          id: createId('jar'),
          profileId,
          name: jar.name.trim(),
          balance: roundCurrency(jar.balance),
          createdAt: new Date().toISOString(),
        });
        showToast('Savings jar created!');
      }
      await refreshActiveProfile();
    },
    [bundle?.profile.id, refreshActiveProfile, showToast]
  );

  const deleteSavingsJar = useCallback(
    async (jarId: string) => {
      requireProfileId();
      await db.savingsJars.delete(jarId);
      await refreshActiveProfile();
      showToast('Savings jar deleted.', 'info');
    },
    [bundle?.profile.id, refreshActiveProfile, showToast]
  );

  const transactSavingsJar: FinanceContextValue['transactSavingsJar'] = useCallback(
    async (jarId, action, amount, note) => {
      const profileId = requireProfileId();
      const jar = await db.savingsJars.get(jarId);
      if (!jar || jar.profileId !== profileId) return;
      const cleanAmt = roundCurrency(amount);
      if (cleanAmt <= 0) return;
      if (action === 'withdraw' && cleanAmt > jar.balance) {
        showToast('Transfer exceeds this jar balance.', 'error');
        return;
      }

      const nextBal = roundCurrency(
        action === 'deposit' ? jar.balance + cleanAmt : jar.balance - cleanAmt
      );
      const now = new Date().toISOString();
      const today = todayISO();

      await db.transaction('rw', [db.savingsJars, db.savingsActivities, db.transactions], async () => {
        await db.savingsJars.update(jarId, { balance: nextBal });
        await db.savingsActivities.add({
          id: createId('sact'),
          profileId,
          targetType: 'jar',
          targetId: jarId,
          targetName: jar.name,
          action,
          amount: cleanAmt,
          date: today,
          note: note?.trim() || undefined,
          createdAt: now,
        });
        await db.transactions.add({
          id: createId('tx'),
          profileId,
          type: 'jar_transfer',
          amount: cleanAmt,
          categoryId: '',
          date: today,
          description:
            action === 'deposit'
              ? `Moved to ${jar.name} Jar`
              : `Moved from ${jar.name} Jar to Main Balance`,
          notes: note?.trim() || 'Internal jar transfer (excluded from income & expenses)',
          relatedJarId: jarId,
          createdAt: now,
          updatedAt: now,
        });
      });

      await refreshActiveProfile();
      showToast(action === 'deposit' ? `Moved funds into ${jar.name}.` : `Moved funds back from ${jar.name}.`);
    },
    [bundle?.profile.id, refreshActiveProfile, showToast]
  );

  // Recurring transactions
  const saveRecurring: FinanceContextValue['saveRecurring'] = useCallback(
    async (rule, editId) => {
      const profileId = requireProfileId();
      if (editId) {
        await db.recurringTransactions.update(editId, {
          ...rule,
          name: rule.name.trim(),
          amount: roundCurrency(rule.amount),
        });
        showToast('Recurring rule updated.');
      } else {
        await db.recurringTransactions.add({
          ...rule,
          id: createId('rec'),
          profileId,
          name: rule.name.trim(),
          amount: roundCurrency(rule.amount),
          createdAt: new Date().toISOString(),
        });
        showToast('Recurring schedule saved!');
      }
      await processRecurringTransactions(profileId);
      await refreshActiveProfile();
    },
    [bundle?.profile.id, refreshActiveProfile, showToast]
  );

  const toggleRecurring = useCallback(
    async (ruleId: string, active: boolean) => {
      const profileId = requireProfileId();
      await db.recurringTransactions.update(ruleId, { active });
      if (active) await processRecurringTransactions(profileId);
      await refreshActiveProfile();
      showToast(active ? 'Recurring schedule activated.' : 'Recurring schedule paused.', 'info');
    },
    [bundle?.profile.id, refreshActiveProfile, showToast]
  );

  const deleteRecurring = useCallback(
    async (ruleId: string) => {
      requireProfileId();
      await db.recurringTransactions.delete(ruleId);
      await refreshActiveProfile();
      showToast('Recurring schedule deleted.', 'info');
    },
    [bundle?.profile.id, refreshActiveProfile, showToast]
  );

  // Bills
  const saveBill: FinanceContextValue['saveBill'] = useCallback(
    async (bill, editId) => {
      const profileId = requireProfileId();
      if (editId) {
        await db.billReminders.update(editId, {
          ...bill,
          name: bill.name.trim(),
          amount: roundCurrency(bill.amount),
        });
        showToast('Bill reminder updated.');
      } else {
        await db.billReminders.add({
          ...bill,
          id: createId('bill'),
          profileId,
          name: bill.name.trim(),
          amount: roundCurrency(bill.amount),
          createdAt: new Date().toISOString(),
        });
        showToast('Bill reminder added!');
      }
      await refreshActiveProfile();
    },
    [bundle?.profile.id, refreshActiveProfile, showToast]
  );

  const markBillPaid = useCallback(
    async (billId: string, alsoRecordExpense: boolean) => {
      const profileId = requireProfileId();
      const bill = await db.billReminders.get(billId);
      if (!bill || bill.profileId !== profileId) return;
      const today = todayISO();
      const now = new Date().toISOString();

      await db.transaction('rw', [db.billReminders, db.transactions], async () => {
        const nextStatus = bill.status === 'paid' ? 'unpaid' : 'paid';
        await db.billReminders.update(billId, {
          status: nextStatus,
          paidDate: nextStatus === 'paid' ? today : undefined,
        });
        if (nextStatus === 'paid' && alsoRecordExpense) {
          await db.transactions.add({
            id: createId('tx'),
            profileId,
            type: 'expense',
            amount: roundCurrency(bill.amount),
            categoryId: bill.categoryId,
            date: today,
            description: `Bill paid: ${bill.name}`,
            paymentMethod: 'Bank Transfer',
            notes: bill.notes || `Due ${bill.dueDate}`,
            createdAt: now,
            updatedAt: now,
          });
        }
      });

      await refreshActiveProfile();
      showToast(
        bill.status === 'paid'
          ? 'Marked bill as unpaid.'
          : alsoRecordExpense
          ? 'Bill marked paid and recorded as an expense!'
          : 'Bill marked as paid!'
      );
    },
    [bundle?.profile.id, refreshActiveProfile, showToast]
  );

  const deleteBill = useCallback(
    async (billId: string) => {
      requireProfileId();
      await db.billReminders.delete(billId);
      await refreshActiveProfile();
      showToast('Bill reminder deleted.', 'info');
    },
    [bundle?.profile.id, refreshActiveProfile, showToast]
  );

  // Wishlist
  const saveWishlistItem: FinanceContextValue['saveWishlistItem'] = useCallback(
    async (item, editId) => {
      const profileId = requireProfileId();
      if (editId) {
        await db.wishlistItems.update(editId, {
          ...item,
          name: item.name.trim(),
          estimatedPrice: roundCurrency(item.estimatedPrice),
        });
        showToast('Wishlist item updated.');
      } else {
        await db.wishlistItems.add({
          ...item,
          id: createId('wish'),
          profileId,
          name: item.name.trim(),
          estimatedPrice: roundCurrency(item.estimatedPrice),
          createdAt: new Date().toISOString(),
        });
        showToast('Added to wishlist!');
      }
      await refreshActiveProfile();
    },
    [bundle?.profile.id, refreshActiveProfile, showToast]
  );

  const toggleWishlistPurchased = useCallback(
    async (itemId: string, recordAsExpense = false) => {
      const profileId = requireProfileId();
      const item = await db.wishlistItems.get(itemId);
      if (!item || item.profileId !== profileId) return;
      const nextPurchased = !item.purchased;
      const today = todayISO();
      const now = new Date().toISOString();

      await db.transaction('rw', [db.wishlistItems, db.transactions], async () => {
        await db.wishlistItems.update(itemId, {
          purchased: nextPurchased,
          purchasedDate: nextPurchased ? today : undefined,
        });
        if (nextPurchased && recordAsExpense) {
          await db.transactions.add({
            id: createId('tx'),
            profileId,
            type: 'expense',
            amount: roundCurrency(item.estimatedPrice),
            categoryId: item.categoryId,
            date: today,
            description: `Wishlist purchase: ${item.name}`,
            paymentMethod: 'Cash',
            notes: item.notes,
            createdAt: now,
            updatedAt: now,
          });
        }
      });

      await refreshActiveProfile();
      showToast(nextPurchased ? `Marked "${item.name}" as purchased!` : 'Moved back to wishlist.');
    },
    [bundle?.profile.id, refreshActiveProfile, showToast]
  );

  const deleteWishlistItem = useCallback(
    async (itemId: string) => {
      requireProfileId();
      await db.wishlistItems.delete(itemId);
      await refreshActiveProfile();
      showToast('Wishlist item deleted.', 'info');
    },
    [bundle?.profile.id, refreshActiveProfile, showToast]
  );

  // Challenges
  const createNoSpendChallenge: FinanceContextValue['createNoSpendChallenge'] = useCallback(
    async (data) => {
      const profileId = requireProfileId();
      await db.noSpendChallenges.add({
        ...data,
        id: createId('nsc'),
        profileId,
        name: data.name.trim(),
        completedDates: [],
        active: true,
        createdAt: new Date().toISOString(),
      });
      await refreshActiveProfile();
      showToast('No-spend challenge started!');
    },
    [bundle?.profile.id, refreshActiveProfile, showToast]
  );

  const toggleNoSpendDay = useCallback(
    async (challengeId: string, dateISO: string) => {
      const profileId = requireProfileId();
      const ch = await db.noSpendChallenges.get(challengeId);
      if (!ch || ch.profileId !== profileId) return;
      const exists = ch.completedDates.includes(dateISO);
      const nextDates = exists
        ? ch.completedDates.filter((d) => d !== dateISO)
        : [...ch.completedDates, dateISO].sort();

      await db.noSpendChallenges.update(challengeId, { completedDates: nextDates });
      await refreshActiveProfile();
      if (!exists && nextDates.length === ch.durationDays) {
        setCelebrationMessage(`You completed the "${ch.name}" no-spend challenge!`);
      } else {
        showToast(exists ? 'Removed no-spend day.' : 'Nice job! No-spend day logged.');
      }
    },
    [bundle?.profile.id, refreshActiveProfile, showToast]
  );

  const deleteNoSpendChallenge = useCallback(
    async (challengeId: string) => {
      requireProfileId();
      await db.noSpendChallenges.delete(challengeId);
      await refreshActiveProfile();
      showToast('No-spend challenge deleted.', 'info');
    },
    [bundle?.profile.id, refreshActiveProfile, showToast]
  );

  const createSavingsChallenge: FinanceContextValue['createSavingsChallenge'] = useCallback(
    async (data) => {
      const profileId = requireProfileId();
      await db.savingsChallenges.add({
        ...data,
        id: createId('sc'),
        profileId,
        name: data.name.trim(),
        targetAmount: roundCurrency(data.targetAmount),
        createdAt: new Date().toISOString(),
      });
      await refreshActiveProfile();
      showToast('Money-saving challenge created!');
    },
    [bundle?.profile.id, refreshActiveProfile, showToast]
  );

  const toggleSavingsChallengeStep = useCallback(
    async (challengeId: string, stepIndex: number) => {
      const profileId = requireProfileId();
      const ch = await db.savingsChallenges.get(challengeId);
      if (!ch || ch.profileId !== profileId) return;
      const today = todayISO();
      const nextSteps = ch.steps.map((s) =>
        s.index === stepIndex
          ? { ...s, completed: !s.completed, completedDate: !s.completed ? today : undefined }
          : s
      );
      await db.savingsChallenges.update(challengeId, { steps: nextSteps });
      await refreshActiveProfile();

      const allDone = nextSteps.every((s) => s.completed);
      if (allDone) {
        setCelebrationMessage(`You completed "${ch.name}"!`);
      }
    },
    [bundle?.profile.id, refreshActiveProfile]
  );

  const deleteSavingsChallenge = useCallback(
    async (challengeId: string) => {
      requireProfileId();
      await db.savingsChallenges.delete(challengeId);
      await refreshActiveProfile();
      showToast('Savings challenge removed.', 'info');
    },
    [bundle?.profile.id, refreshActiveProfile, showToast]
  );

  // Backup & Restore
  const downloadBackup = useCallback(
    async (profileIds?: string[]) => {
      const payload = await exportBackupPayload(profileIds);
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      const label = profileIds && profileIds.length === 1 ? 'profile' : 'all-profiles';
      a.download = `bimoriee-backup-${label}-${todayISO()}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      showToast('Backup file downloaded.');
    },
    [showToast]
  );

  const restoreBackup = useCallback(
    async (raw: unknown, mode: 'merge' | 'duplicate_as_new') => {
      const summary = await importBackupPayload(raw, mode);
      await reloadProfilesList();
      if (bundle?.profile.id) {
        await refreshActiveProfile();
      }
      showToast(
        `Restored ${summary.profilesImported} profile(s) and ${summary.recordsAdded} record(s).`
      );
      return summary;
    },
    [bundle?.profile.id, refreshActiveProfile, reloadProfilesList, showToast]
  );

  return (
    <FinanceContext.Provider
      value={{
        loading,
        profiles,
        settings,
        bundle,
        screenMode,
        pendingProfile,
        celebrationMessage,
        clearCelebration: () => setCelebrationMessage(null),
        openProfileSelector,
        selectProfile,
        unlockPendingProfile,
        unlockPendingWithBiometric,
        createProfile,
        updateProfile,
        deleteProfile,
        refreshActiveProfile,
        toggleTheme,
        toggleHideAmounts,
        updateAppSettings,
        saveTransaction,
        deleteTransaction,
        saveCategory,
        deleteCategory,
        saveBudget,
        deleteBudget,
        saveSavingsGoal,
        deleteSavingsGoal,
        transactSavingsGoal,
        saveSavingsJar,
        deleteSavingsJar,
        transactSavingsJar,
        saveRecurring,
        toggleRecurring,
        deleteRecurring,
        saveBill,
        markBillPaid,
        deleteBill,
        saveWishlistItem,
        toggleWishlistPurchased,
        deleteWishlistItem,
        createNoSpendChallenge,
        toggleNoSpendDay,
        deleteNoSpendChallenge,
        createSavingsChallenge,
        toggleSavingsChallengeStep,
        deleteSavingsChallenge,
        downloadBackup,
        restoreBackup,
        showToast,
        askConfirm,
      }}
    >
      {children}
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
      <ConfirmModal state={confirmState} onClose={() => setConfirmState(null)} />
    </FinanceContext.Provider>
  );
};

export function useFinance() {
  const ctx = useContext(FinanceContext);
  if (!ctx) throw new Error('useFinance must be used inside FinanceProvider');
  return ctx;
}
