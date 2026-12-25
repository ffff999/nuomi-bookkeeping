import React from 'react';
import type { CardThemeKey, CategoryIconKey } from '../types';

export type BearMood = 'happy' | 'calm' | 'warning' | 'sleepy';

export const CARD_THEMES: Record<
  CardThemeKey,
  {
    name: string;
    gradient: string;
    textColor: string;
    subTextColor: string;
    chipBg: string;
    border: string;
  }
> = {
  'cream-peach': {
    name: '蜜桃奶霜',
    gradient: 'linear-gradient(135deg, #FFE4D4 0%, #FFD0BE 55%, #F8BCAC 100%)',
    textColor: '#5B3427',
    subTextColor: 'rgba(91, 52, 39, 0.72)',
    chipBg: 'rgba(255, 255, 255, 0.56)',
    border: '#F5C4B2',
  },
  'matcha-milk': {
    name: '抹茶牛乳',
    gradient: 'linear-gradient(135deg, #E2F3E4 0%, #CBE7D0 55%, #B8DBBE 100%)',
    textColor: '#2D4F38',
    subTextColor: 'rgba(45, 79, 56, 0.72)',
    chipBg: 'rgba(255, 255, 255, 0.56)',
    border: '#B8DBBE',
  },
  'taro-latte': {
    name: '香芋波波',
    gradient: 'linear-gradient(135deg, #EFE5FA 0%, #DFCEF5 55%, #D2BDEE 100%)',
    textColor: '#483264',
    subTextColor: 'rgba(72, 50, 100, 0.72)',
    chipBg: 'rgba(255, 255, 255, 0.56)',
    border: '#D5C0F0',
  },
  'butter-honey': {
    name: '蜂蜜黄油',
    gradient: 'linear-gradient(135deg, #FFF1CC 0%, #FDE2A4 55%, #F8D384 100%)',
    textColor: '#5E431A',
    subTextColor: 'rgba(94, 67, 26, 0.72)',
    chipBg: 'rgba(255, 255, 255, 0.58)',
    border: '#F4CE80',
  },
  'sky-soda': {
    name: '海盐苏打',
    gradient: 'linear-gradient(135deg, #E1F1FF 0%, #C8E4FD 55%, #B4D8FA 100%)',
    textColor: '#284A6A',
    subTextColor: 'rgba(40, 74, 106, 0.72)',
    chipBg: 'rgba(255, 255, 255, 0.56)',
    border: '#B8D9F8',
  },
};

export const CATEGORY_COLOR_SWATCHES: Array<{ color: string; bgColor: string; label: string }> = [
  { color: '#D97757', bgColor: '#FFE8DC', label: '蜜桃橙' },
  { color: '#C97A8B', bgColor: '#FCE4EC', label: '草莓粉' },
  { color: '#5A8EC9', bgColor: '#E1F0FF', label: '苏打蓝' },
  { color: '#9D75CB', bgColor: '#EFE6FA', label: '香芋紫' },
  { color: '#5FA687', bgColor: '#DFF4EA', label: '薄荷绿' },
  { color: '#C79246', bgColor: '#FFF0D4', label: '蜂蜜黄' },
  { color: '#D9729D', bgColor: '#FFE3F0', label: '樱花粉' },
  { color: '#5CA5A8', bgColor: '#DFF3F4', label: '青柠青' },
  { color: '#8F8275', bgColor: '#EFEAE2', label: '燕麦灰' },
];

export const CATEGORY_ICON_KEYS: Array<{ key: CategoryIconKey; label: string }> = [
  { key: 'food', label: '餐饮' },
  { key: 'drink', label: '饮品' },
  { key: 'transport', label: '交通' },
  { key: 'shopping', label: '购物' },
  { key: 'daily', label: '日用' },
  { key: 'home', label: '居家' },
  { key: 'fun', label: '娱乐' },
  { key: 'health', label: '医疗' },
  { key: 'beauty', label: '美妆' },
  { key: 'pet', label: '宠物' },
  { key: 'study', label: '学习' },
  { key: 'gift', label: '人情' },
  { key: 'travel', label: '旅行' },
  { key: 'other', label: '其他' },
];

/**
 * Cute Cream Bear Mascot that reacts to daily spending & budget state.
 */
export const CreamBearMascot: React.FC<{
  mood: BearMood;
  size?: number;
  className?: string;
}> = ({ mood, size = 68, className = '' }) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Ears */}
      <circle cx="32" cy="34" r="15" fill="#E3AF88" />
      <circle cx="32" cy="34" r="8" fill="#F9D5BD" />
      <circle cx="88" cy="34" r="15" fill="#E3AF88" />
      <circle cx="88" cy="34" r="8" fill="#F9D5BD" />

      {/* Head */}
      <ellipse cx="60" cy="64" rx="40" ry="35" fill="#F2C7A2" />
      {/* Snout */}
      <ellipse cx="60" cy="71" rx="18" ry="13.5" fill="#FFF8EE" />

      {/* Cheeks */}
      <ellipse
        cx="33"
        cy="68"
        rx="7"
        ry="4.2"
        fill={mood === 'warning' ? '#FF8787' : '#FFA6A6'}
        opacity={mood === 'warning' ? 0.7 : 0.55}
      />
      <ellipse
        cx="87"
        cy="68"
        rx="7"
        ry="4.2"
        fill={mood === 'warning' ? '#FF8787' : '#FFA6A6'}
        opacity={mood === 'warning' ? 0.7 : 0.55}
      />

      {/* Eyes by mood */}
      {mood === 'happy' && (
        <>
          <path
            d="M38 59 Q44 52 50 59"
            stroke="#4D3629"
            strokeWidth="3.4"
            strokeLinecap="round"
          />
          <path
            d="M70 59 Q76 52 82 59"
            stroke="#4D3629"
            strokeWidth="3.4"
            strokeLinecap="round"
          />
          {/* Little gold sparkle */}
          <path
            d="M101 24 L103 18 L105 24 L111 26 L105 28 L103 34 L101 28 L95 26 Z"
            fill="#F6BE58"
          />
        </>
      )}

      {mood === 'calm' && (
        <>
          <circle cx="44" cy="58" r="4" fill="#4D3629" />
          <circle cx="42.7" cy="56.7" r="1.4" fill="#FFFFFF" />
          <circle cx="76" cy="58" r="4" fill="#4D3629" />
          <circle cx="74.7" cy="56.7" r="1.4" fill="#FFFFFF" />
        </>
      )}

      {mood === 'warning' && (
        <>
          <circle cx="44" cy="59" r="3.8" fill="#4D3629" />
          <circle cx="76" cy="59" r="3.8" fill="#4D3629" />
          {/* Worried brows */}
          <path d="M38 51 L48 53" stroke="#6E4D3B" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M82 51 L72 53" stroke="#6E4D3B" strokeWidth="2.4" strokeLinecap="round" />
          {/* Cute sweat drop */}
          <path
            d="M99 44 C99 44 105 52 105 56 C105 59.3 102.3 62 99 62 C95.7 62 93 59.3 93 56 C93 52 99 44 99 44 Z"
            fill="#8CC8F5"
          />
        </>
      )}

      {mood === 'sleepy' && (
        <>
          <path
            d="M38 58 Q44 63 50 58"
            stroke="#4D3629"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <path
            d="M70 58 Q76 63 82 58"
            stroke="#4D3629"
            strokeWidth="3"
            strokeLinecap="round"
          />
          {/* Floating Zzz */}
          <text
            x="92"
            y="34"
            fill="#C79F7D"
            fontSize="13"
            fontWeight="800"
            fontFamily="ui-rounded, sans-serif"
          >
            z
          </text>
          <text
            x="101"
            y="24"
            fill="#D8B698"
            fontSize="16"
            fontWeight="800"
            fontFamily="ui-rounded, sans-serif"
          >
            Z
          </text>
        </>
      )}

      {/* Nose */}
      <ellipse cx="60" cy="66.5" rx="4.6" ry="3.4" fill="#593D2D" />

      {/* Mouth */}
      {mood === 'warning' ? (
        <path
          d="M54 76 Q60 72 66 76"
          stroke="#593D2D"
          strokeWidth="2.6"
          strokeLinecap="round"
        />
      ) : mood === 'sleepy' ? (
        <circle cx="60" cy="75" r="2.8" fill="#E89386" />
      ) : (
        <path
          d="M53 73 Q60 79 67 73"
          stroke="#593D2D"
          strokeWidth="2.8"
          strokeLinecap="round"
        />
      )}
    </svg>
  );
};

/**
 * Cute soft-line category icon inside pastel sticker tile.
 */
export const CategoryGlyph: React.FC<{
  icon: CategoryIconKey;
  color: string;
  size?: number;
}> = ({ icon, color, size = 20 }) => {
  const common = {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: color,
    strokeWidth: 2.1,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
  };

  switch (icon) {
    case 'food':
      return (
        <svg {...common}>
          <path d="M4 12h16a7 7 0 0 1-14 0Z" fill={color} fillOpacity="0.16" />
          <path d="M4 12h16" />
          <path d="M9 19h6" />
          <path d="M9 7c0-1.2.8-2 .8-3" />
          <path d="M14.5 7c0-1.2.8-2 .8-3" />
        </svg>
      );
    case 'drink':
      return (
        <svg {...common}>
          <path d="M7 9h10l-1.2 10a2 2 0 0 1-2 1.8h-3.6a2 2 0 0 1-2-1.8L7 9Z" fill={color} fillOpacity="0.16" />
          <path d="M6 9h12" />
          <path d="M12 9V4l3-1" />
          <circle cx="10.5" cy="16.5" r="0.9" fill={color} />
          <circle cx="13.8" cy="15.2" r="0.9" fill={color} />
        </svg>
      );
    case 'transport':
      return (
        <svg {...common}>
          <rect x="4" y="5" width="16" height="12" rx="4" fill={color} fillOpacity="0.15" />
          <path d="M4 12h16" />
          <circle cx="8" cy="15" r="1" fill={color} />
          <circle cx="16" cy="15" r="1" fill={color} />
          <path d="M7 17l-1.5 2.5M17 17l1.5 2.5" />
        </svg>
      );
    case 'shopping':
      return (
        <svg {...common}>
          <path d="M6 8h12l1 11a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2L6 8Z" fill={color} fillOpacity="0.16" />
          <path d="M9 8V6a3 3 0 0 1 6 0v2" />
          <path d="M10 13a2 2 0 0 0 4 0" />
        </svg>
      );
    case 'daily':
      return (
        <svg {...common}>
          <rect x="5" y="7" width="14" height="13" rx="3.5" fill={color} fillOpacity="0.15" />
          <path d="M9 7V5.5A1.5 1.5 0 0 1 10.5 4h3A1.5 1.5 0 0 1 15 5.5V7" />
          <path d="M9 13h6" />
          <path d="M12 10v6" />
        </svg>
      );
    case 'home':
      return (
        <svg {...common}>
          <path d="M4 11.5L12 5l8 6.5" />
          <path d="M6.5 10.5V19a1.5 1.5 0 0 0 1.5 1.5h8a1.5 1.5 0 0 0 1.5-1.5v-8.5" fill={color} fillOpacity="0.14" />
          <path d="M10 20.5v-5a2 2 0 0 1 4 0v5" />
        </svg>
      );
    case 'fun':
      return (
        <svg {...common}>
          <rect x="3.5" y="7.5" width="17" height="10" rx="5" fill={color} fillOpacity="0.16" />
          <path d="M8 10.5v4M6 12.5h4" />
          <circle cx="15.2" cy="11.5" r="0.9" fill={color} />
          <circle cx="17.2" cy="13.5" r="0.9" fill={color} />
        </svg>
      );
    case 'health':
      return (
        <svg {...common}>
          <path
            d="M12 20s-7-4.5-7-9.6A4.4 4.4 0 0 1 12 7a4.4 4.4 0 0 1 7 3.4C19 15.5 12 20 12 20Z"
            fill={color}
            fillOpacity="0.16"
          />
          <path d="M12 10v4M10 12h4" />
        </svg>
      );
    case 'beauty':
      return (
        <svg {...common}>
          <path d="M12 3l1.8 4.8L18.5 9.5l-4.7 1.7L12 16l-1.8-4.8-4.7-1.7 4.7-1.7L12 3Z" fill={color} fillOpacity="0.18" />
          <circle cx="18" cy="18" r="1.5" fill={color} />
          <circle cx="6" cy="17.5" r="1" fill={color} />
        </svg>
      );
    case 'pet':
      return (
        <svg {...common}>
          <circle cx="7.5" cy="9" r="1.6" fill={color} />
          <circle cx="12" cy="7.2" r="1.6" fill={color} />
          <circle cx="16.5" cy="9" r="1.6" fill={color} />
          <path d="M7.5 16.5c0-2.5 2-4.2 4.5-4.2s4.5 1.7 4.5 4.2c0 1.6-1.3 2.5-2.8 2.5-1 0-1.3-.4-1.7-.4s-.7.4-1.7.4c-1.5 0-2.8-.9-2.8-2.5Z" fill={color} fillOpacity="0.18" />
        </svg>
      );
    case 'study':
      return (
        <svg {...common}>
          <path d="M4.5 6.5A2.5 2.5 0 0 1 7 4h11.5v15H7a2.5 2.5 0 0 0-2.5 2V6.5Z" fill={color} fillOpacity="0.15" />
          <path d="M7 19h11.5" />
          <path d="M9 8.5h6M9 12h4" />
        </svg>
      );
    case 'gift':
      return (
        <svg {...common}>
          <rect x="4" y="9" width="16" height="11" rx="2.5" fill={color} fillOpacity="0.15" />
          <path d="M12 9v11M4 13h16" />
          <path d="M12 9C12 6 8.5 4.5 7.5 6.5S10 9 12 9Zm0 0c0-3 3.5-4.5 4.5-2.5S14 9 12 9Z" />
        </svg>
      );
    case 'travel':
      return (
        <svg {...common}>
          <rect x="6" y="7" width="12" height="13" rx="3" fill={color} fillOpacity="0.15" />
          <path d="M9.5 7V5a1.5 1.5 0 0 1 1.5-1.5h2A1.5 1.5 0 0 1 14.5 5v2" />
          <path d="M10 11v5M14 11v5" />
        </svg>
      );
    default:
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="8" fill={color} fillOpacity="0.15" />
          <circle cx="9" cy="12" r="1" fill={color} />
          <circle cx="12" cy="12" r="1" fill={color} />
          <circle cx="15" cy="12" r="1" fill={color} />
        </svg>
      );
  }
};
