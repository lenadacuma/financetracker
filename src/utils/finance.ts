import { Budget, Category, DateFormatOption, SavingsGoal, SavingsJar, Transaction } from '../db/types';

/**
 * Precise centavo rounding to prevent IEEE-754 floating-point drift.
 */
export function roundCurrency(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function formatPHP(amount: number, hidden = false): string {
  if (hidden) return '₱••••••';
  const safe = roundCurrency(amount);
  const absFormatted = Math.abs(safe).toLocaleString('en-PH', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return safe < 0 ? `-₱${absFormatted}` : `₱${absFormatted}`;
}

export function todayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function monthKeyFromISO(iso: string): string {
  return iso.slice(0, 7);
}

export function addDaysISO(iso: string, days: number): string {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + days);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
}

export function addMonthsISO(iso: string, months: number): string {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(y, m - 1 + months, 1);
  const maxDay = new Date(dt.getFullYear(), dt.getMonth() + 1, 0).getDate();
  dt.setDate(Math.min(d, maxDay));
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
}

export function startOfWeekISO(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  const day = dt.getDay(); // 0 = Sun
  const diff = day === 0 ? -6 : 1 - day; // Monday start
  dt.setDate(dt.getDate() + diff);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
}

export function formatDateDisplay(iso: string, format: DateFormatOption = 'MMM d, yyyy'): string {
  if (!iso || iso.length < 10) return iso;
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  if (Number.isNaN(dt.getTime())) return iso;

  if (format === 'yyyy-MM-dd') return iso.slice(0, 10);
  if (format === 'MM/dd/yyyy') {
    return `${String(m).padStart(2, '0')}/${String(d).padStart(2, '0')}/${y}`;
  }
  return dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export function formatMonthLabel(monthKey: string): string {
  const [y, m] = monthKey.split('-').map(Number);
  const dt = new Date(y, m - 1, 1);
  return dt.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
}

export function getGreeting(): string {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 18) return 'Good afternoon';
  return 'Good evening';
}

export interface FinancialSummary {
  totalIncome: number;
  totalExpenses: number;
  availableBalance: number;
  netCashFlow: number;
  monthIncome: number;
  monthExpenses: number;
  weekIncome: number;
  weekExpenses: number;
  todayIncome: number;
  todayExpenses: number;
  yearIncome: number;
  yearExpenses: number;
  totalSavedGoals: number;
  totalSavedJars: number;
  totalSavings: number;
  totalSavingsTarget: number;
  savingsProgressPct: number;
}

/**
 * Strictly follows Section 28 Financial Calculation Rules:
 * - Excludes future transactions (date > today) from historical totals & balances.
 * - Never counts savings deposits/withdrawals/transfers as income or expense.
 * - Uses precise centavo rounding.
 */
export function calculateFinancialSummary(
  transactions: Transaction[],
  savingsGoals: SavingsGoal[],
  savingsJars: SavingsJar[]
): FinancialSummary {
  const today = todayISO();
  const currentMonth = today.slice(0, 7);
  const currentYear = today.slice(0, 4);
  const weekStart = startOfWeekISO(today);

  let totalIncome = 0;
  let totalExpenses = 0;
  let monthIncome = 0;
  let monthExpenses = 0;
  let weekIncome = 0;
  let weekExpenses = 0;
  let todayIncome = 0;
  let todayExpenses = 0;
  let yearIncome = 0;
  let yearExpenses = 0;

  for (const tx of transactions) {
    if (tx.date > today) continue; // Never include future transactions in historical totals
    if (tx.type === 'income') {
      totalIncome += tx.amount;
      if (tx.date.startsWith(currentMonth)) monthIncome += tx.amount;
      if (tx.date >= weekStart && tx.date <= today) weekIncome += tx.amount;
      if (tx.date === today) todayIncome += tx.amount;
      if (tx.date.startsWith(currentYear)) yearIncome += tx.amount;
    } else if (tx.type === 'expense') {
      totalExpenses += tx.amount;
      if (tx.date.startsWith(currentMonth)) monthExpenses += tx.amount;
      if (tx.date >= weekStart && tx.date <= today) weekExpenses += tx.amount;
      if (tx.date === today) todayExpenses += tx.amount;
      if (tx.date.startsWith(currentYear)) yearExpenses += tx.amount;
    }
  }

  const totalSavedGoals = roundCurrency(savingsGoals.reduce((s, g) => s + g.currentAmount, 0));
  const totalSavedJars = roundCurrency(savingsJars.reduce((s, j) => s + j.balance, 0));
  const totalSavings = roundCurrency(totalSavedGoals + totalSavedJars);
  const totalSavingsTarget = roundCurrency(savingsGoals.reduce((s, g) => s + g.targetAmount, 0));
  const savingsProgressPct =
    totalSavingsTarget > 0 ? Math.min(100, roundCurrency((totalSavedGoals / totalSavingsTarget) * 100)) : 0;

  const roundedInc = roundCurrency(totalIncome);
  const roundedExp = roundCurrency(totalExpenses);
  const balance = roundCurrency(roundedInc - roundedExp);

  return {
    totalIncome: roundedInc,
    totalExpenses: roundedExp,
    availableBalance: balance,
    netCashFlow: balance,
    monthIncome: roundCurrency(monthIncome),
    monthExpenses: roundCurrency(monthExpenses),
    weekIncome: roundCurrency(weekIncome),
    weekExpenses: roundCurrency(weekExpenses),
    todayIncome: roundCurrency(todayIncome),
    todayExpenses: roundCurrency(todayExpenses),
    yearIncome: roundCurrency(yearIncome),
    yearExpenses: roundCurrency(yearExpenses),
    totalSavedGoals,
    totalSavedJars,
    totalSavings,
    totalSavingsTarget,
    savingsProgressPct,
  };
}

export interface BudgetStatus {
  budget: Budget;
  spent: number;
  remaining: number;
  percent: number;
  state: 'within' | 'approaching' | 'exceeded';
}

export function evaluateBudgetStatus(
  budget: Budget,
  transactions: Transaction[],
  referenceDate = todayISO()
): BudgetStatus {
  const monthKey = referenceDate.slice(0, 7);
  const weekStart = startOfWeekISO(referenceDate);

  let spent = 0;
  for (const tx of transactions) {
    if (tx.type !== 'expense' || tx.date > referenceDate) continue;
    if (budget.period === 'monthly') {
      if (tx.date.startsWith(monthKey)) spent += tx.amount;
    } else if (budget.period === 'weekly') {
      if (tx.date >= weekStart && tx.date <= referenceDate) spent += tx.amount;
    } else if (budget.period === 'category') {
      if (tx.date.startsWith(monthKey) && tx.categoryId === budget.categoryId) {
        spent += tx.amount;
      }
    }
  }

  spent = roundCurrency(spent);
  const remaining = roundCurrency(budget.amount - spent);
  const percent = budget.amount > 0 ? roundCurrency((spent / budget.amount) * 100) : 0;
  const state: BudgetStatus['state'] =
    spent > budget.amount ? 'exceeded' : percent >= 80 ? 'approaching' : 'within';

  return { budget, spent, remaining, percent, state };
}

export interface SmartInsight {
  id: string;
  title: string;
  detail: string;
  tone: 'positive' | 'caution' | 'neutral';
}

/**
 * Generates truthful financial insights strictly from actual saved transactions.
 */
export function buildSmartInsights(
  transactions: Transaction[],
  categories: Category[],
  savingsGoals: SavingsGoal[],
  savingsJars: SavingsJar[]
): SmartInsight[] {
  const today = todayISO();
  const curMonth = today.slice(0, 7);
  const prevMonth = addMonthsISO(`${curMonth}-01`, -1).slice(0, 7);

  const curExpenses = transactions.filter(
    (t) => t.type === 'expense' && t.date.startsWith(curMonth) && t.date <= today
  );
  const prevExpenses = transactions.filter(
    (t) => t.type === 'expense' && t.date.startsWith(prevMonth) && t.date <= today
  );

  if (curExpenses.length === 0 && prevExpenses.length === 0) {
    return [];
  }

  const catMap = new Map(categories.map((c) => [c.id, c.name]));
  const insights: SmartInsight[] = [];

  // Category totals this month
  const curByCat = new Map<string, number>();
  for (const tx of curExpenses) {
    curByCat.set(tx.categoryId, roundCurrency((curByCat.get(tx.categoryId) || 0) + tx.amount));
  }
  const sortedCats = Array.from(curByCat.entries()).sort((a, b) => b[1] - a[1]);

  if (sortedCats.length > 0) {
    const [topId, topAmt] = sortedCats[0];
    const totalCur = roundCurrency(curExpenses.reduce((s, t) => s + t.amount, 0));
    const share = totalCur > 0 ? Math.round((topAmt / totalCur) * 100) : 0;
    insights.push({
      id: 'top-cat',
      title: `Highest spending: ${catMap.get(topId) || 'Uncategorized'}`,
      detail: `You spent ${formatPHP(topAmt)} (${share}% of this month's expenses) in this category. Setting a category budget can help keep it balanced.`,
      tone: share >= 45 ? 'caution' : 'neutral',
    });

    if (sortedCats.length > 1) {
      const [lowId, lowAmt] = sortedCats[sortedCats.length - 1];
      insights.push({
        id: 'low-cat',
        title: `Lowest active category: ${catMap.get(lowId) || 'Uncategorized'}`,
        detail: `Only ${formatPHP(lowAmt)} recorded here this month.`,
        tone: 'positive',
      });
    }
  }

  // Current vs previous month
  const curTotal = roundCurrency(curExpenses.reduce((s, t) => s + t.amount, 0));
  const prevTotal = roundCurrency(prevExpenses.reduce((s, t) => s + t.amount, 0));
  if (prevTotal > 0) {
    const diff = roundCurrency(curTotal - prevTotal);
    const pct = Math.round((Math.abs(diff) / prevTotal) * 100);
    insights.push({
      id: 'mom-compare',
      title: diff > 0 ? `Spending rose ${pct}% vs last month` : `Spending is ${pct}% lower than last month`,
      detail:
        diff > 0
          ? `This month (${formatPHP(curTotal)}) is ${formatPHP(diff)} higher than last month (${formatPHP(prevTotal)}).`
          : `You saved ${formatPHP(Math.abs(diff))} compared to last month (${formatPHP(prevTotal)}).`,
      tone: diff > 0 ? 'caution' : 'positive',
    });
  }

  // Most expensive transaction this month
  if (curExpenses.length > 0) {
    const maxTx = curExpenses.reduce((max, t) => (t.amount > max.amount ? t : max), curExpenses[0]);
    insights.push({
      id: 'max-tx',
      title: `Largest expense: ${maxTx.description || catMap.get(maxTx.categoryId) || 'Expense'}`,
      detail: `${formatPHP(maxTx.amount)} on ${formatDateDisplay(maxTx.date)}.`,
      tone: 'neutral',
    });
  }

  // Average daily expense this month
  const dayOfMonth = Number(today.slice(8, 10)) || 1;
  if (curTotal > 0) {
    const avgDaily = roundCurrency(curTotal / dayOfMonth);
    insights.push({
      id: 'avg-daily',
      title: `Average daily spend: ${formatPHP(avgDaily)}`,
      detail: `Calculated across ${dayOfMonth} day${dayOfMonth === 1 ? '' : 's'} elapsed this month.`,
      tone: 'neutral',
    });
  }

  // Category increase detection
  if (prevExpenses.length > 0 && curExpenses.length > 0) {
    const prevByCat = new Map<string, number>();
    for (const tx of prevExpenses) {
      prevByCat.set(tx.categoryId, roundCurrency((prevByCat.get(tx.categoryId) || 0) + tx.amount));
    }
    let biggestJump: { name: string; diff: number } | null = null;
    for (const [cid, amt] of curByCat.entries()) {
      const prevAmt = prevByCat.get(cid) || 0;
      const diff = roundCurrency(amt - prevAmt);
      if (diff > 0 && (!biggestJump || diff > biggestJump.diff)) {
        biggestJump = { name: catMap.get(cid) || 'Category', diff };
      }
    }
    if (biggestJump) {
      insights.push({
        id: 'cat-jump',
        title: `${biggestJump.name} increased by ${formatPHP(biggestJump.diff)}`,
        detail: `Compared to last month, ${biggestJump.name} had the largest upward shift.`,
        tone: 'caution',
      });
    }
  }

  // Savings progress
  const totalSaved = roundCurrency(
    savingsGoals.reduce((s, g) => s + g.currentAmount, 0) +
      savingsJars.reduce((s, j) => s + j.balance, 0)
  );
  if (totalSaved > 0 || savingsGoals.length > 0) {
    const totalTarget = roundCurrency(savingsGoals.reduce((s, g) => s + g.targetAmount, 0));
    const pct = totalTarget > 0 ? Math.min(100, Math.round((totalSaved / totalTarget) * 100)) : 0;
    insights.push({
      id: 'savings-summary',
      title: `Total savings: ${formatPHP(totalSaved)}`,
      detail:
        totalTarget > 0
          ? `You are ${pct}% of the way toward your ${formatPHP(totalTarget)} combined goal target.`
          : `Spread across ${savingsJars.length} jar${savingsJars.length === 1 ? '' : 's'} and ${savingsGoals.length} goal${savingsGoals.length === 1 ? '' : 's'}.`,
      tone: 'positive',
    });
  }

  return insights;
}
