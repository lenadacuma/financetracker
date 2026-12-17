import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDownLeft,
  ArrowUpRight,
  Check,
  CheckCircle2,
  Edit2,
  Flame,
  PiggyBank,
  Plus,
  Sparkles,
  Target,
  Trash2,
  X,
} from 'lucide-react';
import { useFinance } from '../context/FinanceContext';
import { CategoryIcon } from '../components/CategoryIcon';
import { EmptyStateCard } from '../components/FeedbackUI';
import { ILLUSTRATIONS } from '../assets/illustrations';
import { CATEGORY_COLORS, CATEGORY_ICONS } from '../db/defaults';
import {
  Budget,
  BudgetPeriod,
  SavingsChallengeStep,
  SavingsChallengeType,
  SavingsGoal,
  SavingsJar,
} from '../db/types';
import {
  addDaysISO,
  addMonthsISO,
  calculateFinancialSummary,
  evaluateBudgetStatus,
  formatDateDisplay,
  formatPHP,
  roundCurrency,
  todayISO,
} from '../utils/finance';

export const BudgetSavingsView: React.FC = () => {
  const {
    bundle,
    settings,
    updateProfile,
    saveBudget,
    deleteBudget,
    saveSavingsGoal,
    deleteSavingsGoal,
    transactSavingsGoal,
    saveSavingsJar,
    deleteSavingsJar,
    transactSavingsJar,
    createNoSpendChallenge,
    toggleNoSpendDay,
    deleteNoSpendChallenge,
    createSavingsChallenge,
    toggleSavingsChallengeStep,
    deleteSavingsChallenge,
    askConfirm,
  } = useFinance();

  const [subTab, setSubTab] = useState<'budgets' | 'goals' | 'jars' | 'challenges'>('budgets');

  // Budget Modal
  const [budgetModal, setBudgetModal] = useState(false);
  const [editingBudget, setEditingBudget] = useState<Budget | null>(null);
  const [bPeriod, setBPeriod] = useState<BudgetPeriod>('monthly');
  const [bCatId, setBCatId] = useState('');
  const [bAmount, setBAmount] = useState('');

  // Daily Limit inline
  const [dailyLimitInput, setDailyLimitInput] = useState('');
  const [editingDaily, setEditingDaily] = useState(false);

  // Goal Modal
  const [goalModal, setGoalModal] = useState(false);
  const [editingGoal, setEditingGoal] = useState<SavingsGoal | null>(null);
  const [gName, setGName] = useState('');
  const [gTarget, setGTarget] = useState('');
  const [gCurrent, setGCurrent] = useState('');
  const [gDate, setGDate] = useState(addMonthsISO(todayISO(), 6));
  const [gDesc, setGDesc] = useState('');
  const [gIcon, setGIcon] = useState('Star');
  const [gColor, setGColor] = useState<string>(CATEGORY_COLORS[0]);

  // Jar Modal
  const [jarModal, setJarModal] = useState(false);
  const [editingJar, setEditingJar] = useState<SavingsJar | null>(null);
  const [jName, setJName] = useState('');
  const [jBalance, setJBalance] = useState('');
  const [jIcon, setJIcon] = useState('PiggyBank');
  const [jColor, setJColor] = useState<string>(CATEGORY_COLORS[1]);
  const [jNotes, setJNotes] = useState('');

  // Deposit / Withdraw Modal (shared by Goal & Jar)
  const [transferModal, setTransferModal] = useState<{
    kind: 'goal' | 'jar';
    id: string;
    name: string;
    action: 'deposit' | 'withdraw';
  } | null>(null);
  const [transferAmt, setTransferAmt] = useState('');
  const [transferNote, setTransferNote] = useState('');

  // No-Spend Challenge Modal
  const [noSpendModal, setNoSpendModal] = useState(false);
  const [nsName, setNsName] = useState('7-Day Mindful No-Spend');
  const [nsDuration, setNsDuration] = useState('7');
  const [nsStart, setNsStart] = useState(todayISO());
  const [nsExcluded, setNsExcluded] = useState<string[]>([]);

  // Money-Saving Challenge Modal
  const [saveChModal, setSaveChModal] = useState(false);
  const [scType, setScType] = useState<SavingsChallengeType>('30_day');
  const [scName, setScName] = useState('30-Day Mini Peso Challenge');
  const [scBase, setScBase] = useState('50');
  const [scCustomCount, setScCustomCount] = useState('12');
  const [scCustomTarget, setScCustomTarget] = useState('6000');

  const catMap = useMemo(
    () => new Map((bundle?.categories || []).map((c) => [c.id, c])),
    [bundle?.categories]
  );

  const summary = useMemo(
    () =>
      bundle
        ? calculateFinancialSummary(bundle.transactions, bundle.savingsGoals, bundle.savingsJars)
        : null,
    [bundle]
  );

  const budgetStatuses = useMemo(
    () =>
      (bundle?.budgets || []).map((b) =>
        evaluateBudgetStatus(b, bundle?.transactions || [])
      ),
    [bundle?.budgets, bundle?.transactions]
  );

  if (!bundle || !summary) return null;
  const hidden = settings.hideAmounts;
  const expenseCategories = bundle.categories.filter((c) => c.type === 'expense');
  const today = todayISO();

  const openBudgetModal = (existing?: Budget) => {
    if (existing) {
      setEditingBudget(existing);
      setBPeriod(existing.period);
      setBCatId(existing.categoryId || expenseCategories[0]?.id || '');
      setBAmount(String(existing.amount));
    } else {
      setEditingBudget(null);
      setBPeriod('monthly');
      setBCatId(expenseCategories[0]?.id || '');
      setBAmount('');
    }
    setBudgetModal(true);
  };

  const handleSaveBudget = async (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Number(bAmount);
    if (Number.isNaN(amt) || amt <= 0) return;
    await saveBudget(
      {
        period: bPeriod,
        categoryId: bPeriod === 'category' ? bCatId : undefined,
        amount: amt,
      },
      editingBudget?.id
    );
    setBudgetModal(false);
  };

  const openGoalModal = (existing?: SavingsGoal) => {
    if (existing) {
      setEditingGoal(existing);
      setGName(existing.name);
      setGTarget(String(existing.targetAmount));
      setGCurrent(String(existing.currentAmount));
      setGDate(existing.targetDate);
      setGDesc(existing.description);
      setGIcon(existing.icon);
      setGColor(existing.color);
    } else {
      setEditingGoal(null);
      setGName('');
      setGTarget('');
      setGCurrent('0');
      setGDate(addMonthsISO(todayISO(), 6));
      setGDesc('');
      setGIcon('Star');
      setGColor(CATEGORY_COLORS[0]);
    }
    setGoalModal(true);
  };

  const handleSaveGoal = async (e: React.FormEvent) => {
    e.preventDefault();
    const target = Number(gTarget);
    const current = Number(gCurrent || 0);
    if (!gName.trim() || Number.isNaN(target) || target <= 0 || Number.isNaN(current) || current < 0) return;
    await saveSavingsGoal(
      {
        name: gName,
        targetAmount: target,
        currentAmount: current,
        targetDate: gDate,
        description: gDesc.trim(),
        icon: gIcon,
        color: gColor,
      },
      editingGoal?.id
    );
    setGoalModal(false);
  };

  const openJarModal = (existing?: SavingsJar) => {
    if (existing) {
      setEditingJar(existing);
      setJName(existing.name);
      setJBalance(String(existing.balance));
      setJIcon(existing.icon);
      setJColor(existing.color);
      setJNotes(existing.notes || '');
    } else {
      setEditingJar(null);
      setJName('');
      setJBalance('0');
      setJIcon('PiggyBank');
      setJColor(CATEGORY_COLORS[1]);
      setJNotes('');
    }
    setJarModal(true);
  };

  const handleSaveJar = async (e: React.FormEvent) => {
    e.preventDefault();
    const bal = Number(jBalance || 0);
    if (!jName.trim() || Number.isNaN(bal) || bal < 0) return;
    await saveSavingsJar(
      {
        name: jName,
        balance: bal,
        icon: jIcon,
        color: jColor,
        notes: jNotes.trim() || undefined,
      },
      editingJar?.id
    );
    setJarModal(false);
  };

  const handleTransferSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!transferModal) return;
    const amt = Number(transferAmt);
    if (Number.isNaN(amt) || amt <= 0) return;
    if (transferModal.kind === 'goal') {
      await transactSavingsGoal(transferModal.id, transferModal.action, amt, transferNote);
    } else {
      await transactSavingsJar(transferModal.id, transferModal.action, amt, transferNote);
    }
    setTransferModal(null);
    setTransferAmt('');
    setTransferNote('');
  };

  const handleCreateNoSpend = async (e: React.FormEvent) => {
    e.preventDefault();
    const dur = Math.max(1, Math.min(90, Number(nsDuration) || 7));
    if (!nsName.trim()) return;
    await createNoSpendChallenge({
      name: nsName,
      startDate: nsStart,
      durationDays: dur,
      excludedCategoryIds: nsExcluded,
    });
    setNoSpendModal(false);
  };

  const handleCreateSavingsChallenge = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!scName.trim()) return;
    let steps: SavingsChallengeStep[] = [];
    let targetAmount = 0;

    if (scType === '30_day') {
      const base = Math.max(1, Number(scBase) || 50);
      steps = Array.from({ length: 30 }, (_, i) => ({
        index: i + 1,
        label: `Day ${i + 1}`,
        amount: roundCurrency(base),
        completed: false,
      }));
      targetAmount = roundCurrency(base * 30);
    } else if (scType === '52_week') {
      const base = Math.max(1, Number(scBase) || 50);
      steps = Array.from({ length: 52 }, (_, i) => ({
        index: i + 1,
        label: `W${i + 1}`,
        amount: roundCurrency(base * (i + 1)),
        completed: false,
      }));
      targetAmount = roundCurrency(steps.reduce((s, x) => s + x.amount, 0));
    } else {
      const count = Math.max(2, Math.min(60, Number(scCustomCount) || 12));
      const target = Math.max(100, Number(scCustomTarget) || 6000);
      const perStep = roundCurrency(target / count);
      steps = Array.from({ length: count }, (_, i) => ({
        index: i + 1,
        label: `Step ${i + 1}`,
        amount: perStep,
        completed: false,
      }));
      targetAmount = roundCurrency(steps.reduce((s, x) => s + x.amount, 0));
    }

    await createSavingsChallenge({
      type: scType,
      name: scName,
      targetAmount,
      steps,
    });
    setSaveChModal(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#514466] dark:text-[#F5F0FC]">
            Budget & Savings
          </h1>
          <p className="text-xs text-[#75658E] dark:text-[#BEB2D4] mt-0.5">
            Plan limits, fill savings jars, and grow gentle money habits
          </p>
        </div>
      </div>

      {/* Segmented Navigation */}
      <div className="flex items-center gap-1 p-1 rounded-2xl bg-[#EAE0F6]/70 dark:bg-[#221C30] overflow-x-auto">
        {(
          [
            ['budgets', 'Budgets'],
            ['goals', `Savings Goals (${bundle.savingsGoals.length})`],
            ['jars', `Savings Jars (${bundle.savingsJars.length})`],
            ['challenges', 'Challenges'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setSubTab(id)}
            className={`px-4 py-2 rounded-xl text-xs font-semibold transition whitespace-nowrap shrink-0 min-h-[40px] ${
              subTab === id
                ? 'bg-[#FFFCFF] dark:bg-[#352C49] text-[#514466] dark:text-[#F5F0FC] shadow-sm'
                : 'text-[#75658E] dark:text-[#BEB2D4] hover:text-[#514466] dark:hover:text-[#F5F0FC]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* TAB 1: BUDGETS */}
      {subTab === 'budgets' && (
        <div className="space-y-5">
          {/* Daily Spending Allowance Card */}
          <div className="kawaii-card p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="text-xs font-semibold text-[#A58BCB]">Daily Spending Allowance</p>
              <h2 className="font-display text-lg font-bold text-[#514466] dark:text-[#F5F0FC] mt-0.5">
                {bundle.profile.dailySpendingLimit > 0
                  ? `${formatPHP(bundle.profile.dailySpendingLimit, hidden)} per day`
                  : 'No daily spending limit set'}
              </h2>
              <p className="text-xs text-[#75658E] dark:text-[#BEB2D4] mt-1">
                Spent today: <span className="font-numeric font-semibold">{formatPHP(summary.todayExpenses, hidden)}</span>
                {bundle.profile.dailySpendingLimit > 0 && (
                  <>
                    {' '}
                    · Remaining:{' '}
                    <span
                      className={`font-numeric font-semibold ${
                        summary.todayExpenses > bundle.profile.dailySpendingLimit
                          ? 'text-[#B84A62] dark:text-[#F28FA4]'
                          : 'text-[#3E8E6E] dark:text-[#7EDAB2]'
                      }`}
                    >
                      {formatPHP(
                        roundCurrency(bundle.profile.dailySpendingLimit - summary.todayExpenses),
                        hidden
                      )}
                    </span>
                  </>
                )}
              </p>
            </div>
            {editingDaily ? (
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={dailyLimitInput}
                  onChange={(e) => setDailyLimitInput(e.target.value)}
                  placeholder="₱ Daily limit"
                  className="w-36 rounded-xl border border-[#514466]/15 dark:border-[#C8B6E8]/20 bg-[#F3EDFA]/50 dark:bg-[#2C243D] px-3 py-2 text-sm font-numeric"
                  autoFocus
                />
                <button
                  type="button"
                  onClick={async () => {
                    const v = Number(dailyLimitInput);
                    if (!Number.isNaN(v) && v >= 0) {
                      await updateProfile(bundle.profile.id, { dailySpendingLimit: v });
                    }
                    setEditingDaily(false);
                  }}
                  className="rounded-xl bg-[#A58BCB] px-4 py-2 text-xs font-semibold text-white min-h-[40px]"
                >
                  Save
                </button>
                <button
                  type="button"
                  onClick={() => setEditingDaily(false)}
                  className="text-xs text-[#75658E] px-2"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setDailyLimitInput(
                    bundle.profile.dailySpendingLimit ? String(bundle.profile.dailySpendingLimit) : ''
                  );
                  setEditingDaily(true);
                }}
                className="rounded-xl border border-[#A58BCB]/40 px-4 py-2 text-xs font-semibold text-[#514466] dark:text-[#F5F0FC] hover:bg-[#F3EDFA] dark:hover:bg-[#2C243D] min-h-[42px] shrink-0"
              >
                {bundle.profile.dailySpendingLimit > 0 ? 'Edit Daily Limit' : 'Set Daily Limit'}
              </button>
            )}
          </div>

          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-[#514466] dark:text-[#F5F0FC]">
              Monthly, Weekly & Category Budgets
            </h2>
            <button
              type="button"
              onClick={() => openBudgetModal()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#A58BCB] px-4 py-2 text-xs font-semibold text-white hover:bg-[#8E72B8] min-h-[40px]"
            >
              <Plus className="h-4 w-4" />
              <span>Add Budget</span>
            </button>
          </div>

          {budgetStatuses.length === 0 ? (
            <EmptyStateCard
              imageSrc={ILLUSTRATIONS.emptyDiary}
              imageAlt="No budgets yet"
              title="Set your first spending budget"
              description="Create an overall monthly limit, a weekly cap, or dedicated budgets for Food, Shopping, and Bills."
              actionLabel="Create Budget"
              onAction={() => openBudgetModal()}
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {budgetStatuses.map((bs) => {
                const cat = bs.budget.categoryId ? catMap.get(bs.budget.categoryId) : null;
                const title =
                  bs.budget.period === 'monthly'
                    ? 'Overall Monthly Budget'
                    : bs.budget.period === 'weekly'
                    ? 'Overall Weekly Budget'
                    : `${cat?.name || 'Category'} Monthly Budget`;

                return (
                  <div key={bs.budget.id} className="kawaii-card p-5 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className="h-10 w-10 rounded-2xl flex items-center justify-center text-white shrink-0"
                          style={{ backgroundColor: cat?.color || '#A58BCB' }}
                        >
                          <CategoryIcon name={cat?.icon || 'Wallet'} className="h-4 w-4" />
                        </div>
                        <div className="min-w-0">
                          <h3 className="font-semibold text-[#514466] dark:text-[#F5F0FC] truncate">
                            {title}
                          </h3>
                          <p className="text-xs flex items-center gap-1.5 mt-0.5">
                            {bs.state === 'exceeded' ? (
                              <>
                                <AlertTriangle className="h-3.5 w-3.5 text-[#B84A62] dark:text-[#F28FA4]" />
                                <span className="font-semibold text-[#B84A62] dark:text-[#F28FA4]">
                                  Exceeded budget ({bs.percent}%)
                                </span>
                              </>
                            ) : bs.state === 'approaching' ? (
                              <>
                                <AlertTriangle className="h-3.5 w-3.5 text-[#A87923] dark:text-[#F4CE7C]" />
                                <span className="font-semibold text-[#A87923] dark:text-[#F4CE7C]">
                                  Approaching limit ({bs.percent}%)
                                </span>
                              </>
                            ) : (
                              <>
                                <CheckCircle2 className="h-3.5 w-3.5 text-[#3E8E6E] dark:text-[#7EDAB2]" />
                                <span className="font-semibold text-[#3E8E6E] dark:text-[#7EDAB2]">
                                  Within budget ({bs.percent}%)
                                </span>
                              </>
                            )}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openBudgetModal(bs.budget)}
                          aria-label="Edit budget"
                          className="p-2 rounded-lg text-[#75658E] hover:bg-[#F3EDFA] dark:hover:bg-[#2C243D]"
                        >
                          <Edit2 className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            askConfirm({
                              title: 'Delete budget?',
                              message: `Remove "${title}" from this profile?`,
                              confirmLabel: 'Delete',
                              danger: true,
                              onConfirm: () => deleteBudget(bs.budget.id),
                            })
                          }
                          aria-label="Delete budget"
                          className="p-2 rounded-lg text-[#B84A62] hover:bg-[#FCE9EE] dark:hover:bg-[#3A1E26]"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>

                    <div className="h-2.5 w-full rounded-full bg-[#EAE0F6] dark:bg-[#2C243D] overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all"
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

                    <div className="flex items-center justify-between text-xs text-[#75658E] dark:text-[#BEB2D4]">
                      <span>
                        Spent: <strong className="font-numeric text-[#514466] dark:text-[#F5F0FC]">{formatPHP(bs.spent, hidden)}</strong>
                      </span>
                      <span>
                        Limit: <strong className="font-numeric text-[#514466] dark:text-[#F5F0FC]">{formatPHP(bs.budget.amount, hidden)}</strong>
                      </span>
                      <span>
                        Left:{' '}
                        <strong
                          className={`font-numeric ${
                            bs.remaining < 0
                              ? 'text-[#B84A62] dark:text-[#F28FA4]'
                              : 'text-[#3E8E6E] dark:text-[#7EDAB2]'
                          }`}
                        >
                          {formatPHP(bs.remaining, hidden)}
                        </strong>
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: SAVINGS GOALS */}
      {subTab === 'goals' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-[#75658E] dark:text-[#BEB2D4]">
              Total saved in goals:{' '}
              <strong className="font-numeric text-[#514466] dark:text-[#F5F0FC]">
                {formatPHP(summary.totalSavedGoals, hidden)}
              </strong>{' '}
              of <strong className="font-numeric">{formatPHP(summary.totalSavingsTarget, hidden)}</strong>
            </p>
            <button
              type="button"
              onClick={() => openGoalModal()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#A58BCB] px-4 py-2 text-xs font-semibold text-white hover:bg-[#8E72B8] min-h-[40px]"
            >
              <Plus className="h-4 w-4" />
              <span>New Goal</span>
            </button>
          </div>

          {bundle.savingsGoals.length === 0 ? (
            <EmptyStateCard
              imageSrc={ILLUSTRATIONS.savingsJar}
              imageAlt="Savings jar illustration"
              title="Start dreaming & saving"
              description="Create goals for an Emergency Fund, New Phone, Laptop, Travel, or School Expenses."
              actionLabel="Create Savings Goal"
              onAction={() => openGoalModal()}
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {bundle.savingsGoals.map((goal) => {
                const pct =
                  goal.targetAmount > 0
                    ? Math.min(100, roundCurrency((goal.currentAmount / goal.targetAmount) * 100))
                    : 0;
                const completed = goal.currentAmount >= goal.targetAmount && goal.targetAmount > 0;
                return (
                  <div key={goal.id} className="kawaii-card p-5 space-y-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className="h-11 w-11 rounded-2xl flex items-center justify-center text-white shrink-0"
                          style={{ backgroundColor: goal.color }}
                        >
                          <CategoryIcon name={goal.icon} className="h-5 w-5" />
                        </div>
                        <div className="min-w-0">
                          <h3 className="font-display text-base font-bold text-[#514466] dark:text-[#F5F0FC] truncate">
                            {goal.name}
                          </h3>
                          <p className="text-xs text-[#75658E] dark:text-[#BEB2D4]">
                            Target {formatDateDisplay(goal.targetDate, settings.dateFormat)} ·{' '}
                            {completed ? 'Completed!' : `${pct}% saved`}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openGoalModal(goal)}
                          aria-label="Edit goal"
                          className="p-2 rounded-lg text-[#75658E] hover:bg-[#F3EDFA] dark:hover:bg-[#2C243D]"
                        >
                          <Edit2 className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            askConfirm({
                              title: 'Delete savings goal?',
                              message: `Delete "${goal.name}"?`,
                              confirmLabel: 'Delete',
                              danger: true,
                              onConfirm: () => deleteSavingsGoal(goal.id),
                            })
                          }
                          aria-label="Delete goal"
                          className="p-2 rounded-lg text-[#B84A62] hover:bg-[#FCE9EE] dark:hover:bg-[#3A1E26]"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>

                    {goal.description && (
                      <p className="text-xs text-[#75658E] dark:text-[#BEB2D4]">{goal.description}</p>
                    )}

                    <div>
                      <div className="flex justify-between text-xs mb-1.5">
                        <span className="font-numeric font-bold text-[#514466] dark:text-[#F5F0FC]">
                          {formatPHP(goal.currentAmount, hidden)}
                        </span>
                        <span className="font-numeric text-[#75658E] dark:text-[#BEB2D4]">
                          {formatPHP(goal.targetAmount, hidden)}
                        </span>
                      </div>
                      <div className="h-2.5 w-full rounded-full bg-[#EAE0F6] dark:bg-[#2C243D] overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all"
                          style={{ width: `${pct}%`, backgroundColor: completed ? '#3E8E6E' : goal.color }}
                        />
                      </div>
                    </div>

                    <div className="flex items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          setTransferAmt('');
                          setTransferNote('');
                          setTransferModal({ kind: 'goal', id: goal.id, name: goal.name, action: 'deposit' });
                        }}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#A58BCB] py-2 text-xs font-semibold text-white hover:bg-[#8E72B8] min-h-[40px]"
                      >
                        <ArrowDownLeft className="h-3.5 w-3.5" />
                        <span>Add Money</span>
                      </button>
                      <button
                        type="button"
                        disabled={goal.currentAmount <= 0}
                        onClick={() => {
                          setTransferAmt('');
                          setTransferNote('');
                          setTransferModal({ kind: 'goal', id: goal.id, name: goal.name, action: 'withdraw' });
                        }}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#514466]/15 dark:border-[#C8B6E8]/20 py-2 text-xs font-semibold text-[#514466] dark:text-[#F5F0FC] hover:bg-[#F3EDFA] dark:hover:bg-[#2C243D] disabled:opacity-40 min-h-[40px]"
                      >
                        <ArrowUpRight className="h-3.5 w-3.5" />
                        <span>Withdraw</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Savings History */}
          {bundle.savingsActivities.length > 0 && (
            <div className="kawaii-card p-5">
              <h3 className="font-display text-base font-bold text-[#514466] dark:text-[#F5F0FC] mb-3">
                Recent Savings Activity
              </h3>
              <div className="divide-y divide-[#514466]/8 dark:divide-[#C8B6E8]/10">
                {bundle.savingsActivities.slice(0, 8).map((act) => (
                  <div key={act.id} className="py-2.5 flex items-center justify-between text-xs">
                    <div>
                      <p className="font-semibold text-[#514466] dark:text-[#F5F0FC]">
                        {act.action === 'deposit' ? 'Added to' : 'Withdrew from'} {act.targetName}
                      </p>
                      <p className="text-[#75658E] dark:text-[#BEB2D4]">
                        {formatDateDisplay(act.date, settings.dateFormat)}
                        {act.note ? ` · ${act.note}` : ''}
                      </p>
                    </div>
                    <span
                      className={`font-numeric font-bold ${
                        act.action === 'deposit'
                          ? 'text-[#3E8E6E] dark:text-[#7EDAB2]'
                          : 'text-[#B84A62] dark:text-[#F28FA4]'
                      }`}
                    >
                      {act.action === 'deposit' ? '+' : '-'}
                      {formatPHP(act.amount, hidden)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: SAVINGS JARS */}
      {subTab === 'jars' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-[#75658E] dark:text-[#BEB2D4]">
              Organize money in virtual jars without counting transfers as income or expenses. Total:{' '}
              <strong className="font-numeric text-[#514466] dark:text-[#F5F0FC]">
                {formatPHP(summary.totalSavedJars, hidden)}
              </strong>
            </p>
            <button
              type="button"
              onClick={() => openJarModal()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#A58BCB] px-4 py-2 text-xs font-semibold text-white hover:bg-[#8E72B8] min-h-[40px]"
            >
              <Plus className="h-4 w-4" />
              <span>New Jar</span>
            </button>
          </div>

          {bundle.savingsJars.length === 0 ? (
            <EmptyStateCard
              imageSrc={ILLUSTRATIONS.savingsJar}
              imageAlt="Virtual savings jars"
              title="Create your first virtual savings jar"
              description="Separate funds into Emergency Fund, Travel, Shopping, or Gadget jars cleanly."
              actionLabel="Create Savings Jar"
              onAction={() => openJarModal()}
            />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {bundle.savingsJars.map((jar) => (
                <div key={jar.id} className="kawaii-card p-5 flex flex-col justify-between gap-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className="h-11 w-11 rounded-2xl flex items-center justify-center text-white shrink-0"
                        style={{ backgroundColor: jar.color }}
                      >
                        <CategoryIcon name={jar.icon} className="h-5 w-5" />
                      </div>
                      <div className="min-w-0">
                        <h3 className="font-display text-base font-bold text-[#514466] dark:text-[#F5F0FC] truncate">
                          {jar.name}
                        </h3>
                        {jar.notes && (
                          <p className="text-xs text-[#75658E] dark:text-[#BEB2D4] truncate">
                            {jar.notes}
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openJarModal(jar)}
                        aria-label="Edit jar"
                        className="p-1.5 rounded-lg text-[#75658E] hover:bg-[#F3EDFA] dark:hover:bg-[#2C243D]"
                      >
                        <Edit2 className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          askConfirm({
                            title: 'Delete savings jar?',
                            message: `Remove "${jar.name}" jar?`,
                            confirmLabel: 'Delete',
                            danger: true,
                            onConfirm: () => deleteSavingsJar(jar.id),
                          })
                        }
                        aria-label="Delete jar"
                        className="p-1.5 rounded-lg text-[#B84A62] hover:bg-[#FCE9EE] dark:hover:bg-[#3A1E26]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  <p className="font-numeric text-2xl font-bold text-[#514466] dark:text-[#F5F0FC]">
                    {formatPHP(jar.balance, hidden)}
                  </p>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setTransferAmt('');
                        setTransferNote('');
                        setTransferModal({ kind: 'jar', id: jar.id, name: jar.name, action: 'deposit' });
                      }}
                      className="flex-1 rounded-xl bg-[#A58BCB] py-2 text-xs font-semibold text-white hover:bg-[#8E72B8] min-h-[38px]"
                    >
                      Move In
                    </button>
                    <button
                      type="button"
                      disabled={jar.balance <= 0}
                      onClick={() => {
                        setTransferAmt('');
                        setTransferNote('');
                        setTransferModal({ kind: 'jar', id: jar.id, name: jar.name, action: 'withdraw' });
                      }}
                      className="flex-1 rounded-xl border border-[#514466]/15 dark:border-[#C8B6E8]/20 py-2 text-xs font-semibold text-[#514466] dark:text-[#F5F0FC] disabled:opacity-40 min-h-[38px]"
                    >
                      Move Out
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 4: CHALLENGES (No-Spend + 30-Day / 52-Week / Custom Savings Challenges) */}
      {subTab === 'challenges' && (
        <div className="space-y-8">
          {/* No-Spend Challenges */}
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-bold text-[#514466] dark:text-[#F5F0FC] flex items-center gap-2">
                  <Flame className="h-5 w-5 text-[#E096BA]" />
                  <span>No-Spend Challenges</span>
                </h2>
                <p className="text-xs text-[#75658E] dark:text-[#BEB2D4]">
                  Tap each day you successfully avoid non-essential spending.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setNoSpendModal(true)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#A58BCB] px-4 py-2 text-xs font-semibold text-white hover:bg-[#8E72B8] min-h-[40px]"
              >
                <Plus className="h-4 w-4" />
                <span>Start No-Spend</span>
              </button>
            </div>

            {bundle.noSpendChallenges.length === 0 ? (
              <div className="kawaii-card p-6 text-center">
                <p className="text-sm text-[#75658E] dark:text-[#BEB2D4]">
                  No active no-spend challenges yet. Start a 7-day or 14-day mindful reset!
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {bundle.noSpendChallenges.map((ch) => {
                  const days = Array.from({ length: ch.durationDays }, (_, i) =>
                    addDaysISO(ch.startDate, i)
                  );
                  const pct = Math.round((ch.completedDates.length / ch.durationDays) * 100);
                  const excludedNames = ch.excludedCategoryIds
                    .map((id) => catMap.get(id)?.name)
                    .filter(Boolean);
                  return (
                    <div key={ch.id} className="kawaii-card p-5 space-y-4">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <h3 className="font-display text-base font-bold text-[#514466] dark:text-[#F5F0FC]">
                            {ch.name}
                          </h3>
                          <p className="text-xs text-[#75658E] dark:text-[#BEB2D4]">
                            {ch.completedDates.length} / {ch.durationDays} no-spend days ({pct}%)
                            {excludedNames.length > 0 ? ` · Essentials allowed: ${excludedNames.join(', ')}` : ''}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            askConfirm({
                              title: 'Delete no-spend challenge?',
                              message: `Remove "${ch.name}"?`,
                              confirmLabel: 'Delete',
                              danger: true,
                              onConfirm: () => deleteNoSpendChallenge(ch.id),
                            })
                          }
                          aria-label="Delete challenge"
                          className="p-2 rounded-lg text-[#B84A62] hover:bg-[#FCE9EE] dark:hover:bg-[#3A1E26]"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>

                      <div className="h-2 rounded-full bg-[#EAE0F6] dark:bg-[#2C243D] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-[#79BFA4] transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>

                      <div className="grid grid-cols-7 sm:grid-cols-10 gap-2">
                        {days.map((d, idx) => {
                          const done = ch.completedDates.includes(d);
                          const isToday = d === today;
                          return (
                            <button
                              key={d}
                              type="button"
                              onClick={() => toggleNoSpendDay(ch.id, d)}
                              title={formatDateDisplay(d, settings.dateFormat)}
                              className={`flex flex-col items-center justify-center rounded-xl py-2 text-xs font-semibold transition min-h-[46px] border ${
                                done
                                  ? 'bg-[#3E8E6E] text-white border-[#3E8E6E]'
                                  : isToday
                                  ? 'border-[#A58BCB] bg-[#F3EDFA] dark:bg-[#352C49] text-[#514466] dark:text-[#F5F0FC]'
                                  : 'border-[#514466]/12 dark:border-[#C8B6E8]/15 text-[#75658E] dark:text-[#BEB2D4] hover:bg-[#F3EDFA]/70 dark:hover:bg-[#2C243D]'
                              }`}
                            >
                              {done ? <Check className="h-3.5 w-3.5" /> : <span>D{idx + 1}</span>}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Money-Saving Challenges (30-Day, 52-Week, Custom) */}
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-bold text-[#514466] dark:text-[#F5F0FC] flex items-center gap-2">
                  <Sparkles className="h-5 w-5 text-[#A58BCB]" />
                  <span>Money-Saving Challenges</span>
                </h2>
                <p className="text-xs text-[#75658E] dark:text-[#BEB2D4]">
                  30-Day, 52-Week, or Custom deposit grids to build momentum.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSaveChModal(true)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#A58BCB] px-4 py-2 text-xs font-semibold text-white hover:bg-[#8E72B8] min-h-[40px]"
              >
                <Plus className="h-4 w-4" />
                <span>New Savings Challenge</span>
              </button>
            </div>

            {bundle.savingsChallenges.length === 0 ? (
              <div className="kawaii-card p-6 text-center">
                <p className="text-sm text-[#75658E] dark:text-[#BEB2D4]">
                  Start a 30-Day Savings Challenge, 52-Week Challenge, or your own Custom target!
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {bundle.savingsChallenges.map((sc) => {
                  const saved = roundCurrency(
                    sc.steps.filter((s) => s.completed).reduce((sum, s) => sum + s.amount, 0)
                  );
                  const completedCount = sc.steps.filter((s) => s.completed).length;
                  const pct = sc.targetAmount > 0 ? Math.round((saved / sc.targetAmount) * 100) : 0;

                  return (
                    <div key={sc.id} className="kawaii-card p-5 space-y-4">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <h3 className="font-display text-base font-bold text-[#514466] dark:text-[#F5F0FC]">
                            {sc.name}
                          </h3>
                          <p className="text-xs text-[#75658E] dark:text-[#BEB2D4]">
                            Saved <strong className="font-numeric text-[#3E8E6E] dark:text-[#7EDAB2]">{formatPHP(saved, hidden)}</strong> of{' '}
                            <strong className="font-numeric">{formatPHP(sc.targetAmount, hidden)}</strong> · {completedCount}/{sc.steps.length} deposits ({pct}%)
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            askConfirm({
                              title: 'Delete savings challenge?',
                              message: `Remove "${sc.name}"?`,
                              confirmLabel: 'Delete',
                              danger: true,
                              onConfirm: () => deleteSavingsChallenge(sc.id),
                            })
                          }
                          aria-label="Delete savings challenge"
                          className="p-2 rounded-lg text-[#B84A62] hover:bg-[#FCE9EE] dark:hover:bg-[#3A1E26]"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>

                      <div className="h-2 rounded-full bg-[#EAE0F6] dark:bg-[#2C243D] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-[#A58BCB] transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>

                      <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 gap-2 max-h-60 overflow-y-auto pr-1">
                        {sc.steps.map((step) => (
                          <button
                            key={step.index}
                            type="button"
                            onClick={() => toggleSavingsChallengeStep(sc.id, step.index)}
                            className={`rounded-xl p-2 text-center transition border min-h-[52px] ${
                              step.completed
                                ? 'bg-[#A58BCB] text-white border-[#A58BCB]'
                                : 'border-[#514466]/12 dark:border-[#C8B6E8]/15 text-[#514466] dark:text-[#F5F0FC] hover:bg-[#F3EDFA] dark:hover:bg-[#2C243D]'
                            }`}
                          >
                            <p className="text-[10px] opacity-80">{step.label}</p>
                            <p className="font-numeric text-xs font-bold mt-0.5">
                              {hidden ? '₱••' : `₱${step.amount}`}
                            </p>
                          </button>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}

      {/* BUDGET MODAL */}
      {budgetModal && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#171320]/60 backdrop-blur-sm sm:p-4">
          <div className="w-full max-w-md rounded-t-3xl sm:rounded-3xl bg-[#FFFCFF] dark:bg-[#221C30] p-6 shadow-2xl border border-[#514466]/12 dark:border-[#C8B6E8]/15">
            <div className="flex items-center justify-between pb-3 border-b border-[#514466]/10 dark:border-[#C8B6E8]/12">
              <h3 className="font-display text-lg font-bold">
                {editingBudget ? 'Edit Budget' : 'Create Budget'}
              </h3>
              <button type="button" onClick={() => setBudgetModal(false)} className="p-2">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSaveBudget} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#75658E] dark:text-[#BEB2D4] mb-1.5">
                  Budget Method
                </label>
                <select
                  value={bPeriod}
                  onChange={(e) => setBPeriod(e.target.value as BudgetPeriod)}
                  className="w-full rounded-xl border border-[#514466]/15 dark:border-[#C8B6E8]/20 bg-[#F3EDFA]/50 dark:bg-[#2C243D] px-3.5 py-2.5 text-sm"
                >
                  <option value="monthly">Overall Monthly Budget</option>
                  <option value="weekly">Overall Weekly Budget</option>
                  <option value="category">Custom Category Budget (Monthly)</option>
                </select>
              </div>
              {bPeriod === 'category' && (
                <div>
                  <label className="block text-xs font-semibold text-[#75658E] dark:text-[#BEB2D4] mb-1.5">
                    Expense Category
                  </label>
                  <select
                    value={bCatId}
                    onChange={(e) => setBCatId(e.target.value)}
                    className="w-full rounded-xl border border-[#514466]/15 dark:border-[#C8B6E8]/20 bg-[#F3EDFA]/50 dark:bg-[#2C243D] px-3.5 py-2.5 text-sm"
                  >
                    {expenseCategories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}
              <div>
                <label className="block text-xs font-semibold text-[#75658E] dark:text-[#BEB2D4] mb-1.5">
                  Spending Limit (₱)
                </label>
                <input
                  type="number"
                  required
                  min="1"
                  step="0.01"
                  value={bAmount}
                  onChange={(e) => setBAmount(e.target.value)}
                  placeholder="e.g., 5000"
                  className="w-full rounded-xl border border-[#514466]/15 dark:border-[#C8B6E8]/20 bg-[#F3EDFA]/50 dark:bg-[#2C243D] px-3.5 py-2.5 text-sm font-numeric"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setBudgetModal(false)}
                  className="rounded-xl px-4 py-2 text-sm font-semibold text-[#75658E]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-[#A58BCB] px-5 py-2 text-sm font-semibold text-white min-h-[42px]"
                >
                  Save Budget
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* SAVINGS GOAL MODAL */}
      {goalModal && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#171320]/60 backdrop-blur-sm sm:p-4">
          <div className="w-full max-w-md max-h-[90vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-[#FFFCFF] dark:bg-[#221C30] p-6 shadow-2xl border border-[#514466]/12 dark:border-[#C8B6E8]/15">
            <div className="flex items-center justify-between pb-3 border-b border-[#514466]/10 dark:border-[#C8B6E8]/12">
              <h3 className="font-display text-lg font-bold">
                {editingGoal ? 'Edit Savings Goal' : 'New Savings Goal'}
              </h3>
              <button type="button" onClick={() => setGoalModal(false)} className="p-2">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSaveGoal} className="mt-4 space-y-3.5">
              <input
                type="text"
                required
                value={gName}
                onChange={(e) => setGName(e.target.value)}
                placeholder="Goal name (e.g., New Phone, Laptop, Japan Trip)"
                className="w-full rounded-xl border border-[#514466]/15 dark:border-[#C8B6E8]/20 bg-[#F3EDFA]/50 dark:bg-[#2C243D] px-3.5 py-2.5 text-sm"
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="number"
                  required
                  min="1"
                  step="0.01"
                  value={gTarget}
                  onChange={(e) => setGTarget(e.target.value)}
                  placeholder="Target (₱)"
                  className="rounded-xl border border-[#514466]/15 dark:border-[#C8B6E8]/20 bg-[#F3EDFA]/50 dark:bg-[#2C243D] px-3.5 py-2.5 text-sm font-numeric"
                />
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={gCurrent}
                  onChange={(e) => setGCurrent(e.target.value)}
                  placeholder="Saved so far (₱)"
                  className="rounded-xl border border-[#514466]/15 dark:border-[#C8B6E8]/20 bg-[#F3EDFA]/50 dark:bg-[#2C243D] px-3.5 py-2.5 text-sm font-numeric"
                />
              </div>
              <div>
                <label className="text-[11px] text-[#75658E] dark:text-[#BEB2D4]">Target Date</label>
                <input
                  type="date"
                  required
                  value={gDate}
                  onChange={(e) => setGDate(e.target.value)}
                  className="w-full rounded-xl border border-[#514466]/15 dark:border-[#C8B6E8]/20 bg-[#F3EDFA]/50 dark:bg-[#2C243D] px-3.5 py-2 text-sm"
                />
              </div>
              <input
                type="text"
                value={gDesc}
                onChange={(e) => setGDesc(e.target.value)}
                placeholder="Short motivation or description"
                className="w-full rounded-xl border border-[#514466]/15 dark:border-[#C8B6E8]/20 bg-[#F3EDFA]/50 dark:bg-[#2C243D] px-3.5 py-2.5 text-sm"
              />
              <div>
                <p className="text-[11px] text-[#75658E] dark:text-[#BEB2D4] mb-1.5">Icon</p>
                <div className="flex flex-wrap gap-1.5">
                  {CATEGORY_ICONS.slice(0, 12).map((ic) => (
                    <button
                      key={ic}
                      type="button"
                      onClick={() => setGIcon(ic)}
                      className={`h-9 w-9 rounded-xl flex items-center justify-center border ${
                        gIcon === ic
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
                      onClick={() => setGColor(col)}
                      className={`h-7 w-7 rounded-full ${gColor === col ? 'ring-2 ring-offset-2 ring-[#514466]' : ''}`}
                      style={{ backgroundColor: col }}
                    />
                  ))}
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setGoalModal(false)}
                  className="rounded-xl px-4 py-2 text-sm font-semibold text-[#75658E]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-[#A58BCB] px-5 py-2 text-sm font-semibold text-white min-h-[42px]"
                >
                  Save Goal
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* SAVINGS JAR MODAL */}
      {jarModal && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#171320]/60 backdrop-blur-sm sm:p-4">
          <div className="w-full max-w-md rounded-t-3xl sm:rounded-3xl bg-[#FFFCFF] dark:bg-[#221C30] p-6 shadow-2xl border border-[#514466]/12 dark:border-[#C8B6E8]/15">
            <div className="flex items-center justify-between pb-3 border-b border-[#514466]/10 dark:border-[#C8B6E8]/12">
              <h3 className="font-display text-lg font-bold">
                {editingJar ? 'Edit Savings Jar' : 'New Savings Jar'}
              </h3>
              <button type="button" onClick={() => setJarModal(false)} className="p-2">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSaveJar} className="mt-4 space-y-3.5">
              <input
                type="text"
                required
                value={jName}
                onChange={(e) => setJName(e.target.value)}
                placeholder="Jar name (e.g., Emergency Fund Jar, Travel Jar)"
                className="w-full rounded-xl border border-[#514466]/15 dark:border-[#C8B6E8]/20 bg-[#F3EDFA]/50 dark:bg-[#2C243D] px-3.5 py-2.5 text-sm"
              />
              <input
                type="number"
                min="0"
                step="0.01"
                value={jBalance}
                onChange={(e) => setJBalance(e.target.value)}
                placeholder="Starting balance (₱)"
                className="w-full rounded-xl border border-[#514466]/15 dark:border-[#C8B6E8]/20 bg-[#F3EDFA]/50 dark:bg-[#2C243D] px-3.5 py-2.5 text-sm font-numeric"
              />
              <input
                type="text"
                value={jNotes}
                onChange={(e) => setJNotes(e.target.value)}
                placeholder="Optional note"
                className="w-full rounded-xl border border-[#514466]/15 dark:border-[#C8B6E8]/20 bg-[#F3EDFA]/50 dark:bg-[#2C243D] px-3.5 py-2.5 text-sm"
              />
              <div className="flex flex-wrap gap-2">
                {CATEGORY_COLORS.map((col) => (
                  <button
                    key={col}
                    type="button"
                    onClick={() => setJColor(col)}
                    className={`h-7 w-7 rounded-full ${jColor === col ? 'ring-2 ring-offset-2 ring-[#514466]' : ''}`}
                    style={{ backgroundColor: col }}
                  />
                ))}
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setJarModal(false)}
                  className="rounded-xl px-4 py-2 text-sm font-semibold text-[#75658E]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-[#A58BCB] px-5 py-2 text-sm font-semibold text-white min-h-[42px]"
                >
                  Save Jar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DEPOSIT / WITHDRAW MODAL */}
      {transferModal && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#171320]/60 backdrop-blur-sm sm:p-4">
          <div className="w-full max-w-sm rounded-t-3xl sm:rounded-3xl bg-[#FFFCFF] dark:bg-[#221C30] p-6 shadow-2xl border border-[#514466]/12 dark:border-[#C8B6E8]/15">
            <h3 className="font-display text-lg font-bold">
              {transferModal.action === 'deposit' ? 'Add Money to' : 'Withdraw from'}{' '}
              {transferModal.name}
            </h3>
            <p className="mt-1 text-xs text-[#75658E] dark:text-[#BEB2D4]">
              Recorded as a savings transfer — will not distort your income or expense totals.
            </p>
            <form onSubmit={handleTransferSubmit} className="mt-4 space-y-3.5">
              <input
                type="number"
                required
                min="0.01"
                step="0.01"
                value={transferAmt}
                onChange={(e) => setTransferAmt(e.target.value)}
                placeholder="Amount (₱)"
                className="w-full rounded-xl border border-[#514466]/15 dark:border-[#C8B6E8]/20 bg-[#F3EDFA]/50 dark:bg-[#2C243D] px-3.5 py-2.5 text-base font-numeric font-bold"
                autoFocus
              />
              <input
                type="text"
                value={transferNote}
                onChange={(e) => setTransferNote(e.target.value)}
                placeholder="Optional note"
                className="w-full rounded-xl border border-[#514466]/15 dark:border-[#C8B6E8]/20 bg-[#F3EDFA]/50 dark:bg-[#2C243D] px-3.5 py-2.5 text-sm"
              />
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setTransferModal(null)}
                  className="rounded-xl px-4 py-2 text-sm font-semibold text-[#75658E]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-[#A58BCB] px-5 py-2 text-sm font-semibold text-white min-h-[42px]"
                >
                  Confirm
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* NO-SPEND MODAL */}
      {noSpendModal && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#171320]/60 backdrop-blur-sm sm:p-4">
          <div className="w-full max-w-md max-h-[90vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-[#FFFCFF] dark:bg-[#221C30] p-6 shadow-2xl border border-[#514466]/12 dark:border-[#C8B6E8]/15">
            <h3 className="font-display text-lg font-bold">Start a No-Spend Challenge</h3>
            <form onSubmit={handleCreateNoSpend} className="mt-4 space-y-3.5">
              <input
                type="text"
                required
                value={nsName}
                onChange={(e) => setNsName(e.target.value)}
                placeholder="Challenge name"
                className="w-full rounded-xl border border-[#514466]/15 dark:border-[#C8B6E8]/20 bg-[#F3EDFA]/50 dark:bg-[#2C243D] px-3.5 py-2.5 text-sm"
              />
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] text-[#75658E] dark:text-[#BEB2D4]">Duration (days)</label>
                  <input
                    type="number"
                    min="1"
                    max="90"
                    value={nsDuration}
                    onChange={(e) => setNsDuration(e.target.value)}
                    className="w-full rounded-xl border border-[#514466]/15 dark:border-[#C8B6E8]/20 bg-[#F3EDFA]/50 dark:bg-[#2C243D] px-3 py-2 text-sm font-numeric"
                  />
                </div>
                <div>
                  <label className="text-[11px] text-[#75658E] dark:text-[#BEB2D4]">Start Date</label>
                  <input
                    type="date"
                    value={nsStart}
                    onChange={(e) => setNsStart(e.target.value)}
                    className="w-full rounded-xl border border-[#514466]/15 dark:border-[#C8B6E8]/20 bg-[#F3EDFA]/50 dark:bg-[#2C243D] px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div>
                <p className="text-[11px] text-[#75658E] dark:text-[#BEB2D4] mb-1.5">
                  Excluded essential categories (allowed during challenge):
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {expenseCategories.map((c) => {
                    const checked = nsExcluded.includes(c.id);
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() =>
                          setNsExcluded((prev) =>
                            checked ? prev.filter((id) => id !== c.id) : [...prev, c.id]
                          )
                        }
                        className={`rounded-xl px-2.5 py-1.5 text-xs font-medium border ${
                          checked
                            ? 'bg-[#A58BCB] text-white border-[#A58BCB]'
                            : 'border-[#514466]/12 dark:border-[#C8B6E8]/15'
                        }`}
                      >
                        {c.name}
                      </button>
                    );
                  })}
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setNoSpendModal(false)}
                  className="rounded-xl px-4 py-2 text-sm font-semibold text-[#75658E]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-[#A58BCB] px-5 py-2 text-sm font-semibold text-white min-h-[42px]"
                >
                  Start Challenge
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MONEY-SAVING CHALLENGE MODAL */}
      {saveChModal && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#171320]/60 backdrop-blur-sm sm:p-4">
          <div className="w-full max-w-md rounded-t-3xl sm:rounded-3xl bg-[#FFFCFF] dark:bg-[#221C30] p-6 shadow-2xl border border-[#514466]/12 dark:border-[#C8B6E8]/15">
            <h3 className="font-display text-lg font-bold">New Money-Saving Challenge</h3>
            <form onSubmit={handleCreateSavingsChallenge} className="mt-4 space-y-3.5">
              <select
                value={scType}
                onChange={(e) => {
                  const val = e.target.value as SavingsChallengeType;
                  setScType(val);
                  if (val === '30_day') setScName('30-Day Mini Peso Challenge');
                  if (val === '52_week') setScName('52-Week Peso Challenge');
                  if (val === 'custom') setScName('Custom Savings Sprint');
                }}
                className="w-full rounded-xl border border-[#514466]/15 dark:border-[#C8B6E8]/20 bg-[#F3EDFA]/50 dark:bg-[#2C243D] px-3.5 py-2.5 text-sm"
              >
                <option value="30_day">30-Day Savings Challenge</option>
                <option value="52_week">52-Week Savings Challenge</option>
                <option value="custom">Custom Savings Challenge</option>
              </select>
              <input
                type="text"
                required
                value={scName}
                onChange={(e) => setScName(e.target.value)}
                placeholder="Challenge title"
                className="w-full rounded-xl border border-[#514466]/15 dark:border-[#C8B6E8]/20 bg-[#F3EDFA]/50 dark:bg-[#2C243D] px-3.5 py-2.5 text-sm"
              />
              {scType !== 'custom' ? (
                <div>
                  <label className="text-[11px] text-[#75658E] dark:text-[#BEB2D4]">
                    {scType === '30_day' ? 'Amount per day (₱)' : 'Weekly increment (₱, e.g. 50 → ₱68,900 total)'}
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={scBase}
                    onChange={(e) => setScBase(e.target.value)}
                    className="w-full rounded-xl border border-[#514466]/15 dark:border-[#C8B6E8]/20 bg-[#F3EDFA]/50 dark:bg-[#2C243D] px-3.5 py-2.5 text-sm font-numeric"
                  />
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11px] text-[#75658E] dark:text-[#BEB2D4]">Target total (₱)</label>
                    <input
                      type="number"
                      min="100"
                      value={scCustomTarget}
                      onChange={(e) => setScCustomTarget(e.target.value)}
                      className="w-full rounded-xl border border-[#514466]/15 dark:border-[#C8B6E8]/20 bg-[#F3EDFA]/50 dark:bg-[#2C243D] px-3 py-2 text-sm font-numeric"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] text-[#75658E] dark:text-[#BEB2D4]">Number of deposits</label>
                    <input
                      type="number"
                      min="2"
                      max="60"
                      value={scCustomCount}
                      onChange={(e) => setScCustomCount(e.target.value)}
                      className="w-full rounded-xl border border-[#514466]/15 dark:border-[#C8B6E8]/20 bg-[#F3EDFA]/50 dark:bg-[#2C243D] px-3 py-2 text-sm font-numeric"
                    />
                  </div>
                </div>
              )}
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setSaveChModal(false)}
                  className="rounded-xl px-4 py-2 text-sm font-semibold text-[#75658E]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-[#A58BCB] px-5 py-2 text-sm font-semibold text-white min-h-[42px]"
                >
                  Create Challenge
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
