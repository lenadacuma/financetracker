import { Achievement, Category } from './types';

export const PROFILE_THEME_COLORS = [
  { id: 'lavender', name: 'Soft Lavender', hex: '#A58BCB', soft: '#EDE4FA' },
  { id: 'blush', name: 'Pastel Pink', hex: '#DF8EB5', soft: '#FBE6F0' },
  { id: 'lilac', name: 'Dream Lilac', hex: '#8E7CC3', soft: '#E8E3F8' },
  { id: 'mint', name: 'Matcha Mint', hex: '#6BB89A', soft: '#E3F5EE' },
  { id: 'peach', name: 'Honey Peach', hex: '#E59F7E', soft: '#FCECE4' },
  { id: 'sky', name: 'Cloud Blue', hex: '#7EAEDB', soft: '#E5F0FA' },
] as const;

export const PAYMENT_METHODS = [
  'Cash',
  'GCash',
  'Maya',
  'Bank Transfer',
  'Debit Card',
  'Credit Card',
  'Other',
] as const;

export const CATEGORY_ICONS = [
  'Utensils',
  'Bus',
  'ShoppingBag',
  'Receipt',
  'GraduationCap',
  'Film',
  'HeartPulse',
  'ShoppingCart',
  'Sparkles',
  'Plane',
  'Repeat',
  'Wallet',
  'Briefcase',
  'Gift',
  'Coins',
  'Coffee',
  'Home',
  'Smartphone',
  'BookOpen',
  'Music',
  'PiggyBank',
  'Star',
  'Tag',
] as const;

export const CATEGORY_COLORS = [
  '#A58BCB',
  '#E096BA',
  '#8C9CE0',
  '#79BFA4',
  '#E5B472',
  '#E28A9B',
  '#9A86D4',
  '#78B2D4',
  '#C99AD6',
  '#E29E88',
] as const;

export function createDefaultCategories(profileId: string): Category[] {
  const incomeDefs: Array<[string, string, string]> = [
    ['Salary / Allowance', 'Wallet', '#79BFA4'],
    ['Side Hustle', 'Briefcase', '#A58BCB'],
    ['Gifts', 'Gift', '#E096BA'],
    ['Other Income', 'Coins', '#78B2D4'],
  ];

  const expenseDefs: Array<[string, string, string]> = [
    ['Food', 'Utensils', '#E096BA'],
    ['Transportation', 'Bus', '#8C9CE0'],
    ['Shopping', 'ShoppingBag', '#C99AD6'],
    ['Bills', 'Receipt', '#E28A9B'],
    ['School', 'GraduationCap', '#78B2D4'],
    ['Entertainment', 'Film', '#A58BCB'],
    ['Health', 'HeartPulse', '#79BFA4'],
    ['Groceries', 'ShoppingCart', '#E5B472'],
    ['Subscriptions', 'Repeat', '#9A86D4'],
    ['Personal Care', 'Sparkles', '#E29E88'],
    ['Travel', 'Plane', '#6BB89A'],
    ['Others', 'Tag', '#B8A1D9'],
  ];

  return [
    ...incomeDefs.map(([name, icon, color], idx) => ({
      id: `${profileId}_cat_inc_${idx}`,
      profileId,
      name,
      type: 'income' as const,
      icon,
      color,
      isDefault: true,
    })),
    ...expenseDefs.map(([name, icon, color], idx) => ({
      id: `${profileId}_cat_exp_${idx}`,
      profileId,
      name,
      type: 'expense' as const,
      icon,
      color,
      isDefault: true,
    })),
  ];
}

export function createDefaultAchievements(profileId: string): Achievement[] {
  const defs = [
    {
      code: 'first_transaction',
      title: 'First Diary Entry',
      description: 'Record your very first income or expense in bimoriee.',
      icon: 'Feather',
      target: 1,
    },
    {
      code: 'first_savings_goal',
      title: 'Dream Starter',
      description: 'Create your first personal savings goal.',
      icon: 'Target',
      target: 1,
    },
    {
      code: 'first_1000_saved',
      title: 'First ₱1,000 Saved',
      description: 'Accumulate at least ₱1,000.00 across your savings goals and jars.',
      icon: 'PiggyBank',
      target: 1000,
    },
    {
      code: 'savings_goal_completed',
      title: 'Goal Celebrator',
      description: 'Reach 100% of any savings goal target.',
      icon: 'Trophy',
      target: 1,
    },
    {
      code: 'first_week_within_budget',
      title: 'Mindful Week',
      description: 'Set a weekly budget and stay within your spending limit.',
      icon: 'ShieldCheck',
      target: 1,
    },
    {
      code: 'monthly_budget_master',
      title: 'Monthly Budget Master',
      description: 'Maintain a monthly budget with recorded expenses staying within limit.',
      icon: 'Crown',
      target: 1,
    },
    {
      code: 'no_spend_7_days',
      title: '7-Day No-Spend Star',
      description: 'Log 7 successful no-spend days in a challenge.',
      icon: 'Sparkles',
      target: 7,
    },
    {
      code: 'diary_keeper_10',
      title: 'Steady Money Keeper',
      description: 'Log 10 income or expense entries to build your tracking habit.',
      icon: 'BookHeart',
      target: 10,
    },
  ];

  return defs.map((d) => ({
    id: `${profileId}_ach_${d.code}`,
    profileId,
    code: d.code,
    title: d.title,
    description: d.description,
    icon: d.icon,
    unlocked: false,
    progress: 0,
    target: d.target,
  }));
}
