import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDownLeft,
  ArrowUpRight,
  Bell,
  Check,
  ChevronRight,
  Eye,
  EyeOff,
  PiggyBank,
  Plus,
  ReceiptText,
  Sparkles,
} from 'lucide-react';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { useFinance } from '../context/FinanceContext';
import { KawaiiAvatar } from '../components/KawaiiAvatars';
import { CategoryIcon } from '../components/CategoryIcon';
import { EmptyStateCard } from '../components/FeedbackUI';
import { ILLUSTRATIONS } from '../assets/illustrations';
import {
  buildSmartInsights,
  calculateFinancialSummary,
  evaluateBudgetStatus,
  formatDateDisplay,
  formatPHP,
  getGreeting,
  roundCurrency,
  todayISO,
} from '../utils/finance';
import { Transaction } from '../db/types';

interface DashboardViewProps {
  onQuickAdd: (type: 'income' | 'expense') => void;
  onEditTransaction: (tx: Transaction) => void;
  onNavigateTab: (tab: 'home' | 'transactions' | 'budget' | 'insights' | 'more') => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  onQuickAdd,
  onEditTransaction,
  onNavigateTab,
}) => {
  const {
    bundle,
    settings,
    toggleHideAmounts,
    openProfileSelector,
    updateProfile,
    markBillPaid,
  } = useFinance();

  const [editingDaily, setEditingDaily] = useState(false);
  const [dailyInput, setDailyInput] = useState('');

  const summary = useMemo(
    () =>
      bundle
        ? calculateFinancialSummary(bundle.transactions, bundle.savingsGoals, bundle.savingsJars)
        : null,
    [bundle]
  );

  const categoryMap = useMemo(
    () => new Map((bundle?.categories || []).map((c) => [c.id, c])),
    [bundle?.categories]
  );

  const budgetStatuses = useMemo(
    () =>
      (bundle?.budgets || []).map((b) =>
        evaluateBudgetStatus(b, bundle?.transactions || [])
      ),
    [bundle?.budgets, bundle?.transactions]
  );

  const monthlyBudgetStatus = budgetStatuses.find((b) => b.budget.period === 'monthly');

  const expenseBreakdown = useMemo(() => {
    if (!bundle) return [];
    const today = todayISO();
    const curMonth = today.slice(0, 7);
    const map = new Map<string, number>();
    for (const tx of bundle.transactions) {
      if (tx.type === 'expense' && tx.date.startsWith(curMonth) && tx.date <= today) {
        map.set(tx.categoryId, roundCurrency((map.get(tx.categoryId) || 0) + tx.amount));
      }
    }
    return Array.from(map.entries())
      .map(([cid, total]) => {
        const cat = categoryMap.get(cid);
        return {
          id: cid,
          name: cat?.name || 'Others',
          color: cat?.color || '#C8B6E8',
          value: total,
        };
      })
      .sort((a, b) => b.value - a.value);
  }, [bundle, categoryMap]);

  const upcomingBills = useMemo(
    () => (bundle?.billReminders || []).filter((b) => b.status === 'unpaid').slice(0, 4),
    [bundle?.billReminders]
  );

  const insights = useMemo(
    () =>
      bundle
        ? buildSmartInsights(
            bundle.transactions,
            bundle.categories,
            bundle.savingsGoals,
            bundle.savingsJars
          ).slice(0, 3)
        : [],
    [bundle]
  );

  if (!bundle || !summary) return null;

  const { profile } = bundle;
  const hidden = settings.hideAmounts;
  const today = todayISO();
  const dailyLimit = profile.dailySpendingLimit || 0;
  const dailyRemaining = roundCurrency(dailyLimit - summary.todayExpenses);
  const dailyPercent = dailyLimit > 0 ? Math.min(100, roundCurrency((summary.todayExpenses / dailyLimit) * 100)) : 0;
  const dailyExceeded = dailyLimit > 0 && summary.todayExpenses > dailyLimit;

  const recentTransactions = bundle.transactions.slice(0, 6);

  const handleSaveDailyLimit = async () => {
    const val = Number(dailyInput);
    if (!Number.isNaN(val) && val >= 0) {
      await updateProfile(profile.id, { dailySpendingLimit: val });
    }
    setEditingDaily(false);
  };

  return (
    <div className="space-y-6">
      {/* Greeting & Profile Switcher Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <button
            type="button"
            onClick={openProfileSelector}
            title="Switch Profile"
            className="rounded-full p-0.5 transition hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A58BCB]"
            style={{ border: `2px solid ${profile.themeColor}` }}
          >
            <KawaiiAvatar avatarId={profile.avatarId} size={52} />
          </button>
          <div>
            <p className="text-xs font-medium text-[#75658E] dark:text-[#BEB2D4]">
              {formatDateDisplay(today, settings.dateFormat)}
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#514466] dark:text-[#F5F0FC]">
              {getGreeting()}, {profile.name}
            </h1>
          </div>
        </div>

        <button
          type="button"
          onClick={openProfileSelector}
          className="rounded-xl border border-[#514466]/15 dark:border-[#C8B6E8]/20 bg-[#FFFCFF] dark:bg-[#221C30] px-4 py-2 text-xs font-semibold text-[#514466] dark:text-[#F5F0FC] hover:bg-[#EAE0F6]/50 dark:hover:bg-[#2C243D] transition min-h-[40px] whitespace-nowrap"
        >
          Switch Profile
        </button>
      </div>

      {/* Primary Focal Anchor: Balance Card + Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div
          className="lg:col-span-7 rounded-3xl p-6 sm:p-7 text-[#514466] dark:text-[#F5F0FC] relative overflow-hidden border border-[#514466]/10 dark:border-[#C8B6E8]/15"
          style={{
            background:
              settings.theme === 'dark'
                ? 'linear-gradient(135deg, #2D2342 0%, #3A2C54 55%, #46314F 100%)'
                : 'linear-gradient(135deg, #E5DAFA 0%, #F1E4FA 55%, #F9E2EE 100%)',
          }}
        >
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-semibold text-[#75658E] dark:text-[#D3C6EA]">
                Total Available Balance
              </p>
              <p className="mt-1.5 font-numeric text-3xl sm:text-4xl font-bold tracking-tight">
                {formatPHP(summary.availableBalance, hidden)}
              </p>
              <p className="mt-1 text-xs text-[#75658E] dark:text-[#BEB2D4]">
                Total Income minus Total Expenses · Philippine Peso (PHP)
              </p>
            </div>
            <button
              type="button"
              onClick={toggleHideAmounts}
              aria-label={hidden ? 'Reveal financial amounts' : 'Hide financial amounts'}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#FFFCFF]/70 dark:bg-[#171320]/50 text-[#514466] dark:text-[#F5F0FC] hover:bg-[#FFFCFF] dark:hover:bg-[#171320]/80 transition"
            >
              {hidden ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
            </button>
          </div>

          <div className="mt-6 grid grid-cols-2 sm:grid-cols-3 gap-4 pt-5 border-t border-[#514466]/12 dark:border-[#C8B6E8]/15">
            <div>
              <p className="text-xs text-[#75658E] dark:text-[#BEB2D4]">Total Income</p>
              <p className="mt-0.5 font-numeric text-base sm:text-lg font-bold text-[#2E7A5C] dark:text-[#7EDAB2]">
                {formatPHP(summary.totalIncome, hidden)}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#75658E] dark:text-[#BEB2D4]">Total Expenses</p>
              <p className="mt-0.5 font-numeric text-base sm:text-lg font-bold text-[#A93E56] dark:text-[#F28FA4]">
                {formatPHP(summary.totalExpenses, hidden)}
              </p>
            </div>
            <div className="col-span-2 sm:col-span-1">
              <p className="text-xs text-[#75658E] dark:text-[#BEB2D4]">Saved in Goals & Jars</p>
              <p className="mt-0.5 font-numeric text-base sm:text-lg font-bold text-[#514466] dark:text-[#F5F0FC]">
                {formatPHP(summary.totalSavings, hidden)}
              </p>
            </div>
          </div>
        </div>

        {/* Quick Actions Panel */}
        <div className="lg:col-span-5 kawaii-card p-5 flex flex-col justify-between">
          <div>
            <h2 className="font-display text-base font-bold text-[#514466] dark:text-[#F5F0FC]">
              Quick Actions
            </h2>
            <p className="text-xs text-[#75658E] dark:text-[#BEB2D4] mt-0.5">
              Record a new entry in your finance diary
            </p>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => onQuickAdd('income')}
              className="flex items-center gap-2.5 rounded-2xl bg-[#E5F6EE] dark:bg-[#1E352B] px-4 py-3.5 text-left transition hover:brightness-95 active:scale-[0.98] min-h-[56px]"
            >
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#3E8E6E] text-white">
                <ArrowDownLeft className="h-4 w-4" />
              </div>
              <span className="text-sm font-semibold text-[#28634B] dark:text-[#A4E8C9]">
                Add Income
              </span>
            </button>

            <button
              type="button"
              onClick={() => onQuickAdd('expense')}
              className="flex items-center gap-2.5 rounded-2xl bg-[#FCE9EE] dark:bg-[#3A1E26] px-4 py-3.5 text-left transition hover:brightness-95 active:scale-[0.98] min-h-[56px]"
            >
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#C4556E] text-white">
                <ArrowUpRight className="h-4 w-4" />
              </div>
              <span className="text-sm font-semibold text-[#8E2F44] dark:text-[#F5B0BF]">
                Add Expense
              </span>
            </button>

            <button
              type="button"
              onClick={() => onNavigateTab('budget')}
              className="flex items-center gap-2.5 rounded-2xl bg-[#F3EDFA] dark:bg-[#2C243D] px-4 py-3.5 text-left transition hover:bg-[#EAE0F6] dark:hover:bg-[#352C49] active:scale-[0.98] min-h-[56px]"
            >
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#A58BCB] text-white">
                <PiggyBank className="h-4 w-4" />
              </div>
              <span className="text-sm font-semibold text-[#514466] dark:text-[#F5F0FC]">
                Add Savings
              </span>
            </button>

            <button
              type="button"
              onClick={() => onNavigateTab('transactions')}
              className="flex items-center gap-2.5 rounded-2xl bg-[#F3EDFA] dark:bg-[#2C243D] px-4 py-3.5 text-left transition hover:bg-[#EAE0F6] dark:hover:bg-[#352C49] active:scale-[0.98] min-h-[56px]"
            >
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#8E7CC3] text-white">
                <ReceiptText className="h-4 w-4" />
              </div>
              <span className="text-sm font-semibold text-[#514466] dark:text-[#F5F0FC]">
                Transactions
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* Key Trackers Strip: Monthly Budget, Daily Spending Limit, Savings Progress */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Remaining Monthly Budget */}
        <div className="kawaii-card p-5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs font-semibold text-[#75658E] dark:text-[#BEB2D4]">
              Monthly Budget Remaining
            </h3>
            <button
              type="button"
              onClick={() => onNavigateTab('budget')}
              className="text-xs font-semibold text-[#A58BCB] hover:underline"
            >
              Manage
            </button>
          </div>

          {monthlyBudgetStatus ? (
            <>
              <p
                className={`mt-2 font-numeric text-2xl font-bold ${
                  monthlyBudgetStatus.state === 'exceeded'
                    ? 'text-[#B84A62] dark:text-[#F28FA4]'
                    : 'text-[#514466] dark:text-[#F5F0FC]'
                }`}
              >
                {formatPHP(monthlyBudgetStatus.remaining, hidden)}
              </p>
              <div className="mt-3 h-2.5 w-full rounded-full bg-[#EAE0F6] dark:bg-[#2C243D] overflow-hidden">
                <div
                  className="h-full rounded-full transition-all"
                  style={{
                    width: `${Math.min(100, monthlyBudgetStatus.percent)}%`,
                    backgroundColor:
                      monthlyBudgetStatus.state === 'exceeded'
                        ? '#C4556E'
                        : monthlyBudgetStatus.state === 'approaching'
                        ? '#D8A33D'
                        : '#79BFA4',
                  }}
                />
              </div>
              <p className="mt-2 text-xs text-[#75658E] dark:text-[#BEB2D4]">
                Spent {formatPHP(monthlyBudgetStatus.spent, hidden)} of{' '}
                {formatPHP(monthlyBudgetStatus.budget.amount, hidden)} ·{' '}
                <span
                  className={
                    monthlyBudgetStatus.state === 'exceeded'
                      ? 'font-semibold text-[#B84A62] dark:text-[#F28FA4]'
                      : monthlyBudgetStatus.state === 'approaching'
                      ? 'font-semibold text-[#A87923] dark:text-[#F4CE7C]'
                      : 'font-semibold text-[#3E8E6E] dark:text-[#7EDAB2]'
                  }
                >
                  {monthlyBudgetStatus.state === 'exceeded'
                    ? 'Exceeded budget'
                    : monthlyBudgetStatus.state === 'approaching'
                    ? 'Approaching limit'
                    : 'Within budget'}
                </span>
              </p>
            </>
          ) : (
            <div className="mt-3">
              <p className="text-sm text-[#75658E] dark:text-[#BEB2D4]">
                No monthly budget set yet.
              </p>
              <button
                type="button"
                onClick={() => onNavigateTab('budget')}
                className="mt-2.5 text-xs font-semibold text-[#A58BCB] hover:underline"
              >
                Set monthly limit →
              </button>
            </div>
          )}
        </div>

        {/* Daily Spending Limit */}
        <div className="kawaii-card p-5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs font-semibold text-[#75658E] dark:text-[#BEB2D4]">
              Daily Spending Limit
            </h3>
            {!editingDaily && (
              <button
                type="button"
                onClick={() => {
                  setDailyInput(dailyLimit > 0 ? String(dailyLimit) : '');
                  setEditingDaily(true);
                }}
                className="text-xs font-semibold text-[#A58BCB] hover:underline"
              >
                {dailyLimit > 0 ? 'Edit' : 'Set Limit'}
              </button>
            )}
          </div>

          {editingDaily ? (
            <div className="mt-2.5 flex items-center gap-2">
              <input
                type="number"
                min="0"
                step="0.01"
                value={dailyInput}
                onChange={(e) => setDailyInput(e.target.value)}
                placeholder="₱ Daily allowance"
                className="w-full rounded-xl border border-[#514466]/15 dark:border-[#C8B6E8]/20 bg-[#F3EDFA]/50 dark:bg-[#2C243D] px-3 py-2 text-sm font-numeric text-[#514466] dark:text-[#F5F0FC]"
                autoFocus
              />
              <button
                type="button"
                onClick={handleSaveDailyLimit}
                className="rounded-xl bg-[#A58BCB] px-3.5 py-2 text-xs font-semibold text-white min-h-[38px]"
              >
                Save
              </button>
            </div>
          ) : dailyLimit > 0 ? (
            <>
              <p
                className={`mt-2 font-numeric text-2xl font-bold ${
                  dailyExceeded
                    ? 'text-[#B84A62] dark:text-[#F28FA4]'
                    : 'text-[#514466] dark:text-[#F5F0FC]'
                }`}
              >
                {formatPHP(dailyRemaining, hidden)}
              </p>
              <div className="mt-3 h-2.5 w-full rounded-full bg-[#EAE0F6] dark:bg-[#2C243D] overflow-hidden">
                <div
                  className="h-full rounded-full transition-all"
                  style={{
                    width: `${dailyPercent}%`,
                    backgroundColor: dailyExceeded ? '#C4556E' : dailyPercent >= 80 ? '#D8A33D' : '#A58BCB',
                  }}
                />
              </div>
              <p className="mt-2 text-xs text-[#75658E] dark:text-[#BEB2D4] flex items-center gap-1.5">
                {dailyExceeded && <AlertTriangle className="h-3.5 w-3.5 text-[#B84A62] shrink-0" />}
                <span>
                  Today: {formatPHP(summary.todayExpenses, hidden)} / {formatPHP(dailyLimit, hidden)}
                  {dailyExceeded ? ' · Limit exceeded' : ' remaining'}
                </span>
              </p>
            </>
          ) : (
            <div className="mt-3">
              <p className="text-sm text-[#75658E] dark:text-[#BEB2D4]">
                Spent today: <span className="font-numeric font-semibold">{formatPHP(summary.todayExpenses, hidden)}</span>
              </p>
              <p className="mt-1 text-xs text-[#75658E] dark:text-[#BEB2D4]">
                Set a daily allowance to keep impulse spending gentle.
              </p>
            </div>
          )}
        </div>

        {/* Savings Progress */}
        <div className="kawaii-card p-5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs font-semibold text-[#75658E] dark:text-[#BEB2D4]">
              Savings Progress
            </h3>
            <button
              type="button"
              onClick={() => onNavigateTab('budget')}
              className="text-xs font-semibold text-[#A58BCB] hover:underline"
            >
              Goals & Jars
            </button>
          </div>
          <p className="mt-2 font-numeric text-2xl font-bold text-[#514466] dark:text-[#F5F0FC]">
            {formatPHP(summary.totalSavings, hidden)}
          </p>
          <div className="mt-3 h-2.5 w-full rounded-full bg-[#EAE0F6] dark:bg-[#2C243D] overflow-hidden">
            <div
              className="h-full rounded-full bg-[#A58BCB] transition-all"
              style={{ width: `${summary.savingsProgressPct}%` }}
            />
          </div>
          <p className="mt-2 text-xs text-[#75658E] dark:text-[#BEB2D4]">
            {bundle.savingsGoals.length} goal{bundle.savingsGoals.length === 1 ? '' : 's'} ({summary.savingsProgressPct}%) ·{' '}
            {bundle.savingsJars.length} jar{bundle.savingsJars.length === 1 ? '' : 's'}
          </p>
        </div>
      </div>

      {/* Main 2-column content area */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left column: Recent Transactions + Budget Overview */}
        <div className="lg:col-span-7 space-y-6">
          <section className="kawaii-card p-5 sm:p-6">
            <div className="flex items-center justify-between gap-2 mb-4">
              <h2 className="font-display text-lg font-bold text-[#514466] dark:text-[#F5F0FC]">
                Recent Transactions
              </h2>
              <button
                type="button"
                onClick={() => onNavigateTab('transactions')}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#A58BCB] hover:underline"
              >
                <span>View all</span>
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>

            {recentTransactions.length === 0 ? (
              <EmptyStateCard
                imageSrc={ILLUSTRATIONS.emptyDiary}
                imageAlt="Empty finance diary illustration"
                title="Your finance diary is ready"
                description="Record your first income or expense to start seeing balances, trends, and insights."
                actionLabel="Record First Expense"
                onAction={() => onQuickAdd('expense')}
              />
            ) : (
              <div className="divide-y divide-[#514466]/8 dark:divide-[#C8B6E8]/10">
                {recentTransactions.map((tx) => {
                  const cat = categoryMap.get(tx.categoryId);
                  const isIncome = tx.type === 'income';
                  const isExpense = tx.type === 'expense';
                  return (
                    <button
                      key={tx.id}
                      type="button"
                      onClick={() => {
                        if (isIncome || isExpense) onEditTransaction(tx);
                      }}
                      className="w-full py-3.5 flex items-center justify-between gap-3 text-left hover:bg-[#F3EDFA]/45 dark:hover:bg-[#2C243D]/60 px-2 -mx-2 rounded-xl transition min-h-[58px]"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className="h-10 w-10 rounded-2xl flex items-center justify-center shrink-0 text-white"
                          style={{
                            backgroundColor:
                              cat?.color || (isIncome ? '#79BFA4' : isExpense ? '#E096BA' : '#A58BCB'),
                          }}
                        >
                          <CategoryIcon name={cat?.icon || 'PiggyBank'} className="h-4 w-4" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-[#514466] dark:text-[#F5F0FC] truncate">
                            {tx.description}
                          </p>
                          <p className="text-xs text-[#75658E] dark:text-[#BEB2D4] truncate">
                            {cat?.name || 'Savings Transfer'} · {formatDateDisplay(tx.date, settings.dateFormat)}
                            {tx.paymentMethod ? ` · ${tx.paymentMethod}` : ''}
                          </p>
                        </div>
                      </div>
                      <span
                        className={`font-numeric text-sm font-bold whitespace-nowrap shrink-0 ${
                          isIncome
                            ? 'text-[#3E8E6E] dark:text-[#7EDAB2]'
                            : isExpense
                            ? 'text-[#B84A62] dark:text-[#F28FA4]'
                            : 'text-[#75658E] dark:text-[#C8B6E8]'
                        }`}
                      >
                        {isIncome ? '+' : isExpense ? '-' : ''}
                        {formatPHP(tx.amount, hidden)}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </section>

          {/* Budget Overview */}
          {budgetStatuses.length > 0 && (
            <section className="kawaii-card p-5 sm:p-6">
              <div className="flex items-center justify-between gap-2 mb-4">
                <h2 className="font-display text-lg font-bold text-[#514466] dark:text-[#F5F0FC]">
                  Budget Overview
                </h2>
                <button
                  type="button"
                  onClick={() => onNavigateTab('budget')}
                  className="text-xs font-semibold text-[#A58BCB] hover:underline"
                >
                  All budgets
                </button>
              </div>
              <div className="space-y-4">
                {budgetStatuses.slice(0, 4).map((bs) => {
                  const cat = bs.budget.categoryId ? categoryMap.get(bs.budget.categoryId) : null;
                  const title =
                    bs.budget.period === 'monthly'
                      ? 'Overall Monthly Budget'
                      : bs.budget.period === 'weekly'
                      ? 'Overall Weekly Budget'
                      : `${cat?.name || 'Category'} Budget`;
                  return (
                    <div key={bs.budget.id}>
                      <div className="flex items-center justify-between gap-2 text-sm">
                        <span className="font-semibold text-[#514466] dark:text-[#F5F0FC] truncate">
                          {title}
                        </span>
                        <span className="font-numeric text-xs text-[#75658E] dark:text-[#BEB2D4] whitespace-nowrap">
                          {formatPHP(bs.spent, hidden)} / {formatPHP(bs.budget.amount, hidden)}
                        </span>
                      </div>
                      <div className="mt-1.5 h-2 rounded-full bg-[#EAE0F6] dark:bg-[#2C243D] overflow-hidden">
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${Math.min(100, bs.percent)}%`,
                            backgroundColor:
                              bs.state === 'exceeded'
                                ? '#C4556E'
                                : bs.state === 'approaching'
                                ? '#D8A33D'
                                : '#79BFA4',
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}
        </div>

        {/* Right column: Expense Breakdown, Upcoming Bills, Smart Insights */}
        <div className="lg:col-span-5 space-y-6">
          {/* Expense Breakdown */}
          <section className="kawaii-card p-5 sm:p-6">
            <div className="flex items-center justify-between gap-2 mb-3">
              <h2 className="font-display text-lg font-bold text-[#514466] dark:text-[#F5F0FC]">
                This Month&apos;s Expenses
              </h2>
              <button
                type="button"
                onClick={() => onNavigateTab('insights')}
                className="text-xs font-semibold text-[#A58BCB] hover:underline"
              >
                Analytics
              </button>
            </div>
            {expenseBreakdown.length === 0 ? (
              <p className="text-sm text-[#75658E] dark:text-[#BEB2D4] py-4">
                No expenses recorded yet this month.
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
                <div className="h-44 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={expenseBreakdown}
                        dataKey="value"
                        nameKey="name"
                        innerRadius={44}
                        outerRadius={72}
                        paddingAngle={3}
                      >
                        {expenseBreakdown.map((entry) => (
                          <Cell key={entry.id} fill={entry.color} stroke="none" />
                        ))}
                      </Pie>
                      <Tooltip
                        formatter={(val) => formatPHP(Number(val ?? 0), hidden)}
                        contentStyle={{
                          borderRadius: '14px',
                          border: 'none',
                          backgroundColor: settings.theme === 'dark' ? '#2C243D' : '#FFFCFF',
                          color: settings.theme === 'dark' ? '#F5F0FC' : '#514466',
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="space-y-2">
                  {expenseBreakdown.slice(0, 5).map((item) => (
                    <div key={item.id} className="flex items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="h-2.5 w-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: item.color }}
                        />
                        <span className="truncate text-[#514466] dark:text-[#F5F0FC]">
                          {item.name}
                        </span>
                      </div>
                      <span className="font-numeric font-semibold text-[#514466] dark:text-[#F5F0FC] shrink-0">
                        {formatPHP(item.value, hidden)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>

          {/* Upcoming Bills */}
          <section className="kawaii-card p-5 sm:p-6">
            <div className="flex items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2">
                <Bell className="h-4 w-4 text-[#A58BCB]" />
                <h2 className="font-display text-lg font-bold text-[#514466] dark:text-[#F5F0FC]">
                  Upcoming Bills
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onNavigateTab('transactions')}
                className="text-xs font-semibold text-[#A58BCB] hover:underline"
              >
                Manage
              </button>
            </div>
            {upcomingBills.length === 0 ? (
              <p className="text-sm text-[#75658E] dark:text-[#BEB2D4]">
                No unpaid bill reminders right now.
              </p>
            ) : (
              <div className="divide-y divide-[#514466]/8 dark:divide-[#C8B6E8]/10">
                {upcomingBills.map((bill) => {
                  const overdue = bill.dueDate < today;
                  return (
                    <div
                      key={bill.id}
                      className="py-3 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#514466] dark:text-[#F5F0FC] truncate">
                          {bill.name}
                        </p>
                        <p
                          className={`text-xs ${
                            overdue
                              ? 'text-[#B84A62] dark:text-[#F28FA4] font-semibold'
                              : 'text-[#75658E] dark:text-[#BEB2D4]'
                          }`}
                        >
                          {overdue ? 'Overdue · ' : 'Due '}
                          {formatDateDisplay(bill.dueDate, settings.dateFormat)} ·{' '}
                          <span className="font-numeric">{formatPHP(bill.amount, hidden)}</span>
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => markBillPaid(bill.id, true)}
                        className="inline-flex items-center gap-1 rounded-xl bg-[#E5F6EE] dark:bg-[#1E352B] px-3 py-1.5 text-xs font-semibold text-[#28634B] dark:text-[#A4E8C9] hover:brightness-95 min-h-[36px] shrink-0"
                      >
                        <Check className="h-3.5 w-3.5" />
                        <span>Pay</span>
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Financial Insights */}
          <section className="kawaii-card p-5 sm:p-6">
            <div className="flex items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-[#A58BCB]" />
                <h2 className="font-display text-lg font-bold text-[#514466] dark:text-[#F5F0FC]">
                  Spending Insights
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onNavigateTab('insights')}
                className="text-xs font-semibold text-[#A58BCB] hover:underline"
              >
                Full report
              </button>
            </div>
            {insights.length === 0 ? (
              <p className="text-sm text-[#75658E] dark:text-[#BEB2D4]">
                Add a few transactions and bimoriee will summarize your real spending patterns here.
              </p>
            ) : (
              <div className="space-y-3">
                {insights.map((ins) => (
                  <div
                    key={ins.id}
                    className="rounded-2xl bg-[#F3EDFA]/70 dark:bg-[#2C243D] p-3.5"
                  >
                    <p className="text-sm font-semibold text-[#514466] dark:text-[#F5F0FC]">
                      {ins.title}
                    </p>
                    <p className="mt-0.5 text-xs text-[#75658E] dark:text-[#BEB2D4] leading-relaxed">
                      {ins.detail}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};
