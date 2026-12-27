import type { AiProviderPreset, AiVisionConfig, Category, ParsedBillDraft } from '../types';
import { getCurrentTimeStr, getTodayStr } from './date';
import { generateId } from './storage';

export interface ProviderPresetInfo {
  preset: AiProviderPreset;
  label: string;
  badge: string;
  baseUrl: string;
  defaultModel: string;
  suggestedModels?: string[];
  hint: string;
}

export const AI_PROVIDER_PRESETS: ProviderPresetInfo[] = [
  {
    preset: 'dashscope',
    label: '通义千问 DashScope',
    badge: '首选 · 中文账单最准',
    baseUrl: 'https://dashscope.aliyuncs.com/compatible-mode/v1',
    defaultModel: 'qwen3-vl-plus',
    suggestedModels: ['qwen3-vl-plus', 'qwen3-vl-flash', 'qwen-vl-max-latest'],
    hint: 'bailian.console.aliyun.com 支付宝扫码开通（选华北2北京），推荐 qwen3-vl-plus（最准）或 qwen3-vl-flash（极速省钱）',
  },
  {
    preset: 'siliconflow',
    label: '硅基流动 SiliconFlow',
    badge: '千问72B · 极速直连',
    baseUrl: 'https://api.siliconflow.cn/v1',
    defaultModel: 'Qwen/Qwen2.5-VL-72B-Instruct',
    suggestedModels: ['Qwen/Qwen2.5-VL-72B-Instruct', 'Qwen/Qwen2.5-VL-32B-Instruct'],
    hint: 'siliconflow.cn 手机号注册即送体验额度，千问 72B 视觉模型对微信/银行中文账单识别极准，国内免梯子直连',
  },
  {
    preset: 'gemini',
    label: 'Google Gemini',
    badge: '多模态高速',
    baseUrl: 'https://generativelanguage.googleapis.com/v1beta/openai',
    defaultModel: 'gemini-2.0-flash',
    suggestedModels: ['gemini-2.0-flash', 'gemini-2.5-flash'],
    hint: 'Google AI Studio API Key，支持直连（国内网络需配合代理使用）',
  },
  {
    preset: 'custom',
    label: '自定义 OpenAI 兼容接口',
    badge: '灵活自配',
    baseUrl: '',
    defaultModel: '',
    hint: '填写任意支持浏览器跨域的 OpenAI 兼容 /chat/completions 多模态接口',
  },
];

/**
 * Compress an uploaded screenshot to a crisp JPEG data URL (max 1440px)
 * so iPhone high-DPI screenshots upload fast and stay within token limits.
 */
export async function compressImageToDataUrl(file: File, maxDim = 1440): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('读取图片失败'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('图片解码失败，请上传 PNG/JPG/WebP 截图'));
      img.onload = () => {
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          const ratio = Math.min(maxDim / width, maxDim / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('浏览器画布初始化失败'));
          return;
        }
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.84));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

function extractJsonArray(rawText: string): unknown[] {
  const trimmed = rawText.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : trimmed;
  const start = candidate.indexOf('[');
  const end = candidate.lastIndexOf(']');
  if (start === -1 || end === -1 || end <= start) {
    throw new Error('模型未返回有效的账单 JSON 列表，请换一张更清晰的账单截图重试。');
  }
  const parsed = JSON.parse(candidate.slice(start, end + 1));
  if (!Array.isArray(parsed)) {
    throw new Error('模型返回结构异常');
  }
  return parsed;
}

export async function recognizeBillsFromScreenshots(params: {
  imageDataUrls: string[];
  categories: Category[];
  fallbackDate: string;
  config: AiVisionConfig;
  extraInstruction?: string;
}): Promise<ParsedBillDraft[]> {
  const { imageDataUrls, categories, fallbackDate, config, extraInstruction } = params;

  if (!config.apiKey.trim()) {
    throw new Error('请先填入 AI 视觉模型的 API Key');
  }
  if (!config.baseUrl.trim() || !config.model.trim()) {
    throw new Error('请完善接口地址（Base URL）和模型名称');
  }

  const categoryCatalog = categories
    .map((c) => `- id: "${c.id}", 名称: "${c.name}"`)
    .join('\n');

  const todayStr = getTodayStr();
  const trimmedInstruction = extraInstruction?.trim() || '';
  const extraRuleBlock = trimmedInstruction
    ? `\n\n【用户特别筛选与记账要求（最高优先级，必须严格遵守）】：\n${trimmedInstruction}\n（日期参考：今天是 ${todayStr}，当前账本查看日期是 ${fallbackDate}。若用户指定了日期范围如“只记今天”或“只记昨天”，请严格只保留符合日期的记录，完全剔除其他日期的流水，避免重复记账。）`
    : '';

  const fallbackCatId =
    categories.find((c) => c.id === 'other')?.id ??
    categories[categories.length - 1]?.id ??
    'other';

  const prompt = `你是一个极度精准的中文银行卡/微信/支付宝账单截图识别助手。
请仔细阅读用户上传的 ${imageDataUrls.length} 张账单截图，提取其中符合要求的消费支出或退款记录（忽略广告、余额汇总行、标题栏）。${extraRuleBlock}

用户的支出大类列表如下（必须严格从下面选择最匹配的 id）：
${categoryCatalog}

输出要求：
1. 仅输出一个纯 JSON 数组，不要输出任何额外解释文字。
2. 数组中每条记录包含字段：
   - "type": "expense"（支出）或 "refund"（退款/退货/转入冲减）
   - "amount": 正数数字（元，保留最多两位小数，例如 28.5）
   - "categoryId": 上述大类列表中的某个 id（拿不准时填 "${fallbackCatId}"）
   - "note": 简洁清晰的商户名或消费明细（例如 "瑞幸咖啡"、"美团外卖"、"地铁出行"，不超过18字）
   - "date": "YYYY-MM-DD"（如果截图只显示月-日，年份默认取 ${fallbackDate.slice(0, 4)}；若截图无日期则填 "${fallbackDate}"）
   - "time": "HH:mm"（24小时制，截图无具体时间则填 "${getCurrentTimeStr()}"）
3. 如果截图中没有符合要求的消费/退款记录，返回 []。`;

  const endpoint = `${config.baseUrl.replace(/\/+$/, '')}/chat/completions`;
  const userContent = [
    { type: 'text', text: prompt },
    ...imageDataUrls.map((url) => ({
      type: 'image_url',
      image_url: { url },
    })),
  ];

  let res: Response;
  try {
    res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${config.apiKey.trim()}`,
      },
      body: JSON.stringify({
        model: config.model.trim(),
        temperature: 0.1,
        messages: [
          {
            role: 'user',
            content: userContent,
          },
        ],
      }),
    });
  } catch {
    throw new Error(
      '网络请求被拦截或连接失败（可能是跨域 CORS 限制或网络波动）。推荐切换使用「通义千问 DashScope」或「硅基流动」预设。',
    );
  }

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`接口返回错误 (${res.status})：${errText.slice(0, 160) || res.statusText}`);
  }

  const data = (await res.json()) as {
    choices?: Array<{ message?: { content?: string | Array<{ text?: string }> } }>;
  };

  const rawContent = data.choices?.[0]?.message?.content;
  const text =
    typeof rawContent === 'string'
      ? rawContent
      : Array.isArray(rawContent)
        ? rawContent.map((p) => p.text ?? '').join('\n')
        : '';

  const items = extractJsonArray(text);
  const validCatIds = new Set(categories.map((c) => c.id));

  const drafts: ParsedBillDraft[] = [];
  for (const item of items) {
    if (!item || typeof item !== 'object') continue;
    const obj = item as Record<string, unknown>;
    const amt = Number(obj.amount);
    if (!Number.isFinite(amt) || amt <= 0) continue;

    const rawCat = String(obj.categoryId ?? '');
    const categoryId = validCatIds.has(rawCat) ? rawCat : fallbackCatId;
    const rawDate = String(obj.date ?? '');
    const date = /^\d{4}-\d{2}-\d{2}$/.test(rawDate) ? rawDate : fallbackDate;
    const rawTime = String(obj.time ?? '');
    const time = /^\d{2}:\d{2}$/.test(rawTime) ? rawTime : getCurrentTimeStr();

    drafts.push({
      tempId: generateId(),
      selected: true,
      type: obj.type === 'refund' ? 'refund' : 'expense',
      amountYuan: amt.toFixed(2).replace(/\.00$/, '').replace(/(\.\d)0$/, '$1'),
      categoryId,
      note: String(obj.note ?? '').trim().slice(0, 24),
      date,
      time,
    });
  }

  return drafts;
}

export function getDemoBillDrafts(categories: Category[], targetDate: string): ParsedBillDraft[] {
  const findCat = (preferred: string) =>
    categories.find((c) => c.id === preferred)?.id ?? categories[0]?.id ?? 'other';

  return [
    {
      tempId: generateId(),
      selected: true,
      type: 'expense',
      amountYuan: '19.8',
      categoryId: findCat('drink'),
      note: '瑞幸咖啡 · 生椰拿铁',
      date: targetDate,
      time: '09:18',
    },
    {
      tempId: generateId(),
      selected: true,
      type: 'expense',
      amountYuan: '36.5',
      categoryId: findCat('food'),
      note: '午餐 · 番茄肥牛米线',
      date: targetDate,
      time: '12:26',
    },
    {
      tempId: generateId(),
      selected: true,
      type: 'expense',
      amountYuan: '6',
      categoryId: findCat('transport'),
      note: '地铁出行刷卡',
      date: targetDate,
      time: '18:12',
    },
    {
      tempId: generateId(),
      selected: true,
      type: 'refund',
      amountYuan: '12',
      categoryId: findCat('shopping'),
      note: '退货运费险赔付',
      date: targetDate,
      time: '19:40',
    },
  ];
}
