import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  Check,
  ChevronDown,
  ChevronUp,
  ImagePlus,
  Loader2,
  Sparkles,
  Trash2,
  Wand2,
  X,
} from 'lucide-react';
import type { AiProviderPreset, AiVisionConfig, Category, ParsedBillDraft, Transaction } from '../types';
import {
  AI_PROVIDER_PRESETS,
  compressImageToDataUrl,
  getDemoBillDrafts,
  recognizeBillsFromScreenshots,
} from '../utils/aiVision';
import { getTodayStr, shiftDateStr } from '../utils/date';
import { formatCents, yuanToCents } from '../utils/money';
import { generateId } from '../utils/storage';
import { CategoryGlyph } from './CuteIcons';

interface ScreenshotImportModalProps {
  open: boolean;
  targetDate: string;
  categories: Category[];
  aiConfig: AiVisionConfig;
  onUpdateAiConfig: (next: AiVisionConfig) => Promise<void>;
  onImportBatch: (txs: Transaction[]) => Promise<void>;
  onClose: () => void;
}

export const ScreenshotImportModal: React.FC<ScreenshotImportModalProps> = ({
  open,
  targetDate,
  categories,
  aiConfig,
  onUpdateAiConfig,
  onImportBatch,
  onClose,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [images, setImages] = useState<Array<{ id: string; dataUrl: string; name: string }>>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [drafts, setDrafts] = useState<ParsedBillDraft[]>([]);
  const [isDemoMode, setIsDemoMode] = useState(false);
  const [configOpen, setConfigOpen] = useState(false);
  const [localConfig, setLocalConfig] = useState<AiVisionConfig>(aiConfig);
  const [extraInstruction, setExtraInstruction] = useState('');

  const hasSavedKey = Boolean(aiConfig.apiKey.trim());
  const todayStr = getTodayStr();
  const yesterdayStr = shiftDateStr(todayStr, -1);

  const quickInstructions = useMemo(
    () => [
      { label: `只记今天 (${todayStr.slice(5)})`, text: `只识别并记录今天(${todayStr})的消费，忽略其他日期，防止重复记账` },
      { label: `只记昨天 (${yesterdayStr.slice(5)})`, text: `只识别并记录昨天(${yesterdayStr})的消费，忽略其他日期` },
      { label: '忽略退款/转账', text: '忽略退款和内部转账记录，只保留日常消费支出' },
    ],
    [todayStr, yesterdayStr],
  );

  useEffect(() => {
    if (open) {
      setLocalConfig(aiConfig);
      setExtraInstruction('');
    }
  }, [open, aiConfig]);

  const activePresetInfo = useMemo(
    () => AI_PROVIDER_PRESETS.find((p) => p.preset === localConfig.preset) ?? AI_PROVIDER_PRESETS[0],
    [localConfig.preset],
  );

  const selectedDrafts = useMemo(
    () => drafts.filter((d) => d.selected && yuanToCents(d.amountYuan) > 0),
    [drafts],
  );

  const selectedNetCents = useMemo(
    () =>
      selectedDrafts.reduce((sum, d) => {
        const cents = yuanToCents(d.amountYuan);
        return sum + (d.type === 'refund' ? -cents : cents);
      }, 0),
    [selectedDrafts],
  );

  if (!open) return null;

  const handleClose = () => {
    setError(null);
    setDrafts([]);
    setImages([]);
    setIsDemoMode(false);
    setConfigOpen(false);
    onClose();
  };

  const handlePickFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setError(null);
    try {
      const picked: Array<{ id: string; dataUrl: string; name: string }> = [];
      for (const file of Array.from(files).slice(0, 4)) {
        const dataUrl = await compressImageToDataUrl(file);
        picked.push({ id: generateId(), dataUrl, name: file.name });
      }
      setImages((prev) => [...prev, ...picked].slice(0, 4));
    } catch (err) {
      setError(err instanceof Error ? err.message : '读取截图失败');
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handlePresetChange = (preset: AiProviderPreset) => {
    const info = AI_PROVIDER_PRESETS.find((p) => p.preset === preset);
    if (!info) return;
    setLocalConfig((prev) => ({
      ...prev,
      preset,
      baseUrl: preset === 'custom' ? prev.baseUrl : info.baseUrl,
      model: preset === 'custom' ? prev.model : info.defaultModel,
    }));
  };

  const handleSaveConfig = async () => {
    await onUpdateAiConfig(localConfig);
    setConfigOpen(false);
    setError(null);
  };

  const handleRecognize = async () => {
    if (images.length === 0) {
      setError('请先选择 1～4 张银行卡/微信/支付宝账单截图');
      return;
    }
    if (!localConfig.apiKey.trim()) {
      setConfigOpen(true);
      setError('请先填入下方免费 AI 视觉 API Key（或点击「体验示例识图」先看效果）');
      return;
    }
    setError(null);
    setLoading(true);
    setIsDemoMode(false);
    try {
      await onUpdateAiConfig(localConfig);
      const parsed = await recognizeBillsFromScreenshots({
        imageDataUrls: images.map((i) => i.dataUrl),
        categories,
        fallbackDate: targetDate,
        config: localConfig,
        extraInstruction,
      });
      if (parsed.length === 0) {
        setError('截图中未识别到支出或退款记录，请换一张包含金额明细的账单截图重试。');
      } else {
        setDrafts(parsed);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : '识图失败，请稍后重试');
    } finally {
      setLoading(false);
    }
  };

  const handleRunDemo = () => {
    setError(null);
    setIsDemoMode(true);
    setDrafts(getDemoBillDrafts(categories, targetDate));
  };

  const updateDraft = (tempId: string, patch: Partial<ParsedBillDraft>) => {
    setDrafts((prev) => prev.map((d) => (d.tempId === tempId ? { ...d, ...patch } : d)));
  };

  const removeDraft = (tempId: string) => {
    setDrafts((prev) => prev.filter((d) => d.tempId !== tempId));
  };

  const handleConfirmImport = async () => {
    if (selectedDrafts.length === 0) return;
    const now = Date.now();
    const toSave: Transaction[] = selectedDrafts.map((d, idx) => ({
      id: generateId(),
      type: d.type,
      amountCents: yuanToCents(d.amountYuan),
      categoryId: d.categoryId,
      note: d.note.trim(),
      date: d.date,
      time: d.time,
      createdAt: now + idx,
      updatedAt: now + idx,
      source: 'screenshot',
    }));
    await onImportBatch(toSave);
    handleClose();
  };

  const inReviewStep = drafts.length > 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#3C2B20]/40 backdrop-blur-[2px]"
      onClick={handleClose}
    >
      <div
        className="w-full max-w-[440px] bg-[#FFFBF6] rounded-t-[30px] shadow-2xl border-t border-[#EFE3D2] animate-sheet-up safe-bottom max-h-[90dvh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Header */}
        <div className="px-5 pt-4 pb-3 flex items-center justify-between border-b border-[#EFE3D2]">
          <div className="flex items-center gap-2">
            <span className="w-8 h-8 rounded-2xl bg-[#FCE6E5] text-[#E59B9A] flex items-center justify-center">
              <Camera className="w-4 h-4" />
            </span>
            <div>
              <h2 className="text-[15px] font-black text-[#544743]">
                {inReviewStep ? '确认并微调账单' : '截图批量 AI 识图入账'}
              </h2>
              <p className="text-[11px] font-semibold text-[#9A8577]">
                {inReviewStep
                  ? isDemoMode
                    ? '当前为体验演示结果，可任意微调并测试入账'
                    : '核对分类与金额，一键写入今日账本'
                  : '传银行 / 微信 / 支付宝账单截图，自动拆条分类'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleClose}
            className="press-bouncy w-8 h-8 rounded-xl bg-[#F2E8DA] flex items-center justify-center text-[#7D6656]"
            aria-label="关闭"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-4 overflow-y-auto no-scrollbar space-y-3.5 flex-1">
          {!inReviewStep ? (
            <>
              {/* Upload Area */}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                multiple
                onChange={(e) => handlePickFiles(e.target.files)}
                className="hidden"
              />

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="press-bouncy w-full rounded-3xl border-2 border-dashed border-[#E6D3BC] bg-white/80 hover:bg-white py-6 px-4 flex flex-col items-center text-center"
              >
                <span className="w-12 h-12 rounded-2xl bg-[#FDF0EE] text-[#E59B9A] flex items-center justify-center">
                  <ImagePlus className="w-6 h-6" />
                </span>
                <span className="mt-2.5 text-[14px] font-extrabold text-[#544743]">
                  点此选择账单截图（最多 4 张）
                </span>
                <span className="mt-1 text-[11px] font-semibold text-[#9A8577]">
                  自动压缩图片直连模型，仅用于当次识别，不经过任何第三方服务器
                </span>
              </button>

              {/* Selected Thumbnails */}
              {images.length > 0 && (
                <div className="grid grid-cols-4 gap-2">
                  {images.map((img) => (
                    <div
                      key={img.id}
                      className="relative aspect-[3/4] rounded-2xl overflow-hidden border border-[#E8D9C5] bg-white"
                    >
                      <img
                        src={img.dataUrl}
                        alt={img.name}
                        className="w-full h-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => setImages((prev) => prev.filter((i) => i.id !== img.id))}
                        className="absolute top-1 right-1 w-6 h-6 rounded-full bg-black/55 text-white flex items-center justify-center"
                        aria-label="移除图片"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {/* Optional User Instruction Input (e.g. "只记今天" to avoid duplicates) */}
              <div className="rounded-2xl bg-white border border-[#EFE3D2] p-3.5 space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-[12px] font-extrabold text-[#544743]">
                    补充筛选要求（选填）
                  </label>
                  {extraInstruction.trim() && (
                    <button
                      type="button"
                      onClick={() => setExtraInstruction('')}
                      className="text-[11px] font-bold text-[#A59284]"
                    >
                      清空
                    </button>
                  )}
                </div>
                <textarea
                  rows={2}
                  value={extraInstruction}
                  onChange={(e) => setExtraInstruction(e.target.value)}
                  placeholder="例如：图里有前几天的账单，只记今天的，防止重复记账"
                  maxLength={120}
                  className="w-full px-3 py-2 rounded-xl bg-[#FAF3E8] text-[12px] font-semibold text-[#544743] placeholder:text-[#B8A79A] resize-none focus:outline-none focus:ring-2 focus:ring-[#E59B9A]/40"
                />
                <div className="flex flex-wrap gap-1.5">
                  {quickInstructions.map((chip) => {
                    const active = extraInstruction === chip.text;
                    return (
                      <button
                        key={chip.label}
                        type="button"
                        onClick={() => setExtraInstruction(active ? '' : chip.text)}
                        className={`press-bouncy px-2.5 py-1 rounded-full text-[11px] font-bold border ${
                          active
                            ? 'bg-[#FCE6E5] border-[#E59B9A] text-[#C27472]'
                            : 'bg-[#FAF4EB] border-[#EAE0D2] text-[#7D6656]'
                        }`}
                      >
                        {chip.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* AI Key Quick Config Accordion: ONLY shown when user has NOT configured API Key yet */}
              {!hasSavedKey && (
                <div className="rounded-2xl bg-white border border-[#EFE3D2] overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setConfigOpen((v) => !v)}
                    className="w-full px-3.5 py-2.5 flex items-center justify-between text-left"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <Sparkles className="w-4 h-4 text-[#E59B9A] shrink-0" />
                      <div className="min-w-0">
                        <div className="text-[12px] font-extrabold text-[#544743] truncate">
                          AI 视觉接口：{activePresetInfo.label}
                        </div>
                        <div className="text-[11px] font-semibold text-[#9A8577] truncate">
                          尚未填 API Key（点此配置视觉模型，配好后此处自动隐藏）
                        </div>
                      </div>
                    </div>
                    {configOpen ? (
                      <ChevronUp className="w-4 h-4 text-[#9A8577]" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-[#9A8577]" />
                    )}
                  </button>

                  {configOpen && (
                    <div className="px-3.5 pb-3.5 pt-2 border-t border-[#F4EAE0] space-y-2.5 bg-[#FDFBF7]">
                      <div className="flex flex-wrap gap-1.5">
                        {AI_PROVIDER_PRESETS.map((p) => (
                          <button
                            key={p.preset}
                            type="button"
                            onClick={() => handlePresetChange(p.preset)}
                            className={`px-2.5 py-1 rounded-xl text-[11px] font-bold border ${
                              localConfig.preset === p.preset
                                ? 'bg-[#FCE6E5] border-[#E59B9A] text-[#C27472]'
                                : 'bg-white border-[#EFE3D2] text-[#7D6656]'
                            }`}
                          >
                            {p.label}
                          </button>
                        ))}
                      </div>
                      <p className="text-[11px] text-[#9A8577] leading-relaxed">
                        {activePresetInfo.hint}
                      </p>
                      <input
                        type="password"
                        value={localConfig.apiKey}
                        onChange={(e) =>
                          setLocalConfig((prev) => ({ ...prev, apiKey: e.target.value }))
                        }
                        placeholder="粘贴你的 API Key（仅保存在手机本地）"
                        className="w-full px-3 py-2 rounded-xl bg-white border border-[#E8DAC8] text-[12px] font-semibold text-[#544743] focus:outline-none focus:border-[#E59B9A]"
                      />
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="text"
                          value={localConfig.model}
                          onChange={(e) =>
                            setLocalConfig((prev) => ({ ...prev, model: e.target.value }))
                          }
                          placeholder="模型名，如 qwen3-vl-plus"
                          className="px-3 py-2 rounded-xl bg-white border border-[#E8DAC8] text-[12px] font-semibold text-[#544743] focus:outline-none focus:border-[#E59B9A]"
                        />
                        <input
                          type="text"
                          value={localConfig.baseUrl}
                          onChange={(e) =>
                            setLocalConfig((prev) => ({ ...prev, baseUrl: e.target.value }))
                          }
                          placeholder="Base URL"
                          className="px-3 py-2 rounded-xl bg-white border border-[#E8DAC8] text-[12px] font-semibold text-[#544743] focus:outline-none focus:border-[#E59B9A]"
                        />
                      </div>
                      {activePresetInfo.suggestedModels && (
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-[10px] font-bold text-[#A59284]">快选模型:</span>
                          {activePresetInfo.suggestedModels.map((m) => (
                            <button
                              key={m}
                              type="button"
                              onClick={() => setLocalConfig((prev) => ({ ...prev, model: m }))}
                              className={`px-2 py-0.5 rounded-lg text-[10px] font-bold border ${
                                localConfig.model === m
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
                        onClick={handleSaveConfig}
                        className="press-bouncy w-full py-2 rounded-xl bg-[#544743] text-white text-[12px] font-bold"
                      >
                        保存接口配置到本地
                      </button>
                    </div>
                  )}
                </div>
              )}

              {error && (
                <div className="rounded-2xl bg-[#FDEAEA] border border-[#F6CCCC] px-3.5 py-2.5 text-[12px] font-bold text-[#C95252] leading-relaxed break-all">
                  {error}
                </div>
              )}

              {/* Action Buttons */}
              <div className="space-y-2 pt-1">
                <button
                  type="button"
                  disabled={loading}
                  onClick={handleRecognize}
                  className="press-bouncy w-full py-3.5 rounded-2xl bg-[#E59B9A] text-white text-[14px] font-extrabold shadow-sm flex items-center justify-center gap-2 disabled:opacity-60"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>正在识别账单并自动分类...</span>
                    </>
                  ) : (
                    <>
                      <Wand2 className="w-4 h-4" />
                      <span>开始识别截图（{images.length} 张）</span>
                    </>
                  )}
                </button>

                {!hasSavedKey && (
                  <button
                    type="button"
                    onClick={handleRunDemo}
                    className="press-bouncy w-full py-2.5 rounded-2xl bg-[#FFF3EB] border border-[#F5DAC8] text-[#C86646] text-[12px] font-extrabold"
                  >
                    还没填 Key？先点此体验「示例截图识别微调」流程
                  </button>
                )}
              </div>
            </>
          ) : (
            <>
              {/* Summary Strip */}
              <div className="rounded-2xl bg-[#FFF4EB] border border-[#F5DCCA] px-3.5 py-2.5 flex items-center justify-between">
                <span className="text-[12px] font-bold text-[#7D5B45]">
                  已选 <strong className="text-[#C27472]">{selectedDrafts.length}</strong> /{' '}
                  {drafts.length} 笔
                </span>
                <span className="text-[13px] font-black text-[#544743] tabular-nums">
                  净支出 ¥{formatCents(selectedNetCents)}
                </span>
              </div>

              {/* Editable Draft Cards */}
              <div className="space-y-2.5">
                {drafts.map((item) => {
                  const cat = categories.find((c) => c.id === item.categoryId) ?? categories[0];
                  const isRefund = item.type === 'refund';
                  return (
                    <div
                      key={item.tempId}
                      className={`rounded-2xl p-3 border transition-all ${
                        item.selected
                          ? 'bg-white border-[#EFE3D2] shadow-2xs'
                          : 'bg-[#F6EFE6] border-transparent opacity-60'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        {/* Select Toggle */}
                        <button
                          type="button"
                          onClick={() => updateDraft(item.tempId, { selected: !item.selected })}
                          className={`w-5 h-5 rounded-lg flex items-center justify-center border shrink-0 ${
                            item.selected
                              ? 'bg-[#E59B9A] border-[#E59B9A] text-white'
                              : 'bg-white border-[#D6C5B2]'
                          }`}
                        >
                          {item.selected && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                        </button>

                        {/* Type Toggle */}
                        <button
                          type="button"
                          onClick={() =>
                            updateDraft(item.tempId, {
                              type: isRefund ? 'expense' : 'refund',
                            })
                          }
                          className={`px-2 py-0.5 rounded-lg text-[11px] font-extrabold shrink-0 ${
                            isRefund
                              ? 'bg-[#ECF3E3] text-[#6D8C60]'
                              : 'bg-[#FFEAE2] text-[#C27472]'
                          }`}
                        >
                          {isRefund ? '退款' : '支出'}
                        </button>

                        {/* Note Input */}
                        <input
                          type="text"
                          value={item.note}
                          onChange={(e) => updateDraft(item.tempId, { note: e.target.value })}
                          placeholder="消费明细"
                          className="min-w-0 flex-1 text-[13px] font-extrabold text-[#544743] bg-transparent border-b border-transparent focus:border-[#E59B9A] focus:outline-none py-0.5"
                        />

                        {/* Amount Input */}
                        <div className="flex items-center bg-[#FAF3E8] rounded-xl px-2 py-1 shrink-0">
                          <span className="text-[12px] font-bold text-[#9A8577] mr-0.5">¥</span>
                          <input
                            type="number"
                            inputMode="decimal"
                            step="0.01"
                            value={item.amountYuan}
                            onChange={(e) =>
                              updateDraft(item.tempId, { amountYuan: e.target.value })
                            }
                            className="w-16 text-right text-[14px] font-black text-[#544743] bg-transparent tabular-nums focus:outline-none"
                          />
                        </div>

                        <button
                          type="button"
                          onClick={() => removeDraft(item.tempId)}
                          className="p-1 text-[#BBA899] hover:text-[#D95D5D]"
                          aria-label="删除条目"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>

                      {/* Bottom Row: Category Selector + Date/Time */}
                      <div className="mt-2.5 pt-2 border-t border-[#F6EFE5] flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5">
                          {cat && (
                            <span
                              className="w-6 h-6 rounded-lg flex items-center justify-center"
                              style={{ backgroundColor: cat.bgColor }}
                            >
                              <CategoryGlyph icon={cat.icon} color={cat.color} size={14} />
                            </span>
                          )}
                          <select
                            value={item.categoryId}
                            onChange={(e) =>
                              updateDraft(item.tempId, { categoryId: e.target.value })
                            }
                            className="text-[12px] font-bold text-[#5C4638] bg-[#FAF3E8] rounded-xl px-2 py-1 focus:outline-none"
                          >
                            {categories.map((c) => (
                              <option key={c.id} value={c.id}>
                                {c.name}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#9A7687] tabular-nums shrink-0">
                          <label className="relative overflow-hidden bg-[#FAF3E8] rounded-lg px-2 py-0.5 text-[#7D6656] cursor-pointer">
                            <span>{item.date.slice(5)}</span>
                            <input
                              type="date"
                              value={item.date}
                              onChange={(e) =>
                                e.target.value && updateDraft(item.tempId, { date: e.target.value })
                              }
                              className="absolute inset-0 w-full h-full min-w-0 opacity-0 cursor-pointer"
                            />
                          </label>
                          <span>{item.time}</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Footer Buttons */}
              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setDrafts([]);
                    setIsDemoMode(false);
                  }}
                  className="press-bouncy px-4 py-3 rounded-2xl bg-[#F2E8DA] text-[#7D6656] text-[13px] font-extrabold"
                >
                  重选截图
                </button>
                <button
                  type="button"
                  disabled={selectedDrafts.length === 0}
                  onClick={handleConfirmImport}
                  className="press-bouncy flex-1 py-3 rounded-2xl bg-[#E59B9A] text-white text-[14px] font-extrabold shadow-sm disabled:opacity-40"
                >
                  一键入账（{selectedDrafts.length} 笔）
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
