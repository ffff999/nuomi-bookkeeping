import React, { useMemo, useState } from 'react';
import {
  Calendar,
  Camera,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  Plus,
  RotateCcw,
  Sparkles,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import type { AppSettings, Category, Transaction } from '../types';
import { computeDailySummary } from '../utils/budget';
import {
  formatDisplayDate,
  formatMonthTitle,
  getMonthCalendarCells,
  getMonthKey,
  getTodayStr,
  shiftDateStr,
  shiftMonthKey,
} from '../utils/date';
import { formatCents, formatCentsWithComma } from '../utils/money';
import { CARD_THEMES, CategoryGlyph, CreamBearMascot, type BearMood } from './CuteIcons';

interface DailyDashboardProps {
  selectedDate: string;
  onChangeDate: (date: string) => void;
  transactions: Transaction[];
  categories: Category[];
  settings: AppSettings;
  onOpenAdd: () => void;
  onEditTransaction: (tx: Transaction) => void;
  onOpenScreenshotImport: () => void;
}

function formatCalendarCellAmount(cents: number): string {
  const absYuan = Math.abs(cents) / 100;
  let numStr: string;
  if (absYuan >= 10000) {
    numStr = `${(absYuan / 10000).toFixed(1).replace(/\.0$/, '')}w`;
  } else if (absYuan >= 1000) {
    numStr = String(Math.round(absYuan));
  } else if (absYuan >= 100) {
    numStr = absYuan.toFixed(1).replace(/\.0$/, '');
  } else {
    numStr = absYuan.toFixed(2).replace(/\.00$/, '').replace(/(\.\d)0$/, '$1');
  }
  return cents < 0 ? `+${numStr}` : numStr;
}

export const DailyDashboard: React.FC<DailyDashboardProps> = ({
  selectedDate,
  onChangeDate,
  transactions,
  categories,
  settings,
  onOpenAdd,
  onEditTransaction,
  onOpenScreenshotImport,
}) => {
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [calendarMonth, setCalendarMonth] = useState(() => getMonthKey(selectedDate));

  const todayStr = getTodayStr();
  const isToday = selectedDate === todayStr;

  const summary = useMemo(
    () => computeDailySummary(transactions, categories, settings.budget, selectedDate),
    [transactions, categories, settings.budget, selectedDate],
  );

  const positiveCategoryStats = useMemo(
    () => summary.categoryStats.filter((s) => s.netCents > 0),
    [summary.categoryStats],
  );

  const catMap = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories]);
  const displayDate = formatDisplayDate(selectedDate);
  const cardTheme = CARD_THEMES[settings.card.theme] ?? CARD_THEMES['cream-peach'];

  // Compute day-has-spend map for mini calendar dots
  const monthSpendDays = useMemo(() => {
    const map = new Map<string, number>();
    for (const tx of transactions) {
      if (tx.date.startsWith(calendarMonth)) {
        const signed = tx.type === 'refund' ? -tx.amountCents : tx.amountCents;
        map.set(tx.date, (map.get(tx.date) ?? 0) + signed);
      }
    }
    return map;
  }, [transactions, calendarMonth]);

  // Bear mascot mood & playful micro-copy
  const { bearMood, bearTip } = useMemo((): { bearMood: BearMood; bearTip: string } => {
    if (summary.count === 0) {
      return { bearMood: 'sleepy', bearTip: '今日零花销，真棒呀~' };
    }
    if (summary.dailyBudgetCents > 0) {
      if (summary.dailyRemainingCents < 0) {
        return { bearMood: 'warning', bearTip: '今天稍微超了一点点哦' };
      }
      if (summary.dailyUsedPercent >= 80) {
        return { bearMood: 'warning', bearTip: '快到今日预算线啦~' };
      }
      if (summary.dailyUsedPercent >= 45) {
        return { bearMood: 'calm', bearTip: '节奏稳稳的，继续保持' };
      }
    }
    return { bearMood: 'happy', bearTip: '今日预算很充裕哟!' };
  }, [summary]);

  const handleToggleCalendar = () => {
    if (!calendarOpen) {
      setCalendarMonth(getMonthKey(selectedDate));
    }
    setCalendarOpen((prev) => !prev);
  };

  const dailyOver = summary.dailyRemainingCents < 0;
  const monthOver = summary.monthlyRemainingCents < 0;

  return (
    <div className="space-y-4 pb-28">
      {/* Top Brand + Cute Bank Card Badge */}
      <div className="flex items-center justify-between gap-2 pt-1">
        <div className="flex items-center gap-2 min-w-0">
          <div
            className="flex items-center gap-2 px-3 py-1.5 rounded-2xl border shadow-xs max-w-[235px]"
            style={{
              background: cardTheme.gradient,
              borderColor: cardTheme.border,
              color: cardTheme.textColor,
            }}
          >
            <span
              className="w-6 h-6 rounded-xl flex items-center justify-center shrink-0"
              style={{ background: cardTheme.chipBg }}
            >
              <CreditCard className="w-3.5 h-3.5" />
            </span>
            <div className="min-w-0 leading-tight">
              <div className="text-[12px] font-bold truncate">
                {settings.card.bankName}
                {settings.card.cardAlias ? ` · ${settings.card.cardAlias}` : ''}
              </div>
              <div
                className="text-[10px] font-semibold tracking-wider tabular-nums"
                style={{ color: cardTheme.subTextColor }}
              >
                •••• {settings.card.lastFour || '0000'}
              </div>
            </div>
          </div>
        </div>

        {/* Quick Screenshot AI Import Button (Crayon Sticker Pill) */}
        <button
          type="button"
          onClick={onOpenScreenshotImport}
          className="sketch-pill press-bouncy flex items-center gap-1.5 px-3 py-2 rounded-2xl text-[#584742] text-[12px] font-extrabold shrink-0 whitespace-nowrap"
        >
          <Camera className="w-3.5 h-3.5 text-[#D88B8A]" />
          <span>识图入账</span>
        </button>
      </div>

      {/* Date Navigation Pill */}
      <div className="sketch-pill flex items-center justify-between rounded-2xl px-2 py-1.5">
        <button
          type="button"
          onClick={() => onChangeDate(shiftDateStr(selectedDate, -1))}
          className="press-bouncy w-9 h-9 rounded-xl flex items-center justify-center text-[#8F7B6D] hover:bg-[#FAF2E7]"
          aria-label="前一天"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>

        <button
          type="button"
          onClick={handleToggleCalendar}
          className="press-bouncy flex items-center gap-1.5 px-3 py-1.5 rounded-xl hover:bg-[#FAF2E7]"
        >
          <Calendar className="w-4 h-4 text-[#E59B9A]" />
          <span className="text-[15px] font-extrabold text-[#544743]">{displayDate.title}</span>
          <span className="text-[12px] font-semibold text-[#9A8577]">{displayDate.weekday}</span>
          {displayDate.relativeTag && (
            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-[#FCE6E5] text-[#C27472]">
              {displayDate.relativeTag}
            </span>
          )}
        </button>

        <div className="flex items-center gap-0.5">
          {!isToday && (
            <button
              type="button"
              onClick={() => {
                onChangeDate(todayStr);
                setCalendarOpen(false);
              }}
              className="press-bouncy px-2 py-1 rounded-xl text-[11px] font-bold text-[#C27472] bg-[#FDF0EE] mr-0.5"
            >
              回今天
            </button>
          )}
          <button
            type="button"
            onClick={() => onChangeDate(shiftDateStr(selectedDate, 1))}
            disabled={isToday}
            className="press-bouncy w-9 h-9 rounded-xl flex items-center justify-center text-[#8F7B6D] hover:bg-[#FAF2E7] disabled:opacity-30"
            aria-label="后一天"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Expandable Mini Calendar Drawer */}
      {calendarOpen && (
        <div className="card-cream rounded-3xl p-4 animate-pop-in">
          <div className="flex items-center justify-between mb-3">
            <button
              type="button"
              onClick={() => setCalendarMonth((m) => shiftMonthKey(m, -1))}
              className="press-bouncy w-8 h-8 rounded-xl bg-[#FAF3E8] flex items-center justify-center text-[#7D6656]"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="text-[14px] font-extrabold text-[#544743]">
              {formatMonthTitle(calendarMonth)}
            </span>
            <button
              type="button"
              onClick={() => setCalendarMonth((m) => shiftMonthKey(m, 1))}
              disabled={calendarMonth >= getMonthKey(todayStr)}
              className="press-bouncy w-8 h-8 rounded-xl bg-[#FAF3E8] flex items-center justify-center text-[#7D6656] disabled:opacity-30"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-7 text-center text-[11px] font-semibold text-[#A59284] mb-1.5">
            {['一', '二', '三', '四', '五', '六', '日'].map((w) => (
              <div key={w} className="py-1">
                {w}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-1">
            {getMonthCalendarCells(calendarMonth).map((cell, idx) => {
              if (!cell) return <div key={`blank-${idx}`} />;
              const isSelected = cell === selectedDate;
              const isFuture = cell > todayStr;
              const spend = monthSpendDays.get(cell);
              const hasSpend = spend !== undefined && spend !== 0;
              const dayNum = Number(cell.slice(-2));
              return (
                <button
                  key={cell}
                  type="button"
                  disabled={isFuture}
                  onClick={() => {
                    onChangeDate(cell);
                    setCalendarOpen(false);
                  }}
                  className={`press-bouncy relative flex flex-col items-center justify-center h-12 rounded-xl transition-colors px-0.5 ${
                    isSelected
                      ? 'bg-[#E59B9A] text-white shadow-sm'
                      : cell === todayStr
                        ? 'bg-[#FFF0E8] text-[#C27472]'
                        : hasSpend
                          ? 'bg-[#FAF5EE] text-[#544743] hover:bg-[#F5ECE2]'
                          : 'text-[#544743] hover:bg-[#FAF2E7]'
                  } disabled:opacity-30`}
                >
                  <span className="text-[13px] font-bold leading-none">{dayNum}</span>
                  {hasSpend && (
                    <span
                      className={`mt-1 text-[9px] font-extrabold leading-none tabular-nums truncate max-w-full ${
                        isSelected
                          ? 'text-white/95'
                          : spend > 0
                            ? 'text-[#C27472]'
                            : 'text-[#6D8C60]'
                      }`}
                    >
                      {formatCalendarCellAmount(spend)}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Hero Daily Summary Card */}
      <div className="card-cream rounded-[28px] p-5 relative overflow-hidden">
        {/* Soft decorative cream blobs */}
        <div
          className="pointer-events-none absolute -top-10 -right-10 w-32 h-32 rounded-full opacity-45"
          style={{ background: 'radial-gradient(circle, #FFE5D4 0%, transparent 70%)' }}
        />

        <div className="flex items-start justify-between gap-2 relative">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 text-[12px] font-bold text-[#9A8577]">
              <span>{isToday ? '今日净支出' : '当日净支出'}</span>
              <span className="px-1.5 py-0.5 rounded-full bg-[#F7EFE4] text-[#7D6656] text-[10px]">
                {summary.count} 笔
              </span>
              {summary.refundCents > 0 && (
                <span className="px-1.5 py-0.5 rounded-full bg-[#ECF3E3] text-[#6D8C60] text-[10px]">
                  已冲减 ¥{formatCents(summary.refundCents, { trimZero: true })}
                </span>
              )}
            </div>

            <div className="mt-1.5 flex items-baseline gap-1 text-[#544743] tabular-nums">
              <span className="text-[20px] font-extrabold text-[#B08A72]">¥</span>
              <span className="text-[36px] leading-none font-black tracking-tight">
                {formatCentsWithComma(summary.netCents)}
              </span>
            </div>

            {/* Yesterday comparison badge */}
            <div className="mt-2.5 inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-full bg-[#FAF3E8] text-[#7C6556]">
              {summary.diffVsYesterdayCents === 0 ? (
                <span>与前一日支出持平</span>
              ) : summary.diffVsYesterdayCents < 0 ? (
                <>
                  <TrendingDown className="w-3.5 h-3.5 text-[#84A376]" />
                  <span>
                    比前一日少花{' '}
                    <strong className="text-[#749466] tabular-nums">
                      ¥{formatCents(Math.abs(summary.diffVsYesterdayCents), { trimZero: true })}
                    </strong>
                  </span>
                </>
              ) : (
                <>
                  <TrendingUp className="w-3.5 h-3.5 text-[#D48483]" />
                  <span>
                    比前一日多花{' '}
                    <strong className="text-[#C27472] tabular-nums">
                      ¥{formatCents(summary.diffVsYesterdayCents, { trimZero: true })}
                    </strong>
                  </span>
                </>
              )}
            </div>
          </div>

          {/* Cute Reactive Cream Bear Mascot */}
          <div className="flex flex-col items-center shrink-0 -mt-1">
            <CreamBearMascot mood={bearMood} size={74} className="animate-float" />
            <span className="text-[10px] font-bold text-[#9A7A64] bg-[#FFF4E8] border border-[#F3DFCA] px-2 py-0.5 rounded-full -mt-1 whitespace-nowrap">
              {bearTip}
            </span>
          </div>
        </div>

        {/* 3-Column Budget Strip: Daily Remaining + Period Remaining + Remaining Daily Avg */}
        <div className="grid grid-cols-3 gap-2 mt-4 pt-3.5 border-t border-dashed border-[#EFE2D0]">
          {/* 1. Daily Remaining Budget (Soft Matcha Paper Tile) */}
          <div className="rounded-2xl bg-[#F5F8EE] border-[1.5px] border-[#DCE5CC] p-2.5 flex flex-col justify-between">
            <div className="text-[11px] font-bold text-[#7A8769] truncate">
              {dailyOver ? '今日超支' : '今日剩余'}
            </div>
            <div
              className={`mt-1 text-[16px] leading-tight font-black tabular-nums ${
                dailyOver ? 'text-[#CF7474]' : 'text-[#544743]'
              }`}
            >
              {dailyOver ? '-' : ''}¥
              {formatCents(Math.abs(summary.dailyRemainingCents), { trimZero: true })}
            </div>
            <div className="mt-2 h-1.5 rounded-full bg-[#E3EAD6] overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{
                  width: `${Math.min(100, summary.dailyUsedPercent)}%`,
                  background: dailyOver
                    ? '#D98686'
                    : summary.dailyUsedPercent >= 80
                      ? '#E4C27D'
                      : '#9CB482',
                }}
              />
            </div>
            <div className="mt-1.5 text-[10px] font-semibold text-[#97A288] tabular-nums truncate">
              日额 ¥{formatCents(summary.dailyBudgetCents, { trimZero: true })}
            </div>
          </div>

          {/* 2. Monthly / Billing Cycle Remaining Budget (Soft Sky-Blue Paper Tile) */}
          <div className="rounded-2xl bg-[#F1F6FB] border-[1.5px] border-[#D3E1EE] p-2.5 flex flex-col justify-between">
            <div className="text-[11px] font-bold text-[#6E859C] truncate">
              {summary.period.isCustomCycle
                ? monthOver
                  ? '本期超支'
                  : '本期剩余'
                : monthOver
                  ? '本月超支'
                  : '本月剩余'}
            </div>
            <div
              className={`mt-1 text-[16px] leading-tight font-black tabular-nums ${
                monthOver ? 'text-[#CF7474]' : 'text-[#544743]'
              }`}
            >
              {monthOver ? '-' : ''}¥
              {formatCents(Math.abs(summary.monthlyRemainingCents), { trimZero: true })}
            </div>
            <div className="mt-2 h-1.5 rounded-full bg-[#DCE7F2] overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{
                  width: `${Math.min(100, summary.monthlyUsedPercent)}%`,
                  background: monthOver
                    ? '#D98686'
                    : summary.monthlyUsedPercent >= 80
                      ? '#E4C27D'
                      : '#9CB8D2',
                }}
              />
            </div>
            <div className="mt-1.5 text-[10px] font-semibold text-[#8C9FB2] tabular-nums truncate">
              {summary.period.shortRange
                ? summary.period.shortRange
                : `月额 ¥${formatCents(summary.monthlyBudgetCents, { trimZero: true })}`}
            </div>
          </div>

          {/* 3. Remaining Daily Average Budget (Soft Butter-Yellow Paper Tile) */}
          <div className="rounded-2xl bg-[#FDF7E7] border-[1.5px] border-[#ECE0BE] p-2.5 flex flex-col justify-between">
            <div className="text-[11px] font-bold text-[#94805A] truncate">剩余日均</div>
            <div
              className={`mt-1 text-[16px] leading-tight font-black tabular-nums ${
                monthOver ? 'text-[#CF7474]' : 'text-[#8C6D44]'
              }`}
            >
              ¥{formatCents(summary.periodRemainingDailyAvgCents, { trimZero: true })}
            </div>
            <div className="mt-2 h-1.5 rounded-full bg-[#F1E6C8] overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{
                  width: monthOver
                    ? '100%'
                    : `${Math.min(
                        100,
                        summary.dailyBudgetCents > 0
                          ? (summary.periodRemainingDailyAvgCents / summary.dailyBudgetCents) * 100
                          : 100,
                      )}%`,
                  background: monthOver ? '#D98686' : '#DFC27E',
                }}
              />
            </div>
            <div className="mt-1.5 text-[10px] font-semibold text-[#B09B75] tabular-nums truncate">
              {monthOver ? '本期已超预算' : `未来 ${summary.periodRemainingDays} 天可花`}
            </div>
          </div>
        </div>
      </div>

      {/* Category Distribution Card (only when there is positive spending today) */}
      {positiveCategoryStats.length > 0 && (
        <div className="card-cream rounded-[24px] p-4">
          <div className="flex items-center justify-between mb-2.5">
            <h2 className="text-[13px] font-extrabold text-[#544743] flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-[#DFA09F]" />
              <span className="crayon-highlight">当日大类占比</span>
            </h2>
            <span className="text-[11px] font-semibold text-[#A59284]">
              共 {positiveCategoryStats.length} 个大类
            </span>
          </div>

          {/* Pastel stacked progress bar */}
          <div className="h-3 rounded-full bg-[#F5EDE1] overflow-hidden flex gap-0.5 p-0.5">
            {positiveCategoryStats.map((stat) => (
              <div
                key={stat.category.id}
                style={{
                  width: `${Math.max(4, stat.percent)}%`,
                  backgroundColor: stat.category.color,
                }}
                className="h-full rounded-full transition-all duration-300"
                title={`${stat.category.name} ${Math.round(stat.percent)}%`}
              />
            ))}
          </div>

          {/* Category pill breakdown */}
          <div className="mt-3 flex flex-wrap gap-2">
            {positiveCategoryStats.map((stat) => (
              <div
                key={stat.category.id}
                className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold"
                style={{
                  backgroundColor: stat.category.bgColor,
                  color: stat.category.color,
                }}
              >
                <span>{stat.category.name}</span>
                <span className="tabular-nums opacity-90">
                  ¥{formatCents(stat.netCents, { trimZero: true })}
                </span>
                <span className="text-[10px] opacity-75 tabular-nums">
                  {Math.round(stat.percent)}%
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Daily Transaction List */}
      <div className="card-cream rounded-[24px] p-4">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-[13px] font-extrabold text-[#544743]">
            <span className="crayon-highlight-yellow">
              {isToday ? '今日支出明细' : `${displayDate.title} 支出明细`}
            </span>
          </h2>
          {summary.count > 0 && (
            <span className="text-[11px] font-semibold text-[#A59284]">点击条目可微调</span>
          )}
        </div>

        {summary.transactions.length === 0 ? (
          <div className="py-7 flex flex-col items-center text-center">
            <CreamBearMascot mood="sleepy" size={76} />
            <p className="mt-2 text-[14px] font-extrabold text-[#6B5445]">
              {isToday ? '今天还没有花钱记录哦' : '这一天没有记录支出'}
            </p>
            <p className="mt-1 text-[12px] text-[#A59284]">
              可以随手记一笔，或晚上截张账单图一键导入
            </p>
            <div className="mt-4 flex items-center gap-2.5">
              <button
                type="button"
                onClick={onOpenAdd}
                className="press-bouncy inline-flex items-center gap-1.5 px-4 py-2 rounded-2xl bg-[#E59B9A] text-white text-[13px] font-bold shadow-sm"
              >
                <Plus className="w-4 h-4" />
                <span>手动记一笔</span>
              </button>
              <button
                type="button"
                onClick={onOpenScreenshotImport}
                className="press-bouncy inline-flex items-center gap-1.5 px-4 py-2 rounded-2xl bg-[#FDF0EE] text-[#C27472] border border-[#EBCAC6] text-[13px] font-bold"
              >
                <Camera className="w-4 h-4" />
                <span>截图批量导入</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="divide-y divide-[#F5EDE1]">
            {summary.transactions.map((tx) => {
              const cat = catMap.get(tx.categoryId) ?? {
                id: 'other',
                name: '其他',
                icon: 'other' as const,
                color: '#8F8275',
                bgColor: '#EFEAE2',
                order: 99,
              };
              const isRefund = tx.type === 'refund';
              return (
                <button
                  key={tx.id}
                  type="button"
                  onClick={() => onEditTransaction(tx)}
                  className="press-bouncy w-full py-3 first:pt-1 last:pb-1 flex items-center justify-between gap-3 text-left"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className="w-11 h-11 rounded-full flex items-center justify-center shrink-0 border-[1.5px] border-[#DECBC0]"
                      style={{ backgroundColor: cat.bgColor }}
                    >
                      <CategoryGlyph icon={cat.icon} color={cat.color} size={21} />
                    </div>
                    <div className="min-w-0">
                      <div className="text-[14px] font-extrabold text-[#544743] truncate">
                        {tx.note || cat.name}
                      </div>
                      <div className="mt-0.5 flex items-center gap-1.5 text-[11px] font-semibold text-[#A59284] flex-wrap">
                        <span>{cat.name}</span>
                        <span>·</span>
                        <span className="tabular-nums">{tx.time}</span>
                        {isRefund && (
                          <span className="inline-flex items-center gap-0.5 text-[10px] font-bold px-1.5 py-0.2 rounded-full bg-[#ECF3E3] text-[#6D8C60]">
                            <RotateCcw className="w-2.5 h-2.5" />
                            退款
                          </span>
                        )}
                        {tx.source === 'screenshot' && (
                          <span className="text-[10px] font-bold px-1.5 py-0.2 rounded-full bg-[#F5ECFA] text-[#8E65BF]">
                            识图
                          </span>
                        )}
                        {tx.source === 'spread' && (
                          <span className="text-[10px] font-bold px-1.5 py-0.2 rounded-full bg-[#FFF0D9] text-[#B97B2E]">
                            均摊
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div
                    className={`text-[16px] font-black tabular-nums shrink-0 ${
                      isRefund ? 'text-[#749466]' : 'text-[#544743]'
                    }`}
                  >
                    {isRefund ? '+' : '-'}¥{formatCents(tx.amountCents)}
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
