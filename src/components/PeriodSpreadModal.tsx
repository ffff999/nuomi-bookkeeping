import React, { useEffect, useMemo, useState } from 'react';
import { CalendarRange, Check, Layers, Trash2, X } from 'lucide-react';
import type { Category, Transaction } from '../types';
import {
  getBillingPeriodForDate,
  getTodayStr,
  listDateRange,
  shiftDateStr,
} from '../utils/date';
import { formatCents, yuanToCents } from '../utils/money';
import { generateId } from '../utils/storage';
import { CategoryGlyph } from './CuteIcons';

interface PeriodSpreadModalProps {
  open: boolean;
  selectedDate: string;
  billingStartDay: number;
  categories: Category[];
  transactions: Transaction[];
  onClose: () => void;
  onApplySpread: (txs: Transaction[]) => Promise<void>;
  onUndoSpreadGroup: (ids: string[]) => Promise<void>;
}

export const PeriodSpreadModal: React.FC<PeriodSpreadModalProps> = ({
  open,
  selectedDate,
  billingStartDay,
  categories,
  transactions,
  onClose,
  onApplySpread,
  onUndoSpreadGroup,
}) => {
  const period = useMemo(
    () => getBillingPeriodForDate(selectedDate, billingStartDay),
    [selectedDate, billingStartDay],
  );

  const defaultRange = useMemo(() => {
    const start = period.startDate;
    const yesterday = shiftDateStr(selectedDate, -1);
    const end = yesterday >= start ? yesterday : selectedDate;
    return { start, end };
  }, [period.startDate, selectedDate]);

  const [startDate, setStartDate] = useState(defaultRange.start);
  const [endDate, setEndDate] = useState(defaultRange.end);
  const [totalYuan, setTotalYuan] = useState('');
  const [categoryId, setCategoryId] = useState(
    categories.find((c) => c.id === 'other')?.id ?? categories[categories.length - 1]?.id ?? 'other',
  );
  const [note, setNote] = useState('历史区间均摊补扣');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setStartDate(defaultRange.start);
    setEndDate(defaultRange.end);
    setTotalYuan('');
    setNote('历史区间均摊补扣');
    setErrorMsg(null);
    setCategoryId(
      categories.find((c) => c.id === 'other')?.id ??
        categories[categories.length - 1]?.id ??
        'other',
    );
  }, [open, defaultRange.start, defaultRange.end, categories]);

  const dates = useMemo(() => listDateRange(startDate, endDate), [startDate, endDate]);
  const totalCents = useMemo(() => yuanToCents(totalYuan), [totalYuan]);
  const avgDailyCents = dates.length > 0 && totalCents > 0 ? Math.round(totalCents / dates.length) : 0;

  // Existing spread batches within current billing period (for easy 1-click undo)
  const existingBatches = useMemo(() => {
    const map = new Map<
      string,
      {
        groupId: string;
        ids: string[];
        startDate: string;
        endDate: string;
        totalCents: number;
        note: string;
      }
    >();

    for (const tx of transactions) {
      if (tx.source !== 'spread' || !tx.spreadGroupId) continue;
      if (tx.date < period.startDate || tx.date > period.endDate) continue;
      const prev = map.get(tx.spreadGroupId);
      if (!prev) {
        map.set(tx.spreadGroupId, {
          groupId: tx.spreadGroupId,
          ids: [tx.id],
          startDate: tx.date,
          endDate: tx.date,
          totalCents: tx.amountCents,
          note: tx.note || '历史区间均摊补扣',
        });
      } else {
        prev.ids.push(tx.id);
        if (tx.date < prev.startDate) prev.startDate = tx.date;
        if (tx.date > prev.endDate) prev.endDate = tx.date;
        prev.totalCents += tx.amountCents;
      }
    }
    return Array.from(map.values());
  }, [transactions, period.startDate, period.endDate]);

  if (!open) return null;

  const handleConfirm = async () => {
    if (dates.length === 0) {
      setErrorMsg('结束日期不能早于开始日期哦');
      return;
    }
    if (totalCents <= 0) {
      setErrorMsg('请输入大于 0 的区间总花费金额');
      return;
    }

    const groupId = generateId();
    const now = Date.now();
    const baseCents = Math.floor(totalCents / dates.length);
    const remainder = totalCents - baseCents * dates.length;
    const trimmedNote = note.trim() || '历史区间均摊补扣';

    // Distribute exact integer cents so total sum matches to the penny!
    const created: Transaction[] = dates.map((d, idx) => {
      const extra = idx >= dates.length - remainder ? 1 : 0;
      return {
        id: generateId(),
        type: 'expense',
        amountCents: baseCents + extra,
        categoryId,
        note: trimmedNote,
        date: d,
        time: '23:50',
        createdAt: now + idx,
        updatedAt: now + idx,
        source: 'spread',
        spreadGroupId: groupId,
      };
    });

    await onApplySpread(created);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#3C2B20]/40 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[440px] bg-[#FFFBF6] rounded-t-[30px] shadow-2xl border-t border-[#EFE3D2] animate-sheet-up safe-bottom max-h-[90dvh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 pt-4 pb-3 flex items-center justify-between border-b border-[#EFE3D2]">
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-2xl bg-[#FCE6E5] text-[#E59B9A] flex items-center justify-center">
              <Layers className="w-4 h-4" />
            </span>
            <div>
              <h2 className="text-[15px] font-black text-[#544743]">历史区间均摊补扣预算</h2>
              <p className="text-[11px] font-semibold text-[#9A8577]">
                输入之前未记账的总花费，自动平均分摊到每一天
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="press-bouncy w-9 h-9 rounded-xl bg-[#F2E8DA] flex items-center justify-center text-[#7D6656]"
            aria-label="关闭"
          >
            <X className="w-4 h-4 stroke-[2.5]" />
          </button>
        </div>

        {/* Body */}
        <div className="p-4 overflow-y-auto no-scrollbar space-y-3.5">
          {/* Date Range Picker */}
          <div className="rounded-2xl bg-white border border-[#EFE3D2] p-3.5 space-y-2.5">
            <div className="flex items-center justify-between text-[12px] font-extrabold text-[#5C4638]">
              <span className="flex items-center gap-1.5">
                <CalendarRange className="w-4 h-4 text-[#E59B9A]" />
                <span>分摊日期区间</span>
              </span>
              <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-[#FDF0EE] text-[#C27472] tabular-nums">
                共 {dates.length} 天
              </span>
            </div>

            <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2">
              <label className="relative overflow-hidden flex items-center justify-center px-3 py-2.5 rounded-xl bg-[#FAF3E8] border border-[#EFE2D0] text-[13px] font-extrabold text-[#544743] tabular-nums cursor-pointer">
                <span className="truncate">{startDate}</span>
                <input
                  type="date"
                  value={startDate}
                  max={getTodayStr()}
                  onChange={(e) => {
                    setErrorMsg(null);
                    if (e.target.value) setStartDate(e.target.value);
                  }}
                  className="absolute inset-0 w-full h-full min-w-0 opacity-0 cursor-pointer"
                  aria-label="开始日期"
                />
              </label>

              <span className="text-[12px] font-bold text-[#A59284] px-0.5">至</span>

              <label className="relative overflow-hidden flex items-center justify-center px-3 py-2.5 rounded-xl bg-[#FAF3E8] border border-[#EFE2D0] text-[13px] font-extrabold text-[#544743] tabular-nums cursor-pointer">
                <span className="truncate">{endDate}</span>
                <input
                  type="date"
                  value={endDate}
                  max={getTodayStr()}
                  onChange={(e) => {
                    setErrorMsg(null);
                    if (e.target.value) setEndDate(e.target.value);
                  }}
                  className="absolute inset-0 w-full h-full min-w-0 opacity-0 cursor-pointer"
                  aria-label="结束日期"
                />
              </label>
            </div>
          </div>

          {/* Total Amount Input */}
          <div className="rounded-2xl bg-white border border-[#EFE3D2] p-3.5 space-y-2">
            <label className="block text-[12px] font-extrabold text-[#5C4638]">
              这段区间总共花了多少（元）
            </label>
            <div className="flex items-center gap-2 bg-[#FAF3E8] rounded-2xl px-3.5 py-2.5">
              <span className="text-[20px] font-black text-[#B08A72]">¥</span>
              <input
                type="number"
                inputMode="decimal"
                step="0.01"
                value={totalYuan}
                onChange={(e) => {
                  setErrorMsg(null);
                  setTotalYuan(e.target.value);
                }}
                placeholder="例如：1500"
                className="w-full bg-transparent text-[22px] font-black text-[#544743] placeholder:text-[#C5B4A5] tabular-nums focus:outline-none"
              />
            </div>

            {/* Live Average Per Day Preview */}
            {dates.length > 0 && totalCents > 0 && (
              <div className="rounded-xl bg-[#FFF4EB] border border-[#F5DCCA] px-3 py-2 flex items-center justify-between text-[12px]">
                <span className="font-bold text-[#855E44]">
                  将均摊到 {startDate.slice(5)} ~ {endDate.slice(5)}（{dates.length} 天）
                </span>
                <span className="font-black text-[#C27472] tabular-nums">
                  约 ¥{formatCents(avgDailyCents)}/天
                </span>
              </div>
            )}
          </div>

          {/* Category + Note */}
          <div className="rounded-2xl bg-white border border-[#EFE3D2] p-3.5 space-y-2.5">
            <div className="text-[12px] font-extrabold text-[#5C4638]">归入大类与备注</div>
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
              {categories.map((cat) => {
                const active = cat.id === categoryId;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setCategoryId(cat.id)}
                    className={`press-bouncy shrink-0 inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-[12px] font-bold border ${
                      active
                        ? 'bg-white border-[#E59B9A] text-[#544743] shadow-2xs'
                        : 'bg-[#FAF4EB] border-transparent text-[#8F7B6D]'
                    }`}
                  >
                    <span
                      className="w-5 h-5 rounded-lg flex items-center justify-center"
                      style={{ backgroundColor: cat.bgColor }}
                    >
                      <CategoryGlyph icon={cat.icon} color={cat.color} size={13} />
                    </span>
                    <span>{cat.name}</span>
                  </button>
                );
              })}
            </div>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              maxLength={24}
              placeholder="备注（如：10-24号未记账汇总）"
              className="w-full px-3 py-2 rounded-xl bg-[#FAF3E8] text-[12px] font-bold text-[#544743] focus:outline-none"
            />
          </div>

          {errorMsg && (
            <div className="text-center text-[12px] font-bold text-[#C95252] bg-[#FDEAEA] py-2 rounded-xl">
              {errorMsg}
            </div>
          )}

          <button
            type="button"
            onClick={handleConfirm}
            className="press-bouncy w-full py-3.5 rounded-2xl bg-[#E59B9A] text-white text-[14px] font-extrabold shadow-sm flex items-center justify-center gap-1.5"
          >
            <Check className="w-4 h-4 stroke-[2.8]" />
            <span>
              确认扣减并均摊到 {dates.length} 天
            </span>
          </button>

          {/* Existing Spread Batches in Current Billing Period (1-Click Undo) */}
          {existingBatches.length > 0 && (
            <div className="pt-2 border-t border-dashed border-[#E8D9C5] space-y-2">
              <div className="text-[12px] font-extrabold text-[#8F7B6D]">
                本账期已补扣的均摊记录（可一键撤销）
              </div>
              {existingBatches.map((batch) => (
                <div
                  key={batch.groupId}
                  className="rounded-2xl bg-white border border-[#EFE3D2] px-3 py-2.5 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="text-[12px] font-extrabold text-[#544743] truncate">
                      {batch.note} · ¥{formatCents(batch.totalCents, { trimZero: true })}
                    </div>
                    <div className="text-[11px] font-semibold text-[#A59284] tabular-nums">
                      {batch.startDate.slice(5)} ~ {batch.endDate.slice(5)}（{batch.ids.length} 天，约 ¥
                      {formatCents(Math.round(batch.totalCents / batch.ids.length))}/天）
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onUndoSpreadGroup(batch.ids)}
                    className="press-bouncy inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[#FDEAEA] text-[#D25B5B] text-[11px] font-extrabold shrink-0"
                  >
                    <Trash2 className="w-3 h-3" />
                    <span>撤销</span>
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
