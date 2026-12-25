import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type { AppSettings, BackupPayload, Category, Transaction } from '../types';

interface BookkeepingDB extends DBSchema {
  transactions: {
    key: string;
    value: Transaction;
    indexes: { 'by-date': string };
  };
  meta: {
    key: string;
    value: unknown;
  };
}

const DB_NAME = 'nuomi-bookkeeping-db';
const DB_VERSION = 1;

export const DEFAULT_CATEGORIES: Category[] = [
  { id: 'food', name: '餐饮', icon: 'food', color: '#C68478', bgColor: '#FBE8E4', order: 0 },
  { id: 'drink', name: '饮品零食', icon: 'drink', color: '#C48A95', bgColor: '#FBEAEF', order: 1 },
  { id: 'transport', name: '交通', icon: 'transport', color: '#7896B2', bgColor: '#E7F0F7', order: 2 },
  { id: 'shopping', name: '购物', icon: 'shopping', color: '#9D86AF', bgColor: '#F1EBF6', order: 3 },
  { id: 'daily', name: '日用', icon: 'daily', color: '#8A9E72', bgColor: '#ECF2E2', order: 4 },
  { id: 'home', name: '居家账单', icon: 'home', color: '#B7935B', bgColor: '#FAF1D9', order: 5 },
  { id: 'fun', name: '娱乐', icon: 'fun', color: '#B88D72', bgColor: '#F6EBE1', order: 6 },
  { id: 'health', name: '医疗', icon: 'health', color: '#759D9D', bgColor: '#E6F2F2', order: 7 },
  { id: 'other', name: '其他', icon: 'other', color: '#8E827B', bgColor: '#F1ECE8', order: 8 },
];

export const DEFAULT_SETTINGS: AppSettings = {
  appTitle: '糯米小账',
  card: {
    bankName: '招商银行',
    cardAlias: '日常储蓄卡',
    lastFour: '8826',
    theme: 'cream-peach',
  },
  budget: {
    monthlyBudgetCents: 300000, // ¥3,000.00
    customDailyBudgetCents: null,
    billingStartDay: 1,
  },
  aiVision: {
    preset: 'dashscope',
    baseUrl: 'https://dashscope.aliyuncs.com/compatible-mode/v1',
    apiKey: '',
    model: 'qwen3-vl-plus',
  },
};

let dbPromise: Promise<IDBPDatabase<BookkeepingDB>> | null = null;

function getDb(): Promise<IDBPDatabase<BookkeepingDB>> {
  if (!dbPromise) {
    dbPromise = openDB<BookkeepingDB>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('transactions')) {
          const txStore = db.createObjectStore('transactions', { keyPath: 'id' });
          txStore.createIndex('by-date', 'date');
        }
        if (!db.objectStoreNames.contains('meta')) {
          db.createObjectStore('meta');
        }
      },
    });
  }
  return dbPromise;
}

export async function loadAllData(): Promise<{
  transactions: Transaction[];
  categories: Category[];
  settings: AppSettings;
}> {
  const db = await getDb();
  const [transactions, savedCategories, savedSettings] = await Promise.all([
    db.getAll('transactions'),
    db.get('meta', 'categories') as Promise<Category[] | undefined>,
    db.get('meta', 'settings') as Promise<AppSettings | undefined>,
  ]);

  const categories =
    savedCategories && savedCategories.length > 0
      ? [...savedCategories].sort((a, b) => a.order - b.order)
      : DEFAULT_CATEGORIES;

  const settings: AppSettings = savedSettings
    ? {
        ...DEFAULT_SETTINGS,
        ...savedSettings,
        card: { ...DEFAULT_SETTINGS.card, ...savedSettings.card },
        budget: { ...DEFAULT_SETTINGS.budget, ...savedSettings.budget },
        aiVision: { ...DEFAULT_SETTINGS.aiVision, ...savedSettings.aiVision },
      }
    : DEFAULT_SETTINGS;

  // Persist defaults on first launch
  if (!savedCategories) {
    await db.put('meta', categories, 'categories');
  }
  if (!savedSettings) {
    await db.put('meta', settings, 'settings');
  }

  return { transactions, categories, settings };
}

export async function upsertTransaction(tx: Transaction): Promise<void> {
  const db = await getDb();
  await db.put('transactions', tx);
}

export async function upsertTransactionsBatch(txs: Transaction[]): Promise<void> {
  const db = await getDb();
  const storeTx = db.transaction('transactions', 'readwrite');
  for (const item of txs) {
    storeTx.store.put(item);
  }
  await storeTx.done;
}

export async function deleteTransactionById(id: string): Promise<void> {
  const db = await getDb();
  await db.delete('transactions', id);
}

export async function deleteTransactionsByIds(ids: string[]): Promise<void> {
  if (ids.length === 0) return;
  const db = await getDb();
  const storeTx = db.transaction('transactions', 'readwrite');
  for (const id of ids) {
    storeTx.store.delete(id);
  }
  await storeTx.done;
}

export async function persistSettings(settings: AppSettings): Promise<void> {
  const db = await getDb();
  await db.put('meta', settings, 'settings');
}

export async function persistCategories(categories: Category[]): Promise<void> {
  const db = await getDb();
  await db.put('meta', categories, 'categories');
}

export async function replaceAllData(payload: BackupPayload): Promise<void> {
  const db = await getDb();
  const tx = db.transaction(['transactions', 'meta'], 'readwrite');
  await tx.objectStore('transactions').clear();
  for (const item of payload.transactions) {
    await tx.objectStore('transactions').put(item);
  }
  await tx.objectStore('meta').put(payload.categories, 'categories');
  await tx.objectStore('meta').put(payload.settings, 'settings');
  await tx.done;
}

export function buildBackupJson(
  settings: AppSettings,
  categories: Category[],
  transactions: Transaction[],
): string {
  const payload: BackupPayload = {
    version: 1,
    exportedAt: new Date().toISOString(),
    settings,
    categories,
    transactions,
  };
  return JSON.stringify(payload, null, 2);
}

export function parseBackupJson(raw: string): BackupPayload {
  const parsed = JSON.parse(raw) as Partial<BackupPayload>;
  if (
    !parsed ||
    !Array.isArray(parsed.transactions) ||
    !Array.isArray(parsed.categories) ||
    !parsed.settings
  ) {
    throw new Error('备份文件格式不正确，请确认选择的是糯米小账导出的 JSON 文件。');
  }
  return {
    version: parsed.version ?? 1,
    exportedAt: parsed.exportedAt ?? new Date().toISOString(),
    settings: {
      ...DEFAULT_SETTINGS,
      ...parsed.settings,
      card: { ...DEFAULT_SETTINGS.card, ...parsed.settings.card },
      budget: { ...DEFAULT_SETTINGS.budget, ...parsed.settings.budget },
      aiVision: { ...DEFAULT_SETTINGS.aiVision, ...parsed.settings.aiVision },
    },
    categories: parsed.categories,
    transactions: parsed.transactions,
  };
}

export function buildTransactionsCsv(
  transactions: Transaction[],
  categories: Category[],
): string {
  const catMap = new Map(categories.map((c) => [c.id, c.name]));
  const header = ['日期', '时间', '类型', '大类', '金额(元)', '明细备注', '来源'];
  const sorted = [...transactions].sort((a, b) =>
    `${b.date} ${b.time}`.localeCompare(`${a.date} ${a.time}`),
  );
  const rows = sorted.map((t) => {
    const amount = (t.amountCents / 100).toFixed(2);
    const signedAmount = t.type === 'refund' ? `-${amount}` : amount;
    return [
      t.date,
      t.time,
      t.type === 'refund' ? '退款冲减' : '支出',
      catMap.get(t.categoryId) ?? '其他',
      signedAmount,
      t.note,
      t.source === 'screenshot'
        ? '截图识别'
        : t.source === 'spread'
          ? '区间均摊'
          : '手动记录',
    ]
      .map((cell) => `"${String(cell).replace(/"/g, '""')}"`)
      .join(',');
  });
  return '\uFEFF' + [header.join(','), ...rows].join('\r\n');
}

export function downloadTextFile(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function generateId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `tx_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}
