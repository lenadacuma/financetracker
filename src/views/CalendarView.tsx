import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useFinance } from '../context/FinanceContext';
import { addMonthsISO, formatDateDisplay, formatMonthLabel, formatPHP, todayISO } from '../utils/finance';

export const CalendarView: React.FC = () => {
  const { bundle, settings } = useFinance();
  const [monthKey, setMonthKey] = useState(todayISO().slice(0, 7));
  const [selectedDate, setSelectedDate] = useState(todayISO());

  const catMap = useMemo(
    () => new Map((bundle?.categories || []).map((c) => [c.id, c.name])),
    [bundle?.categories]
  );

  const calendarDays = useMemo(() => {
    const [y, m] = monthKey.split('-').map(Number);
    const firstDay = new Date(y, m - 1, 1);
    const startWeekday = firstDay.getDay(); // 0 = Sun
    const daysInMonth = new Date(y, m, 0).getDate();
    const cells: Array<{ iso: string | null; dayNum?: number }> = [];
    for (let i = 0; i < startWeekday; i++) cells.push({ iso: null });
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push({
        iso: `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`,
        dayNum: d,
      });
    }
    return cells;
  }, [monthKey]);

  const activityByDate = useMemo(() => {
    const map = new Map<
      string,
      { hasIncome: boolean; hasExpense: boolean; hasBill: boolean; hasSavings: boolean }
    >();
    if (!bundle) return map;
    const ensure = (iso: string) => {
      if (!map.has(iso)) {
        map.set(iso, { hasIncome: false, hasExpense: false, hasBill: false, hasSavings: false });
      }
      return map.get(iso)!;
    };
    for (const tx of bundle.transactions) {
      if (!tx.date.startsWith(monthKey)) continue;
      const entry = ensure(tx.date);
      if (tx.type === 'income') entry.hasIncome = true;
      else if (tx.type === 'expense') entry.hasExpense = true;
      else entry.hasSavings = true;
    }
    for (const bill of bundle.billReminders) {
      if (bill.dueDate.startsWith(monthKey)) {
        ensure(bill.dueDate).hasBill = true;
      }
    }
    for (const act of bundle.savingsActivities) {
      if (act.date.startsWith(monthKey)) {
        ensure(act.date).hasSavings = true;
      }
    }
    return map;
  }, [bundle, monthKey]);

  if (!bundle) return null;
  const hidden = settings.hideAmounts;

  const dayTx = bundle.transactions.filter((t) => t.date === selectedDate);
  const dayBills = bundle.billReminders.filter((b) => b.dueDate === selectedDate);
  const dayRecurring = bundle.recurringTransactions.filter(
    (r) => r.active && r.startDate <= selectedDate && (!r.endDate || r.endDate >= selectedDate) && r.startDate.slice(8, 10) === selectedDate.slice(8, 10)
  );

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Calendar Grid */}
        <div className="lg:col-span-7 kawaii-card p-5 sm:p-6">
          <div className="flex items-center justify-between mb-4">
            <button
              type="button"
              onClick={() => setMonthKey(addMonthsISO(`${monthKey}-01`, -1).slice(0, 7))}
              aria-label="Previous month"
              className="flex h-10 w-10 items-center justify-center rounded-xl hover:bg-[#F3EDFA] dark:hover:bg-[#2C243D]"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <h2 className="font-display text-lg font-bold text-[#514466] dark:text-[#F5F0FC]">
              {formatMonthLabel(monthKey)}
            </h2>
            <button
              type="button"
              onClick={() => setMonthKey(addMonthsISO(`${monthKey}-01`, 1).slice(0, 7))}
              aria-label="Next month"
              className="flex h-10 w-10 items-center justify-center rounded-xl hover:bg-[#F3EDFA] dark:hover:bg-[#2C243D]"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-semibold text-[#75658E] dark:text-[#BEB2D4] mb-2">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
              <div key={d} className="py-1">
                {d}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1.5">
            {calendarDays.map((cell, idx) => {
              if (!cell.iso) return <div key={idx} className="h-12" />;
              const info = activityByDate.get(cell.iso);
              const selected = cell.iso === selectedDate;
              const isToday = cell.iso === todayISO();
              return (
                <button
                  key={cell.iso}
                  type="button"
                  onClick={() => setSelectedDate(cell.iso!)}
                  className={`h-13 rounded-2xl flex flex-col items-center justify-center gap-1 transition border text-sm font-semibold ${
                    selected
                      ? 'bg-[#A58BCB] text-white border-[#A58BCB]'
                      : isToday
                      ? 'border-[#A58BCB] bg-[#F3EDFA] dark:bg-[#352C49] text-[#514466] dark:text-[#F5F0FC]'
                      : 'border-transparent hover:bg-[#F3EDFA]/70 dark:hover:bg-[#2C243D] text-[#514466] dark:text-[#F5F0FC]'
                  }`}
                >
                  <span className="font-numeric text-xs">{cell.dayNum}</span>
                  <div className="flex items-center gap-0.5 h-1.5">
                    {info?.hasIncome && (
                      <span className="h-1.5 w-1.5 rounded-full bg-[#3E8E6E]" title="Income" />
                    )}
                    {info?.hasExpense && (
                      <span className="h-1.5 w-1.5 rounded-full bg-[#C4556E]" title="Expense" />
                    )}
                    {info?.hasBill && (
                      <span className="h-1.5 w-1.5 rounded-full bg-[#D8A33D]" title="Bill due" />
                    )}
                    {info?.hasSavings && (
                      <span className="h-1.5 w-1.5 rounded-full bg-[#7EAEDB]" title="Savings" />
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Legend */}
          <div className="mt-5 pt-4 border-t border-[#514466]/8 dark:border-[#C8B6E8]/10 flex flex-wrap items-center gap-4 text-xs text-[#75658E] dark:text-[#BEB2D4]">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-[#3E8E6E]" /> Income
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-[#C4556E]" /> Expense
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-[#D8A33D]" /> Bill Due
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-[#7EAEDB]" /> Savings
            </span>
          </div>
        </div>

        {/* Selected Day Details */}
        <div className="lg:col-span-5 kawaii-card p-5 sm:p-6 space-y-4">
          <div>
            <p className="text-xs font-semibold text-[#A58BCB]">Selected Date</p>
            <h3 className="font-display text-lg font-bold text-[#514466] dark:text-[#F5F0FC]">
              {formatDateDisplay(selectedDate, settings.dateFormat)}
            </h3>
          </div>

          {dayTx.length === 0 && dayBills.length === 0 && dayRecurring.length === 0 ? (
            <p className="text-sm text-[#75658E] dark:text-[#BEB2D4] py-6">
              No financial activity recorded on this date.
            </p>
          ) : (
            <div className="space-y-4">
              {dayTx.length > 0 && (
                <div>
                  <p className="text-xs font-semibold text-[#75658E] dark:text-[#BEB2D4] mb-2">
                    Transactions & Savings
                  </p>
                  <div className="space-y-2">
                    {dayTx.map((t) => (
                      <div
                        key={t.id}
                        className="rounded-xl bg-[#F3EDFA]/70 dark:bg-[#2C243D] p-3 flex items-center justify-between gap-2 text-xs"
                      >
                        <div className="min-w-0">
                          <p className="font-semibold text-[#514466] dark:text-[#F5F0FC] truncate">
                            {t.description}
                          </p>
                          <p className="text-[#75658E] dark:text-[#BEB2D4]">
                            {catMap.get(t.categoryId) || 'Savings Transfer'}
                          </p>
                        </div>
                        <span
                          className={`font-numeric font-bold shrink-0 ${
                            t.type === 'income'
                              ? 'text-[#3E8E6E] dark:text-[#7EDAB2]'
                              : t.type === 'expense'
                              ? 'text-[#B84A62] dark:text-[#F28FA4]'
                              : 'text-[#A58BCB]'
                          }`}
                        >
                          {t.type === 'income' ? '+' : t.type === 'expense' ? '-' : ''}
                          {formatPHP(t.amount, hidden)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {dayBills.length > 0 && (
                <div>
                  <p className="text-xs font-semibold text-[#75658E] dark:text-[#BEB2D4] mb-2">
                    Bills Due
                  </p>
                  <div className="space-y-2">
                    {dayBills.map((b) => (
                      <div
                        key={b.id}
                        className="rounded-xl bg-[#FDF5DF] dark:bg-[#3A301F] p-3 flex items-center justify-between text-xs"
                      >
                        <div>
                          <p className="font-semibold text-[#514466] dark:text-[#F5F0FC]">{b.name}</p>
                          <p className="text-[#75658E] dark:text-[#BEB2D4] capitalize">{b.status}</p>
                        </div>
                        <span className="font-numeric font-bold">{formatPHP(b.amount, hidden)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {dayRecurring.length > 0 && (
                <div>
                  <p className="text-xs font-semibold text-[#75658E] dark:text-[#BEB2D4] mb-2">
                    Scheduled Recurring
                  </p>
                  <div className="space-y-2">
                    {dayRecurring.map((r) => (
                      <div
                        key={r.id}
                        className="rounded-xl bg-[#F3EDFA]/70 dark:bg-[#2C243D] p-3 flex items-center justify-between text-xs"
                      >
                        <span>
                          {r.name} ({r.frequency})
                        </span>
                        <span className="font-numeric font-semibold">{formatPHP(r.amount, hidden)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
