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

export function getMonthKey(dateStr: string): string {
  return dateStr.slice(0, 7);
}

export function shiftMonthKey(monthKey: string, deltaMonths: number): string {
  const [y, m] = monthKey.split('-').map(Number);
  const d = new Date(y, (m - 1) + deltaMonths, 1, 12, 0, 0);
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}`;
}

export function getDaysInMonthKey(monthKey: string): number {
  const [y, m] = monthKey.split('-').map(Number);
  return new Date(y, m, 0).getDate();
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
  // Convert to Monday-first (0 = Mon ... 6 = Sun)
  const leadingBlanks = (firstDayOfWeek + 6) % 7;
  const totalDays = getDaysInMonthKey(monthKey);
  const cells: Array<string | null> = [];
  for (let i = 0; i < leadingBlanks; i++) cells.push(null);
  for (let day = 1; day <= totalDays; day++) {
    cells.push(`${y}-${pad2(m)}-${pad2(day)}`);
  }
  return cells;
}
