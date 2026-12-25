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

interface LocalSnapshot {
  version: number;
  savedAt: number;
  settings: AppSettings;
  categories: Category[];
  transactions: Transaction[];
}

const DB_NAME = 'nuomi-bookkeeping-db';
const DB_VERSION = 1;
const LS_SNAPSHOT_KEY = 'nuomi_bookkeeping_snapshot_v1';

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

function mergeSettings(saved?: Partial<AppSettings>): AppSettings {
  if (!saved) return DEFAULT_SETTINGS;
  return {
    ...DEFAULT_SETTINGS,
    ...saved,
    card: { ...DEFAULT_SETTINGS.card, ...saved.card },
    budget: { ...DEFAULT_SETTINGS.budget, ...saved.budget },
    aiVision: { ...DEFAULT_SETTINGS.aiVision, ...saved.aiVision },
  };
}

function normalizeCategories(saved?: Category[]): Category[] {
  if (!saved || saved.length === 0) return DEFAULT_CATEGORIES;
  return [...saved].sort((a, b) => a.order - b.order);
}

/**
 * Synchronous localStorage mirror: commits immediately on main thread
 * so iOS background suspension / force-quit never loses recent writes.
 */
export function writeLocalSnapshotSync(data: {
  transactions: Transaction[];
  categories: Category[];
  settings: AppSettings;
}): boolean {
  try {
    const snap: LocalSnapshot = {
      version: 1,
      savedAt: Date.now(),
      settings: data.settings,
      categories: data.categories,
      transactions: data.transactions,
    };
    window.localStorage.setItem(LS_SNAPSHOT_KEY, JSON.stringify(snap));
    return true;
  } catch {
    return false;
  }
}

function readLocalSnapshotSync(): LocalSnapshot | null {
  try {
    const raw = window.localStorage.getItem(LS_SNAPSHOT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<LocalSnapshot>;
    if (!parsed || !Array.isArray(parsed.transactions)) return null;
    return {
      version: parsed.version ?? 1,
      savedAt: typeof parsed.savedAt === 'number' ? parsed.savedAt : 0,
      settings: mergeSettings(parsed.settings),
      categories: normalizeCategories(parsed.categories),
      transactions: parsed.transactions,
    };
  } catch {
    return null;
  }
}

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
      // Critical on iOS WebKit: reset cached handle when iOS suspends/terminates background DB
      terminated() {
        dbPromise = null;
      },
    }).catch((err) => {
      dbPromise = null;
      throw err;
    });
  }
  return dbPromise;
}

export async function requestPersistentStorage(): Promise<boolean> {
  try {
    if (navigator.storage && typeof navigator.storage.persist === 'function') {
      return await navigator.storage.persist();
    }
  } catch {
    // Ignore unsupported browsers
  }
  return false;
}

export function getEnvironmentDiagnostics(): {
  isStandalonePwa: boolean;
  isInAppWebView: boolean;
  localStorageWritable: boolean;
} {
  const ua = navigator.userAgent || '';
  const isStandalonePwa =
    Boolean((navigator as Navigator & { standalone?: boolean }).standalone) ||
    window.matchMedia?.('(display-mode: standalone)').matches === true;
  const isInAppWebView = /MicroMessenger|QQ\/|Weibo|DingTalk|Feishu|Lark/i.test(ua);

  let localStorageWritable = false;
  try {
    const testKey = '__nuomi_storage_probe__';
    window.localStorage.setItem(testKey, '1');
    window.localStorage.removeItem(testKey);
    localStorageWritable = true;
  } catch {
    localStorageWritable = false;
  }

  return { isStandalonePwa, isInAppWebView, localStorageWritable };
}

async function writeFullSnapshotToIdb(data: {
  transactions: Transaction[];
  categories: Category[];
  settings: AppSettings;
}): Promise<void> {
  try {
    const db = await getDb();
    const tx = db.transaction(['transactions', 'meta'], 'readwrite');
    await tx.objectStore('transactions').clear();
    for (const item of data.transactions) {
      await tx.objectStore('transactions').put(item);
    }
    await tx.objectStore('meta').put(data.categories, 'categories');
    await tx.objectStore('meta').put(data.settings, 'settings');
    await tx.done;
  } catch {
    // localStorage mirror already succeeded synchronously
    dbPromise = null;
  }
}

export async function loadAllData(): Promise<{
  transactions: Transaction[];
  categories: Category[];
  settings: AppSettings;
}> {
  void requestPersistentStorage();

  // 1. Always read synchronous localStorage snapshot first (immune to iOS IDB suspend bugs)
  const localSnap = readLocalSnapshotSync();

  // 2. Safely attempt to read IndexedDB (with timeout & error fallback)
  let idbData: {
    transactions: Transaction[];
    categories: Category[];
    settings: AppSettings;
    hasStoredMeta: boolean;
  } | null = null;

  try {
    const db = await getDb();
    const [transactions, savedCategories, savedSettings] = await Promise.all([
      db.getAll('transactions'),
      db.get('meta', 'categories') as Promise<Category[] | undefined>,
      db.get('meta', 'settings') as Promise<AppSettings | undefined>,
    ]);
    idbData = {
      transactions,
      categories: normalizeCategories(savedCategories),
      settings: mergeSettings(savedSettings),
      hasStoredMeta: Boolean(savedCategories || savedSettings || transactions.length > 0),
    };
  } catch {
    dbPromise = null;
    idbData = null;
  }

  // 3. Reconcile dual stores: never lose data if either store survived
  if (localSnap && (!idbData || !idbData.hasStoredMeta)) {
    // localStorage has data, IDB was empty or reset -> restore IDB silently
    void writeFullSnapshotToIdb(localSnap);
    return {
      transactions: localSnap.transactions,
      categories: localSnap.categories,
      settings: localSnap.settings,
    };
  }

  if (idbData && idbData.hasStoredMeta && !localSnap) {
    // Legacy user upgrading from IDB-only version -> mirror into localStorage right away!
    const result = {
      transactions: idbData.transactions,
      categories: idbData.categories,
      settings: idbData.settings,
    };
    writeLocalSnapshotSync(result);
    return result;
  }

  if (localSnap && idbData) {
    // Both exist: prefer whichever has more recent modification or non-empty transactions
    const localLatestTx = localSnap.transactions.reduce(
      (max, t) => Math.max(max, t.updatedAt || t.createdAt || 0),
      0,
    );
    const idbLatestTx = idbData.transactions.reduce(
      (max, t) => Math.max(max, t.updatedAt || t.createdAt || 0),
      0,
    );

    const pickLocal =
      (localSnap.transactions.length > 0 && idbData.transactions.length === 0) ||
      localSnap.savedAt >= idbLatestTx ||
      localLatestTx > idbLatestTx;

    if (pickLocal) {
      if (idbData.transactions.length !== localSnap.transactions.length) {
        void writeFullSnapshotToIdb(localSnap);
      }
      return {
        transactions: localSnap.transactions,
        categories: localSnap.categories,
        settings: localSnap.settings,
      };
    }

    const chosen = {
      transactions: idbData.transactions,
      categories: idbData.categories,
      settings: idbData.settings,
    };
    writeLocalSnapshotSync(chosen);
    return chosen;
  }

  // First-ever launch: initialize defaults in both stores
  const initial = {
    transactions: [],
    categories: DEFAULT_CATEGORIES,
    settings: DEFAULT_SETTINGS,
  };
  writeLocalSnapshotSync(initial);
  void writeFullSnapshotToIdb(initial);
  return initial;
}

export async function upsertTransaction(tx: Transaction): Promise<void> {
  try {
    const db = await getDb();
    await db.put('transactions', tx);
  } catch {
    dbPromise = null;
  }
}

export async function upsertTransactionsBatch(txs: Transaction[]): Promise<void> {
  try {
    const db = await getDb();
    const storeTx = db.transaction('transactions', 'readwrite');
    for (const item of txs) {
      storeTx.store.put(item);
    }
    await storeTx.done;
  } catch {
    dbPromise = null;
  }
}

export async function deleteTransactionById(id: string): Promise<void> {
  try {
    const db = await getDb();
    await db.delete('transactions', id);
  } catch {
    dbPromise = null;
  }
}

export async function deleteTransactionsByIds(ids: string[]): Promise<void> {
  if (ids.length === 0) return;
  try {
    const db = await getDb();
    const storeTx = db.transaction('transactions', 'readwrite');
    for (const id of ids) {
      storeTx.store.delete(id);
    }
    await storeTx.done;
  } catch {
    dbPromise = null;
  }
}

export async function persistSettings(settings: AppSettings): Promise<void> {
  try {
    const db = await getDb();
    await db.put('meta', settings, 'settings');
  } catch {
    dbPromise = null;
  }
}

export async function persistCategories(categories: Category[]): Promise<void> {
  try {
    const db = await getDb();
    await db.put('meta', categories, 'categories');
  } catch {
    dbPromise = null;
  }
}

export async function replaceAllData(payload: BackupPayload): Promise<void> {
  writeLocalSnapshotSync({
    transactions: payload.transactions,
    categories: payload.categories,
    settings: payload.settings,
  });
  await writeFullSnapshotToIdb({
    transactions: payload.transactions,
    categories: payload.categories,
    settings: payload.settings,
  });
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
    settings: mergeSettings(parsed.settings),
    categories: normalizeCategories(parsed.categories),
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
