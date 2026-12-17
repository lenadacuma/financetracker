import React, { useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  BarChart3,
  Home,
  LayoutGrid,
  Moon,
  PiggyBank,
  Plus,
  ReceiptText,
  Sun,
} from 'lucide-react';
import { FinanceProvider, useFinance } from './context/FinanceContext';
import { OnboardingFlow } from './components/OnboardingFlow';
import { ProfileSelectionScreen } from './components/ProfileSelectionScreen';
import { PinLockScreen } from './components/PinLockScreen';
import { TransactionModal } from './components/TransactionModal';
import { KawaiiAvatar } from './components/KawaiiAvatars';
import { OfflineIndicator, PWAInstallButton } from './components/PWAComponents';
import { DashboardView } from './views/DashboardView';
import { TransactionsView } from './views/TransactionsView';
import { BudgetSavingsView } from './views/BudgetSavingsView';
import { InsightsReportsView } from './views/InsightsReportsView';
import { MoreHubView } from './views/MoreHubView';
import { ILLUSTRATIONS } from './assets/illustrations';
import { Transaction } from './db/types';

type MainTab = 'home' | 'transactions' | 'budget' | 'insights' | 'more';

const NAV_ITEMS: Array<{
  id: MainTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'transactions', label: 'Transactions', icon: ReceiptText },
  { id: 'budget', label: 'Budget', icon: PiggyBank },
  { id: 'insights', label: 'Insights', icon: BarChart3 },
  { id: 'more', label: 'More', icon: LayoutGrid },
];

const AppShell: React.FC = () => {
  const {
    loading,
    screenMode,
    bundle,
    settings,
    toggleTheme,
    openProfileSelector,
    celebrationMessage,
    clearCelebration,
  } = useFinance();

  const [activeTab, setActiveTab] = useState<MainTab>('home');
  const [txModalOpen, setTxModalOpen] = useState(false);
  const [txDefaultType, setTxDefaultType] = useState<'income' | 'expense'>('expense');
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);

  const openAddTransaction = (type: 'income' | 'expense') => {
    setEditingTx(null);
    setTxDefaultType(type);
    setTxModalOpen(true);
  };

  const openEditTransaction = (tx: Transaction) => {
    setEditingTx(tx);
    setTxDefaultType(tx.type === 'income' ? 'income' : 'expense');
    setTxModalOpen(true);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F3EDFA] dark:bg-[#171320] flex flex-col items-center justify-center p-6">
        <div className="h-20 w-20 rounded-3xl overflow-hidden bg-[#FFFCFF] dark:bg-[#221C30] shadow-md mb-4">
          <img
            src={ILLUSTRATIONS.mascotPiggy}
            alt="Loading bimoriee"
            className="h-full w-full object-cover"
          />
        </div>
        <p className="font-display text-lg font-bold text-[#514466] dark:text-[#F5F0FC]">
          Opening bimoriee...
        </p>
      </div>
    );
  }

  if (screenMode === 'onboarding') {
    return (
      <>
        <OnboardingFlow />
        <OfflineIndicator />
      </>
    );
  }

  if (screenMode === 'profile_select') {
    return (
      <>
        <ProfileSelectionScreen />
        <OfflineIndicator />
      </>
    );
  }

  if (screenMode === 'pin_lock') {
    return (
      <>
        <PinLockScreen />
        <OfflineIndicator />
      </>
    );
  }

  if (!bundle) {
    return <ProfileSelectionScreen />;
  }

  const { profile } = bundle;

  return (
    <div className="min-h-screen bg-[#F3EDFA] dark:bg-[#171320] text-[#514466] dark:text-[#F5F0FC] flex flex-col lg:flex-row">
      {/* Desktop Left Navigation Rail */}
      <aside className="hidden lg:flex lg:w-64 lg:shrink-0 lg:flex-col lg:fixed lg:inset-y-0 bg-[#FFFCFF] dark:bg-[#221C30] border-r border-[#514466]/10 dark:border-[#C8B6E8]/12 p-5 justify-between z-30">
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <span className="font-display text-2xl font-bold tracking-tight text-[#514466] dark:text-[#F5F0FC]">
              bimoriee
            </span>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle dark mode"
              className="flex h-10 w-10 items-center justify-center rounded-xl text-[#75658E] dark:text-[#BEB2D4] hover:bg-[#F3EDFA] dark:hover:bg-[#2C243D]"
            >
              {settings.theme === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
            </button>
          </div>

          {/* Active Profile Chip */}
          <button
            type="button"
            onClick={openProfileSelector}
            className="w-full rounded-2xl bg-[#F3EDFA]/80 dark:bg-[#2C243D] p-3 flex items-center gap-3 text-left transition hover:bg-[#EAE0F6] dark:hover:bg-[#352C49]"
          >
            <KawaiiAvatar avatarId={profile.avatarId} size={40} />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold text-[#514466] dark:text-[#F5F0FC] truncate">
                {profile.name}
              </p>
              <p className="text-[11px] text-[#75658E] dark:text-[#BEB2D4]">Switch profile</p>
            </div>
          </button>

          {/* Primary 5 Nav Links */}
          <nav className="space-y-1" aria-label="Main Navigation">
            {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
              const active = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setActiveTab(id)}
                  className={`w-full flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-semibold transition min-h-[46px] ${
                    active
                      ? 'bg-[#A58BCB] text-white shadow-sm'
                      : 'text-[#75658E] dark:text-[#BEB2D4] hover:bg-[#F3EDFA] dark:hover:bg-[#2C243D] hover:text-[#514466] dark:hover:text-[#F5F0FC]'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Desktop Quick Actions & Install */}
        <div className="space-y-2.5 pt-4 border-t border-[#514466]/10 dark:border-[#C8B6E8]/12">
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => openAddTransaction('income')}
              className="flex items-center justify-center gap-1 rounded-xl bg-[#E5F6EE] dark:bg-[#1E352B] py-2.5 text-xs font-semibold text-[#28634B] dark:text-[#A4E8C9] hover:brightness-95 min-h-[42px]"
            >
              <ArrowDownLeft className="h-3.5 w-3.5" />
              <span>Income</span>
            </button>
            <button
              type="button"
              onClick={() => openAddTransaction('expense')}
              className="flex items-center justify-center gap-1 rounded-xl bg-[#FCE9EE] dark:bg-[#3A1E26] py-2.5 text-xs font-semibold text-[#8E2F44] dark:text-[#F5B0BF] hover:brightness-95 min-h-[42px]"
            >
              <ArrowUpRight className="h-3.5 w-3.5" />
              <span>Expense</span>
            </button>
          </div>
          <div className="flex justify-center">
            <PWAInstallButton variant="compact" />
          </div>
        </div>
      </aside>

      {/* Mobile Compact Top Header (52px) */}
      <header className="lg:hidden sticky top-0 z-30 h-[52px] px-4 flex items-center justify-between gap-3 bg-[#FFFCFF]/90 dark:bg-[#221C30]/90 backdrop-blur-md border-b border-[#514466]/10 dark:border-[#C8B6E8]/12">
        <span className="font-display text-xl font-bold text-[#514466] dark:text-[#F5F0FC] whitespace-nowrap">
          bimoriee
        </span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => openAddTransaction('expense')}
            className="inline-flex items-center gap-1 rounded-xl bg-[#A58BCB] px-3 py-1.5 text-xs font-semibold text-white min-h-[36px]"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add</span>
          </button>
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle theme"
            className="flex h-10 w-10 items-center justify-center rounded-xl text-[#514466] dark:text-[#F5F0FC]"
          >
            {settings.theme === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
          </button>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 lg:pl-64 pb-24 lg:pb-10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          {activeTab === 'home' && (
            <DashboardView
              onQuickAdd={openAddTransaction}
              onEditTransaction={openEditTransaction}
              onNavigateTab={setActiveTab}
            />
          )}
          {activeTab === 'transactions' && (
            <TransactionsView
              onAddTransaction={openAddTransaction}
              onEditTransaction={openEditTransaction}
            />
          )}
          {activeTab === 'budget' && <BudgetSavingsView />}
          {activeTab === 'insights' && <InsightsReportsView />}
          {activeTab === 'more' && <MoreHubView />}
        </div>
      </main>

      {/* Mobile Fixed 5-Tab Bottom Navigation Bar */}
      <nav
        aria-label="Bottom Navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#FFFCFF]/95 dark:bg-[#221C30]/95 backdrop-blur-md border-t border-[#514466]/10 dark:border-[#C8B6E8]/12 pb-safe"
      >
        <div className="grid grid-cols-5 h-16 items-center">
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                className={`flex flex-col items-center justify-center h-full transition ${
                  active
                    ? 'text-[#A58BCB] dark:text-[#C8B6E8]'
                    : 'text-[#75658E] dark:text-[#BEB2D4]'
                }`}
              >
                <Icon className={`h-5 w-5 ${active ? 'scale-105' : ''}`} />
                <span className="text-[10px] font-semibold mt-1 tracking-tight whitespace-nowrap">
                  {label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Income / Expense Modal */}
      <TransactionModal
        open={txModalOpen}
        defaultType={txDefaultType}
        editing={editingTx}
        onClose={() => {
          setTxModalOpen(false);
          setEditingTx(null);
        }}
      />

      {/* Goal / Challenge Celebration Modal */}
      {celebrationMessage && (
        <div
          className="fixed inset-0 z-[65] flex items-center justify-center bg-[#171320]/60 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-sm rounded-3xl bg-[#FFFCFF] dark:bg-[#221C30] p-6 text-center shadow-2xl border border-[#514466]/12 dark:border-[#C8B6E8]/15">
            <div className="mx-auto h-32 w-32 rounded-3xl overflow-hidden bg-[#F3EDFA] dark:bg-[#2C243D] mb-4">
              <img
                src={ILLUSTRATIONS.celebrationMedal}
                alt="Goal celebration"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
            </div>
            <h3 className="font-display text-2xl font-bold text-[#514466] dark:text-[#F5F0FC]">
              Yay! Milestone Reached!
            </h3>
            <p className="mt-2 text-sm text-[#75658E] dark:text-[#BEB2D4]">
              {celebrationMessage}
            </p>
            <button
              type="button"
              onClick={clearCelebration}
              className="mt-5 w-full rounded-xl bg-[#A58BCB] py-3 text-sm font-semibold text-white hover:bg-[#8E72B8] min-h-[46px]"
            >
              Keep Growing
            </button>
          </div>
        </div>
      )}

      <OfflineIndicator />
    </div>
  );
};

export default function App() {
  return (
    <FinanceProvider>
      <AppShell />
    </FinanceProvider>
  );
}
