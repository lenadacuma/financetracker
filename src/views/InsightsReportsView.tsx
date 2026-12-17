import React, { useMemo, useState } from 'react';
import { Download, FileSpreadsheet, FileText, Sparkles } from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useFinance } from '../context/FinanceContext';
import { EmptyStateCard } from '../components/FeedbackUI';
import { ILLUSTRATIONS } from '../assets/illustrations';
import {
  addDaysISO,
  addMonthsISO,
  buildSmartInsights,
  evaluateBudgetStatus,
  formatPHP,
  roundCurrency,
  todayISO,
} from '../utils/finance';
import {
  computeProfileReport,
  exportReportToCSV,
  exportReportToExcel,
  exportReportToPDF,
  ReportPeriod,
} from '../utils/reports';

export const InsightsReportsView: React.FC = () => {
  const { bundle, settings, showToast } = useFinance();
  const [reportPeriod, setReportPeriod] = useState<ReportPeriod>('monthly');
  const [selectedMonth, setSelectedMonth] = useState(todayISO().slice(0, 7));

  const today = todayISO();
  const hidden = settings.hideAmounts;
  const isDark = settings.theme === 'dark';

  const catMap = useMemo(
    () => new Map((bundle?.categories || []).map((c) => [c.id, c])),
    [bundle?.categories]
  );

  // Last 6 months series: Income vs Expense, Spending Trends, Cash Flow
  const sixMonthData = useMemo(() => {
    if (!bundle) return [];
    const anchor = `${selectedMonth}-01`;
    const months = Array.from({ length: 6 }, (_, i) => addMonthsISO(anchor, i - 5).slice(0, 7));
    return months.map((mk) => {
      let income = 0;
      let expense = 0;
      for (const tx of bundle.transactions) {
        if (tx.date > today || !tx.date.startsWith(mk)) continue;
        if (tx.type === 'income') income += tx.amount;
        if (tx.type === 'expense') expense += tx.amount;
      }
      income = roundCurrency(income);
      expense = roundCurrency(expense);
      const [y, m] = mk.split('-').map(Number);
      const label = new Date(y, m - 1, 1).toLocaleDateString('en-US', { month: 'short' });
      return {
        month: label,
        monthKey: mk,
        income,
        expense,
        cashFlow: roundCurrency(income - expense),
      };
    });
  }, [bundle, selectedMonth, today]);

  // Weekly Spending Chart (last 7 days)
  const weeklyData = useMemo(() => {
    if (!bundle) return [];
    const days = Array.from({ length: 7 }, (_, i) => addDaysISO(today, i - 6));
    return days.map((d) => {
      const spent = roundCurrency(
        bundle.transactions
          .filter((t) => t.type === 'expense' && t.date === d)
          .reduce((s, t) => s + t.amount, 0)
      );
      const [y, m, day] = d.split('-').map(Number);
      const label = new Date(y, m - 1, day).toLocaleDateString('en-US', { weekday: 'short' });
      return { day: label, date: d, spent };
    });
  }, [bundle, today]);

  // Selected Month Category Breakdown
  const categoryChartData = useMemo(() => {
    if (!bundle) return [];
    const map = new Map<string, number>();
    for (const tx of bundle.transactions) {
      if (tx.type === 'expense' && tx.date.startsWith(selectedMonth) && tx.date <= today) {
        map.set(tx.categoryId, roundCurrency((map.get(tx.categoryId) || 0) + tx.amount));
      }
    }
    return Array.from(map.entries())
      .map(([cid, value]) => {
        const cat = catMap.get(cid);
        return {
          name: cat?.name || 'Others',
          color: cat?.color || '#C8B6E8',
          value,
        };
      })
      .sort((a, b) => b.value - a.value);
  }, [bundle, selectedMonth, today, catMap]);

  // Savings Progress Chart
  const savingsChartData = useMemo(
    () =>
      (bundle?.savingsGoals || []).map((g) => ({
        name: g.name.length > 14 ? `${g.name.slice(0, 14)}…` : g.name,
        saved: g.currentAmount,
        remaining: Math.max(0, roundCurrency(g.targetAmount - g.currentAmount)),
      })),
    [bundle?.savingsGoals]
  );

  // Budget Utilization Chart
  const budgetChartData = useMemo(
    () =>
      (bundle?.budgets || []).map((b) => {
        const st = evaluateBudgetStatus(b, bundle?.transactions || []);
        const label =
          b.period === 'monthly'
            ? 'Monthly'
            : b.period === 'weekly'
            ? 'Weekly'
            : catMap.get(b.categoryId || '')?.name || 'Category';
        return {
          name: label.length > 12 ? `${label.slice(0, 12)}…` : label,
          spent: st.spent,
          limit: b.amount,
        };
      }),
    [bundle?.budgets, bundle?.transactions, catMap]
  );

  const report = useMemo(() => {
    if (!bundle) return null;
    const refDate =
      reportPeriod === 'monthly'
        ? `${selectedMonth}-28` > today
          ? today
          : `${selectedMonth}-28`
        : today;
    return computeProfileReport(bundle, reportPeriod, refDate);
  }, [bundle, reportPeriod, selectedMonth, today]);

  const insights = useMemo(
    () =>
      bundle
        ? buildSmartInsights(
            bundle.transactions,
            bundle.categories,
            bundle.savingsGoals,
            bundle.savingsJars
          )
        : [],
    [bundle]
  );

  if (!bundle || !report) return null;

  const axisTickColor = isDark ? '#BEB2D4' : '#75658E';
  const gridStroke = isDark ? 'rgba(200,182,232,0.12)' : 'rgba(81,68,102,0.09)';
  const tooltipStyle = {
    borderRadius: '14px',
    border: 'none',
    backgroundColor: isDark ? '#2C243D' : '#FFFCFF',
    color: isDark ? '#F5F0FC' : '#514466',
    boxShadow: '0 10px 24px rgba(0,0,0,0.12)',
  };

  const hasData = bundle.transactions.some((t) => t.type === 'income' || t.type === 'expense');

  return (
    <div className="space-y-6">
      {/* Header + Month Picker */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#514466] dark:text-[#F5F0FC]">
            Insights & Reports
          </h1>
          <p className="text-xs text-[#75658E] dark:text-[#BEB2D4] mt-0.5">
            Real analytics and exportable reports for {bundle.profile.name}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <label className="text-xs font-semibold text-[#75658E] dark:text-[#BEB2D4]">Month:</label>
          <input
            type="month"
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="rounded-xl border border-[#514466]/15 dark:border-[#C8B6E8]/20 bg-[#FFFCFF] dark:bg-[#221C30] px-3 py-2 text-xs font-semibold text-[#514466] dark:text-[#F5F0FC] min-h-[40px]"
          />
        </div>
      </div>

      {/* Report Summary & Export Center */}
      <section className="kawaii-card p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-bold text-[#514466] dark:text-[#F5F0FC]">
              Financial Report · {report.periodLabel}
            </h2>
            <p className="text-xs text-[#75658E] dark:text-[#BEB2D4]">
              Excludes future-dated entries · Strictly scoped to {bundle.profile.name}
            </p>
          </div>
          <div className="flex items-center gap-1 p-1 rounded-xl bg-[#F3EDFA] dark:bg-[#2C243D]">
            {(['daily', 'weekly', 'monthly', 'yearly'] as ReportPeriod[]).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setReportPeriod(p)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize transition min-h-[34px] ${
                  reportPeriod === p
                    ? 'bg-[#FFFCFF] dark:bg-[#3A3050] text-[#514466] dark:text-[#F5F0FC] shadow-sm'
                    : 'text-[#75658E] dark:text-[#BEB2D4]'
                }`}
              >
                {p}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
          <div className="rounded-2xl bg-[#F3EDFA]/70 dark:bg-[#2C243D] p-3.5">
            <p className="text-[11px] text-[#75658E] dark:text-[#BEB2D4]">Total Income</p>
            <p className="mt-1 font-numeric text-base font-bold text-[#3E8E6E] dark:text-[#7EDAB2]">
              {formatPHP(report.totalIncome, hidden)}
            </p>
          </div>
          <div className="rounded-2xl bg-[#F3EDFA]/70 dark:bg-[#2C243D] p-3.5">
            <p className="text-[11px] text-[#75658E] dark:text-[#BEB2D4]">Total Expenses</p>
            <p className="mt-1 font-numeric text-base font-bold text-[#B84A62] dark:text-[#F28FA4]">
              {formatPHP(report.totalExpenses, hidden)}
            </p>
          </div>
          <div className="rounded-2xl bg-[#F3EDFA]/70 dark:bg-[#2C243D] p-3.5">
            <p className="text-[11px] text-[#75658E] dark:text-[#BEB2D4]">Net Cash Flow</p>
            <p className="mt-1 font-numeric text-base font-bold text-[#514466] dark:text-[#F5F0FC]">
              {formatPHP(report.netCashFlow, hidden)}
            </p>
          </div>
          <div className="rounded-2xl bg-[#F3EDFA]/70 dark:bg-[#2C243D] p-3.5">
            <p className="text-[11px] text-[#75658E] dark:text-[#BEB2D4]">Total Savings</p>
            <p className="mt-1 font-numeric text-base font-bold text-[#A58BCB]">
              {formatPHP(report.totalSavings, hidden)}
            </p>
          </div>
          <div className="col-span-2 lg:col-span-1 rounded-2xl bg-[#F3EDFA]/70 dark:bg-[#2C243D] p-3.5">
            <p className="text-[11px] text-[#75658E] dark:text-[#BEB2D4]">Top Expense</p>
            <p className="mt-1 text-sm font-bold text-[#514466] dark:text-[#F5F0FC] truncate">
              {report.highestCategory}
            </p>
          </div>
        </div>

        {/* Real File Export Buttons */}
        <div className="flex flex-wrap items-center gap-2.5 pt-2 border-t border-[#514466]/8 dark:border-[#C8B6E8]/10">
          <span className="text-xs font-semibold text-[#75658E] dark:text-[#BEB2D4] mr-1">
            Export Report:
          </span>
          <button
            type="button"
            onClick={() => {
              exportReportToPDF(report, bundle);
              showToast('PDF report downloaded.');
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#A58BCB] px-4 py-2 text-xs font-semibold text-white hover:bg-[#8E72B8] min-h-[40px]"
          >
            <FileText className="h-3.5 w-3.5" />
            <span>Export PDF</span>
          </button>
          <button
            type="button"
            onClick={() => {
              exportReportToExcel(report, bundle);
              showToast('Excel (.xlsx) report downloaded.');
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#3E8E6E] px-4 py-2 text-xs font-semibold text-white hover:brightness-95 min-h-[40px]"
          >
            <FileSpreadsheet className="h-3.5 w-3.5" />
            <span>Export Excel (.xlsx)</span>
          </button>
          <button
            type="button"
            onClick={() => {
              exportReportToCSV(report, bundle);
              showToast('CSV report downloaded.');
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#514466]/15 dark:border-[#C8B6E8]/20 px-4 py-2 text-xs font-semibold text-[#514466] dark:text-[#F5F0FC] hover:bg-[#F3EDFA] dark:hover:bg-[#2C243D] min-h-[40px]"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Export CSV</span>
          </button>
        </div>
      </section>

      {/* Smart Spending Insights */}
      {insights.length > 0 && (
        <section className="kawaii-card p-5 sm:p-6">
          <h2 className="font-display text-lg font-bold text-[#514466] dark:text-[#F5F0FC] flex items-center gap-2 mb-4">
            <Sparkles className="h-5 w-5 text-[#A58BCB]" />
            <span>Smart Spending Insights</span>
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {insights.map((ins) => (
              <div
                key={ins.id}
                className="rounded-2xl bg-[#F3EDFA]/70 dark:bg-[#2C243D] p-4"
              >
                <p className="text-sm font-bold text-[#514466] dark:text-[#F5F0FC]">{ins.title}</p>
                <p className="mt-1 text-xs text-[#75658E] dark:text-[#BEB2D4] leading-relaxed">
                  {ins.detail}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      {!hasData ? (
        <EmptyStateCard
          imageSrc={ILLUSTRATIONS.emptyDiary}
          imageAlt="No analytics yet"
          title="Charts will blossom as you track"
          description="Record income and expenses to unlock monthly cash flow, spending trends, and category charts."
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* 1. Income vs Expenses */}
          <div className="kawaii-card p-5 sm:p-6">
            <h3 className="font-display text-base font-bold text-[#514466] dark:text-[#F5F0FC] mb-4">
              Income vs Expenses (6 Months)
            </h3>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={sixMonthData}>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} />
                  <XAxis dataKey="month" tick={{ fill: axisTickColor, fontSize: 12 }} />
                  <YAxis tick={{ fill: axisTickColor, fontSize: 11 }} />
                  <Tooltip
                    contentStyle={tooltipStyle}
                    formatter={(val) => formatPHP(Number(val ?? 0), hidden)}
                  />
                  <Legend />
                  <Bar dataKey="income" name="Income" fill="#79BFA4" radius={[8, 8, 0, 0]} />
                  <Bar dataKey="expense" name="Expenses" fill="#E096BA" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* 2. Monthly Spending Trends */}
          <div className="kawaii-card p-5 sm:p-6">
            <h3 className="font-display text-base font-bold text-[#514466] dark:text-[#F5F0FC] mb-4">
              Monthly Spending Trend
            </h3>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={sixMonthData}>
                  <defs>
                    <linearGradient id="lavenderSpend" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#A58BCB" stopOpacity={0.5} />
                      <stop offset="95%" stopColor="#A58BCB" stopOpacity={0.05} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} />
                  <XAxis dataKey="month" tick={{ fill: axisTickColor, fontSize: 12 }} />
                  <YAxis tick={{ fill: axisTickColor, fontSize: 11 }} />
                  <Tooltip
                    contentStyle={tooltipStyle}
                    formatter={(val) => formatPHP(Number(val ?? 0), hidden)}
                  />
                  <Area
                    type="monotone"
                    dataKey="expense"
                    name="Expenses"
                    stroke="#A58BCB"
                    strokeWidth={2.5}
                    fill="url(#lavenderSpend)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* 3. Expense Breakdown by Category */}
          <div className="kawaii-card p-5 sm:p-6">
            <h3 className="font-display text-base font-bold text-[#514466] dark:text-[#F5F0FC] mb-4">
              Expense Breakdown ({selectedMonth})
            </h3>
            {categoryChartData.length === 0 ? (
              <p className="text-sm text-[#75658E] dark:text-[#BEB2D4] py-12 text-center">
                No expenses recorded for {selectedMonth}.
              </p>
            ) : (
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={categoryChartData}
                      dataKey="value"
                      nameKey="name"
                      innerRadius={52}
                      outerRadius={88}
                      paddingAngle={3}
                    >
                      {categoryChartData.map((entry, idx) => (
                        <Cell key={idx} fill={entry.color} stroke="none" />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={tooltipStyle}
                      formatter={(val) => formatPHP(Number(val ?? 0), hidden)}
                    />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          {/* 4. Weekly Spending Chart */}
          <div className="kawaii-card p-5 sm:p-6">
            <h3 className="font-display text-base font-bold text-[#514466] dark:text-[#F5F0FC] mb-4">
              Last 7 Days Spending
            </h3>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={weeklyData}>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} />
                  <XAxis dataKey="day" tick={{ fill: axisTickColor, fontSize: 12 }} />
                  <YAxis tick={{ fill: axisTickColor, fontSize: 11 }} />
                  <Tooltip
                    contentStyle={tooltipStyle}
                    formatter={(val) => formatPHP(Number(val ?? 0), hidden)}
                  />
                  <Bar dataKey="spent" name="Spent" fill="#C8B6E8" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* 5. Monthly Cash Flow Chart */}
          <div className="kawaii-card p-5 sm:p-6">
            <h3 className="font-display text-base font-bold text-[#514466] dark:text-[#F5F0FC] mb-4">
              Monthly Net Cash Flow
            </h3>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={sixMonthData}>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} />
                  <XAxis dataKey="month" tick={{ fill: axisTickColor, fontSize: 12 }} />
                  <YAxis tick={{ fill: axisTickColor, fontSize: 11 }} />
                  <Tooltip
                    contentStyle={tooltipStyle}
                    formatter={(val) => formatPHP(Number(val ?? 0), hidden)}
                  />
                  <Bar dataKey="cashFlow" name="Net Cash Flow" radius={[8, 8, 0, 0]}>
                    {sixMonthData.map((entry, idx) => (
                      <Cell key={idx} fill={entry.cashFlow >= 0 ? '#79BFA4' : '#E28A9B'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* 6. Budget Utilization & Savings Progress */}
          <div className="kawaii-card p-5 sm:p-6">
            <h3 className="font-display text-base font-bold text-[#514466] dark:text-[#F5F0FC] mb-4">
              {budgetChartData.length > 0 ? 'Budget Utilization' : 'Savings Goals Progress'}
            </h3>
            {budgetChartData.length > 0 ? (
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={budgetChartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} />
                    <XAxis dataKey="name" tick={{ fill: axisTickColor, fontSize: 11 }} />
                    <YAxis tick={{ fill: axisTickColor, fontSize: 11 }} />
                    <Tooltip
                      contentStyle={tooltipStyle}
                      formatter={(val) => formatPHP(Number(val ?? 0), hidden)}
                    />
                    <Legend />
                    <Bar dataKey="spent" name="Spent" fill="#E096BA" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="limit" name="Budget Limit" fill="#C8B6E8" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : savingsChartData.length > 0 ? (
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={savingsChartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} />
                    <XAxis dataKey="name" tick={{ fill: axisTickColor, fontSize: 11 }} />
                    <YAxis tick={{ fill: axisTickColor, fontSize: 11 }} />
                    <Tooltip
                      contentStyle={tooltipStyle}
                      formatter={(val) => formatPHP(Number(val ?? 0), hidden)}
                    />
                    <Legend />
                    <Bar dataKey="saved" name="Saved" stackId="a" fill="#79BFA4" />
                    <Bar dataKey="remaining" name="Remaining" stackId="a" fill="#EAE0F6" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <p className="text-sm text-[#75658E] dark:text-[#BEB2D4] py-12 text-center">
                Create a budget or savings goal to compare progress here.
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
