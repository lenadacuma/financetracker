import React, { useEffect, useState } from 'react';
import { Paperclip, Trash2, X } from 'lucide-react';
import { useFinance } from '../context/FinanceContext';
import { PAYMENT_METHODS } from '../db/defaults';
import { Transaction } from '../db/types';
import { todayISO } from '../utils/finance';

interface TransactionModalProps {
  open: boolean;
  defaultType: 'income' | 'expense';
  editing?: Transaction | null;
  onClose: () => void;
}

export const TransactionModal: React.FC<TransactionModalProps> = ({
  open,
  defaultType,
  editing,
  onClose,
}) => {
  const { bundle, saveTransaction } = useFinance();
  const [type, setType] = useState<'income' | 'expense'>(defaultType);
  const [amount, setAmount] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [date, setDate] = useState(todayISO());
  const [description, setDescription] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<string>(PAYMENT_METHODS[0]);
  const [notes, setNotes] = useState('');
  const [receiptDataUrl, setReceiptDataUrl] = useState<string | undefined>(undefined);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const categories = (bundle?.categories || []).filter((c) => c.type === type);

  useEffect(() => {
    if (!open) return;
    if (editing && (editing.type === 'income' || editing.type === 'expense')) {
      setType(editing.type);
      setAmount(String(editing.amount));
      setCategoryId(editing.categoryId);
      setDate(editing.date);
      setDescription(editing.description);
      setPaymentMethod(editing.paymentMethod || PAYMENT_METHODS[0]);
      setNotes(editing.notes || '');
      setReceiptDataUrl(editing.receiptDataUrl);
    } else {
      setType(defaultType);
      setAmount('');
      const list = (bundle?.categories || []).filter((c) => c.type === defaultType);
      setCategoryId(list[0]?.id || '');
      setDate(todayISO());
      setDescription('');
      setPaymentMethod(PAYMENT_METHODS[0]);
      setNotes('');
      setReceiptDataUrl(undefined);
    }
    setError('');
  }, [open, defaultType, editing, bundle?.categories]);

  useEffect(() => {
    if (!open) return;
    const valid = categories.some((c) => c.id === categoryId);
    if (!valid && categories.length > 0) {
      setCategoryId(categories[0].id);
    }
  }, [type, categories, categoryId, open]);

  if (!open) return null;

  const handleReceiptUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2.5 * 1024 * 1024) {
      setError('Receipt image must be smaller than 2.5 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setReceiptDataUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const num = Number(amount);
    if (!amount || Number.isNaN(num) || num <= 0) {
      setError('Please enter a valid amount greater than ₱0.00.');
      return;
    }
    if (!categoryId) {
      setError('Please choose a category.');
      return;
    }
    if (!date) {
      setError('Please select a date.');
      return;
    }

    setSaving(true);
    try {
      const selectedCat = categories.find((c) => c.id === categoryId);
      await saveTransaction(
        {
          type,
          amount: num,
          categoryId,
          date,
          description: description.trim() || selectedCat?.name || (type === 'income' ? 'Income' : 'Expense'),
          paymentMethod: type === 'expense' ? paymentMethod : undefined,
          notes: notes.trim() || undefined,
          receiptDataUrl,
        },
        editing?.id
      );
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save transaction.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#171320]/60 backdrop-blur-sm sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="tx-modal-title"
    >
      <div className="w-full max-w-lg max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-[#FFFCFF] dark:bg-[#221C30] p-6 shadow-2xl border border-[#514466]/12 dark:border-[#C8B6E8]/15">
        <div className="flex items-center justify-between gap-2 pb-4 border-b border-[#514466]/10 dark:border-[#C8B6E8]/12">
          <h2
            id="tx-modal-title"
            className="font-display text-xl font-bold text-[#514466] dark:text-[#F5F0FC]"
          >
            {editing ? 'Edit Transaction' : type === 'income' ? 'Add Income' : 'Add Expense'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="flex h-10 w-10 items-center justify-center rounded-xl text-[#75658E] hover:bg-[#F3EDFA] dark:text-[#BEB2D4] dark:hover:bg-[#2C243D]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {/* Type segmented control */}
          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#F3EDFA] dark:bg-[#2C243D]">
            <button
              type="button"
              onClick={() => setType('expense')}
              className={`rounded-lg py-2 text-sm font-semibold transition min-h-[40px] ${
                type === 'expense'
                  ? 'bg-[#FFFCFF] dark:bg-[#3A3050] text-[#B84A62] dark:text-[#F28FA4] shadow-sm'
                  : 'text-[#75658E] dark:text-[#BEB2D4]'
              }`}
            >
              Expense
            </button>
            <button
              type="button"
              onClick={() => setType('income')}
              className={`rounded-lg py-2 text-sm font-semibold transition min-h-[40px] ${
                type === 'income'
                  ? 'bg-[#FFFCFF] dark:bg-[#3A3050] text-[#3E8E6E] dark:text-[#7EDAB2] shadow-sm'
                  : 'text-[#75658E] dark:text-[#BEB2D4]'
              }`}
            >
              Income
            </button>
          </div>

          {/* Amount */}
          <div>
            <label className="block text-xs font-semibold text-[#75658E] dark:text-[#BEB2D4] mb-1.5">
              Amount (PHP · ₱)
            </label>
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 font-numeric text-lg font-bold text-[#A58BCB]">
                ₱
              </span>
              <input
                type="number"
                step="0.01"
                min="0.01"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0.00"
                className="w-full rounded-xl border border-[#514466]/15 dark:border-[#C8B6E8]/20 bg-[#F3EDFA]/50 dark:bg-[#2C243D] pl-9 pr-4 py-3 font-numeric text-xl font-bold text-[#514466] dark:text-[#F5F0FC] focus:outline-none focus:ring-2 focus:ring-[#A58BCB]"
                autoFocus
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#75658E] dark:text-[#BEB2D4] mb-1.5">
                Category
              </label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full rounded-xl border border-[#514466]/15 dark:border-[#C8B6E8]/20 bg-[#F3EDFA]/50 dark:bg-[#2C243D] px-3.5 py-2.5 text-sm text-[#514466] dark:text-[#F5F0FC] focus:outline-none focus:ring-2 focus:ring-[#A58BCB] min-h-[44px]"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#75658E] dark:text-[#BEB2D4] mb-1.5">
                Date
              </label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full rounded-xl border border-[#514466]/15 dark:border-[#C8B6E8]/20 bg-[#F3EDFA]/50 dark:bg-[#2C243D] px-3.5 py-2.5 text-sm text-[#514466] dark:text-[#F5F0FC] focus:outline-none focus:ring-2 focus:ring-[#A58BCB] min-h-[44px]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#75658E] dark:text-[#BEB2D4] mb-1.5">
              Description
            </label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              maxLength={80}
              placeholder={
                type === 'income'
                  ? 'e.g., Weekly allowance, freelance logo'
                  : 'e.g., Iced matcha latte, jeepney fare'
              }
              className="w-full rounded-xl border border-[#514466]/15 dark:border-[#C8B6E8]/20 bg-[#F3EDFA]/50 dark:bg-[#2C243D] px-3.5 py-2.5 text-sm text-[#514466] dark:text-[#F5F0FC] focus:outline-none focus:ring-2 focus:ring-[#A58BCB]"
            />
          </div>

          {type === 'expense' && (
            <div>
              <label className="block text-xs font-semibold text-[#75658E] dark:text-[#BEB2D4] mb-1.5">
                Payment Method
              </label>
              <div className="flex flex-wrap gap-2">
                {PAYMENT_METHODS.map((pm) => (
                  <button
                    key={pm}
                    type="button"
                    onClick={() => setPaymentMethod(pm)}
                    className={`rounded-xl px-3 py-1.5 text-xs font-medium transition min-h-[36px] border ${
                      paymentMethod === pm
                        ? 'bg-[#A58BCB] text-white border-[#A58BCB]'
                        : 'border-[#514466]/15 dark:border-[#C8B6E8]/20 text-[#75658E] dark:text-[#BEB2D4] hover:bg-[#F3EDFA] dark:hover:bg-[#2C243D]'
                    }`}
                  >
                    {pm}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-[#75658E] dark:text-[#BEB2D4] mb-1.5">
              Optional Notes
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Add any extra memo..."
              className="w-full rounded-xl border border-[#514466]/15 dark:border-[#C8B6E8]/20 bg-[#F3EDFA]/50 dark:bg-[#2C243D] px-3.5 py-2 text-sm text-[#514466] dark:text-[#F5F0FC] focus:outline-none focus:ring-2 focus:ring-[#A58BCB]"
            />
          </div>

          {/* Optional receipt attachment */}
          <div>
            <label className="block text-xs font-semibold text-[#75658E] dark:text-[#BEB2D4] mb-1.5">
              Optional Receipt Attachment
            </label>
            {receiptDataUrl ? (
              <div className="flex items-center gap-3 rounded-xl border border-[#514466]/15 dark:border-[#C8B6E8]/20 p-2.5 bg-[#F3EDFA]/40 dark:bg-[#2C243D]">
                <img
                  src={receiptDataUrl}
                  alt="Attached receipt preview"
                  className="h-14 w-14 rounded-lg object-cover shrink-0"
                />
                <span className="flex-1 text-xs text-[#514466] dark:text-[#F5F0FC]">
                  Receipt attached (stored locally)
                </span>
                <button
                  type="button"
                  onClick={() => setReceiptDataUrl(undefined)}
                  className="p-2 rounded-lg text-[#B84A62] hover:bg-[#FCE9EE] dark:hover:bg-[#3A1E26]"
                  aria-label="Remove receipt"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <label className="flex items-center justify-center gap-2 rounded-xl border border-dashed border-[#A58BCB]/50 py-3 px-4 text-xs font-semibold text-[#75658E] dark:text-[#BEB2D4] hover:bg-[#F3EDFA]/60 dark:hover:bg-[#2C243D] cursor-pointer min-h-[44px]">
                <Paperclip className="h-4 w-4 text-[#A58BCB]" />
                <span>Attach receipt photo</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleReceiptUpload}
                  className="hidden"
                />
              </label>
            )}
          </div>

          {error && (
            <p className="text-xs font-medium text-[#B84A62] dark:text-[#F28FA4]">{error}</p>
          )}

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl px-4 py-2.5 text-sm font-semibold text-[#75658E] dark:text-[#BEB2D4] hover:bg-[#F3EDFA] dark:hover:bg-[#2C243D] min-h-[44px]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-[#A58BCB] px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-[#8E72B8] disabled:opacity-50 min-h-[44px]"
            >
              {saving ? 'Saving...' : editing ? 'Save Changes' : 'Save Entry'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
