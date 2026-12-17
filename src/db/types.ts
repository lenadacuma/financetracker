export type TransactionType =
  | 'income'
  | 'expense'
  | 'savings_deposit'
  | 'savings_withdraw'
  | 'jar_transfer';

export type CategoryType = 'income' | 'expense';
export type BudgetPeriod = 'monthly' | 'weekly' | 'category';
export type Frequency = 'daily' | 'weekly' | 'monthly' | 'yearly';
export type ReminderSchedule = 'on_due' | '1_day_before' | '3_days_before' | '1_week_before';
export type WishlistPriority = 'high' | 'medium' | 'low';
export type SavingsChallengeType = '30_day' | '52_week' | 'custom';
export type DateFormatOption = 'MMM d, yyyy' | 'MM/dd/yyyy' | 'yyyy-MM-dd';

export interface UserProfile {
  id: string;
  name: string;
  avatarId: string;
  themeColor: string;
  isDefault: boolean;
  pinHash?: string;
  biometricEnabled: boolean;
  currency: 'PHP';
  dailySpendingLimit: number;
  createdAt: string;
  updatedAt: string;
}

export interface Category {
  id: string;
  profileId: string;
  name: string;
  type: CategoryType;
  icon: string;
  color: string;
  isDefault: boolean;
}

export interface Transaction {
  id: string;
  profileId: string;
  type: TransactionType;
  amount: number;
  categoryId: string;
  date: string; // YYYY-MM-DD
  description: string;
  paymentMethod?: string;
  notes?: string;
  receiptDataUrl?: string;
  relatedGoalId?: string;
  relatedJarId?: string;
  recurringId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Budget {
  id: string;
  profileId: string;
  period: BudgetPeriod;
  categoryId?: string;
  amount: number;
  createdAt: string;
  updatedAt: string;
}

export interface SavingsGoal {
  id: string;
  profileId: string;
  name: string;
  targetAmount: number;
  currentAmount: number;
  targetDate: string;
  description: string;
  icon: string;
  color: string;
  completedAt?: string;
  createdAt: string;
}

export interface SavingsJar {
  id: string;
  profileId: string;
  name: string;
  balance: number;
  icon: string;
  color: string;
  notes?: string;
  createdAt: string;
}

export interface SavingsActivity {
  id: string;
  profileId: string;
  targetType: 'goal' | 'jar';
  targetId: string;
  targetName: string;
  action: 'deposit' | 'withdraw';
  amount: number;
  date: string;
  note?: string;
  createdAt: string;
}

export interface RecurringTransaction {
  id: string;
  profileId: string;
  name: string;
  amount: number;
  categoryId: string;
  type: 'income' | 'expense';
  paymentMethod?: string;
  startDate: string;
  endDate?: string;
  frequency: Frequency;
  active: boolean;
  lastGeneratedDate?: string;
  createdAt: string;
}

export interface BillReminder {
  id: string;
  profileId: string;
  name: string;
  amount: number;
  dueDate: string;
  categoryId: string;
  reminderSchedule: ReminderSchedule;
  status: 'unpaid' | 'paid';
  paidDate?: string;
  notes?: string;
  createdAt: string;
}

export interface WishlistItem {
  id: string;
  profileId: string;
  name: string;
  estimatedPrice: number;
  categoryId: string;
  priority: WishlistPriority;
  imageDataUrl?: string;
  targetDate?: string;
  notes?: string;
  purchased: boolean;
  purchasedDate?: string;
  createdAt: string;
}

export interface NoSpendChallenge {
  id: string;
  profileId: string;
  name: string;
  startDate: string;
  durationDays: number;
  excludedCategoryIds: string[];
  completedDates: string[];
  active: boolean;
  createdAt: string;
}

export interface SavingsChallengeStep {
  index: number;
  label: string;
  amount: number;
  completed: boolean;
  completedDate?: string;
}

export interface SavingsChallenge {
  id: string;
  profileId: string;
  type: SavingsChallengeType;
  name: string;
  targetAmount: number;
  steps: SavingsChallengeStep[];
  createdAt: string;
}

export interface Achievement {
  id: string;
  profileId: string;
  code: string;
  title: string;
  description: string;
  icon: string;
  unlocked: boolean;
  unlockedAt?: string;
  progress: number;
  target: number;
}

export interface AppSettings {
  id: 'global';
  theme: 'light' | 'dark';
  activeProfileId?: string;
  hideAmounts: boolean;
  dateFormat: DateFormatOption;
  notificationsEnabled: boolean;
  onboardingCompleted: boolean;
}

export interface ProfileDataBundle {
  profile: UserProfile;
  categories: Category[];
  transactions: Transaction[];
  budgets: Budget[];
  savingsGoals: SavingsGoal[];
  savingsJars: SavingsJar[];
  savingsActivities: SavingsActivity[];
  recurringTransactions: RecurringTransaction[];
  billReminders: BillReminder[];
  wishlistItems: WishlistItem[];
  noSpendChallenges: NoSpendChallenge[];
  savingsChallenges: SavingsChallenge[];
  achievements: Achievement[];
}

export interface BackupPayload {
  format: 'bimoriee-backup';
  version: 1;
  exportedAt: string;
  profiles: ProfileDataBundle[];
}
