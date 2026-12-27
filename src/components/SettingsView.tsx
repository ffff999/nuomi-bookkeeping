import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BellRing,
  CalendarRange,
  Check,
  ChevronDown,
  ChevronUp,
  CreditCard,
  Download,
  Eye,
  EyeOff,
  FileSpreadsheet,
  Pencil,
  Plus,
  RefreshCw,
  Sparkles,
  Trash2,
  Upload,
  Wallet,
} from 'lucide-react';
import type {
  AiProviderPreset,
  AppSettings,
  BackupPayload,
  Category,
  CategoryIconKey,
  Transaction,
} from '../types';
import { AI_PROVIDER_PRESETS } from '../utils/aiVision';
import { getBillingPeriodForDate, getTodayStr, normalizeBillingStartDay } from '../utils/date';
import { formatCents, yuanToCents } from '../utils/money';
import { checkAndApplyAppUpdate } from '../utils/pwaUpdate';
import {
  buildBackupJson,
  buildTransactionsCsv,
  downloadTextFile,
  generateId,
  getEnvironmentDiagnostics,
  parseBackupJson,
  writeLocalSnapshotSync,
} from '../utils/storage';
import {
  CARD_THEMES,
  CATEGORY_COLOR_SWATCHES,
  CATEGORY_ICON_KEYS,
  CategoryGlyph,
} from './CuteIcons';

interface SettingsViewProps {
  settings: AppSettings;
  categories: Category[];
  transactions: Transaction[];
  onSaveSettings: (next: AppSettings) => Promise<void>;
  onSaveCategories: (next: Category[]) => Promise<void>;
  onRestoreBackup: (payload: BackupPayload) => Promise<void>;
  onToast: (msg: string) => void;
}

const QUICK_START_DAYS = [
  { day: 1, label: '1号(自然月)' },
  { day: 10, label: '10号' },
  { day: 15, label: '15号' },
  { day: 25, label: '25号' },
];

export const SettingsView: React.FC<SettingsViewProps> = ({
  settings,
  categories,
  transactions,
  onSaveSettings,
  onSaveCategories,
  onRestoreBackup,
  onToast,
}) => {
  const restoreInputRef = useRef<HTMLInputElement | null>(null);

  // Collapsible states (collapsed by default for clean, lightweight Settings page)
  const [cardBudgetExpanded, setCardBudgetExpanded] = useState(false);
  const [aiConfigExpanded, setAiConfigExpanded] = useState(false);

  const [bankName, setBankName] = useState(settings.card.bankName);
  const [cardAlias, setCardAlias] = useState(settings.card.cardAlias);
  const [lastFour, setLastFour] = useState(settings.card.lastFour);

  const [billingStartDay, setBillingStartDay] = useState<number>(
    normalizeBillingStartDay(settings.budget.billingStartDay),
  );
  const [monthlyBudgetYuan, setMonthlyBudgetYuan] = useState(
    formatCents(settings.budget.monthlyBudgetCents, { trimZero: true }),
  );
  const [useCustomDaily, setUseCustomDaily] = useState(
    settings.budget.customDailyBudgetCents !== null,
  );
  const [dailyBudgetYuan, setDailyBudgetYuan] = useState(() => {
    const period = getBillingPeriodForDate(getTodayStr(), settings.budget.billingStartDay);
    return settings.budget.customDailyBudgetCents !== null
      ? formatCents(settings.budget.customDailyBudgetCents, { trimZero: true })
      : formatCents(Math.round(settings.budget.monthlyBudgetCents / period.totalDays), {
          trimZero: true,
        });
  });

  // AI Vision Config
  const [aiPreset, setAiPreset] = useState<AiProviderPreset>(settings.aiVision.preset);
  const [aiBaseUrl, setAiBaseUrl] = useState(settings.aiVision.baseUrl);
  const [aiModel, setAiModel] = useState(settings.aiVision.model);
  const [aiKey, setAiKey] = useState(settings.aiVision.apiKey);
  const [showKey, setShowKey] = useState(false);

  // Category Editor
  const [addingCat, setAddingCat] = useState(false);
  const [newCatName, setNewCatName] = useState('');
  const [newCatIcon, setNewCatIcon] = useState<CategoryIconKey>('beauty');
  const [newCatSwatchIdx, setNewCatSwatchIdx] = useState(0);
  const [checkingUpdate, setCheckingUpdate] = useState(false);

  useEffect(() => {
    setBankName(settings.card.bankName);
    setCardAlias(settings.card.cardAlias);
    setLastFour(settings.card.lastFour);
    const startDay = normalizeBillingStartDay(settings.budget.billingStartDay);
    setBillingStartDay(startDay);
    setMonthlyBudgetYuan(formatCents(settings.budget.monthlyBudgetCents, { trimZero: true }));
    setUseCustomDaily(settings.budget.customDailyBudgetCents !== null);
    const period = getBillingPeriodForDate(getTodayStr(), startDay);
    setDailyBudgetYuan(
      settings.budget.customDailyBudgetCents !== null
        ? formatCents(settings.budget.customDailyBudgetCents, { trimZero: true })
        : formatCents(Math.round(settings.budget.monthlyBudgetCents / period.totalDays), {
            trimZero: true,
          }),
    );
    setAiPreset(settings.aiVision.preset);
    setAiBaseUrl(settings.aiVision.baseUrl);
    setAiModel(settings.aiVision.model);
    setAiKey(settings.aiVision.apiKey);
  }, [settings]);

  const previewPeriod = useMemo(
    () => getBillingPeriodForDate(getTodayStr(), billingStartDay),
    [billingStartDay],
  );
  const autoDailyPreview = Math.round(yuanToCents(monthlyBudgetYuan) / previewPeriod.totalDays);

  const savedPeriod = useMemo(
    () => getBillingPeriodForDate(getTodayStr(), settings.budget.billingStartDay),
    [settings.budget.billingStartDay],
  );
  const savedDailyBudgetCents =
    settings.budget.customDailyBudgetCents !== null
      ? settings.budget.customDailyBudgetCents
      : Math.round(settings.budget.monthlyBudgetCents / savedPeriod.totalDays);

  const activeAiPresetInfo = useMemo(
    () => AI_PROVIDER_PRESETS.find((p) => p.preset === settings.aiVision.preset) ?? AI_PROVIDER_PRESETS[0],
    [settings.aiVision.preset],
  );

  const editingAiPresetInfo = useMemo(
    () => AI_PROVIDER_PRESETS.find((p) => p.preset === aiPreset) ?? AI_PROVIDER_PRESETS[0],
    [aiPreset],
  );

  const handleSaveCardAndBudget = async () => {
    const monthlyCents = Math.max(0, yuanToCents(monthlyBudgetYuan));
    const customDailyCents = useCustomDaily ? Math.max(0, yuanToCents(dailyBudgetYuan)) : null;

    await onSaveSettings({
      ...settings,
      card: {
        bankName: bankName.trim() || '我的银行卡',
        cardAlias: cardAlias.trim(),
        lastFour: lastFour.replace(/\D/g, '').slice(0, 4),
        theme: 'cream-peach',
      },
      budget: {
        monthlyBudgetCents: monthlyCents,
        customDailyBudgetCents: customDailyCents,
        billingStartDay: normalizeBillingStartDay(billingStartDay),
      },
    });
    setCardBudgetExpanded(false);
    onToast('名片、账期与预算已保存并收起 ✨');
  };

  const handlePresetSwitch = (preset: AiProviderPreset) => {
    setAiPreset(preset);
    const info = AI_PROVIDER_PRESETS.find((p) => p.preset === preset);
    if (info && preset !== 'custom') {
      setAiBaseUrl(info.baseUrl);
      setAiModel(info.defaultModel);
    }
  };

  const handleSaveAiConfig = async () => {
    await onSaveSettings({
      ...settings,
      aiVision: {
        preset: aiPreset,
        baseUrl: aiBaseUrl.trim(),
        model: aiModel.trim(),
        apiKey: aiKey.trim(),
      },
    });
    setAiConfigExpanded(false);
    onToast('AI 识图配置已保存并收起 ✨');
  };

  const handleAddCategory = async () => {
    const trimmed = newCatName.trim();
    if (!trimmed) return;
    const swatch = CATEGORY_COLOR_SWATCHES[newCatSwatchIdx] ?? CATEGORY_COLOR_SWATCHES[0];
    const next: Category[] = [
      ...categories,
      {
        id: `cat_${generateId().slice(0, 8)}`,
        name: trimmed.slice(0, 8),
        icon: newCatIcon,
        color: swatch.color,
        bgColor: swatch.bgColor,
        order: categories.length,
      },
    ];
    await onSaveCategories(next);
    setNewCatName('');
    setAddingCat(false);
    onToast(`已新增大类「${trimmed}」`);
  };

  const handleDeleteCategory = async (catId: string) => {
    if (categories.length <= 2) {
      onToast('至少保留 2 个支出大类哦');
      return;
    }
    const next = categories
      .filter((c) => c.id !== catId)
      .map((c, idx) => ({ ...c, order: idx }));
    await onSaveCategories(next);
    onToast('已移除该大类');
  };

  const handleExportJson = () => {
    const content = buildBackupJson(settings, categories, transactions);
    downloadTextFile(`nuomi-backup-${getTodayStr()}.json`, content, 'application/json');
    onToast('已导出 JSON 全量备份');
  };

  const handleExportCsv = () => {
    const content = buildTransactionsCsv(transactions, categories);
    downloadTextFile(`nuomi-bills-${getTodayStr()}.csv`, content, 'text/csv;charset=utf-8');
    onToast('已导出 CSV 表格（Excel 可直接打开）');
  };

  const handleImportJson = async (file: File | null) => {
    if (!file) return;
    try {
      const text = await file.text();
      const payload = parseBackupJson(text);
      await onRestoreBackup(payload);
      onToast(`已恢复 ${payload.transactions.length} 笔账单记录`);
    } catch (err) {
      onToast(err instanceof Error ? err.message : '导入失败');
    } finally {
      if (restoreInputRef.current) restoreInputRef.current.value = '';
    }
  };

  const handleCheckUpdate = async () => {
    if (checkingUpdate) return;
    setCheckingUpdate(true);
    // Always flush current data synchronously before any update check
    writeLocalSnapshotSync({ transactions, categories, settings });
    try {
      const status = await checkAndApplyAppUpdate();
      if (status === 'updating') {
        onToast('发现新版本，正在为你更新...');
      } else if (status === 'up-to-date') {
        onToast('当前已经是最新版本啦 ✨');
      } else if (status === 'offline') {
        onToast('当前处于离线状态，联网后再点更新哦');
      } else {
        onToast('检查更新失败，请稍后再试');
      }
    } finally {
      setCheckingUpdate(false);
    }
  };

  const previewTheme = CARD_THEMES['cream-peach'];
  const hasSavedKey = Boolean(settings.aiVision.apiKey.trim());
  const envDiag = useMemo(() => getEnvironmentDiagnostics(), []);

  return (
    <div className="space-y-4 pb-28 pt-1">
      <h1 className="text-[18px] font-black text-[#544743] px-1">
        <span className="crayon-highlight">小账本设置</span>
      </h1>

      {/* 1. Collapsible Bank Card + Payday Billing Cycle + Budget */}
      <div className="card-cream rounded-[26px] p-4 space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-[14px] font-extrabold text-[#544743]">
            <CreditCard className="w-4 h-4 text-[#E59B9A]" />
            <span>专属银行卡名片 & 账期预算</span>
          </div>
          <button
            type="button"
            onClick={() => setCardBudgetExpanded((v) => !v)}
            className="press-bouncy inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-[#FDF0EE] text-[#C27472] text-[12px] font-bold"
          >
            {cardBudgetExpanded ? (
              <>
                <span>收起</span>
                <ChevronUp className="w-3.5 h-3.5" />
              </>
            ) : (
              <>
                <Pencil className="w-3 h-3" />
                <span>修改</span>
              </>
            )}
          </button>
        </div>

        {/* Fixed Cream-Peach Card Preview (Always visible as compact summary) */}
        <div
          className="rounded-2xl p-3.5 border shadow-xs flex items-center justify-between gap-2.5"
          style={{
            background: previewTheme.gradient,
            borderColor: previewTheme.border,
            color: previewTheme.textColor,
          }}
        >
          <div className="min-w-0 flex-1">
            <div className="text-[14px] font-black truncate">
              {(cardBudgetExpanded ? bankName : settings.card.bankName) || '我的银行卡'}
              {(cardBudgetExpanded ? cardAlias : settings.card.cardAlias)
                ? ` · ${cardBudgetExpanded ? cardAlias : settings.card.cardAlias}`
                : ''}
            </div>
            <div
              className="mt-1 text-[12px] font-bold tracking-wider tabular-nums whitespace-nowrap"
              style={{ color: previewTheme.subTextColor }}
            >
              •••• •••• {(cardBudgetExpanded ? lastFour : settings.card.lastFour) || '0000'}
            </div>
          </div>
          <span
            className="px-2.5 py-1 rounded-xl text-[11px] font-extrabold whitespace-nowrap shrink-0"
            style={{ background: previewTheme.chipBg }}
          >
            单卡专属
          </span>
        </div>

        {/* Compact Summary Row when Collapsed */}
        {!cardBudgetExpanded ? (
          <div className="grid grid-cols-3 gap-2 pt-0.5">
            <div className="rounded-2xl bg-[#FAF4EB] border border-[#EFE3D2] px-2.5 py-2">
              <div className="text-[10px] font-bold text-[#A59284]">月度账期</div>
              <div className="mt-0.5 text-[12px] font-extrabold text-[#544743] truncate">
                {settings.budget.billingStartDay === 1
                  ? '自然月'
                  : `每月${settings.budget.billingStartDay}号起`}
              </div>
            </div>
            <div className="rounded-2xl bg-[#FAF4EB] border border-[#EFE3D2] px-2.5 py-2">
              <div className="text-[10px] font-bold text-[#A59284]">每期月预算</div>
              <div className="mt-0.5 text-[12px] font-black text-[#544743] tabular-nums">
                ¥{formatCents(settings.budget.monthlyBudgetCents, { trimZero: true })}
              </div>
            </div>
            <div className="rounded-2xl bg-[#FAF4EB] border border-[#EFE3D2] px-2.5 py-2">
              <div className="text-[10px] font-bold text-[#A59284]">每日预算</div>
              <div className="mt-0.5 text-[12px] font-black text-[#544743] tabular-nums">
                ¥{formatCents(savedDailyBudgetCents, { trimZero: true })}
              </div>
            </div>
          </div>
        ) : (
          /* Expanded Editor Form */
          <div className="space-y-3.5 animate-pop-in">
            <div className="grid grid-cols-3 gap-2">
              <input
                type="text"
                value={bankName}
                onChange={(e) => setBankName(e.target.value)}
                placeholder="银行名称"
                className="px-3 py-2 rounded-xl bg-[#FAF3E8] text-[12px] font-bold text-[#544743] focus:outline-none focus:ring-2 focus:ring-[#E59B9A]/40"
              />
              <input
                type="text"
                value={cardAlias}
                onChange={(e) => setCardAlias(e.target.value)}
                placeholder="卡片昵称"
                className="px-3 py-2 rounded-xl bg-[#FAF3E8] text-[12px] font-bold text-[#544743] focus:outline-none focus:ring-2 focus:ring-[#E59B9A]/40"
              />
              <input
                type="text"
                inputMode="numeric"
                maxLength={4}
                value={lastFour}
                onChange={(e) => setLastFour(e.target.value.replace(/\D/g, '').slice(0, 4))}
                placeholder="尾号4位"
                className="px-3 py-2 rounded-xl bg-[#FAF3E8] text-[12px] font-bold text-[#544743] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#E59B9A]/40"
              />
            </div>

            {/* Monthly Billing Cycle Start Day */}
            <div className="pt-2.5 border-t border-dashed border-[#EFE3D2] space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-[13px] font-bold text-[#5C4638]">
                  <CalendarRange className="w-4 h-4 text-[#E59B9A]" />
                  <span>月度账期起止日</span>
                </div>
                <select
                  value={billingStartDay}
                  onChange={(e) =>
                    setBillingStartDay(normalizeBillingStartDay(Number(e.target.value)))
                  }
                  aria-label="选择每月账期起始日"
                  className="px-2.5 py-1.5 rounded-xl bg-[#FAF3E8] text-[12px] font-extrabold text-[#544743] focus:outline-none"
                >
                  {Array.from({ length: 28 }, (_, i) => i + 1).map((day) => (
                    <option key={day} value={day}>
                      每月 {day} 号{day === 1 ? '（自然月）' : '起'}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-1.5 flex-wrap">
                {QUICK_START_DAYS.map((item) => {
                  const active = billingStartDay === item.day;
                  return (
                    <button
                      key={item.day}
                      type="button"
                      onClick={() => setBillingStartDay(item.day)}
                      className={`press-bouncy px-2.5 py-1 rounded-xl text-[11px] font-bold border ${
                        active
                          ? 'bg-[#FCE6E5] border-[#E59B9A] text-[#C27472]'
                          : 'bg-[#FAF3E8] border-transparent text-[#7D6656]'
                      }`}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>

              <div className="text-[11px] font-semibold text-[#8F7B6D] bg-[#FAF4EB] border border-[#EFE2D0] rounded-xl px-3 py-1.5">
                {billingStartDay === 1
                  ? `当前按自然月统计（本期 ${previewPeriod.title}，共 ${previewPeriod.totalDays} 天）`
                  : `按发薪日统计：每月 ${billingStartDay} 号至下月 ${billingStartDay - 1} 号（本期 ${previewPeriod.title}，共 ${previewPeriod.totalDays} 天）`}
              </div>
            </div>

            {/* Budget Inputs */}
            <div className="pt-2.5 border-t border-dashed border-[#EFE3D2] space-y-3">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-1.5 text-[13px] font-bold text-[#5C4638]">
                  <Wallet className="w-4 h-4 text-[#E59B9A]" />
                  <span>每期月预算（元）</span>
                </div>
                <input
                  type="number"
                  inputMode="decimal"
                  value={monthlyBudgetYuan}
                  onChange={(e) => setMonthlyBudgetYuan(e.target.value)}
                  className="w-28 text-right px-3 py-1.5 rounded-xl bg-[#FAF3E8] text-[14px] font-black text-[#544743] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#E59B9A]/40"
                />
              </div>

              <div className="flex items-center justify-between gap-3">
                <div>
                  <div className="text-[13px] font-bold text-[#5C4638]">单独微调每日预算</div>
                  <div className="text-[11px] font-semibold text-[#A59284]">
                    {useCustomDaily
                      ? '当前按下方自定义固定日额计算'
                      : `关闭时自动按本期均摊：¥${formatCents(autoDailyPreview, { trimZero: true })}/天`}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setUseCustomDaily((v) => !v)}
                  className={`w-12 h-7 rounded-full p-1 transition-colors ${
                    useCustomDaily ? 'bg-[#E59B9A]' : 'bg-[#E2D5C5]'
                  }`}
                >
                  <div
                    className={`w-5 h-5 rounded-full bg-white shadow-xs transition-transform ${
                      useCustomDaily ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>

              {useCustomDaily && (
                <div className="flex items-center justify-between gap-3">
                  <span className="text-[12px] font-bold text-[#8F7B6D]">固定每日预算（元）</span>
                  <input
                    type="number"
                    inputMode="decimal"
                    value={dailyBudgetYuan}
                    onChange={(e) => setDailyBudgetYuan(e.target.value)}
                    className="w-28 text-right px-3 py-1.5 rounded-xl bg-[#FAF3E8] text-[14px] font-black text-[#544743] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#E59B9A]/40"
                  />
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={handleSaveCardAndBudget}
              className="press-bouncy w-full py-2.5 rounded-2xl bg-[#E59B9A] text-white text-[13px] font-extrabold shadow-xs"
            >
              保存名片、账期与预算
            </button>
          </div>
        )}
      </div>

      {/* 2. Category Management */}
      <div className="card-cream rounded-[26px] p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-[14px] font-extrabold text-[#544743]">支出大类管理</h2>
          <button
            type="button"
            onClick={() => setAddingCat((v) => !v)}
            className="press-bouncy inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-[#FDF0EE] text-[#C27472] text-[12px] font-bold"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{addingCat ? '收起' : '新增大类'}</span>
          </button>
        </div>

        {addingCat && (
          <div className="rounded-2xl bg-[#FAF4EB] border border-[#EFE2D0] p-3 space-y-2.5 animate-pop-in">
            <input
              type="text"
              value={newCatName}
              onChange={(e) => setNewCatName(e.target.value)}
              maxLength={8}
              placeholder="输入大类名称（如：宠物、美妆、咖啡）"
              className="w-full px-3 py-2 rounded-xl bg-white border border-[#E8DAC8] text-[13px] font-bold text-[#544743] focus:outline-none"
            />
            <div className="flex flex-wrap gap-1.5">
              {CATEGORY_ICON_KEYS.map((item) => {
                const swatch = CATEGORY_COLOR_SWATCHES[newCatSwatchIdx];
                const active = newCatIcon === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => setNewCatIcon(item.key)}
                    className={`w-9 h-9 rounded-xl flex items-center justify-center border ${
                      active ? 'bg-white border-[#E59B9A] shadow-2xs' : 'bg-white/60 border-transparent'
                    }`}
                    title={item.label}
                  >
                    <CategoryGlyph icon={item.key} color={swatch.color} size={18} />
                  </button>
                );
              })}
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              {CATEGORY_COLOR_SWATCHES.map((sw, idx) => (
                <button
                  key={sw.label}
                  type="button"
                  onClick={() => setNewCatSwatchIdx(idx)}
                  className="w-6 h-6 rounded-full flex items-center justify-center border-2"
                  style={{
                    backgroundColor: sw.bgColor,
                    borderColor: newCatSwatchIdx === idx ? sw.color : 'transparent',
                  }}
                >
                  {newCatSwatchIdx === idx && (
                    <Check className="w-3.5 h-3.5" style={{ color: sw.color }} />
                  )}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={handleAddCategory}
              className="press-bouncy w-full py-2 rounded-xl bg-[#544743] text-white text-[12px] font-bold"
            >
              确认添加大类
            </button>
          </div>
        )}

        <div className="grid grid-cols-2 gap-2">
          {categories.map((cat) => (
            <div
              key={cat.id}
              className="flex items-center justify-between gap-1.5 px-2.5 py-2 rounded-2xl bg-[#FAF5ED] border border-[#EFE4D5]"
            >
              <div className="flex items-center gap-1.5 min-w-0">
                <span
                  className="w-7 h-7 rounded-xl flex items-center justify-center shrink-0"
                  style={{ backgroundColor: cat.bgColor }}
                >
                  <CategoryGlyph icon={cat.icon} color={cat.color} size={15} />
                </span>
                <span className="text-[12px] font-bold text-[#544743] truncate">{cat.name}</span>
              </div>
              <button
                type="button"
                onClick={() => handleDeleteCategory(cat.id)}
                className="text-[#C2B0A0] hover:text-[#D95D5D] p-0.5 shrink-0"
                aria-label={`删除${cat.name}`}
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* 3. Collapsible AI Vision Key Settings */}
      <div className="card-cream rounded-[26px] p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Sparkles className="w-4 h-4 text-[#E59B9A] shrink-0" />
            <div className="min-w-0">
              <div className="text-[14px] font-extrabold text-[#544743]">截图 AI 自动识别配置</div>
              {!aiConfigExpanded && (
                <div className="mt-0.5 flex items-center gap-1.5 text-[11px] font-semibold text-[#9A8577] truncate">
                  <span>{activeAiPresetInfo.label}</span>
                  <span>·</span>
                  <span className={hasSavedKey ? 'text-[#749466] font-bold' : 'text-[#C5906A]'}>
                    {hasSavedKey ? `已配置 (${settings.aiVision.model})` : '未填 API Key'}
                  </span>
                </div>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={() => setAiConfigExpanded((v) => !v)}
            className="press-bouncy inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-[#FDF0EE] text-[#C27472] text-[12px] font-bold shrink-0"
          >
            {aiConfigExpanded ? (
              <>
                <span>收起</span>
                <ChevronUp className="w-3.5 h-3.5" />
              </>
            ) : (
              <>
                <span>{hasSavedKey ? '修改' : '配置'}</span>
                <ChevronDown className="w-3.5 h-3.5" />
              </>
            )}
          </button>
        </div>

        {aiConfigExpanded && (
          <div className="space-y-3 pt-1 border-t border-dashed border-[#EFE3D2] animate-pop-in">
            <div className="flex flex-wrap gap-1.5 pt-1">
              {AI_PROVIDER_PRESETS.map((p) => (
                <button
                  key={p.preset}
                  type="button"
                  onClick={() => handlePresetSwitch(p.preset)}
                  className={`px-2.5 py-1 rounded-xl text-[11px] font-bold border ${
                    aiPreset === p.preset
                      ? 'bg-[#FCE6E5] border-[#E59B9A] text-[#C27472]'
                      : 'bg-[#FAF3E8] border-transparent text-[#7D6656]'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
            <div className="relative">
              <input
                type={showKey ? 'text' : 'password'}
                value={aiKey}
                onChange={(e) => setAiKey(e.target.value)}
                placeholder="粘贴 API Key（仅存在本机 IndexedDB）"
                className="w-full pl-3 pr-10 py-2 rounded-xl bg-[#FAF3E8] text-[12px] font-bold text-[#544743] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowKey((v) => !v)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#9A8577]"
              >
                {showKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                value={aiModel}
                onChange={(e) => setAiModel(e.target.value)}
                placeholder="模型名，如 qwen3-vl-plus"
                className="px-3 py-2 rounded-xl bg-[#FAF3E8] text-[12px] font-bold text-[#544743] focus:outline-none"
              />
              <input
                type="text"
                value={aiBaseUrl}
                onChange={(e) => setAiBaseUrl(e.target.value)}
                placeholder="Base URL"
                className="px-3 py-2 rounded-xl bg-[#FAF3E8] text-[12px] font-bold text-[#544743] focus:outline-none"
              />
            </div>
            {editingAiPresetInfo.suggestedModels && (
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[10px] font-bold text-[#A59284]">快选模型:</span>
                {editingAiPresetInfo.suggestedModels.map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setAiModel(m)}
                    className={`px-2 py-0.5 rounded-lg text-[10px] font-bold border ${
                      aiModel === m
                        ? 'bg-[#FCE6E5] border-[#E59B9A] text-[#C27472]'
                        : 'bg-white border-[#EFE3D2] text-[#8F7B6D]'
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
            )}
            <button
              type="button"
              onClick={handleSaveAiConfig}
              className="press-bouncy w-full py-2.5 rounded-2xl bg-[#544743] text-white text-[13px] font-extrabold"
            >
              保存 AI 识图配置
            </button>
          </div>
        )}
      </div>

      {/* 4. Local Backup & Export */}
      <div className="card-cream rounded-[26px] p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-[14px] font-extrabold text-[#544743] truncate">
            本地数据备份（{transactions.length} 笔）
          </h2>
          <span
            className={`text-[10px] font-bold px-2 py-0.5 rounded-full whitespace-nowrap shrink-0 ${
              envDiag.localStorageWritable && !envDiag.isInAppWebView
                ? 'bg-[#ECF3E3] text-[#6D8C60]'
                : 'bg-[#FDEAEA] text-[#C95252]'
            }`}
          >
            {envDiag.isInAppWebView
              ? '内置浏览器'
              : envDiag.isStandalonePwa
                ? '主屏幕双引擎'
                : envDiag.localStorageWritable
                  ? '双引擎本地存储'
                  : '无痕受限'}
          </span>
        </div>
        {(envDiag.isInAppWebView || !envDiag.localStorageWritable) && (
          <div className="rounded-xl bg-[#FDEAEA] border border-[#F5CECE] px-3 py-2 text-[11px] font-bold text-[#C95252] leading-relaxed">
            检测到当前处于微信等内置浏览器或无痕模式，退出后台后系统可能清空数据。请改用 iPhone 普通模式 Safari 打开并「添加到主屏幕」长期使用！
          </div>
        )}
        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={handleExportJson}
            className="press-bouncy flex flex-col items-center gap-1.5 py-3 px-2 rounded-2xl bg-[#FAF3E8] text-[#5C4638]"
          >
            <Download className="w-4 h-4 text-[#E59B9A]" />
            <span className="text-[11px] font-extrabold">备份 JSON</span>
          </button>

          <button
            type="button"
            onClick={() => restoreInputRef.current?.click()}
            className="press-bouncy flex flex-col items-center gap-1.5 py-3 px-2 rounded-2xl bg-[#FAF3E8] text-[#5C4638]"
          >
            <Upload className="w-4 h-4 text-[#5A8EC9]" />
            <span className="text-[11px] font-extrabold">恢复 JSON</span>
          </button>

          <button
            type="button"
            onClick={handleExportCsv}
            className="press-bouncy flex flex-col items-center gap-1.5 py-3 px-2 rounded-2xl bg-[#FAF3E8] text-[#5C4638]"
          >
            <FileSpreadsheet className="w-4 h-4 text-[#84A376]" />
            <span className="text-[11px] font-extrabold">导出 Excel</span>
          </button>
        </div>
        <input
          ref={restoreInputRef}
          type="file"
          accept=".json,application/json"
          onChange={(e) => handleImportJson(e.target.files?.[0] ?? null)}
          className="hidden"
        />
      </div>

      {/* 5. Home Screen + Nightly Reminder Tip */}
      <div className="card-cream rounded-[26px] p-4 space-y-2">
        <div className="flex items-center gap-2 text-[13px] font-extrabold text-[#544743]">
          <BellRing className="w-4 h-4 text-[#E59B9A]" />
          <span>手机使用 & 每晚日结小贴士</span>
        </div>
        <ol className="text-[12px] text-[#7D6656] space-y-1.5 pl-4 list-decimal leading-relaxed font-medium">
          <li>
            iPhone 用 Safari 点「分享 → 添加到主屏幕」即可全屏独立使用；鸿蒙/安卓用系统浏览器或
            Chrome 点「添加到桌面」，数据同样保存在本机双引擎存储中。
          </li>
          <li>
            想每晚固定时间总结？在手机自带「提醒事项/日历」建一个每天 21:30 重复提醒，贴入本应用网址，点一下即可进账本截图入账！
          </li>
        </ol>
      </div>

      {/* Version & One-Tap In-App Update Bar */}
      <div className="flex items-center justify-between px-3 py-2.5 rounded-2xl bg-[#FFFDF9]/80 border border-[#E5D5C8]">
        <span className="text-[11px] font-bold text-[#9A8577]">
          糯米小账 · 彩铅小羊版 v3.7
        </span>
        <button
          type="button"
          disabled={checkingUpdate}
          onClick={handleCheckUpdate}
          className="press-bouncy inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-[#FDF0EE] border border-[#EBCAC6] text-[#C27472] text-[11px] font-extrabold disabled:opacity-60"
        >
          <RefreshCw className={`w-3 h-3 ${checkingUpdate ? 'animate-spin' : ''}`} />
          <span>{checkingUpdate ? '检查中...' : '检查更新'}</span>
        </button>
      </div>
    </div>
  );
};
