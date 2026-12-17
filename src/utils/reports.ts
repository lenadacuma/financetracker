import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';
import { ProfileDataBundle, Transaction } from '../db/types';
import {
  evaluateBudgetStatus,
  formatPHP,
  roundCurrency,
  startOfWeekISO,
  todayISO,
} from './finance';

export type ReportPeriod = 'daily' | 'weekly' | 'monthly' | 'yearly';

export interface ComputedReport {
  period: ReportPeriod;
  periodLabel: string;
  profileName: string;
  generatedAt: string;
  totalIncome: number;
  totalExpenses: number;
  netCashFlow: number;
  totalSavings: number;
  highestCategory: string;
  categoryBreakdown: Array<{ name: string; amount: number; share: number }>;
  budgetPerformance: Array<{ label: string; limit: number; spent: number; status: string }>;
  transactions: Transaction[];
}

export function computeProfileReport(
  bundle: ProfileDataBundle,
  period: ReportPeriod,
  referenceDate = todayISO()
): ComputedReport {
  const today = todayISO();
  const effectiveMax = referenceDate > today ? today : referenceDate;
  const weekStart = startOfWeekISO(effectiveMax);
  const monthKey = referenceDate.slice(0, 7);
  const yearKey = referenceDate.slice(0, 4);

  const filtered = bundle.transactions.filter((tx) => {
    if (tx.date > today) return false; // Never include future transactions in historical reports
    if (period === 'daily') return tx.date === referenceDate;
    if (period === 'weekly') return tx.date >= weekStart && tx.date <= effectiveMax;
    if (period === 'monthly') return tx.date.startsWith(monthKey);
    return tx.date.startsWith(yearKey);
  });

  let totalIncome = 0;
  let totalExpenses = 0;
  const expByCat = new Map<string, number>();

  for (const tx of filtered) {
    if (tx.type === 'income') totalIncome += tx.amount;
    if (tx.type === 'expense') {
      totalExpenses += tx.amount;
      expByCat.set(tx.categoryId, roundCurrency((expByCat.get(tx.categoryId) || 0) + tx.amount));
    }
  }

  totalIncome = roundCurrency(totalIncome);
  totalExpenses = roundCurrency(totalExpenses);
  const netCashFlow = roundCurrency(totalIncome - totalExpenses);
  const totalSavings = roundCurrency(
    bundle.savingsGoals.reduce((s, g) => s + g.currentAmount, 0) +
      bundle.savingsJars.reduce((s, j) => s + j.balance, 0)
  );

  const catMap = new Map(bundle.categories.map((c) => [c.id, c.name]));
  const categoryBreakdown = Array.from(expByCat.entries())
    .map(([cid, amount]) => ({
      name: catMap.get(cid) || 'Others',
      amount,
      share: totalExpenses > 0 ? Math.round((amount / totalExpenses) * 100) : 0,
    }))
    .sort((a, b) => b.amount - a.amount);

  const highestCategory = categoryBreakdown[0]?.name || 'None recorded';

  const budgetPerformance = bundle.budgets.map((b) => {
    const st = evaluateBudgetStatus(b, bundle.transactions, effectiveMax);
    const label =
      b.period === 'monthly'
        ? 'Monthly Overall'
        : b.period === 'weekly'
        ? 'Weekly Overall'
        : `${catMap.get(b.categoryId || '') || 'Category'} Monthly`;
    return {
      label,
      limit: b.amount,
      spent: st.spent,
      status:
        st.state === 'exceeded'
          ? 'Exceeded'
          : st.state === 'approaching'
          ? 'Approaching'
          : 'Within budget',
    };
  });

  const periodLabel =
    period === 'daily'
      ? `Daily (${referenceDate})`
      : period === 'weekly'
      ? `Weekly (${weekStart} to ${effectiveMax})`
      : period === 'monthly'
      ? `Monthly (${monthKey})`
      : `Yearly (${yearKey})`;

  return {
    period,
    periodLabel,
    profileName: bundle.profile.name,
    generatedAt: today,
    totalIncome,
    totalExpenses,
    netCashFlow,
    totalSavings,
    highestCategory,
    categoryBreakdown,
    budgetPerformance,
    transactions: filtered,
  };
}

export function exportReportToPDF(report: ComputedReport, bundle: ProfileDataBundle): void {
  const doc = new jsPDF();
  const catMap = new Map(bundle.categories.map((c) => [c.id, c.name]));

  // Header
  doc.setFillColor(243, 237, 250);
  doc.rect(0, 0, 210, 34, 'F');
  doc.setTextColor(81, 68, 102);
  doc.setFontSize(20);
  doc.text('bimoriee Financial Report', 14, 16);
  doc.setFontSize(10);
  doc.text(
    `Profile: ${report.profileName}   |   Period: ${report.periodLabel}   |   Currency: PHP`,
    14,
    25
  );

  // Summary Table
  autoTable(doc, {
    startY: 42,
    head: [['Metric', 'Amount (PHP)']],
    body: [
      ['Total Income', `PHP ${report.totalIncome.toFixed(2)}`],
      ['Total Expenses', `PHP ${report.totalExpenses.toFixed(2)}`],
      ['Net Cash Flow', `PHP ${report.netCashFlow.toFixed(2)}`],
      ['Total Savings (Goals + Jars)', `PHP ${report.totalSavings.toFixed(2)}`],
      ['Highest Spending Category', report.highestCategory],
    ],
    headStyles: { fillColor: [165, 139, 203] },
    styles: { textColor: [81, 68, 102], fontSize: 10 },
  });

  const afterSummaryY = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 100;

  // Category Breakdown
  if (report.categoryBreakdown.length > 0) {
    autoTable(doc, {
      startY: afterSummaryY + 10,
      head: [['Expense Category', 'Spent (PHP)', 'Share']],
      body: report.categoryBreakdown.map((c) => [
        c.name,
        `PHP ${c.amount.toFixed(2)}`,
        `${c.share}%`,
      ]),
      headStyles: { fillColor: [200, 182, 232], textColor: [81, 68, 102] },
      styles: { fontSize: 9 },
    });
  }

  const afterCatY = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? afterSummaryY + 20;

  // Transactions Ledger
  if (report.transactions.length > 0) {
    autoTable(doc, {
      startY: afterCatY + 10,
      head: [['Date', 'Type', 'Category', 'Description', 'Amount (PHP)']],
      body: report.transactions.map((t) => [
        t.date,
        t.type,
        catMap.get(t.categoryId) || 'Savings/Transfer',
        t.description,
        `PHP ${t.amount.toFixed(2)}`,
      ]),
      headStyles: { fillColor: [165, 139, 203] },
      styles: { fontSize: 8.5 },
    });
  }

  const safeName = report.profileName.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  doc.save(`bimoriee-${safeName}-${report.period}-report-${report.generatedAt}.pdf`);
}

export function exportReportToExcel(report: ComputedReport, bundle: ProfileDataBundle): void {
  const catMap = new Map(bundle.categories.map((c) => [c.id, c.name]));
  const wb = XLSX.utils.book_new();

  const summaryRows = [
    ['bimoriee Financial Report'],
    ['Profile', report.profileName],
    ['Period', report.periodLabel],
    ['Currency', 'PHP'],
    [],
    ['Metric', 'Value'],
    ['Total Income', report.totalIncome],
    ['Total Expenses', report.totalExpenses],
    ['Net Cash Flow', report.netCashFlow],
    ['Total Savings', report.totalSavings],
    ['Highest Spending Category', report.highestCategory],
  ];
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(summaryRows), 'Summary');

  const catRows = [
    ['Category', 'Spent (PHP)', 'Share (%)'],
    ...report.categoryBreakdown.map((c) => [c.name, c.amount, c.share]),
  ];
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(catRows), 'Category Breakdown');

  const budgetRows = [
    ['Budget', 'Limit (PHP)', 'Spent (PHP)', 'Status'],
    ...report.budgetPerformance.map((b) => [b.label, b.limit, b.spent, b.status]),
  ];
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(budgetRows), 'Budgets');

  const txRows = [
    ['Date', 'Type', 'Category', 'Description', 'Payment Method', 'Amount (PHP)', 'Notes'],
    ...report.transactions.map((t) => [
      t.date,
      t.type,
      catMap.get(t.categoryId) || 'Savings/Transfer',
      t.description,
      t.paymentMethod || '',
      t.amount,
      t.notes || '',
    ]),
  ];
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(txRows), 'Transactions');

  const safeName = report.profileName.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  XLSX.writeFile(wb, `bimoriee-${safeName}-${report.period}-report-${report.generatedAt}.xlsx`);
}

export function exportReportToCSV(report: ComputedReport, bundle: ProfileDataBundle): void {
  const catMap = new Map(bundle.categories.map((c) => [c.id, c.name]));
  const escape = (val: string | number) => {
    const str = String(val);
    return /[",\n]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str;
  };

  const lines: string[] = [
    `bimoriee Report,${escape(report.profileName)},${escape(report.periodLabel)}`,
    `Total Income,${report.totalIncome.toFixed(2)}`,
    `Total Expenses,${report.totalExpenses.toFixed(2)}`,
    `Net Cash Flow,${report.netCashFlow.toFixed(2)}`,
    `Total Savings,${report.totalSavings.toFixed(2)}`,
    `Highest Category,${escape(report.highestCategory)}`,
    '',
    'Date,Type,Category,Description,Payment Method,Amount (PHP),Notes',
    ...report.transactions.map((t) =>
      [
        t.date,
        t.type,
        catMap.get(t.categoryId) || 'Savings/Transfer',
        t.description,
        t.paymentMethod || '',
        t.amount.toFixed(2),
        t.notes || '',
      ]
        .map(escape)
        .join(',')
    ),
  ];

  const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const safeName = report.profileName.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  a.href = url;
  a.download = `bimoriee-${safeName}-${report.period}-report-${report.generatedAt}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function formatReportHeroMetric(val: number, hidden: boolean): string {
  return formatPHP(val, hidden);
}
