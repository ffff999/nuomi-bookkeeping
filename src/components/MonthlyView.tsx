import React, { useMemo } from 'react';
import { ChevronLeft, ChevronRight, Layers, Sparkles } from 'lucide-react';
import type { AppSettings, Category, Transaction } from '../types';
import { computeMonthlySummary, getEffectiveDailyBudgetCents } from '../utils/budget';
import { getBillingPeriodForDate, getTodayStr, shiftMonthKey } from '../utils/date';
import { formatCents, formatCentsWithComma } from '../utils/money';
import { CategoryGlyph, CreamBearMascot } from './CuteIcons';

interface MonthlyViewProps {
  periodKey: string;
  onChangePeriodKey: (periodKey: string) => void;
  transactions: Transaction[];
  categories: Category[];
  settings: AppSettings;
  onJumpToDate: (dateStr: string) => void;
  onOpenPeriodSpread: () => void;
}

export const MonthlyView: React.FC<MonthlyViewProps> = ({
  periodKey,
  onChangePeriodKey,
  transactions,
  categories,
  settings,
  onJumpToDate,
  onOpenPeriodSpread,
}) => {
  const currentPeriodKey = useMemo(
    () => getBillingPeriodForDate(getTodayStr(), settings.budget.billingStartDay).key,
    [settings.budget.billingStartDay],
  );

  const summary = useMemo(
    () => computeMonthlySummary(transactions, categories, settings.budget, periodKey),
    [transactions, categories, settings.budget, periodKey],
  );

  const dailyBudgetCents = useMemo(
    () => getEffectiveDailyBudgetCents(settings.budget, summary.period.totalDays),
    [settings.budget, summary.period.totalDays],
  );

  const dailyBars = useMemo(() => {
    const items: Array<{ index: number; dayNum: number; dateStr: string; cents: number }> = [];
    let maxCents = Math.max(dailyBudgetCents, 1000);
    summary.period.dates.forEach((dateStr, index) => {
      const cents = Math.max(0, summary.dailyTotalsMap[dateStr] ?? 0);
      if (cents > maxCents) maxCents = cents;
      items.push({ index, dayNum: Number(dateStr.slice(-2)), dateStr, cents });
    });
    return { items, maxCents };
  }, [summary.period.dates, summary.dailyTotalsMap, dailyBudgetCents]);

  const monthOver = summary.monthlyRemainingCents < 0;
  const mood =
    summary.count === 0
      ? 'sleepy'
      : monthOver || summary.monthlyUsedPercent >= 85
        ? 'warning'
        : summary.monthlyUsedPercent >= 50
          ? 'calm'
          : 'happy';

  const totalBars = dailyBars.items.length;

  return (
    <div className="space-y-4 pb-28">
      {/* Period Switcher */}
      <div className="flex items-center justify-between bg-white/85 border border-[#EFE3D2] rounded-2xl px-2 py-1.5 shadow-xs mt-1">
        <button
          type="button"
          onClick={() => onChangePeriodKey(shiftMonthKey(periodKey, -1))}
          className="press-bouncy w-9 h-9 rounded-xl flex items-center justify-center text-[#8F7B6D] hover:bg-[#FAF2E7]"
          aria-label="上一账期"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>

        <div className="text-center px-2">
          <div className="text-[15px] font-black text-[#544743]">
            {summary.period.title} {summary.period.isCustomCycle ? '账期' : '账单总计'}
          </div>
          {summary.period.isCustomCycle && (
            <div className="text-[10px] font-bold text-[#A59284]">
              每月 {settings.budget.billingStartDay} 号起算 · 共 {summary.period.totalDays} 天
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={() => onChangePeriodKey(shiftMonthKey(periodKey, 1))}
          disabled={periodKey >= currentPeriodKey}
          className="press-bouncy w-9 h-9 rounded-xl flex items-center justify-center text-[#8F7B6D] hover:bg-[#FAF2E7] disabled:opacity-30"
          aria-label="下一账期"
        >
          <ChevronRight className="w-5 h-5" />
        </button>
      </div>

      {/* Hero Monthly Summary Card */}
      <div className="card-cream rounded-[28px] p-5">
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="text-[12px] font-bold text-[#9A8577]">
              {summary.period.isCustomCycle ? '本期净支出' : '本月净支出'} · 共 {summary.count} 笔
            </div>
            <div className="mt-1.5 flex items-baseline gap-1 text-[#544743] tabular-nums">
              <span className="text-[18px] font-extrabold text-[#B08A72]">¥</span>
              <span className="text-[34px] leading-none font-black tracking-tight">
                {formatCentsWithComma(summary.netCents)}
              </span>
            </div>
            {summary.refundCents > 0 && (
              <div className="mt-2 inline-block text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#ECF3E3] text-[#6D8C60]">
                累计退款冲减 ¥{formatCents(summary.refundCents, { trimZero: true })}
              </div>
            )}
          </div>
          <CreamBearMascot mood={mood} size={68} />
        </div>

        {/* Monthly Budget Bar */}
        <div className="mt-4 rounded-2xl bg-[#FBF6EE] border border-[#F1E5D5] p-3.5">
          <div className="flex items-center justify-between text-[12px] font-bold">
            <span className="text-[#8F7B6D]">
              {summary.period.isCustomCycle
                ? monthOver
                  ? '本期已超预算'
                  : '本期剩余预算'
                : monthOver
                  ? '本月已超预算'
                  : '本月剩余预算'}
            </span>
            <span
              className={`text-[15px] font-black tabular-nums ${
                monthOver ? 'text-[#CF7474]' : 'text-[#544743]'
              }`}
            >
              {monthOver ? '-' : ''}¥
              {formatCents(Math.abs(summary.monthlyRemainingCents), { trimZero: true })}
              <span className="text-[11px] font-semibold text-[#A59284] ml-1">
                / ¥{formatCents(summary.monthlyBudgetCents, { trimZero: true })}
              </span>
            </span>
          </div>
          <div className="mt-2 h-2.5 rounded-full bg-[#EFE3D2] overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{
                width: `${Math.min(100, summary.monthlyUsedPercent)}%`,
                background: monthOver
                  ? '#CF7474'
                  : summary.monthlyUsedPercent >= 80
                    ? '#E2C37C'
                    : '#E8A5A4',
              }}
            />
          </div>
        </div>

        {/* Mini Metrics Row */}
        <div className="grid grid-cols-2 gap-2.5 mt-3">
          <div className="rounded-2xl bg-[#FAF3E8] px-3.5 py-2.5">
            <div className="text-[11px] font-bold text-[#9A8577]">记账天数</div>
            <div className="mt-0.5 text-[18px] font-black text-[#544743] tabular-nums">
              {summary.activeDays} <span className="text-[12px] font-bold text-[#9A8577]">天</span>
            </div>
          </div>
          <div className="rounded-2xl bg-[#FAF3E8] px-3.5 py-2.5">
            <div className="text-[11px] font-bold text-[#9A8577]">消费日均</div>
            <div className="mt-0.5 text-[18px] font-black text-[#544743] tabular-nums">
              ¥{formatCents(summary.avgPerActiveDayCents, { trimZero: true })}
            </div>
          </div>
        </div>

        {/* Historical Period Spread Deduction Entry (placed cleanly inside Monthly View) */}
        <button
          type="button"
          onClick={onOpenPeriodSpread}
          className="press-bouncy mt-3 w-full py-2.5 px-3.5 rounded-2xl bg-[#FAF3E8]/90 hover:bg-[#F6EBDC] border border-dashed border-[#E6D2BC] flex items-center justify-between text-[12px] font-bold text-[#8A6954]"
        >
          <span className="flex items-center gap-1.5">
            <Layers className="w-3.5 h-3.5 text-[#E59B9A]" />
            <span>补扣历史区间花费（均摊到前几天）</span>
          </span>
          <span className="text-[#C27472] font-extrabold">去扣减 →</span>
        </button>
      </div>

      {/* Daily Spend Bar Chart */}
      <div className="card-cream rounded-[24px] p-4">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-[13px] font-extrabold text-[#544743] flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-[#DFA09F]" />
            <span className="crayon-highlight">每日支出走势</span>
          </h3>
          <span className="text-[11px] font-semibold text-[#A59284]">点柱子直达当天明细</span>
        </div>

        <div className="relative pt-4">
          {/* Bars Area */}
          <div className="relative h-24 flex items-end gap-[3px]">
            {dailyBudgetCents > 0 && (
              <div
                className="pointer-events-none absolute left-0 right-0 border-t border-dashed border-[#E6B89C]"
                style={{
                  bottom: `${Math.round((dailyBudgetCents / dailyBars.maxCents) * 88)}px`,
                }}
              >
                <span className="absolute -top-4 right-0 text-[9px] font-bold text-[#C58A67] bg-[#FFFBF6] px-1 rounded">
                  日预算 ¥{formatCents(dailyBudgetCents, { trimZero: true })}
                </span>
              </div>
            )}

            {dailyBars.items.map((bar) => {
              const heightPx =
                bar.cents > 0 ? Math.max(6, Math.round((bar.cents / dailyBars.maxCents) * 88)) : 3;
              const overDaily = dailyBudgetCents > 0 && bar.cents > dailyBudgetCents;
              return (
                <button
                  key={bar.dateStr}
                  type="button"
                  onClick={() => onJumpToDate(bar.dateStr)}
                  className="flex-1 flex flex-col items-center justify-end h-full group"
                  title={`${bar.dateStr}: ¥${formatCents(bar.cents)}`}
                >
                  <div
                    className="w-full rounded-t-full transition-all group-hover:opacity-80"
                    style={{
                      height: `${heightPx}px`,
                      backgroundColor:
                        bar.cents === 0
                          ? '#EFE5D8'
                          : overDaily
                            ? '#CF7474'
                            : '#E8A5A4',
                    }}
                  />
                </button>
              );
            })}
          </div>

          {/* Clean Separate X-Axis Day Labels Row (never collides with bars) */}
          <div className="mt-1.5 flex items-center gap-[3px]">
            {dailyBars.items.map((bar) => {
              const showLabel =
                bar.index === 0 ||
                bar.index === totalBars - 1 ||
                (bar.index % 5 === 0 && totalBars - 1 - bar.index >= 3);
              return (
                <div
                  key={`lbl-${bar.dateStr}`}
                  className="flex-1 text-center text-[9px] font-bold text-[#A59284] tabular-nums leading-none"
                >
                  {showLabel ? bar.dayNum : ''}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Monthly Category Ranking */}
      <div className="card-cream rounded-[24px] p-4">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-[13px] font-extrabold text-[#544743]">
            {summary.period.isCustomCycle ? '本期大类支出排行' : '本月大类支出排行'}
          </h3>
          <span className="text-[11px] font-semibold text-[#A59284]">按净支出排序</span>
        </div>

        {summary.categoryStats.length === 0 ? (
          <div className="py-8 text-center text-[13px] font-semibold text-[#A59284]">
            当前账期还没有消费记录哦
          </div>
        ) : (
          <div className="space-y-3.5">
            {summary.categoryStats.map((stat) => (
              <div key={stat.category.id} className="flex items-center gap-3">
                <div
                  className="w-10 h-10 rounded-2xl flex items-center justify-center shrink-0"
                  style={{ backgroundColor: stat.category.bgColor }}
                >
                  <CategoryGlyph
                    icon={stat.category.icon}
                    color={stat.category.color}
                    size={20}
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between text-[13px]">
                    <div className="font-extrabold text-[#544743] flex items-center gap-1.5">
                      <span>{stat.category.name}</span>
                      <span className="text-[11px] font-semibold text-[#A59284]">
                        {stat.count} 笔 · {Math.round(stat.percent)}%
                      </span>
                    </div>
                    <span className="font-black text-[#544743] tabular-nums">
                      ¥{formatCents(stat.netCents)}
                    </span>
                  </div>
                  <div className="mt-1.5 h-2 rounded-full bg-[#F5EDE1] overflow-hidden">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${Math.max(4, stat.percent)}%`,
                        backgroundColor: stat.category.color,
                      }}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
