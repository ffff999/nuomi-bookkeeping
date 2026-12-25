import React, { useEffect, useMemo, useState } from 'react';
import { Calendar, Check, Delete, Trash2, X } from 'lucide-react';
import type { Category, Transaction, TransactionType } from '../types';
import { getFrequentNotesForCategory } from '../utils/budget';
import { getCurrentTimeStr, getTodayStr } from '../utils/date';
import { evaluateExpressionToCents, formatCents, hasPendingOperator } from '../utils/money';
import { generateId } from '../utils/storage';
import { CategoryGlyph } from './CuteIcons';

interface AddExpenseSheetProps {
  open: boolean;
  defaultDate: string;
  editingTx: Transaction | null;
  categories: Category[];
  transactions: Transaction[];
  onClose: () => void;
  onSave: (tx: Transaction) => Promise<void>;
  onDelete?: (id: string) => Promise<void>;
}

export const AddExpenseSheet: React.FC<AddExpenseSheetProps> = ({
  open,
  defaultDate,
  editingTx,
  categories,
  transactions,
  onClose,
  onSave,
  onDelete,
}) => {
  const [type, setType] = useState<TransactionType>('expense');
  const [categoryId, setCategoryId] = useState<string>(categories[0]?.id ?? 'food');
  const [expr, setExpr] = useState<string>('');
  const [note, setNote] = useState<string>('');
  const [date, setDate] = useState<string>(defaultDate);
  const [time, setTime] = useState<string>(getCurrentTimeStr());
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setErrorMsg(null);
    setConfirmDelete(false);
    if (editingTx) {
      setType(editingTx.type);
      setCategoryId(editingTx.categoryId);
      setExpr(formatCents(editingTx.amountCents, { trimZero: true }));
      setNote(editingTx.note);
      setDate(editingTx.date);
      setTime(editingTx.time);
    } else {
      setType('expense');
      setCategoryId(categories[0]?.id ?? 'food');
      setExpr('');
      setNote('');
      setDate(defaultDate);
      setTime(getCurrentTimeStr());
    }
  }, [open, editingTx, defaultDate, categories]);

  const frequentNotes = useMemo(
    () => getFrequentNotesForCategory(transactions, categoryId, 6),
    [transactions, categoryId],
  );

  const activeCategory = useMemo(
    () => categories.find((c) => c.id === categoryId) ?? categories[0],
    [categories, categoryId],
  );

  const pendingCalc = hasPendingOperator(expr);
  const previewCents = useMemo(() => evaluateExpressionToCents(expr), [expr]);

  if (!open) return null;

  const appendKey = (key: string) => {
    setErrorMsg(null);
    setExpr((prev) => {
      if (prev.length >= 16) return prev;

      if (key === '+' || key === '-') {
        if (!prev) return '';
        const last = prev[prev.length - 1];
        if (last === '+' || last === '-') {
          return prev.slice(0, -1) + key;
        }
        if (last === '.') return prev.slice(0, -1) + key;
        return prev + key;
      }

      if (key === '.') {
        const lastSegment = prev.split(/[+-]/).pop() ?? '';
        if (lastSegment.includes('.')) return prev;
        if (!lastSegment) return prev + '0.';
        return prev + '.';
      }

      if (key === '00') {
        const lastSegment = prev.split(/[+-]/).pop() ?? '';
        if (!lastSegment || lastSegment === '0') return prev || '0';
        if (lastSegment.includes('.')) {
          const dec = lastSegment.split('.')[1] ?? '';
          if (dec.length >= 2) return prev;
          return dec.length === 1 ? prev + '0' : prev + '00';
        }
        return prev + '00';
      }

      // Digits 0-9
      const lastSegment = prev.split(/[+-]/).pop() ?? '';
      if (lastSegment.includes('.')) {
        const dec = lastSegment.split('.')[1] ?? '';
        if (dec.length >= 2) return prev;
      }
      if (lastSegment === '0') {
        return prev.slice(0, -1) + key;
      }
      return prev + key;
    });
  };

  const handleBackspace = () => {
    setErrorMsg(null);
    setExpr((prev) => prev.slice(0, -1));
  };

  const handleEvaluateOnly = () => {
    const cents = evaluateExpressionToCents(expr);
    if (cents === null || cents <= 0) {
      setErrorMsg('请输入有效金额');
      return;
    }
    setExpr(formatCents(cents, { trimZero: true }));
  };

  const handleSubmit = async () => {
    const cents = evaluateExpressionToCents(expr);
    if (cents === null || cents <= 0) {
      setErrorMsg('请先输入大于 0 的金额哦');
      return;
    }
    const now = Date.now();
    const tx: Transaction = {
      id: editingTx?.id ?? generateId(),
      type,
      amountCents: cents,
      categoryId: activeCategory?.id ?? 'other',
      note: note.trim(),
      date: date || getTodayStr(),
      time: time || getCurrentTimeStr(),
      createdAt: editingTx?.createdAt ?? now,
      updatedAt: now,
      source: editingTx?.source ?? 'manual',
    };
    await onSave(tx);
    onClose();
  };

  const handleDelete = async () => {
    if (!editingTx || !onDelete) return;
    if (!confirmDelete) {
      setConfirmDelete(true);
      return;
    }
    await onDelete(editingTx.id);
    onClose();
  };

  const isRefund = type === 'refund';

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#3C2B20]/35 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[440px] bg-[#FBF7F0] rounded-t-[30px] shadow-2xl border-t border-[#EFE3D2] animate-sheet-up safe-bottom max-h-[92dvh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drag handle */}
        <div className="flex justify-center pt-2.5 pb-1">
          <div className="w-10 h-1 rounded-full bg-[#E3D3BE]" />
        </div>

        {/* Header Row: Expense/Refund Switch + Date + Delete/Close */}
        <div className="px-4 pb-2 flex items-center justify-between gap-2">
          <div className="inline-flex p-1 rounded-2xl bg-[#F2E8DA]">
            <button
              type="button"
              onClick={() => setType('expense')}
              className={`px-3.5 py-1.5 rounded-xl text-[12px] font-extrabold transition-all ${
                !isRefund
                  ? 'bg-white text-[#D96D4B] shadow-xs'
                  : 'text-[#8F7B6D]'
              }`}
            >
              支出
            </button>
            <button
              type="button"
              onClick={() => setType('refund')}
              className={`px-3.5 py-1.5 rounded-xl text-[12px] font-extrabold transition-all ${
                isRefund
                  ? 'bg-white text-[#489A78] shadow-xs'
                  : 'text-[#8F7B6D]'
              }`}
            >
              退款冲减
            </button>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {/* Strictly clipped native iOS date picker so it NEVER overlaps the close button */}
            <label className="relative overflow-hidden flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white border border-[#EFE3D2] text-[12px] font-bold text-[#6B5445] cursor-pointer">
              <Calendar className="w-3.5 h-3.5 text-[#EF8A6B] shrink-0" />
              <span className="tabular-nums whitespace-nowrap">
                {date === getTodayStr() ? '今天' : date.slice(5)}
              </span>
              <input
                type="date"
                value={date}
                max={getTodayStr()}
                onChange={(e) => e.target.value && setDate(e.target.value)}
                className="absolute inset-0 w-full h-full min-w-0 opacity-0 cursor-pointer"
                aria-label="选择日期"
              />
            </label>

            {editingTx && onDelete && (
              <button
                type="button"
                onClick={handleDelete}
                className={`press-bouncy relative z-20 px-2.5 py-1.5 rounded-xl text-[12px] font-bold flex items-center gap-1 ${
                  confirmDelete
                    ? 'bg-[#E26D6D] text-white'
                    : 'bg-[#FDE9E9] text-[#D25B5B]'
                }`}
              >
                <Trash2 className="w-3.5 h-3.5" />
                {confirmDelete && <span>确认删</span>}
              </button>
            )}

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onClose();
              }}
              className="press-bouncy relative z-20 w-9 h-9 rounded-xl bg-[#F2E8DA] flex items-center justify-center text-[#7D6656] shrink-0"
              aria-label="关闭"
            >
              <X className="w-4 h-4 stroke-[2.5]" />
            </button>
          </div>
        </div>

        {/* Scrollable Middle Area: Amount + Categories + Note */}
        <div className="px-4 overflow-y-auto no-scrollbar space-y-3 pb-2">
          {/* Amount Display Box */}
          <div
            className={`rounded-2xl px-4 py-3 border flex items-center justify-between ${
              isRefund
                ? 'bg-[#EFFAF4] border-[#CBEAD9]'
                : 'bg-white border-[#EFE3D2]'
            }`}
          >
            <div className="flex items-center gap-2 min-w-0">
              {activeCategory && (
                <span
                  className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
                  style={{ backgroundColor: activeCategory.bgColor }}
                >
                  <CategoryGlyph
                    icon={activeCategory.icon}
                    color={activeCategory.color}
                    size={20}
                  />
                </span>
              )}
              <div className="min-w-0">
                <div className="text-[11px] font-bold text-[#9A8577]">
                  {isRefund ? '退款回款冲减' : activeCategory?.name ?? '支出'}
                </div>
                {pendingCalc && previewCents !== null && previewCents > 0 && (
                  <div className="text-[11px] font-bold text-[#EF8A6B] tabular-nums">
                    = ¥{formatCents(previewCents, { trimZero: true })}
                  </div>
                )}
              </div>
            </div>

            <div className="text-right tabular-nums">
              <div
                className={`text-[28px] leading-none font-black tracking-tight ${
                  isRefund ? 'text-[#449674]' : 'text-[#47362B]'
                }`}
              >
                <span className="text-[17px] mr-0.5 opacity-70">{isRefund ? '+¥' : '¥'}</span>
                {expr || '0.00'}
              </div>
            </div>
          </div>

          {errorMsg && (
            <div className="text-center text-[12px] font-bold text-[#D95D5D] bg-[#FDEAEA] py-1.5 rounded-xl">
              {errorMsg}
            </div>
          )}

          {/* Category Grid */}
          <div className="grid grid-cols-5 gap-2">
            {categories.map((cat) => {
              const active = cat.id === categoryId;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategoryId(cat.id)}
                  className={`press-bouncy flex flex-col items-center py-2 px-1 rounded-2xl border transition-all ${
                    active
                      ? 'bg-white shadow-sm'
                      : 'bg-transparent border-transparent hover:bg-white/60'
                  }`}
                  style={
                    active
                      ? { borderColor: cat.color, boxShadow: `0 4px 12px -4px ${cat.color}55` }
                      : undefined
                  }
                >
                  <span
                    className="w-10 h-10 rounded-2xl flex items-center justify-center"
                    style={{ backgroundColor: cat.bgColor }}
                  >
                    <CategoryGlyph icon={cat.icon} color={cat.color} size={20} />
                  </span>
                  <span
                    className={`mt-1 text-[11px] truncate max-w-full ${
                      active ? 'font-extrabold text-[#47362B]' : 'font-semibold text-[#8F7B6D]'
                    }`}
                  >
                    {cat.name}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Note Input + Quick Suggestion Pills */}
          <div className="space-y-2">
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="写点明细备注（选填，例如：楼下牛肉面）"
              maxLength={30}
              className="w-full px-3.5 py-2.5 rounded-2xl bg-white border border-[#EFE3D2] text-[13px] font-semibold text-[#47362B] placeholder:text-[#C0AFA1] focus:outline-none focus:border-[#EF8A6B]"
            />
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
              {frequentNotes.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => setNote(chip)}
                  className={`press-bouncy shrink-0 px-2.5 py-1 rounded-full text-[11px] font-bold border ${
                    note === chip
                      ? 'bg-[#FFE8DF] border-[#EF8A6B] text-[#D96D4B]'
                      : 'bg-[#F5EDE1] border-[#EDE0CE] text-[#7D6656]'
                  }`}
                >
                  {chip}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Custom Cute Calculator Keypad */}
        <div className="px-3.5 pt-2 pb-1 bg-[#F5EDE1]/80 border-t border-[#ECE0CE]">
          <div className="grid grid-cols-4 gap-2">
            {['7', '8', '9'].map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => appendKey(k)}
                className="press-bouncy h-12 rounded-2xl bg-white border border-[#EDE1D1] text-[20px] font-extrabold text-[#47362B] shadow-2xs tabular-nums"
              >
                {k}
              </button>
            ))}
            <button
              type="button"
              onClick={handleBackspace}
              className="press-bouncy h-12 rounded-2xl bg-[#EFE4D5] text-[#6B5445] flex items-center justify-center"
              aria-label="退格"
            >
              <Delete className="w-5 h-5" />
            </button>

            {['4', '5', '6'].map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => appendKey(k)}
                className="press-bouncy h-12 rounded-2xl bg-white border border-[#EDE1D1] text-[20px] font-extrabold text-[#47362B] shadow-2xs tabular-nums"
              >
                {k}
              </button>
            ))}
            <button
              type="button"
              onClick={() => appendKey('+')}
              className="press-bouncy h-12 rounded-2xl bg-[#FFF0E5] border border-[#F6D7C3] text-[22px] font-extrabold text-[#D96D4B]"
            >
              +
            </button>

            {['1', '2', '3'].map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => appendKey(k)}
                className="press-bouncy h-12 rounded-2xl bg-white border border-[#EDE1D1] text-[20px] font-extrabold text-[#47362B] shadow-2xs tabular-nums"
              >
                {k}
              </button>
            ))}
            <button
              type="button"
              onClick={() => appendKey('-')}
              className="press-bouncy h-12 rounded-2xl bg-[#FFF0E5] border border-[#F6D7C3] text-[22px] font-extrabold text-[#D96D4B]"
            >
              −
            </button>

            <button
              type="button"
              onClick={() => appendKey('.')}
              className="press-bouncy h-12 rounded-2xl bg-white border border-[#EDE1D1] text-[22px] font-extrabold text-[#47362B]"
            >
              .
            </button>
            <button
              type="button"
              onClick={() => appendKey('0')}
              className="press-bouncy h-12 rounded-2xl bg-white border border-[#EDE1D1] text-[20px] font-extrabold text-[#47362B] tabular-nums"
            >
              0
            </button>
            <button
              type="button"
              onClick={() => appendKey('00')}
              className="press-bouncy h-12 rounded-2xl bg-white border border-[#EDE1D1] text-[16px] font-extrabold text-[#6B5445] tabular-nums"
            >
              00
            </button>

            {pendingCalc ? (
              <button
                type="button"
                onClick={handleEvaluateOnly}
                className="press-bouncy h-12 rounded-2xl bg-[#F5B95B] text-[#5B3D12] text-[22px] font-black shadow-sm"
              >
                =
              </button>
            ) : (
              <button
                type="button"
                onClick={handleSubmit}
                className={`press-bouncy h-12 rounded-2xl text-white text-[15px] font-extrabold shadow-sm flex items-center justify-center gap-1 ${
                  isRefund ? 'bg-[#59A888]' : 'bg-[#EF8A6B]'
                }`}
              >
                <Check className="w-4 h-4 stroke-[2.8]" />
                <span>{editingTx ? '保存' : '完成'}</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
