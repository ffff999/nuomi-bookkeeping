export type TransactionType = 'expense' | 'refund';

export type CategoryIconKey =
  | 'food'
  | 'drink'
  | 'transport'
  | 'shopping'
  | 'daily'
  | 'home'
  | 'fun'
  | 'health'
  | 'beauty'
  | 'pet'
  | 'study'
  | 'gift'
  | 'travel'
  | 'other';

export interface Category {
  id: string;
  name: string;
  icon: CategoryIconKey;
  color: string;
  bgColor: string;
  order: number;
}

export interface Transaction {
  id: string;
  type: TransactionType;
  amountCents: number;
  categoryId: string;
  note: string;
  /** Local date string YYYY-MM-DD */
  date: string;
  /** Local time string HH:mm */
  time: string;
  createdAt: number;
  updatedAt: number;
  source?: 'manual' | 'screenshot' | 'spread';
  /** Shared batch id for historical period evenly-spread deductions */
  spreadGroupId?: string;
}

export type CardThemeKey =
  | 'cream-peach'
  | 'matcha-milk'
  | 'taro-latte'
  | 'butter-honey'
  | 'sky-soda';

export interface CardProfile {
  bankName: string;
  cardAlias: string;
  lastFour: string;
  theme: CardThemeKey;
}

export interface BudgetConfig {
  monthlyBudgetCents: number;
  /** null means auto = monthlyBudget / daysInBillingPeriod */
  customDailyBudgetCents: number | null;
  /** 1 = natural calendar month; 2~28 = custom monthly start day (e.g. 10 = 10th to next month 9th) */
  billingStartDay: number;
}

export type AiProviderPreset =
  | 'zhipu'
  | 'siliconflow'
  | 'dashscope'
  | 'gemini'
  | 'custom';

export interface AiVisionConfig {
  preset: AiProviderPreset;
  baseUrl: string;
  apiKey: string;
  model: string;
}

export interface AppSettings {
  appTitle: string;
  card: CardProfile;
  budget: BudgetConfig;
  aiVision: AiVisionConfig;
}

export interface ParsedBillDraft {
  tempId: string;
  selected: boolean;
  type: TransactionType;
  amountYuan: string;
  categoryId: string;
  note: string;
  date: string;
  time: string;
}

export interface BackupPayload {
  version: number;
  exportedAt: string;
  settings: AppSettings;
  categories: Category[];
  transactions: Transaction[];
}
