import type { BudgetConfig, Category, Transaction } from '../types';
import {
  diffDaysInclusive,
  getBillingPeriodByKey,
  getBillingPeriodForDate,
  shiftDateStr,
  type BillingPeriod,
} from './date';

export interface CategoryStat {
  category: Category;
  netCents: number;
  expenseCents: number;
  refundCents: number;
  count: number;
  percent: number;
}

export interface DailySummary {
  date: string;
  period: BillingPeriod;
  transactions: Transaction[];
  expenseCents: number;
  refundCents: number;
  netCents: number;
  count: number;
  yesterdayNetCents: number;
  diffVsYesterdayCents: number;
  dailyBudgetCents: number;
  dailyRemainingCents: number;
  dailyUsedPercent: number;
  monthlyBudgetCents: number;
  monthlyNetCents: number;
  monthlyRemainingCents: number;
  monthlyUsedPercent: number;
  /** Remaining days in current billing period (inclusive of viewed date) */
  periodRemainingDays: number;
  /** Remaining monthly budget divided by remaining days (clamped >= 0 when over) */
  periodRemainingDailyAvgCents: number;
  categoryStats: CategoryStat[];
}

export interface MonthlySummary {
  period: BillingPeriod;
  transactions: Transaction[];
  expenseCents: number;
  refundCents: number;
  netCents: number;
  count: number;
  activeDays: number;
  avgPerActiveDayCents: number;
  monthlyBudgetCents: number;
  monthlyRemainingCents: number;
  monthlyUsedPercent: number;
  dailyTotalsMap: Record<string, number>;
  categoryStats: CategoryStat[];
}

export function getEffectiveDailyBudgetCents(
  budget: BudgetConfig,
  periodTotalDays: number,
): number {
  if (budget.customDailyBudgetCents !== null && budget.customDailyBudgetCents > 0) {
    return budget.customDailyBudgetCents;
  }
  if (budget.monthlyBudgetCents <= 0 || periodTotalDays <= 0) return 0;
  return Math.round(budget.monthlyBudgetCents / periodTotalDays);
}

function aggregateByCategory(
  txs: Transaction[],
  categories: Category[],
): CategoryStat[] {
  const catMap = new Map(categories.map((c) => [c.id, c]));
  // Never misattribute orphaned/deleted categoryIds to the user's last custom category (e.g. a pet category)
  const existingOther = catMap.get('other');
  const fallbackCat: Category = existingOther ?? {
    id: '__uncategorized__',
    name: '未分类',
    icon: 'other',
    color: '#8E827B',
    bgColor: '#F1ECE8',
    order: 999,
  };

  const bucket = new Map<
    string,
    { category: Category; expenseCents: number; refundCents: number; count: number }
  >();

  for (const tx of txs) {
    const cat = catMap.get(tx.categoryId) ?? fallbackCat;
    const prev = bucket.get(cat.id) ?? {
      category: cat,
      expenseCents: 0,
      refundCents: 0,
      count: 0,
    };
    if (tx.type === 'refund') {
      prev.refundCents += tx.amountCents;
    } else {
      prev.expenseCents += tx.amountCents;
    }
    prev.count += 1;
    bucket.set(cat.id, prev);
  }

  const list = Array.from(bucket.values())
    .map((entry) => ({
      ...entry,
      netCents: entry.expenseCents - entry.refundCents,
    }))
    .filter((entry) => entry.expenseCents > 0 || entry.refundCents > 0)
    .sort((a, b) => b.netCents - a.netCents);

  const positiveTotal = list.reduce((sum, item) => sum + Math.max(0, item.netCents), 0);

  return list.map((item) => ({
    ...item,
    percent: positiveTotal > 0 ? Math.max(0, (item.netCents / positiveTotal) * 100) : 0,
  }));
}

export function computeDailySummary(
  transactions: Transaction[],
  categories: Category[],
  budget: BudgetConfig,
  dateStr: string,
): DailySummary {
  const period = getBillingPeriodForDate(dateStr, budget.billingStartDay);
  const yesterdayStr = shiftDateStr(dateStr, -1);

  const dayTxs: Transaction[] = [];
  let expenseCents = 0;
  let refundCents = 0;
  let yesterdayNetCents = 0;
  let monthlyNetCents = 0;

  for (const tx of transactions) {
    const signed = tx.type === 'refund' ? -tx.amountCents : tx.amountCents;
    if (tx.date === dateStr) {
      dayTxs.push(tx);
      if (tx.type === 'refund') refundCents += tx.amountCents;
      else expenseCents += tx.amountCents;
    }
    if (tx.date === yesterdayStr) {
      yesterdayNetCents += signed;
    }
    if (tx.date >= period.startDate && tx.date <= period.endDate) {
      monthlyNetCents += signed;
    }
  }

  dayTxs.sort((a, b) => {
    const timeCmp = b.time.localeCompare(a.time);
    return timeCmp !== 0 ? timeCmp : b.createdAt - a.createdAt;
  });

  const netCents = expenseCents - refundCents;
  const dailyBudgetCents = getEffectiveDailyBudgetCents(budget, period.totalDays);
  const dailyRemainingCents = dailyBudgetCents - netCents;
  const dailyUsedPercent =
    dailyBudgetCents > 0 ? Math.max(0, (netCents / dailyBudgetCents) * 100) : 0;

  const monthlyBudgetCents = budget.monthlyBudgetCents;
  const monthlyRemainingCents = monthlyBudgetCents - monthlyNetCents;
  const monthlyUsedPercent =
    monthlyBudgetCents > 0 ? Math.max(0, (monthlyNetCents / monthlyBudgetCents) * 100) : 0;

  const periodRemainingDays = Math.max(1, diffDaysInclusive(dateStr, period.endDate));
  const periodRemainingDailyAvgCents =
    monthlyRemainingCents > 0 ? Math.round(monthlyRemainingCents / periodRemainingDays) : 0;

  return {
    date: dateStr,
    period,
    transactions: dayTxs,
    expenseCents,
    refundCents,
    netCents,
    count: dayTxs.length,
    yesterdayNetCents,
    diffVsYesterdayCents: netCents - yesterdayNetCents,
    dailyBudgetCents,
    dailyRemainingCents,
    dailyUsedPercent,
    monthlyBudgetCents,
    monthlyNetCents,
    monthlyRemainingCents,
    monthlyUsedPercent,
    periodRemainingDays,
    periodRemainingDailyAvgCents,
    categoryStats: aggregateByCategory(dayTxs, categories),
  };
}

export function computeMonthlySummary(
  transactions: Transaction[],
  categories: Category[],
  budget: BudgetConfig,
  periodKey: string,
): MonthlySummary {
  const period = getBillingPeriodByKey(periodKey, budget.billingStartDay);
  const periodTxs = transactions.filter(
    (tx) => tx.date >= period.startDate && tx.date <= period.endDate,
  );
  let expenseCents = 0;
  let refundCents = 0;
  const dailyTotalsMap: Record<string, number> = {};

  for (const tx of periodTxs) {
    const signed = tx.type === 'refund' ? -tx.amountCents : tx.amountCents;
    if (tx.type === 'refund') refundCents += tx.amountCents;
    else expenseCents += tx.amountCents;
    dailyTotalsMap[tx.date] = (dailyTotalsMap[tx.date] ?? 0) + signed;
  }

  const netCents = expenseCents - refundCents;
  const activeDays = Object.values(dailyTotalsMap).filter((v) => v > 0).length;
  const avgPerActiveDayCents = activeDays > 0 ? Math.round(Math.max(0, netCents) / activeDays) : 0;
  const monthlyBudgetCents = budget.monthlyBudgetCents;
  const monthlyRemainingCents = monthlyBudgetCents - netCents;
  const monthlyUsedPercent =
    monthlyBudgetCents > 0 ? Math.max(0, (netCents / monthlyBudgetCents) * 100) : 0;

  return {
    period,
    transactions: periodTxs,
    expenseCents,
    refundCents,
    netCents,
    count: periodTxs.length,
    activeDays,
    avgPerActiveDayCents,
    monthlyBudgetCents,
    monthlyRemainingCents,
    monthlyUsedPercent,
    dailyTotalsMap,
    categoryStats: aggregateByCategory(periodTxs, categories),
  };
}

export function getFrequentNotesForCategory(
  transactions: Transaction[],
  categoryId: string,
  limit = 6,
): string[] {
  const freq = new Map<string, { count: number; lastAt: number }>();
  for (const tx of transactions) {
    if (tx.categoryId !== categoryId) continue;
    const note = tx.note.trim();
    if (!note) continue;
    const prev = freq.get(note);
    freq.set(note, {
      count: (prev?.count ?? 0) + 1,
      lastAt: Math.max(prev?.lastAt ?? 0, tx.createdAt),
    });
  }
  const userNotes = Array.from(freq.entries())
    .sort((a, b) => b[1].count - a[1].count || b[1].lastAt - a[1].lastAt)
    .slice(0, limit)
    .map(([note]) => note);

  if (userNotes.length >= 3) return userNotes;

  const presets: Record<string, string[]> = {
    food: ['早餐', '午餐', '晚餐', '外卖', '水果'],
    drink: ['咖啡', '奶茶', '便利店零食', '小蛋糕'],
    transport: ['地铁', '打车', '公交', '加油/停车'],
    shopping: ['网购', '服饰鞋包', '美妆小物'],
    daily: ['超市采购', '纸巾日化', '洗护用品'],
    home: ['水电煤', '话费宽带', '房租物业'],
    fun: ['电影', '聚餐玩乐', '会员订阅'],
    health: ['药店买药', '挂号体检'],
    other: ['临时杂费', '发红包'],
  };

  const merged = [...userNotes];
  for (const item of presets[categoryId] ?? presets.other) {
    if (!merged.includes(item) && merged.length < limit) {
      merged.push(item);
    }
  }
  return merged;
}
