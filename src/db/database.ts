import Dexie, { type Table } from 'dexie';
import {
  Achievement,
  AppSettings,
  BackupPayload,
  BillReminder,
  Budget,
  Category,
  NoSpendChallenge,
  ProfileDataBundle,
  RecurringTransaction,
  SavingsActivity,
  SavingsChallenge,
  SavingsGoal,
  SavingsJar,
  Transaction,
  UserProfile,
  WishlistItem,
} from './types';
import { createDefaultAchievements, createDefaultCategories } from './defaults';
import { addDaysISO, addMonthsISO, roundCurrency, todayISO } from '../utils/finance';

export class BimorieeDatabase extends Dexie {
  profiles!: Table<UserProfile, string>;
  categories!: Table<Category, string>;
  transactions!: Table<Transaction, string>;
  budgets!: Table<Budget, string>;
  savingsGoals!: Table<SavingsGoal, string>;
  savingsJars!: Table<SavingsJar, string>;
  savingsActivities!: Table<SavingsActivity, string>;
  recurringTransactions!: Table<RecurringTransaction, string>;
  billReminders!: Table<BillReminder, string>;
  wishlistItems!: Table<WishlistItem, string>;
  noSpendChallenges!: Table<NoSpendChallenge, string>;
  savingsChallenges!: Table<SavingsChallenge, string>;
  achievements!: Table<Achievement, string>;
  appSettings!: Table<AppSettings, string>;

  constructor() {
    super('bimoriee_local_db');
    this.version(1).stores({
      profiles: 'id, isDefault, name',
      categories: 'id, profileId, [profileId+type]',
      transactions: 'id, profileId, [profileId+date], [profileId+type], categoryId, recurringId',
      budgets: 'id, profileId, [profileId+period], categoryId',
      savingsGoals: 'id, profileId, targetDate',
      savingsJars: 'id, profileId',
      savingsActivities: 'id, profileId, [profileId+targetId], date',
      recurringTransactions: 'id, profileId, active',
      billReminders: 'id, profileId, dueDate, status',
      wishlistItems: 'id, profileId, priority, purchased',
      noSpendChallenges: 'id, profileId, active',
      savingsChallenges: 'id, profileId, type',
      achievements: 'id, profileId, [profileId+code]',
      appSettings: 'id',
    });
  }
}

export const db = new BimorieeDatabase();

export function createId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

export async function hashPin(pin: string): Promise<string> {
  const data = new TextEncoder().encode(`bimoriee_pin_v1:${pin}`);
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const digest = await crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  // Fallback deterministic hash for non-secure contexts
  let hash = 5381;
  for (let i = 0; i < pin.length; i++) {
    hash = (hash * 33) ^ pin.charCodeAt(i);
  }
  return `fb_${(hash >>> 0).toString(16)}`;
}

export async function getOrCreateAppSettings(): Promise<AppSettings> {
  const existing = await db.appSettings.get('global');
  if (existing) return existing;
  const fresh: AppSettings = {
    id: 'global',
    theme: 'light',
    hideAmounts: false,
    dateFormat: 'MMM d, yyyy',
    notificationsEnabled: false,
    onboardingCompleted: false,
  };
  await db.appSettings.put(fresh);
  return fresh;
}

export async function createProfileWithDefaults(params: {
  name: string;
  avatarId: string;
  themeColor: string;
  isDefault?: boolean;
  pin?: string;
  dailySpendingLimit?: number;
  initialMonthlyBudget?: number;
  initialGoal?: { name: string; targetAmount: number; targetDate: string };
}): Promise<UserProfile> {
  const now = new Date().toISOString();
  const id = createId('prof');
  const pinHash = params.pin && params.pin.trim().length >= 4 ? await hashPin(params.pin.trim()) : undefined;

  const existingProfiles = await db.profiles.toArray();
  const shouldBeDefault = params.isDefault ?? existingProfiles.length === 0;

  const profile: UserProfile = {
    id,
    name: params.name.trim(),
    avatarId: params.avatarId,
    themeColor: params.themeColor,
    isDefault: shouldBeDefault,
    pinHash,
    biometricEnabled: false,
    currency: 'PHP',
    dailySpendingLimit: roundCurrency(params.dailySpendingLimit ?? 0),
    createdAt: now,
    updatedAt: now,
  };

  await db.transaction(
    'rw',
    [db.profiles, db.categories, db.achievements, db.budgets, db.savingsGoals, db.appSettings],
    async () => {
      if (shouldBeDefault) {
        await db.profiles.toCollection().modify({ isDefault: false });
      }
      await db.profiles.add(profile);
      await db.categories.bulkAdd(createDefaultCategories(id));
      await db.achievements.bulkAdd(createDefaultAchievements(id));

      if (params.initialMonthlyBudget && params.initialMonthlyBudget > 0) {
        await db.budgets.add({
          id: createId('bdg'),
          profileId: id,
          period: 'monthly',
          amount: roundCurrency(params.initialMonthlyBudget),
          createdAt: now,
          updatedAt: now,
        });
      }

      if (params.initialGoal && params.initialGoal.name.trim() && params.initialGoal.targetAmount > 0) {
        await db.savingsGoals.add({
          id: createId('goal'),
          profileId: id,
          name: params.initialGoal.name.trim(),
          targetAmount: roundCurrency(params.initialGoal.targetAmount),
          currentAmount: 0,
          targetDate: params.initialGoal.targetDate || addMonthsISO(todayISO(), 6),
          description: 'Created during onboarding',
          icon: 'Star',
          color: params.themeColor,
          createdAt: now,
        });
      }

      const settings = await getOrCreateAppSettings();
      await db.appSettings.put({
        ...settings,
        activeProfileId: id,
        onboardingCompleted: true,
      });
    }
  );

  await evaluateProfileAchievements(id);
  return profile;
}

export async function loadProfileBundle(profileId: string): Promise<ProfileDataBundle | null> {
  const profile = await db.profiles.get(profileId);
  if (!profile) return null;

  const [
    categories,
    transactions,
    budgets,
    savingsGoals,
    savingsJars,
    savingsActivities,
    recurringTransactions,
    billReminders,
    wishlistItems,
    noSpendChallenges,
    savingsChallenges,
    achievements,
  ] = await Promise.all([
    db.categories.where('profileId').equals(profileId).toArray(),
    db.transactions.where('profileId').equals(profileId).toArray(),
    db.budgets.where('profileId').equals(profileId).toArray(),
    db.savingsGoals.where('profileId').equals(profileId).toArray(),
    db.savingsJars.where('profileId').equals(profileId).toArray(),
    db.savingsActivities.where('profileId').equals(profileId).toArray(),
    db.recurringTransactions.where('profileId').equals(profileId).toArray(),
    db.billReminders.where('profileId').equals(profileId).toArray(),
    db.wishlistItems.where('profileId').equals(profileId).toArray(),
    db.noSpendChallenges.where('profileId').equals(profileId).toArray(),
    db.savingsChallenges.where('profileId').equals(profileId).toArray(),
    db.achievements.where('profileId').equals(profileId).toArray(),
  ]);

  transactions.sort((a, b) => (a.date === b.date ? b.createdAt.localeCompare(a.createdAt) : b.date.localeCompare(a.date)));
  savingsActivities.sort((a, b) => (a.date === b.date ? b.createdAt.localeCompare(a.createdAt) : b.date.localeCompare(a.date)));
  billReminders.sort((a, b) => a.dueDate.localeCompare(b.dueDate));

  return {
    profile,
    categories,
    transactions,
    budgets,
    savingsGoals,
    savingsJars,
    savingsActivities,
    recurringTransactions,
    billReminders,
    wishlistItems,
    noSpendChallenges,
    savingsChallenges,
    achievements,
  };
}

export async function deleteProfileCascade(profileId: string): Promise<void> {
  await db.transaction(
    'rw',
    [
      db.profiles,
      db.categories,
      db.transactions,
      db.budgets,
      db.savingsGoals,
      db.savingsJars,
      db.savingsActivities,
      db.recurringTransactions,
      db.billReminders,
      db.wishlistItems,
      db.noSpendChallenges,
      db.savingsChallenges,
      db.achievements,
      db.appSettings,
    ],
    async () => {
      await Promise.all([
        db.profiles.delete(profileId),
        db.categories.where('profileId').equals(profileId).delete(),
        db.transactions.where('profileId').equals(profileId).delete(),
        db.budgets.where('profileId').equals(profileId).delete(),
        db.savingsGoals.where('profileId').equals(profileId).delete(),
        db.savingsJars.where('profileId').equals(profileId).delete(),
        db.savingsActivities.where('profileId').equals(profileId).delete(),
        db.recurringTransactions.where('profileId').equals(profileId).delete(),
        db.billReminders.where('profileId').equals(profileId).delete(),
        db.wishlistItems.where('profileId').equals(profileId).delete(),
        db.noSpendChallenges.where('profileId').equals(profileId).delete(),
        db.savingsChallenges.where('profileId').equals(profileId).delete(),
        db.achievements.where('profileId').equals(profileId).delete(),
      ]);

      const remaining = await db.profiles.toArray();
      const settings = await getOrCreateAppSettings();
      const nextActive =
        settings.activeProfileId === profileId
          ? remaining.find((p) => p.isDefault)?.id ?? remaining[0]?.id
          : settings.activeProfileId;

      if (remaining.length > 0 && !remaining.some((p) => p.isDefault)) {
        await db.profiles.update(remaining[0].id, { isDefault: true });
      }

      await db.appSettings.put({
        ...settings,
        activeProfileId: nextActive,
      });
    }
  );
}

/**
 * Generates due recurring transactions for a profile up to today without creating duplicates.
 */
export async function processRecurringTransactions(profileId: string): Promise<number> {
  const today = todayISO();
  const rules = await db.recurringTransactions.where('profileId').equals(profileId).toArray();
  const activeRules = rules.filter((r) => r.active && r.startDate <= today);
  if (activeRules.length === 0) return 0;

  let createdCount = 0;

  await db.transaction('rw', [db.transactions, db.recurringTransactions], async () => {
    const existingTx = await db.transactions.where('profileId').equals(profileId).toArray();
    const existingKeys = new Set(
      existingTx.filter((t) => t.recurringId).map((t) => `${t.recurringId}::${t.date}`)
    );

    for (const rule of activeRules) {
      let cursor = rule.lastGeneratedDate
        ? nextOccurrence(rule.lastGeneratedDate, rule.frequency)
        : rule.startDate;
      const maxDate = rule.endDate && rule.endDate < today ? rule.endDate : today;
      let latestGenerated = rule.lastGeneratedDate;
      let guard = 0;

      while (cursor <= maxDate && guard < 366) {
        guard += 1;
        const key = `${rule.id}::${cursor}`;
        if (!existingKeys.has(key)) {
          const now = new Date().toISOString();
          await db.transactions.add({
            id: createId('tx'),
            profileId,
            type: rule.type,
            amount: roundCurrency(rule.amount),
            categoryId: rule.categoryId,
            date: cursor,
            description: rule.name,
            paymentMethod: rule.paymentMethod || 'Cash',
            notes: `Auto-generated from ${rule.frequency} recurring schedule`,
            recurringId: rule.id,
            createdAt: now,
            updatedAt: now,
          });
          existingKeys.add(key);
          createdCount += 1;
        }
        latestGenerated = cursor;
        cursor = nextOccurrence(cursor, rule.frequency);
      }

      if (latestGenerated && latestGenerated !== rule.lastGeneratedDate) {
        await db.recurringTransactions.update(rule.id, { lastGeneratedDate: latestGenerated });
      }
    }
  });

  if (createdCount > 0) {
    await evaluateProfileAchievements(profileId);
  }
  return createdCount;
}

function nextOccurrence(dateISO: string, frequency: RecurringTransaction['frequency']): string {
  switch (frequency) {
    case 'daily':
      return addDaysISO(dateISO, 1);
    case 'weekly':
      return addDaysISO(dateISO, 7);
    case 'monthly':
      return addMonthsISO(dateISO, 1);
    case 'yearly':
      return addMonthsISO(dateISO, 12);
  }
}

/**
 * Evaluates all gamified achievements strictly from real database records for profileId.
 */
export async function evaluateProfileAchievements(profileId: string): Promise<Achievement[]> {
  const [
    transactions,
    goals,
    jars,
    budgets,
    noSpends,
    existingAchievements,
  ] = await Promise.all([
    db.transactions.where('profileId').equals(profileId).toArray(),
    db.savingsGoals.where('profileId').equals(profileId).toArray(),
    db.savingsJars.where('profileId').equals(profileId).toArray(),
    db.budgets.where('profileId').equals(profileId).toArray(),
    db.noSpendChallenges.where('profileId').equals(profileId).toArray(),
    db.achievements.where('profileId').equals(profileId).toArray(),
  ]);

  let current = existingAchievements;
  if (current.length === 0) {
    current = createDefaultAchievements(profileId);
    await db.achievements.bulkPut(current);
  }

  const today = todayISO();
  const realLedgerTx = transactions.filter(
    (t) => (t.type === 'income' || t.type === 'expense') && t.date <= today
  );
  const totalSaved = roundCurrency(
    goals.reduce((sum, g) => sum + g.currentAmount, 0) +
      jars.reduce((sum, j) => sum + j.balance, 0)
  );
  const completedGoalsCount = goals.filter((g) => g.currentAmount >= g.targetAmount && g.targetAmount > 0).length;
  const maxNoSpendDays = noSpends.reduce((max, c) => Math.max(max, c.completedDates.length), 0);

  const monthPrefix = today.slice(0, 7);
  const monthExpenses = transactions
    .filter((t) => t.type === 'expense' && t.date.startsWith(monthPrefix) && t.date <= today)
    .reduce((s, t) => s + t.amount, 0);
  const monthlyBudget = budgets.find((b) => b.period === 'monthly');
  const withinMonthlyBudget =
    !!monthlyBudget && monthlyBudget.amount > 0 && monthExpenses > 0 && monthExpenses <= monthlyBudget.amount;

  const weekStart = addDaysISO(today, -6);
  const weekExpenses = transactions
    .filter((t) => t.type === 'expense' && t.date >= weekStart && t.date <= today)
    .reduce((s, t) => s + t.amount, 0);
  const weeklyBudget = budgets.find((b) => b.period === 'weekly');
  const withinWeeklyBudget =
    !!weeklyBudget && weeklyBudget.amount > 0 && weekExpenses > 0 && weekExpenses <= weeklyBudget.amount;

  const progressMap: Record<string, number> = {
    first_transaction: Math.min(1, realLedgerTx.length),
    first_savings_goal: Math.min(1, goals.length),
    first_1000_saved: Math.min(1000, Math.floor(totalSaved)),
    savings_goal_completed: Math.min(1, completedGoalsCount),
    first_week_within_budget: withinWeeklyBudget ? 1 : 0,
    monthly_budget_master: withinMonthlyBudget ? 1 : 0,
    no_spend_7_days: Math.min(7, maxNoSpendDays),
    diary_keeper_10: Math.min(10, realLedgerTx.length),
  };

  const now = new Date().toISOString();
  const updated = current.map((ach) => {
    const progress = progressMap[ach.code] ?? ach.progress;
    const isNowUnlocked = ach.unlocked || progress >= ach.target;
    return {
      ...ach,
      progress,
      unlocked: isNowUnlocked,
      unlockedAt: isNowUnlocked ? ach.unlockedAt ?? now : undefined,
    };
  });

  await db.achievements.bulkPut(updated);
  return updated;
}

export async function exportBackupPayload(profileIds?: string[]): Promise<BackupPayload> {
  const allProfiles = await db.profiles.toArray();
  const selected = profileIds && profileIds.length > 0
    ? allProfiles.filter((p) => profileIds.includes(p.id))
    : allProfiles;

  const bundles: ProfileDataBundle[] = [];
  for (const prof of selected) {
    const bundle = await loadProfileBundle(prof.id);
    if (bundle) bundles.push(bundle);
  }

  return {
    format: 'bimoriee-backup',
    version: 1,
    exportedAt: new Date().toISOString(),
    profiles: bundles,
  };
}

export interface ImportSummary {
  profilesImported: number;
  profilesSkipped: number;
  transactionsAdded: number;
  recordsAdded: number;
}

export async function importBackupPayload(
  raw: unknown,
  mode: 'merge' | 'duplicate_as_new'
): Promise<ImportSummary> {
  if (!raw || typeof raw !== 'object') {
    throw new Error('Invalid backup file: expected a JSON object.');
  }
  const payload = raw as Partial<BackupPayload>;
  if (payload.format !== 'bimoriee-backup' || !Array.isArray(payload.profiles)) {
    throw new Error('Unrecognized backup format. Please select a valid bimoriee backup file.');
  }

  let profilesImported = 0;
  let profilesSkipped = 0;
  let transactionsAdded = 0;
  let recordsAdded = 0;

  await db.transaction(
    'rw',
    [
      db.profiles,
      db.categories,
      db.transactions,
      db.budgets,
      db.savingsGoals,
      db.savingsJars,
      db.savingsActivities,
      db.recurringTransactions,
      db.billReminders,
      db.wishlistItems,
      db.noSpendChallenges,
      db.savingsChallenges,
      db.achievements,
    ],
    async () => {
      for (const bundle of payload.profiles!) {
        if (!bundle?.profile?.id || !bundle.profile.name) {
          profilesSkipped += 1;
          continue;
        }

        const existingProfile = await db.profiles.get(bundle.profile.id);
        let targetProfileId = bundle.profile.id;
        const idMap = new Map<string, string>();

        if (existingProfile && mode === 'duplicate_as_new') {
          targetProfileId = createId('prof');
          await db.profiles.add({
            ...bundle.profile,
            id: targetProfileId,
            name: `${bundle.profile.name} (Restored)`,
            isDefault: false,
            updatedAt: new Date().toISOString(),
          });
          profilesImported += 1;
        } else if (!existingProfile) {
          await db.profiles.add({
            ...bundle.profile,
            isDefault: (await db.profiles.count()) === 0,
          });
          profilesImported += 1;
        } else {
          // Merge mode on existing profile: preserve profile without overwriting existing unique IDs
          profilesImported += 1;
        }

        const remapId = (oldId: string, prefix: string) => {
          if (targetProfileId === bundle.profile.id) return oldId;
          if (!idMap.has(oldId)) idMap.set(oldId, createId(prefix));
          return idMap.get(oldId)!;
        };

        // Categories
        for (const cat of bundle.categories || []) {
          const newId = remapId(cat.id, 'cat');
          if (!(await db.categories.get(newId))) {
            await db.categories.add({ ...cat, id: newId, profileId: targetProfileId });
            recordsAdded += 1;
          }
        }

        // Savings goals & jars first so activities/tx can remap IDs
        for (const goal of bundle.savingsGoals || []) {
          const newId = remapId(goal.id, 'goal');
          if (!(await db.savingsGoals.get(newId))) {
            await db.savingsGoals.add({ ...goal, id: newId, profileId: targetProfileId });
            recordsAdded += 1;
          }
        }
        for (const jar of bundle.savingsJars || []) {
          const newId = remapId(jar.id, 'jar');
          if (!(await db.savingsJars.get(newId))) {
            await db.savingsJars.add({ ...jar, id: newId, profileId: targetProfileId });
            recordsAdded += 1;
          }
        }
        for (const rec of bundle.recurringTransactions || []) {
          const newId = remapId(rec.id, 'rec');
          if (!(await db.recurringTransactions.get(newId))) {
            await db.recurringTransactions.add({
              ...rec,
              id: newId,
              profileId: targetProfileId,
              categoryId: remapId(rec.categoryId, 'cat'),
            });
            recordsAdded += 1;
          }
        }
        for (const tx of bundle.transactions || []) {
          const newId = remapId(tx.id, 'tx');
          if (!(await db.transactions.get(newId))) {
            await db.transactions.add({
              ...tx,
              id: newId,
              profileId: targetProfileId,
              categoryId: tx.categoryId ? remapId(tx.categoryId, 'cat') : tx.categoryId,
              relatedGoalId: tx.relatedGoalId ? remapId(tx.relatedGoalId, 'goal') : undefined,
              relatedJarId: tx.relatedJarId ? remapId(tx.relatedJarId, 'jar') : undefined,
              recurringId: tx.recurringId ? remapId(tx.recurringId, 'rec') : undefined,
            });
            transactionsAdded += 1;
            recordsAdded += 1;
          }
        }
        for (const bdg of bundle.budgets || []) {
          const newId = remapId(bdg.id, 'bdg');
          if (!(await db.budgets.get(newId))) {
            await db.budgets.add({
              ...bdg,
              id: newId,
              profileId: targetProfileId,
              categoryId: bdg.categoryId ? remapId(bdg.categoryId, 'cat') : undefined,
            });
            recordsAdded += 1;
          }
        }
        for (const act of bundle.savingsActivities || []) {
          const newId = remapId(act.id, 'sact');
          if (!(await db.savingsActivities.get(newId))) {
            await db.savingsActivities.add({
              ...act,
              id: newId,
              profileId: targetProfileId,
              targetId: remapId(act.targetId, act.targetType === 'goal' ? 'goal' : 'jar'),
            });
            recordsAdded += 1;
          }
        }
        for (const bill of bundle.billReminders || []) {
          const newId = remapId(bill.id, 'bill');
          if (!(await db.billReminders.get(newId))) {
            await db.billReminders.add({
              ...bill,
              id: newId,
              profileId: targetProfileId,
              categoryId: remapId(bill.categoryId, 'cat'),
            });
            recordsAdded += 1;
          }
        }
        for (const item of bundle.wishlistItems || []) {
          const newId = remapId(item.id, 'wish');
          if (!(await db.wishlistItems.get(newId))) {
            await db.wishlistItems.add({
              ...item,
              id: newId,
              profileId: targetProfileId,
              categoryId: remapId(item.categoryId, 'cat'),
            });
            recordsAdded += 1;
          }
        }
        for (const nsc of bundle.noSpendChallenges || []) {
          const newId = remapId(nsc.id, 'nsc');
          if (!(await db.noSpendChallenges.get(newId))) {
            await db.noSpendChallenges.add({
              ...nsc,
              id: newId,
              profileId: targetProfileId,
              excludedCategoryIds: (nsc.excludedCategoryIds || []).map((cid) => remapId(cid, 'cat')),
            });
            recordsAdded += 1;
          }
        }
        for (const sc of bundle.savingsChallenges || []) {
          const newId = remapId(sc.id, 'sc');
          if (!(await db.savingsChallenges.get(newId))) {
            await db.savingsChallenges.add({ ...sc, id: newId, profileId: targetProfileId });
            recordsAdded += 1;
          }
        }
        for (const ach of bundle.achievements || []) {
          const newId = `${targetProfileId}_ach_${ach.code}`;
          if (!(await db.achievements.get(newId))) {
            await db.achievements.add({ ...ach, id: newId, profileId: targetProfileId });
            recordsAdded += 1;
          }
        }
      }
    }
  );

  return { profilesImported, profilesSkipped, transactionsAdded, recordsAdded };
}
