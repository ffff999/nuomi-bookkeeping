import React from 'react';
import type { CardThemeKey, CategoryIconKey } from '../types';

export type BearMood = 'happy' | 'calm' | 'warning' | 'sleepy';

/**
 * Harmonious muted crayon card palette inspired by the hand-drawn journal reference.
 */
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
    name: '软桃蜡笔',
    gradient: 'linear-gradient(135deg, #FCEAE6 0%, #F8DDD9 60%, #F5D5D2 100%)',
    textColor: '#584742',
    subTextColor: 'rgba(88, 71, 66, 0.72)',
    chipBg: 'rgba(255, 253, 249, 0.72)',
    border: '#E4C2BC',
  },
  'matcha-milk': {
    name: '嫩芽抹茶',
    gradient: 'linear-gradient(135deg, #EEF4E5 0%, #E1EBD2 100%)',
    textColor: '#4A5741',
    subTextColor: 'rgba(74, 87, 65, 0.72)',
    chipBg: 'rgba(255, 253, 249, 0.72)',
    border: '#C9D8B6',
  },
  'taro-latte': {
    name: '浅芋彩铅',
    gradient: 'linear-gradient(135deg, #F1ECF6 0%, #E5DCF0 100%)',
    textColor: '#554A61',
    subTextColor: 'rgba(85, 74, 97, 0.72)',
    chipBg: 'rgba(255, 253, 249, 0.72)',
    border: '#D5C7E4',
  },
  'butter-honey': {
    name: '鹅黄蜡笔',
    gradient: 'linear-gradient(135deg, #FCF5DC 0%, #F7EAC3 100%)',
    textColor: '#615238',
    subTextColor: 'rgba(97, 82, 56, 0.72)',
    chipBg: 'rgba(255, 253, 249, 0.75)',
    border: '#E6D4A1',
  },
  'sky-soda': {
    name: '雾蓝彩铅',
    gradient: 'linear-gradient(135deg, #EAF2F9 0%, #DCE8F4 100%)',
    textColor: '#435568',
    subTextColor: 'rgba(67, 85, 104, 0.72)',
    chipBg: 'rgba(255, 253, 249, 0.72)',
    border: '#C2D4E6',
  },
};

/* Muted, ultra-harmonious storybook colored-pencil swatches (zero glaring hues!) */
export const CATEGORY_COLOR_SWATCHES: Array<{ color: string; bgColor: string; label: string }> = [
  { color: '#C68478', bgColor: '#FBE8E4', label: '软桃粉' },
  { color: '#B7935B', bgColor: '#FAF1D9', label: '奶油黄' },
  { color: '#7896B2', bgColor: '#E7F0F7', label: '雾天蓝' },
  { color: '#8A9E72', bgColor: '#ECF2E2', label: '嫩芽绿' },
  { color: '#9D86AF', bgColor: '#F1EBF6', label: '浅香芋' },
  { color: '#C48A95', bgColor: '#FBEAEF', label: '樱花雾' },
  { color: '#759D9D', bgColor: '#E6F2F2', label: '青瓷青' },
  { color: '#B88D72', bgColor: '#F6EBE1', label: '焦糖杏' },
  { color: '#8E827B', bgColor: '#F1ECE8', label: '铅笔灰' },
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
 * Hand-Drawn Pencil & Crayon Little Fluffy Lamb Mascot
 * Directly inspired by the cozy hand-inked sheep & little crayon stars in the journal reference!
 */
export const CreamBearMascot: React.FC<{
  mood: BearMood;
  size?: number;
  className?: string;
}> = ({ mood, size = 72, className = '' }) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 128 124"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Tiny hand-drawn crayon yellow star sticker on top-left */}
      <path
        d="M17 24 L20.5 16.5 L24 23.5 L31.5 24.5 L26 29.8 L27.5 37 L20.8 33.4 L14.5 36.8 L15.8 29.6 L10.8 24.8 Z"
        fill="#F5E09D"
        stroke="#66554E"
        strokeWidth="2.1"
        strokeLinejoin="round"
      />

      {/* Droopy Cute Lamb Ears */}
      <ellipse
        cx="27"
        cy="63"
        rx="12"
        ry="7.5"
        transform="rotate(-22 27 63)"
        fill="#FFFBF5"
        stroke="#5E4F48"
        strokeWidth="2.8"
      />
      <ellipse
        cx="28"
        cy="64"
        rx="6"
        ry="3.2"
        transform="rotate(-22 28 64)"
        fill="#F6CFCB"
      />
      <ellipse
        cx="101"
        cy="63"
        rx="12"
        ry="7.5"
        transform="rotate(22 101 63)"
        fill="#FFFBF5"
        stroke="#5E4F48"
        strokeWidth="2.8"
      />
      <ellipse
        cx="100"
        cy="64"
        rx="6"
        ry="3.2"
        transform="rotate(22 100 64)"
        fill="#F6CFCB"
      />

      {/* Fluffy Cloud Wool Head Outline (hand-drawn sketchy cloud silhouette) */}
      <path
        d="M36 42 C32 29 45 20 57 25 C64 17 81 19 84 30 C96 29 103 42 97 53 C103 63 99 80 87 86 C82 96 67 99 58 94 C46 99 33 91 32 79 C24 72 25 53 36 42 Z"
        fill="#FFFDF9"
        stroke="#5E4F48"
        strokeWidth="2.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Cute Curly Wool Swirl on Forehead (just like reference lamb!) */}
      <path
        d="M61 36 C65 32 71 35 69 40 C67 44 61 43 62 39"
        stroke="#6B5A52"
        strokeWidth="2.3"
        strokeLinecap="round"
      />

      {/* Soft Crayon Peach Cheeks */}
      <ellipse
        cx="43"
        cy="69"
        rx="7"
        ry="4.2"
        fill={mood === 'warning' ? '#EE9E9A' : '#F6C2BE'}
        opacity="0.72"
      />
      <ellipse
        cx="85"
        cy="69"
        rx="7"
        ry="4.2"
        fill={mood === 'warning' ? '#EE9E9A' : '#F6C2BE'}
        opacity="0.72"
      />

      {/* Eyes by mood */}
      {mood === 'happy' && (
        <>
          <path
            d="M46 61 Q51 55 56 61"
            stroke="#544743"
            strokeWidth="2.8"
            strokeLinecap="round"
          />
          <path
            d="M72 61 Q77 55 82 61"
            stroke="#544743"
            strokeWidth="2.8"
            strokeLinecap="round"
          />
          {/* Second tiny crayon sparkle */}
          <path
            d="M107 26 L109 21 L111 26 L116 28 L111 30 L109 35 L107 30 L102 28 Z"
            fill="#F4C7C3"
            stroke="#66554E"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
        </>
      )}

      {mood === 'calm' && (
        <>
          <circle cx="51" cy="60" r="3.4" fill="#544743" />
          <circle cx="50" cy="58.9" r="1.1" fill="#FFFFFF" />
          <circle cx="77" cy="60" r="3.4" fill="#544743" />
          <circle cx="76" cy="58.9" r="1.1" fill="#FFFFFF" />
        </>
      )}

      {mood === 'warning' && (
        <>
          <circle cx="51" cy="61" r="3.3" fill="#544743" />
          <circle cx="77" cy="61" r="3.3" fill="#544743" />
          <path d="M46 53.5 L55 55.5" stroke="#6B5A52" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M82 53.5 L73 55.5" stroke="#6B5A52" strokeWidth="2.2" strokeLinecap="round" />
          <path
            d="M109 42 C109 42 114.5 49 114.5 52.5 C114.5 55.5 112 58 109 58 C106 58 103.5 55.5 103.5 52.5 C103.5 49 109 42 109 42 Z"
            fill="#C7DFEF"
            stroke="#66554E"
            strokeWidth="1.9"
          />
        </>
      )}

      {mood === 'sleepy' && (
        <>
          <path
            d="M46 61 Q51 65 56 61"
            stroke="#5E4F48"
            strokeWidth="2.6"
            strokeLinecap="round"
          />
          <path
            d="M72 61 Q77 65 82 61"
            stroke="#5E4F48"
            strokeWidth="2.6"
            strokeLinecap="round"
          />
          <text
            x="101"
            y="36"
            fill="#9B8B83"
            fontSize="12"
            fontWeight="800"
            fontFamily="ui-rounded, sans-serif"
          >
            z
          </text>
          <text
            x="109"
            y="26"
            fill="#B5A49B"
            fontSize="15"
            fontWeight="800"
            fontFamily="ui-rounded, sans-serif"
          >
            Z
          </text>
        </>
      )}

      {/* Tiny Hand-Drawn Mouth */}
      {mood === 'warning' ? (
        <path
          d="M59 74 Q64 70 69 74"
          stroke="#5E4F48"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
      ) : mood === 'sleepy' ? (
        <circle cx="64" cy="73" r="2.4" fill="#E8A9A4" />
      ) : (
        <path
          d="M58 70.5 Q61 74.5 64 71 Q67 74.5 70 70.5"
          stroke="#5E4F48"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
      )}

      {/* Little Sketchbook & Crayon Held at Bottom (signature detail from reference!) */}
      <rect
        x="34"
        y="85"
        width="23"
        height="27"
        rx="4"
        transform="rotate(-10 34 85)"
        fill="#F8E7C8"
        stroke="#5E4F48"
        strokeWidth="2.4"
      />
      <path d="M40 94 L51 92 M41 100 L49 99" stroke="#9B8472" strokeWidth="1.8" strokeLinecap="round" />
      {/* Tiny Crayon Pencil in Right Paw */}
      <path
        d="M84 91 L96 105 L91 109 L79 95 Z"
        fill="#F3B7B5"
        stroke="#5E4F48"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      {/* Cute Little Paws */}
      <ellipse cx="56" cy="95" rx="6" ry="5" fill="#FFFDF9" stroke="#5E4F48" strokeWidth="2.4" />
      <ellipse cx="80" cy="95" rx="6" ry="5" fill="#FFFDF9" stroke="#5E4F48" strokeWidth="2.4" />
    </svg>
  );
};

/**
 * Hand-drawn colored-pencil category glyphs with cozy soft-ink strokes.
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
    stroke: '#5E4F48',
    strokeWidth: 1.9,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
  };

  switch (icon) {
    case 'food':
      return (
        <svg {...common}>
          <path d="M4 12h16a7 7 0 0 1-14 0Z" fill={color} fillOpacity="0.45" />
          <path d="M4 12h16" />
          <path d="M9 19h6" />
          <path d="M9 7c0-1.2.8-2 .8-3" />
          <path d="M14.5 7c0-1.2.8-2 .8-3" />
        </svg>
      );
    case 'drink':
      return (
        <svg {...common}>
          <path
            d="M7 9h10l-1.2 10a2 2 0 0 1-2 1.8h-3.6a2 2 0 0 1-2-1.8L7 9Z"
            fill={color}
            fillOpacity="0.42"
          />
          <path d="M6 9h12" />
          <path d="M12 9V4l3-1" />
          <circle cx="10.5" cy="16.5" r="0.9" fill="#5E4F48" />
          <circle cx="13.8" cy="15.2" r="0.9" fill="#5E4F48" />
        </svg>
      );
    case 'transport':
      return (
        <svg {...common}>
          <rect x="4" y="5" width="16" height="12" rx="4" fill={color} fillOpacity="0.42" />
          <path d="M4 12h16" />
          <circle cx="8" cy="15" r="1" fill="#5E4F48" />
          <circle cx="16" cy="15" r="1" fill="#5E4F48" />
          <path d="M7 17l-1.5 2.5M17 17l1.5 2.5" />
        </svg>
      );
    case 'shopping':
      return (
        <svg {...common}>
          <path
            d="M6 8h12l1 11a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2L6 8Z"
            fill={color}
            fillOpacity="0.42"
          />
          <path d="M9 8V6a3 3 0 0 1 6 0v2" />
          <path d="M10 13a2 2 0 0 0 4 0" />
        </svg>
      );
    case 'daily':
      return (
        <svg {...common}>
          <rect x="5" y="7" width="14" height="13" rx="3.5" fill={color} fillOpacity="0.42" />
          <path d="M9 7V5.5A1.5 1.5 0 0 1 10.5 4h3A1.5 1.5 0 0 1 15 5.5V7" />
          <path d="M9 13h6" />
          <path d="M12 10v6" />
        </svg>
      );
    case 'home':
      return (
        <svg {...common}>
          <path d="M4 11.5L12 5l8 6.5" />
          <path
            d="M6.5 10.5V19a1.5 1.5 0 0 0 1.5 1.5h8a1.5 1.5 0 0 0 1.5-1.5v-8.5"
            fill={color}
            fillOpacity="0.42"
          />
          <path d="M10 20.5v-5a2 2 0 0 1 4 0v5" />
        </svg>
      );
    case 'fun':
      return (
        <svg {...common}>
          <rect x="3.5" y="7.5" width="17" height="10" rx="5" fill={color} fillOpacity="0.42" />
          <path d="M8 10.5v4M6 12.5h4" />
          <circle cx="15.2" cy="11.5" r="0.9" fill="#5E4F48" />
          <circle cx="17.2" cy="13.5" r="0.9" fill="#5E4F48" />
        </svg>
      );
    case 'health':
      return (
        <svg {...common}>
          <path
            d="M12 20s-7-4.5-7-9.6A4.4 4.4 0 0 1 12 7a4.4 4.4 0 0 1 7 3.4C19 15.5 12 20 12 20Z"
            fill={color}
            fillOpacity="0.42"
          />
          <path d="M12 10v4M10 12h4" />
        </svg>
      );
    case 'beauty':
      return (
        <svg {...common}>
          <path
            d="M12 3l1.8 4.8L18.5 9.5l-4.7 1.7L12 16l-1.8-4.8-4.7-1.7 4.7-1.7L12 3Z"
            fill={color}
            fillOpacity="0.48"
          />
          <circle cx="18" cy="18" r="1.4" fill="#5E4F48" />
          <circle cx="6" cy="17.5" r="1" fill="#5E4F48" />
        </svg>
      );
    case 'pet':
      return (
        <svg {...common}>
          <circle cx="7.5" cy="9" r="1.5" fill="#5E4F48" />
          <circle cx="12" cy="7.2" r="1.5" fill="#5E4F48" />
          <circle cx="16.5" cy="9" r="1.5" fill="#5E4F48" />
          <path
            d="M7.5 16.5c0-2.5 2-4.2 4.5-4.2s4.5 1.7 4.5 4.2c0 1.6-1.3 2.5-2.8 2.5-1 0-1.3-.4-1.7-.4s-.7.4-1.7.4c-1.5 0-2.8-.9-2.8-2.5Z"
            fill={color}
            fillOpacity="0.45"
          />
        </svg>
      );
    case 'study':
      return (
        <svg {...common}>
          <path
            d="M4.5 6.5A2.5 2.5 0 0 1 7 4h11.5v15H7a2.5 2.5 0 0 0-2.5 2V6.5Z"
            fill={color}
            fillOpacity="0.42"
          />
          <path d="M7 19h11.5" />
          <path d="M9 8.5h6M9 12h4" />
        </svg>
      );
    case 'gift':
      return (
        <svg {...common}>
          <rect x="4" y="9" width="16" height="11" rx="2.5" fill={color} fillOpacity="0.42" />
          <path d="M12 9v11M4 13h16" />
          <path d="M12 9C12 6 8.5 4.5 7.5 6.5S10 9 12 9Zm0 0c0-3 3.5-4.5 4.5-2.5S14 9 12 9Z" />
        </svg>
      );
    case 'travel':
      return (
        <svg {...common}>
          <rect x="6" y="7" width="12" height="13" rx="3" fill={color} fillOpacity="0.42" />
          <path d="M9.5 7V5a1.5 1.5 0 0 1 1.5-1.5h2A1.5 1.5 0 0 1 14.5 5v2" />
          <path d="M10 11v5M14 11v5" />
        </svg>
      );
    default:
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="8" fill={color} fillOpacity="0.42" />
          <circle cx="9" cy="12" r="1" fill="#5E4F48" />
          <circle cx="12" cy="12" r="1" fill="#5E4F48" />
          <circle cx="15" cy="12" r="1" fill="#5E4F48" />
        </svg>
      );
  }
};
