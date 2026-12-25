const WEEKDAYS = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

export function formatLocalDate(date: Date): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

export function getTodayStr(): string {
  return formatLocalDate(new Date());
}

export function getCurrentTimeStr(): string {
  const now = new Date();
  return `${pad2(now.getHours())}:${pad2(now.getMinutes())}`;
}

export function parseLocalDate(dateStr: string): Date {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y || 2026, (m || 1) - 1, d || 1, 12, 0, 0);
}

export function shiftDateStr(dateStr: string, deltaDays: number): string {
  const d = parseLocalDate(dateStr);
  d.setDate(d.getDate() + deltaDays);
  return formatLocalDate(d);
}

export function diffDaysInclusive(startDate: string, endDate: string): number {
  if (endDate < startDate) return 0;
  const s = parseLocalDate(startDate);
  const e = parseLocalDate(endDate);
  const msPerDay = 24 * 60 * 60 * 1000;
  return Math.round((e.getTime() - s.getTime()) / msPerDay) + 1;
}

export function listDateRange(startDate: string, endDate: string, maxDays = 62): string[] {
  if (endDate < startDate) return [];
  const list: string[] = [];
  let cursor = startDate;
  while (cursor <= endDate && list.length < maxDays) {
    list.push(cursor);
    cursor = shiftDateStr(cursor, 1);
  }
  return list;
}

export function getMonthKey(dateStr: string): string {
  return dateStr.slice(0, 7);
}

export function shiftMonthKey(monthKey: string, deltaMonths: number): string {
  const [y, m] = monthKey.split('-').map(Number);
  const d = new Date(y, m - 1 + deltaMonths, 1, 12, 0, 0);
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}`;
}

export function getDaysInMonthKey(monthKey: string): number {
  const [y, m] = monthKey.split('-').map(Number);
  return new Date(y, m, 0).getDate();
}

export function normalizeBillingStartDay(day?: number): number {
  if (!Number.isFinite(day)) return 1;
  return Math.max(1, Math.min(28, Math.round(day as number)));
}

export interface BillingPeriod {
  /** Start month YYYY-MM key */
  key: string;
  startDate: string;
  endDate: string;
  totalDays: number;
  dates: string[];
  title: string;
  shortRange: string | null;
  isCustomCycle: boolean;
}

function buildBillingPeriodFromStartMonth(startMonthKey: string, startDay: number): BillingPeriod {
  const normalizedDay = normalizeBillingStartDay(startDay);
  const [y, m] = startMonthKey.split('-').map(Number);

  if (normalizedDay === 1) {
    const totalDays = getDaysInMonthKey(startMonthKey);
    const startDate = `${y}-${pad2(m)}-01`;
    const endDate = `${y}-${pad2(m)}-${pad2(totalDays)}`;
    const dates: string[] = [];
    for (let d = 1; d <= totalDays; d++) {
      dates.push(`${y}-${pad2(m)}-${pad2(d)}`);
    }
    return {
      key: startMonthKey,
      startDate,
      endDate,
      totalDays,
      dates,
      title: `${y}年${m}月`,
      shortRange: null,
      isCustomCycle: false,
    };
  }

  const startDate = `${y}-${pad2(m)}-${pad2(normalizedDay)}`;
  const nextMonthKey = shiftMonthKey(startMonthKey, 1);
  const [ny, nm] = nextMonthKey.split('-').map(Number);
  const nextStartDate = `${ny}-${pad2(nm)}-${pad2(normalizedDay)}`;
  const endDate = shiftDateStr(nextStartDate, -1);

  const dates: string[] = [];
  let cursor = startDate;
  while (cursor <= endDate && dates.length < 35) {
    dates.push(cursor);
    cursor = shiftDateStr(cursor, 1);
  }

  const [, eM, eD] = endDate.split('-').map(Number);
  return {
    key: startMonthKey,
    startDate,
    endDate,
    totalDays: dates.length,
    dates,
    title: `${m}月${normalizedDay}日 - ${eM}月${eD}日`,
    shortRange: `${m}.${normalizedDay}-${eM}.${eD}`,
    isCustomCycle: true,
  };
}

export function getBillingPeriodForDate(dateStr: string, billingStartDay = 1): BillingPeriod {
  const startDay = normalizeBillingStartDay(billingStartDay);
  const [y, m, d] = dateStr.split('-').map(Number);
  const baseMonthKey = `${y}-${pad2(m)}`;
  const startMonthKey =
    startDay === 1 || d >= startDay ? baseMonthKey : shiftMonthKey(baseMonthKey, -1);
  return buildBillingPeriodFromStartMonth(startMonthKey, startDay);
}

export function getBillingPeriodByKey(periodKey: string, billingStartDay = 1): BillingPeriod {
  return buildBillingPeriodFromStartMonth(periodKey, billingStartDay);
}

export function formatDisplayDate(dateStr: string): {
  title: string;
  weekday: string;
  relativeTag: string | null;
} {
  const today = getTodayStr();
  const yesterday = shiftDateStr(today, -1);
  const d = parseLocalDate(dateStr);
  const title = `${d.getMonth() + 1}月${d.getDate()}日`;
  const weekday = WEEKDAYS[d.getDay()];
  let relativeTag: string | null = null;
  if (dateStr === today) relativeTag = '今天';
  else if (dateStr === yesterday) relativeTag = '昨天';
  return { title, weekday, relativeTag };
}

export function formatMonthTitle(monthKey: string): string {
  const [y, m] = monthKey.split('-').map(Number);
  return `${y}年${m}月`;
}

export function getMonthCalendarCells(monthKey: string): Array<string | null> {
  const [y, m] = monthKey.split('-').map(Number);
  const firstDayOfWeek = new Date(y, m - 1, 1).getDay(); // 0 = Sunday
  const leadingBlanks = (firstDayOfWeek + 6) % 7;
  const totalDays = getDaysInMonthKey(monthKey);
  const cells: Array<string | null> = [];
  for (let i = 0; i < leadingBlanks; i++) cells.push(null);
  for (let day = 1; day <= totalDays; day++) {
    cells.push(`${y}-${pad2(m)}-${pad2(day)}`);
  }
  return cells;
}
