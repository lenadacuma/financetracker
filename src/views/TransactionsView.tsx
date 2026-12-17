import React, { useMemo, useState } from 'react';
import {
  Bell,
  Check,
  Edit2,
  Image as ImageIcon,
  Pause,
  Play,
  Plus,
  Repeat,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { useFinance } from '../context/FinanceContext';
import { CategoryIcon } from '../components/CategoryIcon';
import { EmptyStateCard } from '../components/FeedbackUI';
import { ILLUSTRATIONS } from '../assets/illustrations';
import {
  calculateFinancialSummary,
  formatDateDisplay,
  formatPHP,
  todayISO,
} from '../utils/finance';
import {
  BillReminder,
  Frequency,
  RecurringTransaction,
  ReminderSchedule,
  Transaction,
} from '../db/types';
import { PAYMENT_METHODS } from '../db/defaults';

interface TransactionsViewProps {
  onAddTransaction: (type: 'income' | 'expense') => void;
  onEditTransaction: (tx: Transaction) => void;
}

export const TransactionsView: React.FC<TransactionsViewProps> = ({
  onAddTransaction,
  onEditTransaction,
}) => {
  const {
    bundle,
    settings,
    deleteTransaction,
    saveRecurring,
    toggleRecurring,
    deleteRecurring,
    saveBill,
    markBillPaid,
    deleteBill,
    askConfirm,
  } = useFinance();

  const [subTab, setSubTab] = useState<'history' | 'income_summary' | 'recurring' | 'bills'>('history');

  // Filters
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | 'income' | 'expense' | 'savings'>('all');
  const [catFilter, setCatFilter] = useState('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [sortBy, setSortBy] = useState<'newest' | 'oldest' | 'highest' | 'lowest'>('newest');
  const [receiptPreview, setReceiptPreview] = useState<string | null>(null);

  // Recurring modal state
  const [recModalOpen, setRecModalOpen] = useState(false);
  const [editingRec, setEditingRec] = useState<RecurringTransaction | null>(null);
  const [recName, setRecName] = useState('');
  const [recAmount, setRecAmount] = useState('');
  const [recType, setRecType] = useState<'income' | 'expense'>('expense');
  const [recCatId, setRecCatId] = useState('');
  const [recFreq, setRecFreq] = useState<Frequency>('monthly');
  const [recStart, setRecStart] = useState(todayISO());
  const [recEnd, setRecEnd] = useState('');
  const [recPayMethod, setRecPayMethod] = useState<string>(PAYMENT_METHODS[0]);

  // Bill modal state
  const [billModalOpen, setBillModalOpen] = useState(false);
  const [editingBill, setEditingBill] = useState<BillReminder | null>(null);
  const [billName, setBillName] = useState('');
  const [billAmount, setBillAmount] = useState('');
  const [billDue, setBillDue] = useState(todayISO());
  const [billCatId, setBillCatId] = useState('');
  const [billSchedule, setBillSchedule] = useState<ReminderSchedule>('3_days_before');
  const [billNotes, setBillNotes] = useState('');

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

  const filteredTx = useMemo(() => {
    if (!bundle) return [];
    const q = search.trim().toLowerCase();
    const list = bundle.transactions.filter((tx) => {
      if (typeFilter === 'income' && tx.type !== 'income') return false;
      if (typeFilter === 'expense' && tx.type !== 'expense') return false;
      if (
        typeFilter === 'savings' &&
        tx.type !== 'savings_deposit' &&
        tx.type !== 'savings_withdraw' &&
        tx.type !== 'jar_transfer'
      ) {
        return false;
      }
      if (catFilter !== 'all' && tx.categoryId !== catFilter) return false;
      if (dateFrom && tx.date < dateFrom) return false;
      if (dateTo && tx.date > dateTo) return false;
      if (q) {
        const catName = catMap.get(tx.categoryId)?.name.toLowerCase() || '';
        const haystack = `${tx.description} ${tx.notes || ''} ${tx.paymentMethod || ''} ${catName}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });

    list.sort((a, b) => {
      if (sortBy === 'newest') return a.date === b.date ? b.createdAt.localeCompare(a.createdAt) : b.date.localeCompare(a.date);
      if (sortBy === 'oldest') return a.date === b.date ? a.createdAt.localeCompare(b.createdAt) : a.date.localeCompare(b.date);
      if (sortBy === 'highest') return b.amount - a.amount;
      return a.amount - b.amount;
    });
    return list;
  }, [bundle, search, typeFilter, catFilter, dateFrom, dateTo, sortBy, catMap]);

  const groupedByDate = useMemo(() => {
    const groups = new Map<string, Transaction[]>();
    for (const tx of filteredTx) {
      const arr = groups.get(tx.date) || [];
      arr.push(tx);
      groups.set(tx.date, arr);
    }
    return Array.from(groups.entries());
  }, [filteredTx]);

  if (!bundle || !summary) return null;
  const hidden = settings.hideAmounts;
  const today = todayISO();

  const openRecModal = (existing?: RecurringTransaction) => {
    if (existing) {
      setEditingRec(existing);
      setRecName(existing.name);
      setRecAmount(String(existing.amount));
      setRecType(existing.type);
      setRecCatId(existing.categoryId);
      setRecFreq(existing.frequency);
      setRecStart(existing.startDate);
      setRecEnd(existing.endDate || '');
      setRecPayMethod(existing.paymentMethod || PAYMENT_METHODS[0]);
    } else {
      setEditingRec(null);
      setRecName('');
      setRecAmount('');
      setRecType('expense');
      const expCats = bundle.categories.filter((c) => c.type === 'expense');
      setRecCatId(expCats[0]?.id || '');
      setRecFreq('monthly');
      setRecStart(todayISO());
      setRecEnd('');
      setRecPayMethod(PAYMENT_METHODS[0]);
    }
    setRecModalOpen(true);
  };

  const handleSaveRec = async (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Number(recAmount);
    if (!recName.trim() || Number.isNaN(amt) || amt <= 0 || !recCatId) return;
    await saveRecurring(
      {
        name: recName,
        amount: amt,
        type: recType,
        categoryId: recCatId,
        frequency: recFreq,
        startDate: recStart,
        endDate: recEnd || undefined,
        paymentMethod: recType === 'expense' ? recPayMethod : undefined,
        active: editingRec ? editingRec.active : true,
      },
      editingRec?.id
    );
    setRecModalOpen(false);
  };

  const openBillModal = (existing?: BillReminder) => {
    if (existing) {
      setEditingBill(existing);
      setBillName(existing.name);
      setBillAmount(String(existing.amount));
      setBillDue(existing.dueDate);
      setBillCatId(existing.categoryId);
      setBillSchedule(existing.reminderSchedule);
      setBillNotes(existing.notes || '');
    } else {
      setEditingBill(null);
      setBillName('');
      setBillAmount('');
      setBillDue(todayISO());
      const billsCat =
        bundle.categories.find((c) => c.type === 'expense' && c.name === 'Bills') ||
        bundle.categories.find((c) => c.type === 'expense');
      setBillCatId(billsCat?.id || '');
      setBillSchedule('3_days_before');
      setBillNotes('');
    }
    setBillModalOpen(true);
  };

  const handleSaveBill = async (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Number(billAmount);
    if (!billName.trim() || Number.isNaN(amt) || amt <= 0 || !billDue || !billCatId) return;
    await saveBill(
      {
        name: billName,
        amount: amt,
        dueDate: billDue,
        categoryId: billCatId,
        reminderSchedule: billSchedule,
        status: editingBill?.status || 'unpaid',
        paidDate: editingBill?.paidDate,
        notes: billNotes.trim() || undefined,
      },
      editingBill?.id
    );
    setBillModalOpen(false);
  };

  return (
    <div className="space-y-6">
      {/* Header + Add Buttons */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#514466] dark:text-[#F5F0FC]">
            Transactions
          </h1>
          <p className="text-xs text-[#75658E] dark:text-[#BEB2D4] mt-0.5">
            Track income, expenses, recurring schedules, and bill reminders
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onAddTransaction('income')}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#3E8E6E] px-4 py-2.5 text-xs font-semibold text-white hover:brightness-95 transition min-h-[42px] whitespace-nowrap"
          >
            <Plus className="h-4 w-4" />
            <span>Income</span>
          </button>
          <button
            type="button"
            onClick={() => onAddTransaction('expense')}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#A58BCB] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#8E72B8] transition min-h-[42px] whitespace-nowrap"
          >
            <Plus className="h-4 w-4" />
            <span>Expense</span>
          </button>
        </div>
      </div>

      {/* Sub-navigation segmented tabs */}
      <div className="flex items-center gap-1 p-1 rounded-2xl bg-[#EAE0F6]/70 dark:bg-[#221C30] overflow-x-auto">
        {(
          [
            ['history', 'History'],
            ['income_summary', 'Income Summary'],
            ['recurring', `Recurring (${bundle.recurringTransactions.length})`],
            ['bills', `Bills (${bundle.billReminders.filter((b) => b.status === 'unpaid').length})`],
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

      {/* TAB 1: HISTORY */}
      {subTab === 'history' && (
        <div className="space-y-4">
          {/* Search & Filters Card */}
          <div className="kawaii-card p-4 space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="relative sm:col-span-2 lg:col-span-1">
                <Search className="h-4 w-4 text-[#75658E] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search notes, description..."
                  className="w-full rounded-xl border border-[#514466]/15 dark:border-[#C8B6E8]/20 bg-[#F3EDFA]/50 dark:bg-[#2C243D] pl-9 pr-3 py-2 text-sm text-[#514466] dark:text-[#F5F0FC] min-h-[42px]"
                />
              </div>

              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value as typeof typeFilter)}
                className="rounded-xl border border-[#514466]/15 dark:border-[#C8B6E8]/20 bg-[#F3EDFA]/50 dark:bg-[#2C243D] px-3 py-2 text-sm text-[#514466] dark:text-[#F5F0FC] min-h-[42px]"
              >
                <option value="all">All Types</option>
                <option value="income">Income Only</option>
                <option value="expense">Expenses Only</option>
                <option value="savings">Savings & Transfers</option>
              </select>

              <select
                value={catFilter}
                onChange={(e) => setCatFilter(e.target.value)}
                className="rounded-xl border border-[#514466]/15 dark:border-[#C8B6E8]/20 bg-[#F3EDFA]/50 dark:bg-[#2C243D] px-3 py-2 text-sm text-[#514466] dark:text-[#F5F0FC] min-h-[42px]"
              >
                <option value="all">All Categories</option>
                {bundle.categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.type})
                  </option>
                ))}
              </select>

              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                className="rounded-xl border border-[#514466]/15 dark:border-[#C8B6E8]/20 bg-[#F3EDFA]/50 dark:bg-[#2C243D] px-3 py-2 text-sm text-[#514466] dark:text-[#F5F0FC] min-h-[42px]"
              >
                <option value="newest">Sort: Newest first</option>
                <option value="oldest">Sort: Oldest first</option>
                <option value="highest">Sort: Highest amount</option>
                <option value="lowest">Sort: Lowest amount</option>
              </select>
            </div>

            <div className="flex flex-wrap items-center gap-3 text-xs">
              <div className="flex items-center gap-2">
                <label className="text-[#75658E] dark:text-[#BEB2D4]">From</label>
                <input
                  type="date"
                  value={dateFrom}
                  onChange={(e) => setDateFrom(e.target.value)}
                  className="rounded-lg border border-[#514466]/15 dark:border-[#C8B6E8]/20 bg-[#F3EDFA]/50 dark:bg-[#2C243D] px-2.5 py-1.5 text-xs text-[#514466] dark:text-[#F5F0FC]"
                />
              </div>
              <div className="flex items-center gap-2">
                <label className="text-[#75658E] dark:text-[#BEB2D4]">To</label>
                <input
                  type="date"
                  value={dateTo}
                  onChange={(e) => setDateTo(e.target.value)}
                  className="rounded-lg border border-[#514466]/15 dark:border-[#C8B6E8]/20 bg-[#F3EDFA]/50 dark:bg-[#2C243D] px-2.5 py-1.5 text-xs text-[#514466] dark:text-[#F5F0FC]"
                />
              </div>
              {(search || typeFilter !== 'all' || catFilter !== 'all' || dateFrom || dateTo) && (
                <button
                  type="button"
                  onClick={() => {
                    setSearch('');
                    setTypeFilter('all');
                    setCatFilter('all');
                    setDateFrom('');
                    setDateTo('');
                  }}
                  className="text-xs font-semibold text-[#A58BCB] hover:underline"
                >
                  Clear filters
                </button>
              )}
              <span className="ml-auto text-[#75658E] dark:text-[#BEB2D4]">
                {filteredTx.length} record{filteredTx.length === 1 ? '' : 's'}
              </span>
            </div>
          </div>

          {groupedByDate.length === 0 ? (
            <EmptyStateCard
              imageSrc={ILLUSTRATIONS.emptyDiary}
              imageAlt="Empty transactions"
              title="No matching transactions"
              description="Try adjusting your filters or record a new income or expense entry."
              actionLabel="Add Expense"
              onAction={() => onAddTransaction('expense')}
            />
          ) : (
            <div className="space-y-4">
              {groupedByDate.map(([dateKey, items]) => (
                <div key={dateKey} className="kawaii-card overflow-hidden">
                  <div className="px-5 py-2.5 bg-[#F3EDFA]/70 dark:bg-[#2C243D]/70 flex items-center justify-between text-xs font-semibold text-[#75658E] dark:text-[#BEB2D4]">
                    <span>
                      {formatDateDisplay(dateKey, settings.dateFormat)}
                      {dateKey > today ? ' · Scheduled' : ''}
                    </span>
                    <span>
                      {items.length} entr{items.length === 1 ? 'y' : 'ies'}
                    </span>
                  </div>
                  <div className="divide-y divide-[#514466]/8 dark:divide-[#C8B6E8]/10">
                    {items.map((tx) => {
                      const cat = catMap.get(tx.categoryId);
                      const isIncome = tx.type === 'income';
                      const isExpense = tx.type === 'expense';
                      return (
                        <div
                          key={tx.id}
                          className="px-5 py-3.5 flex items-center justify-between gap-3"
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
                                {cat?.name ||
                                  (tx.type === 'jar_transfer' ? 'Jar Transfer' : 'Savings Activity')}
                                {tx.paymentMethod ? ` · ${tx.paymentMethod}` : ''}
                                {tx.notes ? ` · ${tx.notes}` : ''}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <span
                              className={`font-numeric text-sm font-bold ${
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

                            {tx.receiptDataUrl && (
                              <button
                                type="button"
                                onClick={() => setReceiptPreview(tx.receiptDataUrl!)}
                                aria-label="View receipt"
                                className="p-2 rounded-lg text-[#75658E] hover:bg-[#F3EDFA] dark:hover:bg-[#2C243D]"
                              >
                                <ImageIcon className="h-4 w-4" />
                              </button>
                            )}

                            {(isIncome || isExpense) && (
                              <button
                                type="button"
                                onClick={() => onEditTransaction(tx)}
                                aria-label="Edit transaction"
                                className="p-2 rounded-lg text-[#75658E] hover:bg-[#F3EDFA] dark:hover:bg-[#2C243D]"
                              >
                                <Edit2 className="h-4 w-4" />
                              </button>
                            )}

                            <button
                              type="button"
                              onClick={() =>
                                askConfirm({
                                  title: 'Delete transaction?',
                                  message: `Remove "${tx.description}" (${formatPHP(tx.amount)}) from your diary? Balances and reports will update automatically.`,
                                  confirmLabel: 'Delete',
                                  danger: true,
                                  onConfirm: () => deleteTransaction(tx.id),
                                })
                              }
                              aria-label="Delete transaction"
                              className="p-2 rounded-lg text-[#B84A62] hover:bg-[#FCE9EE] dark:hover:bg-[#3A1E26]"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: INCOME SUMMARY (Daily / Weekly / Monthly / Yearly) */}
      {subTab === 'income_summary' && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: 'Today', value: summary.todayIncome },
              { label: 'This Week', value: summary.weekIncome },
              { label: 'This Month', value: summary.monthIncome },
              { label: 'This Year', value: summary.yearIncome },
            ].map((card) => (
              <div key={card.label} className="kawaii-card p-5">
                <p className="text-xs font-semibold text-[#75658E] dark:text-[#BEB2D4]">
                  {card.label} Income
                </p>
                <p className="mt-2 font-numeric text-xl sm:text-2xl font-bold text-[#3E8E6E] dark:text-[#7EDAB2]">
                  {formatPHP(card.value, hidden)}
                </p>
              </div>
            ))}
          </div>

          <div className="kawaii-card p-6">
            <h2 className="font-display text-lg font-bold text-[#514466] dark:text-[#F5F0FC] mb-4">
              Income by Category (All Time)
            </h2>
            {bundle.categories
              .filter((c) => c.type === 'income')
              .map((cat) => {
                const total = bundle.transactions
                  .filter((t) => t.type === 'income' && t.categoryId === cat.id && t.date <= today)
                  .reduce((s, t) => s + t.amount, 0);
                const pct = summary.totalIncome > 0 ? Math.round((total / summary.totalIncome) * 100) : 0;
                return (
                  <div key={cat.id} className="py-3 border-b last:border-b-0 border-[#514466]/8 dark:border-[#C8B6E8]/10">
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-semibold text-[#514466] dark:text-[#F5F0FC]">{cat.name}</span>
                      <span className="font-numeric font-bold text-[#3E8E6E] dark:text-[#7EDAB2]">
                        {formatPHP(total, hidden)} ({pct}%)
                      </span>
                    </div>
                    <div className="mt-2 h-2 rounded-full bg-[#EAE0F6] dark:bg-[#2C243D] overflow-hidden">
                      <div
                        className="h-full rounded-full"
                        style={{ width: `${pct}%`, backgroundColor: cat.color }}
                      />
                    </div>
                  </div>
                );
              })}
          </div>
        </div>
      )}

      {/* TAB 3: RECURRING TRANSACTIONS */}
      {subTab === 'recurring' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-sm text-[#75658E] dark:text-[#BEB2D4]">
              Automatically records scheduled income or expenses without duplicates.
            </p>
            <button
              type="button"
              onClick={() => openRecModal()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#A58BCB] px-4 py-2 text-xs font-semibold text-white hover:bg-[#8E72B8] min-h-[40px] shrink-0"
            >
              <Plus className="h-4 w-4" />
              <span>New Schedule</span>
            </button>
          </div>

          {bundle.recurringTransactions.length === 0 ? (
            <EmptyStateCard
              imageSrc={ILLUSTRATIONS.emptyDiary}
              imageAlt="No recurring transactions"
              title="No recurring schedules yet"
              description="Schedule allowances, salaries, rent, or subscriptions to log them automatically."
              actionLabel="Create Recurring Schedule"
              onAction={() => openRecModal()}
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {bundle.recurringTransactions.map((rule) => {
                const cat = catMap.get(rule.categoryId);
                return (
                  <div key={rule.id} className="kawaii-card p-5 flex flex-col justify-between gap-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className="h-10 w-10 rounded-2xl flex items-center justify-center text-white shrink-0"
                          style={{ backgroundColor: cat?.color || '#A58BCB' }}
                        >
                          <Repeat className="h-4 w-4" />
                        </div>
                        <div className="min-w-0">
                          <h3 className="font-semibold text-[#514466] dark:text-[#F5F0FC] truncate">
                            {rule.name}
                          </h3>
                          <p className="text-xs text-[#75658E] dark:text-[#BEB2D4]">
                            {rule.frequency.charAt(0).toUpperCase() + rule.frequency.slice(1)} · {cat?.name || 'Category'} ·{' '}
                            {rule.active ? 'Active' : 'Paused'}
                          </p>
                        </div>
                      </div>
                      <span
                        className={`font-numeric text-sm font-bold shrink-0 ${
                          rule.type === 'income'
                            ? 'text-[#3E8E6E] dark:text-[#7EDAB2]'
                            : 'text-[#B84A62] dark:text-[#F28FA4]'
                        }`}
                      >
                        {rule.type === 'income' ? '+' : '-'}
                        {formatPHP(rule.amount, hidden)}
                      </span>
                    </div>

                    <div className="flex items-center justify-between text-xs text-[#75658E] dark:text-[#BEB2D4] pt-3 border-t border-[#514466]/8 dark:border-[#C8B6E8]/10">
                      <span>
                        Starts {formatDateDisplay(rule.startDate, settings.dateFormat)}
                        {rule.endDate ? ` · Ends ${formatDateDisplay(rule.endDate, settings.dateFormat)}` : ''}
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => toggleRecurring(rule.id, !rule.active)}
                          aria-label={rule.active ? 'Pause' : 'Resume'}
                          className="p-2 rounded-lg hover:bg-[#F3EDFA] dark:hover:bg-[#2C243D]"
                        >
                          {rule.active ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                        </button>
                        <button
                          type="button"
                          onClick={() => openRecModal(rule)}
                          aria-label="Edit recurring"
                          className="p-2 rounded-lg hover:bg-[#F3EDFA] dark:hover:bg-[#2C243D]"
                        >
                          <Edit2 className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            askConfirm({
                              title: 'Delete recurring schedule?',
                              message: `Delete "${rule.name}"? Previously recorded transactions will remain in history.`,
                              confirmLabel: 'Delete',
                              danger: true,
                              onConfirm: () => deleteRecurring(rule.id),
                            })
                          }
                          aria-label="Delete recurring"
                          className="p-2 rounded-lg text-[#B84A62] hover:bg-[#FCE9EE] dark:hover:bg-[#3A1E26]"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 4: BILL REMINDERS */}
      {subTab === 'bills' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-sm text-[#75658E] dark:text-[#BEB2D4]">
              Keep rent, electricity, water, internet, and school payments on schedule.
            </p>
            <button
              type="button"
              onClick={() => openBillModal()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#A58BCB] px-4 py-2 text-xs font-semibold text-white hover:bg-[#8E72B8] min-h-[40px] shrink-0"
            >
              <Plus className="h-4 w-4" />
              <span>Add Bill</span>
            </button>
          </div>

          {bundle.billReminders.length === 0 ? (
            <EmptyStateCard
              imageSrc={ILLUSTRATIONS.emptyDiary}
              imageAlt="No bills"
              title="No bill reminders yet"
              description="Add your monthly bills so bimoriee can highlight due dates on your dashboard and calendar."
              actionLabel="Add Bill Reminder"
              onAction={() => openBillModal()}
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {bundle.billReminders.map((bill) => {
                const cat = catMap.get(bill.categoryId);
                const overdue = bill.status === 'unpaid' && bill.dueDate < today;
                return (
                  <div key={bill.id} className="kawaii-card p-5 space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="h-10 w-10 rounded-2xl bg-[#F3EDFA] dark:bg-[#2C243D] flex items-center justify-center text-[#A58BCB] shrink-0">
                          <Bell className="h-4 w-4" />
                        </div>
                        <div className="min-w-0">
                          <h3 className="font-semibold text-[#514466] dark:text-[#F5F0FC] truncate">
                            {bill.name}
                          </h3>
                          <p className="text-xs text-[#75658E] dark:text-[#BEB2D4]">
                            {cat?.name || 'Bills'} ·{' '}
                            <span
                              className={
                                bill.status === 'paid'
                                  ? 'text-[#3E8E6E] dark:text-[#7EDAB2] font-semibold'
                                  : overdue
                                  ? 'text-[#B84A62] dark:text-[#F28FA4] font-semibold'
                                  : ''
                              }
                            >
                              {bill.status === 'paid'
                                ? `Paid ${bill.paidDate ? formatDateDisplay(bill.paidDate, settings.dateFormat) : ''}`
                                : overdue
                                ? `Overdue (${formatDateDisplay(bill.dueDate, settings.dateFormat)})`
                                : `Due ${formatDateDisplay(bill.dueDate, settings.dateFormat)}`}
                            </span>
                          </p>
                        </div>
                      </div>
                      <span className="font-numeric text-sm font-bold text-[#514466] dark:text-[#F5F0FC]">
                        {formatPHP(bill.amount, hidden)}
                      </span>
                    </div>

                    <div className="flex items-center justify-between pt-3 border-t border-[#514466]/8 dark:border-[#C8B6E8]/10 gap-2">
                      {bill.status === 'unpaid' ? (
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => markBillPaid(bill.id, true)}
                            className="inline-flex items-center gap-1 rounded-xl bg-[#3E8E6E] px-3 py-1.5 text-xs font-semibold text-white hover:brightness-95 min-h-[36px]"
                          >
                            <Check className="h-3.5 w-3.5" />
                            <span>Pay & Log Expense</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => markBillPaid(bill.id, false)}
                            className="rounded-xl border border-[#514466]/15 dark:border-[#C8B6E8]/20 px-3 py-1.5 text-xs font-semibold text-[#75658E] dark:text-[#BEB2D4] min-h-[36px]"
                          >
                            Mark Paid
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => markBillPaid(bill.id, false)}
                          className="text-xs font-semibold text-[#A58BCB] hover:underline"
                        >
                          Mark as Unpaid
                        </button>
                      )}
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openBillModal(bill)}
                          aria-label="Edit bill"
                          className="p-2 rounded-lg text-[#75658E] hover:bg-[#F3EDFA] dark:hover:bg-[#2C243D]"
                        >
                          <Edit2 className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            askConfirm({
                              title: 'Delete bill reminder?',
                              message: `Remove "${bill.name}" from your bill reminders?`,
                              confirmLabel: 'Delete',
                              danger: true,
                              onConfirm: () => deleteBill(bill.id),
                            })
                          }
                          aria-label="Delete bill"
                          className="p-2 rounded-lg text-[#B84A62] hover:bg-[#FCE9EE] dark:hover:bg-[#3A1E26]"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Receipt Lightbox */}
      {receiptPreview && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#171320]/75 p-4"
          onClick={() => setReceiptPreview(null)}
        >
          <div className="relative max-w-lg w-full rounded-3xl overflow-hidden bg-[#FFFCFF] dark:bg-[#221C30] p-3">
            <button
              type="button"
              onClick={() => setReceiptPreview(null)}
              className="absolute top-4 right-4 h-10 w-10 rounded-full bg-[#171320]/70 text-white flex items-center justify-center"
              aria-label="Close receipt preview"
            >
              <X className="h-5 w-5" />
            </button>
            <img src={receiptPreview} alt="Receipt attachment" className="w-full max-h-[80vh] object-contain rounded-2xl" />
          </div>
        </div>
      )}

      {/* Recurring Modal */}
      {recModalOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#171320]/60 backdrop-blur-sm sm:p-4">
          <div className="w-full max-w-md rounded-t-3xl sm:rounded-3xl bg-[#FFFCFF] dark:bg-[#221C30] p-6 shadow-2xl border border-[#514466]/12 dark:border-[#C8B6E8]/15">
            <div className="flex items-center justify-between pb-3 border-b border-[#514466]/10 dark:border-[#C8B6E8]/12">
              <h3 className="font-display text-lg font-bold text-[#514466] dark:text-[#F5F0FC]">
                {editingRec ? 'Edit Recurring Schedule' : 'New Recurring Schedule'}
              </h3>
              <button type="button" onClick={() => setRecModalOpen(false)} className="p-2">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSaveRec} className="mt-4 space-y-3.5">
              <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#F3EDFA] dark:bg-[#2C243D]">
                {(['expense', 'income'] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => {
                      setRecType(t);
                      const first = bundle.categories.find((c) => c.type === t);
                      if (first) setRecCatId(first.id);
                    }}
                    className={`rounded-lg py-2 text-xs font-semibold ${
                      recType === t ? 'bg-[#FFFCFF] dark:bg-[#3A3050] shadow-sm' : 'text-[#75658E]'
                    }`}
                  >
                    {t === 'income' ? 'Income' : 'Expense'}
                  </button>
                ))}
              </div>
              <input
                type="text"
                required
                value={recName}
                onChange={(e) => setRecName(e.target.value)}
                placeholder="Schedule name (e.g., Monthly Allowance, Spotify)"
                className="w-full rounded-xl border border-[#514466]/15 dark:border-[#C8B6E8]/20 bg-[#F3EDFA]/50 dark:bg-[#2C243D] px-3.5 py-2.5 text-sm"
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="number"
                  required
                  min="0.01"
                  step="0.01"
                  value={recAmount}
                  onChange={(e) => setRecAmount(e.target.value)}
                  placeholder="Amount (₱)"
                  className="rounded-xl border border-[#514466]/15 dark:border-[#C8B6E8]/20 bg-[#F3EDFA]/50 dark:bg-[#2C243D] px-3.5 py-2.5 text-sm font-numeric"
                />
                <select
                  value={recFreq}
                  onChange={(e) => setRecFreq(e.target.value as Frequency)}
                  className="rounded-xl border border-[#514466]/15 dark:border-[#C8B6E8]/20 bg-[#F3EDFA]/50 dark:bg-[#2C243D] px-3 py-2.5 text-sm"
                >
                  <option value="daily">Daily</option>
                  <option value="weekly">Weekly</option>
                  <option value="monthly">Monthly</option>
                  <option value="yearly">Yearly</option>
                </select>
              </div>
              <select
                value={recCatId}
                onChange={(e) => setRecCatId(e.target.value)}
                className="w-full rounded-xl border border-[#514466]/15 dark:border-[#C8B6E8]/20 bg-[#F3EDFA]/50 dark:bg-[#2C243D] px-3.5 py-2.5 text-sm"
              >
                {bundle.categories
                  .filter((c) => c.type === recType)
                  .map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
              </select>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] text-[#75658E] dark:text-[#BEB2D4]">Start date</label>
                  <input
                    type="date"
                    required
                    value={recStart}
                    onChange={(e) => setRecStart(e.target.value)}
                    className="w-full rounded-xl border border-[#514466]/15 dark:border-[#C8B6E8]/20 bg-[#F3EDFA]/50 dark:bg-[#2C243D] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="text-[11px] text-[#75658E] dark:text-[#BEB2D4]">End date (optional)</label>
                  <input
                    type="date"
                    value={recEnd}
                    onChange={(e) => setRecEnd(e.target.value)}
                    className="w-full rounded-xl border border-[#514466]/15 dark:border-[#C8B6E8]/20 bg-[#F3EDFA]/50 dark:bg-[#2C243D] px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setRecModalOpen(false)}
                  className="rounded-xl px-4 py-2 text-sm font-semibold text-[#75658E]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-[#A58BCB] px-5 py-2 text-sm font-semibold text-white hover:bg-[#8E72B8] min-h-[42px]"
                >
                  Save Schedule
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Bill Modal */}
      {billModalOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#171320]/60 backdrop-blur-sm sm:p-4">
          <div className="w-full max-w-md rounded-t-3xl sm:rounded-3xl bg-[#FFFCFF] dark:bg-[#221C30] p-6 shadow-2xl border border-[#514466]/12 dark:border-[#C8B6E8]/15">
            <div className="flex items-center justify-between pb-3 border-b border-[#514466]/10 dark:border-[#C8B6E8]/12">
              <h3 className="font-display text-lg font-bold text-[#514466] dark:text-[#F5F0FC]">
                {editingBill ? 'Edit Bill Reminder' : 'New Bill Reminder'}
              </h3>
              <button type="button" onClick={() => setBillModalOpen(false)} className="p-2">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSaveBill} className="mt-4 space-y-3.5">
              <input
                type="text"
                required
                value={billName}
                onChange={(e) => setBillName(e.target.value)}
                placeholder="Bill name (e.g., Meralco, PLDT Fiber, Tuition)"
                className="w-full rounded-xl border border-[#514466]/15 dark:border-[#C8B6E8]/20 bg-[#F3EDFA]/50 dark:bg-[#2C243D] px-3.5 py-2.5 text-sm"
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="number"
                  required
                  min="0.01"
                  step="0.01"
                  value={billAmount}
                  onChange={(e) => setBillAmount(e.target.value)}
                  placeholder="Amount (₱)"
                  className="rounded-xl border border-[#514466]/15 dark:border-[#C8B6E8]/20 bg-[#F3EDFA]/50 dark:bg-[#2C243D] px-3.5 py-2.5 text-sm font-numeric"
                />
                <input
                  type="date"
                  required
                  value={billDue}
                  onChange={(e) => setBillDue(e.target.value)}
                  className="rounded-xl border border-[#514466]/15 dark:border-[#C8B6E8]/20 bg-[#F3EDFA]/50 dark:bg-[#2C243D] px-3 py-2.5 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <select
                  value={billCatId}
                  onChange={(e) => setBillCatId(e.target.value)}
                  className="rounded-xl border border-[#514466]/15 dark:border-[#C8B6E8]/20 bg-[#F3EDFA]/50 dark:bg-[#2C243D] px-3 py-2.5 text-sm"
                >
                  {bundle.categories
                    .filter((c) => c.type === 'expense')
                    .map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                </select>
                <select
                  value={billSchedule}
                  onChange={(e) => setBillSchedule(e.target.value as ReminderSchedule)}
                  className="rounded-xl border border-[#514466]/15 dark:border-[#C8B6E8]/20 bg-[#F3EDFA]/50 dark:bg-[#2C243D] px-3 py-2.5 text-sm"
                >
                  <option value="on_due">On due date</option>
                  <option value="1_day_before">1 day before</option>
                  <option value="3_days_before">3 days before</option>
                  <option value="1_week_before">1 week before</option>
                </select>
              </div>
              <input
                type="text"
                value={billNotes}
                onChange={(e) => setBillNotes(e.target.value)}
                placeholder="Optional account number or note"
                className="w-full rounded-xl border border-[#514466]/15 dark:border-[#C8B6E8]/20 bg-[#F3EDFA]/50 dark:bg-[#2C243D] px-3.5 py-2.5 text-sm"
              />
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setBillModalOpen(false)}
                  className="rounded-xl px-4 py-2 text-sm font-semibold text-[#75658E]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-[#A58BCB] px-5 py-2 text-sm font-semibold text-white hover:bg-[#8E72B8] min-h-[42px]"
                >
                  Save Bill
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
