import React, { useMemo, useState } from 'react';
import { Check, Edit2, ImagePlus, Plus, Trash2, X } from 'lucide-react';
import { useFinance } from '../context/FinanceContext';
import { EmptyStateCard } from '../components/FeedbackUI';
import { ILLUSTRATIONS } from '../assets/illustrations';
import { WishlistItem, WishlistPriority } from '../db/types';
import {
  calculateFinancialSummary,
  formatDateDisplay,
  formatPHP,
  roundCurrency,
} from '../utils/finance';

export const WishlistView: React.FC = () => {
  const {
    bundle,
    settings,
    saveWishlistItem,
    toggleWishlistPurchased,
    deleteWishlistItem,
    askConfirm,
  } = useFinance();

  const [filterPriority, setFilterPriority] = useState<'all' | WishlistPriority>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<WishlistItem | null>(null);
  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [priority, setPriority] = useState<WishlistPriority>('medium');
  const [targetDate, setTargetDate] = useState('');
  const [notes, setNotes] = useState('');
  const [imageDataUrl, setImageDataUrl] = useState<string | undefined>(undefined);

  const summary = useMemo(
    () =>
      bundle
        ? calculateFinancialSummary(bundle.transactions, bundle.savingsGoals, bundle.savingsJars)
        : null,
    [bundle]
  );

  const catMap = useMemo(
    () => new Map((bundle?.categories || []).map((c) => [c.id, c.name])),
    [bundle?.categories]
  );

  if (!bundle || !summary) return null;
  const hidden = settings.hideAmounts;
  const expenseCategories = bundle.categories.filter((c) => c.type === 'expense');

  const unpurchased = bundle.wishlistItems.filter((w) => !w.purchased);
  const totalWishlistValue = roundCurrency(
    unpurchased.reduce((s, item) => s + item.estimatedPrice, 0)
  );

  const visibleItems = bundle.wishlistItems
    .filter((w) => filterPriority === 'all' || w.priority === filterPriority)
    .sort((a, b) => {
      if (a.purchased !== b.purchased) return a.purchased ? 1 : -1;
      const order: Record<WishlistPriority, number> = { high: 0, medium: 1, low: 2 };
      return order[a.priority] - order[b.priority];
    });

  const openModal = (item?: WishlistItem) => {
    if (item) {
      setEditing(item);
      setName(item.name);
      setPrice(String(item.estimatedPrice));
      setCategoryId(item.categoryId);
      setPriority(item.priority);
      setTargetDate(item.targetDate || '');
      setNotes(item.notes || '');
      setImageDataUrl(item.imageDataUrl);
    } else {
      setEditing(null);
      setName('');
      setPrice('');
      setCategoryId(expenseCategories[0]?.id || '');
      setPriority('medium');
      setTargetDate('');
      setNotes('');
      setImageDataUrl(undefined);
    }
    setModalOpen(true);
  };

  const handleImage = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || file.size > 2.5 * 1024 * 1024) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setImageDataUrl(reader.result);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(price);
    if (!name.trim() || Number.isNaN(num) || num <= 0 || !categoryId) return;
    await saveWishlistItem(
      {
        name,
        estimatedPrice: num,
        categoryId,
        priority,
        targetDate: targetDate || undefined,
        notes: notes.trim() || undefined,
        imageDataUrl,
        purchased: editing?.purchased ?? false,
        purchasedDate: editing?.purchasedDate,
      },
      editing?.id
    );
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      {/* Wishlist Summary Strip */}
      <div className="kawaii-card p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-6">
          <div>
            <p className="text-xs text-[#75658E] dark:text-[#BEB2D4]">Active Wishlist Total</p>
            <p className="font-numeric text-2xl font-bold text-[#514466] dark:text-[#F5F0FC]">
              {formatPHP(totalWishlistValue, hidden)}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#75658E] dark:text-[#BEB2D4]">Available Balance</p>
            <p className="font-numeric text-2xl font-bold text-[#3E8E6E] dark:text-[#7EDAB2]">
              {formatPHP(summary.availableBalance, hidden)}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => openModal()}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#A58BCB] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#8E72B8] min-h-[42px]"
        >
          <Plus className="h-4 w-4" />
          <span>Add Wishlist Item</span>
        </button>
      </div>

      {/* Priority Filter */}
      <div className="flex items-center gap-1.5">
        {(['all', 'high', 'medium', 'low'] as const).map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => setFilterPriority(p)}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold capitalize min-h-[36px] transition ${
              filterPriority === p
                ? 'bg-[#A58BCB] text-white'
                : 'bg-[#FFFCFF] dark:bg-[#221C30] text-[#75658E] dark:text-[#BEB2D4] border border-[#514466]/12 dark:border-[#C8B6E8]/15'
            }`}
          >
            {p === 'all' ? 'All Priorities' : `${p} Priority`}
          </button>
        ))}
      </div>

      {visibleItems.length === 0 ? (
        <EmptyStateCard
          imageSrc={ILLUSTRATIONS.emptyDiary}
          imageAlt="Empty wishlist"
          title="Your purchase planner is empty"
          description="Save future purchases here and compare them against your real available balance before buying."
          actionLabel="Add First Wishlist Item"
          onAction={() => openModal()}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {visibleItems.map((item) => {
            const affordable = summary.availableBalance >= item.estimatedPrice;
            const gap = roundCurrency(item.estimatedPrice - summary.availableBalance);
            return (
              <div
                key={item.id}
                className={`kawaii-card p-5 flex flex-col justify-between gap-4 ${
                  item.purchased ? 'opacity-70' : ''
                }`}
              >
                <div className="flex items-start gap-3.5">
                  {item.imageDataUrl && (
                    <img
                      src={item.imageDataUrl}
                      alt={item.name}
                      className="h-16 w-16 rounded-2xl object-cover shrink-0 border border-[#514466]/10"
                    />
                  )}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <h3
                        className={`font-display text-base font-bold text-[#514466] dark:text-[#F5F0FC] truncate ${
                          item.purchased ? 'line-through' : ''
                        }`}
                      >
                        {item.name}
                      </h3>
                      <span className="font-numeric text-sm font-bold text-[#514466] dark:text-[#F5F0FC] shrink-0">
                        {formatPHP(item.estimatedPrice, hidden)}
                      </span>
                    </div>
                    <p className="text-xs text-[#75658E] dark:text-[#BEB2D4] mt-0.5 capitalize">
                      {item.priority} priority · {catMap.get(item.categoryId) || 'Shopping'}
                      {item.targetDate ? ` · Target ${formatDateDisplay(item.targetDate, settings.dateFormat)}` : ''}
                    </p>
                    {!item.purchased && (
                      <p
                        className={`mt-1.5 text-xs font-semibold ${
                          affordable
                            ? 'text-[#3E8E6E] dark:text-[#7EDAB2]'
                            : 'text-[#A87923] dark:text-[#F4CE7C]'
                        }`}
                      >
                        {affordable
                          ? 'Within your current available balance'
                          : `Need ${formatPHP(gap, hidden)} more in available balance`}
                      </p>
                    )}
                    {item.notes && (
                      <p className="mt-1 text-xs text-[#75658E] dark:text-[#BEB2D4]">{item.notes}</p>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-[#514466]/8 dark:border-[#C8B6E8]/10 gap-2">
                  {!item.purchased ? (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => toggleWishlistPurchased(item.id, true)}
                        className="inline-flex items-center gap-1 rounded-xl bg-[#3E8E6E] px-3 py-1.5 text-xs font-semibold text-white min-h-[36px]"
                      >
                        <Check className="h-3.5 w-3.5" />
                        <span>Buy & Log Expense</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleWishlistPurchased(item.id, false)}
                        className="rounded-xl border border-[#514466]/15 dark:border-[#C8B6E8]/20 px-3 py-1.5 text-xs font-semibold text-[#75658E] dark:text-[#BEB2D4] min-h-[36px]"
                      >
                        Mark Bought
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => toggleWishlistPurchased(item.id, false)}
                      className="text-xs font-semibold text-[#A58BCB] hover:underline"
                    >
                      Purchased · Undo
                    </button>
                  )}
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openModal(item)}
                      aria-label="Edit item"
                      className="p-2 rounded-lg text-[#75658E] hover:bg-[#F3EDFA] dark:hover:bg-[#2C243D]"
                    >
                      <Edit2 className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        askConfirm({
                          title: 'Delete wishlist item?',
                          message: `Remove "${item.name}" from your wishlist?`,
                          confirmLabel: 'Delete',
                          danger: true,
                          onConfirm: () => deleteWishlistItem(item.id),
                        })
                      }
                      aria-label="Delete item"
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

      {/* Wishlist Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#171320]/60 backdrop-blur-sm sm:p-4">
          <div className="w-full max-w-md max-h-[90vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-[#FFFCFF] dark:bg-[#221C30] p-6 shadow-2xl border border-[#514466]/12 dark:border-[#C8B6E8]/15">
            <div className="flex items-center justify-between pb-3 border-b border-[#514466]/10 dark:border-[#C8B6E8]/12">
              <h3 className="font-display text-lg font-bold">
                {editing ? 'Edit Wishlist Item' : 'Add Wishlist Item'}
              </h3>
              <button type="button" onClick={() => setModalOpen(false)} className="p-2">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSave} className="mt-4 space-y-3.5">
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Product name (e.g., Wireless Headphones)"
                className="w-full rounded-xl border border-[#514466]/15 dark:border-[#C8B6E8]/20 bg-[#F3EDFA]/50 dark:bg-[#2C243D] px-3.5 py-2.5 text-sm"
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="number"
                  required
                  min="1"
                  step="0.01"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  placeholder="Estimated price (₱)"
                  className="rounded-xl border border-[#514466]/15 dark:border-[#C8B6E8]/20 bg-[#F3EDFA]/50 dark:bg-[#2C243D] px-3.5 py-2.5 text-sm font-numeric"
                />
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as WishlistPriority)}
                  className="rounded-xl border border-[#514466]/15 dark:border-[#C8B6E8]/20 bg-[#F3EDFA]/50 dark:bg-[#2C243D] px-3.5 py-2.5 text-sm"
                >
                  <option value="high">High Priority</option>
                  <option value="medium">Medium Priority</option>
                  <option value="low">Low Priority</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <select
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  className="rounded-xl border border-[#514466]/15 dark:border-[#C8B6E8]/20 bg-[#F3EDFA]/50 dark:bg-[#2C243D] px-3.5 py-2.5 text-sm"
                >
                  {expenseCategories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
                <input
                  type="date"
                  value={targetDate}
                  onChange={(e) => setTargetDate(e.target.value)}
                  className="rounded-xl border border-[#514466]/15 dark:border-[#C8B6E8]/20 bg-[#F3EDFA]/50 dark:bg-[#2C243D] px-3.5 py-2.5 text-sm"
                />
              </div>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Notes, store link, or reason..."
                className="w-full rounded-xl border border-[#514466]/15 dark:border-[#C8B6E8]/20 bg-[#F3EDFA]/50 dark:bg-[#2C243D] px-3.5 py-2 text-sm"
              />
              <label className="flex items-center justify-center gap-2 rounded-xl border border-dashed border-[#A58BCB]/50 py-2.5 text-xs font-semibold text-[#75658E] cursor-pointer min-h-[42px]">
                <ImagePlus className="h-4 w-4 text-[#A58BCB]" />
                <span>{imageDataUrl ? 'Change photo' : 'Attach optional product photo'}</span>
                <input type="file" accept="image/*" onChange={handleImage} className="hidden" />
              </label>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl px-4 py-2 text-sm font-semibold text-[#75658E]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-[#A58BCB] px-5 py-2 text-sm font-semibold text-white min-h-[42px]"
                >
                  Save Item
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
