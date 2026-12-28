import React from 'react';
import type { BrandId, PrizeIconKey, PrizeItem } from '../types';

export type MascotMood = 'idle' | 'happy' | 'excited' | 'oops';

interface MascotProps {
  className?: string;
  mood?: MascotMood;
  size?: number;
}

/**
 * 새로 (SAERO) 마스코트: 새로구미 (스타일리시한 민트 구미호 캐릭터)
 */
export const SaerogumiMascot: React.FC<MascotProps> = ({ className = '', mood = 'idle', size = 140 }) => {
  const isExcited = mood === 'excited' || mood === 'happy';
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 180 180"
      fill="none"
      className={`${isExcited ? 'anim-hop' : 'anim-float'} ${className}`}
      aria-label="새로구미 캐릭터"
    >
      <defs>
        <linearGradient id="saeroTailGrad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#99F6E4" />
          <stop offset="60%" stopColor="#2DD4BF" />
          <stop offset="100%" stopColor="#0D9488" />
        </linearGradient>
        <linearGradient id="saeroFurGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#CCFBF1" />
        </linearGradient>
      </defs>

      {/* Swaying multi-tails */}
      <g className="anim-tail">
        <path
          d="M90 128 C132 132 162 110 156 76 C150 96 130 96 116 108 Z"
          fill="url(#saeroTailGrad)"
          stroke="#0F766E"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
        <path
          d="M150 82 C154 78 158 76 156 76 C154 88 146 92 140 93 Z"
          fill="#FFFFFF"
        />
      </g>
      <g className="anim-tail-alt">
        <path
          d="M90 128 C48 132 18 110 24 76 C30 96 50 96 64 108 Z"
          fill="url(#saeroTailGrad)"
          stroke="#0F766E"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
        <path
          d="M30 82 C26 78 22 76 24 76 C26 88 34 92 40 93 Z"
          fill="#FFFFFF"
        />
      </g>
      <g className="anim-tail">
        <path
          d="M90 132 C126 148 156 142 160 116 C146 124 126 118 106 124 Z"
          fill="#5EEAD4"
          stroke="#0F766E"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
      </g>

      {/* Soft ground shadow */}
      <ellipse cx="90" cy="160" rx="34" ry="8" fill="#0F766E" opacity="0.14" />

      {/* Body */}
      <path
        d="M62 114 C60 144 68 154 90 154 C112 154 120 144 118 114 Z"
        fill="url(#saeroFurGrad)"
        stroke="#134E4A"
        strokeWidth="3"
      />
      {/* Traditional-modern mint ribbon collar */}
      <path d="M67 118 Q90 130 113 118 L110 128 Q90 138 70 128 Z" fill="#0D9488" />
      <circle cx="90" cy="130" r="6" fill="#2DD4BF" stroke="#134E4A" strokeWidth="2" />
      <path d="M87 135 L82 146 M93 135 L98 146" stroke="#0D9488" strokeWidth="3.5" strokeLinecap="round" />

      {/* Left Ear */}
      <g className="anim-ear">
        <path
          d="M52 72 L40 24 L76 48 Z"
          fill="#FFFFFF"
          stroke="#134E4A"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        <path d="M52 62 L45 36 L67 51 Z" fill="#2DD4BF" />
      </g>
      {/* Right Ear */}
      <path
        d="M128 72 L140 24 L104 48 Z"
        fill="#FFFFFF"
        stroke="#134E4A"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <path d="M128 62 L135 36 L113 51 Z" fill="#2DD4BF" />

      {/* Fox Head */}
      <path
        d="M90 42 C122 42 140 66 138 92 C136 116 114 124 90 124 C66 124 44 116 42 92 C40 66 58 42 90 42 Z"
        fill="url(#saeroFurGrad)"
        stroke="#134E4A"
        strokeWidth="3"
      />

      {/* Mint forehead crest mark */}
      <path d="M90 50 L95 60 L90 66 L85 60 Z" fill="#0D9488" />
      <circle cx="90" cy="58" r="2" fill="#CCFBF1" />

      {/* Blush cheeks */}
      <ellipse cx="60" cy="96" rx="9" ry="5" fill="#5EEAD4" opacity="0.65" />
      <ellipse cx="120" cy="96" rx="9" ry="5" fill="#5EEAD4" opacity="0.65" />

      {/* Eyes */}
      <g className={mood === 'idle' ? 'anim-blink' : ''}>
        {mood === 'excited' || mood === 'happy' ? (
          <>
            <path d="M64 84 Q72 74 80 84" stroke="#134E4A" strokeWidth="4" strokeLinecap="round" fill="none" />
            <path d="M100 84 Q108 74 116 84" stroke="#134E4A" strokeWidth="4" strokeLinecap="round" fill="none" />
          </>
        ) : mood === 'oops' ? (
          <>
            <path d="M65 80 L77 88 M77 80 L65 88" stroke="#134E4A" strokeWidth="3.5" strokeLinecap="round" />
            <path d="M103 80 L115 88 M115 80 L103 88" stroke="#134E4A" strokeWidth="3.5" strokeLinecap="round" />
          </>
        ) : (
          <>
            <ellipse cx="72" cy="83" rx="6.5" ry="7.5" fill="#134E4A" />
            <ellipse cx="108" cy="83" rx="6.5" ry="7.5" fill="#134E4A" />
            <circle cx="74" cy="80" r="2.4" fill="#FFFFFF" />
            <circle cx="110" cy="80" r="2.4" fill="#FFFFFF" />
          </>
        )}
      </g>

      {/* Nose & Mouth */}
      <path d="M86 94 L94 94 L90 99 Z" fill="#134E4A" />
      {mood === 'oops' ? (
        <ellipse cx="90" cy="107" rx="6" ry="4" fill="#0F766E" />
      ) : (
        <path
          d="M82 103 Q86 109 90 103 Q94 109 98 103"
          stroke="#134E4A"
          strokeWidth="2.8"
          strokeLinecap="round"
          fill="none"
        />
      )}

      {/* Sparkle stars when excited */}
      {isExcited && (
        <g>
          <path d="M28 42 L31 49 L38 52 L31 55 L28 62 L25 55 L18 52 L25 49 Z" fill="#2DD4BF" />
          <path d="M154 34 L156 40 L162 42 L156 44 L154 50 L152 44 L146 42 L152 40 Z" fill="#0D9488" />
        </g>
      )}
    </svg>
  );
};

/**
 * 레몬진 (LEMONJIN) 마스코트: 레몬톡 (탄산 기포 통통 레몬 캐릭터)
 */
export const LemontokMascot: React.FC<MascotProps> = ({ className = '', mood = 'idle', size = 140 }) => {
  const isExcited = mood === 'excited' || mood === 'happy';
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 180 180"
      fill="none"
      className={`${isExcited ? 'anim-hop' : 'anim-float-slow'} ${className}`}
      aria-label="레몬톡 캐릭터"
    >
      <defs>
        <radialGradient id="lemonBodyGrad" cx="40%" cy="35%" r="70%">
          <stop offset="0%" stopColor="#FEF08A" />
          <stop offset="55%" stopColor="#FACC15" />
          <stop offset="100%" stopColor="#EAB308" />
        </radialGradient>
      </defs>

      {/* Rising fizz bubbles */}
      <circle cx="34" cy="112" r="6" fill="#FFFFFF" stroke="#EAB308" strokeWidth="2" className="anim-bubble" />
      <circle cx="148" cy="100" r="8" fill="#FEF9C3" stroke="#CA8A04" strokeWidth="2" className="anim-bubble" style={{ animationDelay: '0.7s' }} />
      <circle cx="136" cy="128" r="5" fill="#FFFFFF" stroke="#EAB308" strokeWidth="1.5" className="anim-bubble" style={{ animationDelay: '1.3s' }} />

      {/* Ground shadow */}
      <ellipse cx="90" cy="160" rx="38" ry="8" fill="#854D0E" opacity="0.16" />

      {/* Tiny feet */}
      <ellipse cx="72" cy="148" rx="11" ry="7" fill="#65A30D" stroke="#365314" strokeWidth="2.5" />
      <ellipse cx="108" cy="148" rx="11" ry="7" fill="#65A30D" stroke="#365314" strokeWidth="2.5" />

      {/* Arms */}
      <path
        d={isExcited ? 'M42 96 Q24 72 34 60' : 'M42 102 Q24 106 28 118'}
        stroke="#713F12"
        strokeWidth="6"
        strokeLinecap="round"
        fill="none"
      />
      <path
        d={isExcited ? 'M138 96 Q156 72 146 60' : 'M138 102 Q156 106 152 118'}
        stroke="#713F12"
        strokeWidth="6"
        strokeLinecap="round"
        fill="none"
      />

      {/* Lemon leaf sprout */}
      <g className="anim-ear">
        <path
          d="M92 40 C96 18 120 14 130 24 C118 36 104 42 92 40 Z"
          fill="#84CC16"
          stroke="#365314"
          strokeWidth="2.8"
          strokeLinejoin="round"
        />
        <path d="M90 42 C82 26 66 26 58 34 C68 42 80 44 90 42 Z" fill="#65A30D" stroke="#365314" strokeWidth="2.5" />
      </g>

      {/* Main Lemon Silhouette */}
      <path
        d="M90 38 C118 38 144 58 146 92 C148 126 126 146 90 146 C54 146 32 126 34 92 C36 58 62 38 90 38 Z"
        fill="url(#lemonBodyGrad)"
        stroke="#713F12"
        strokeWidth="3.5"
      />
      {/* Top & bottom lemon nubs */}
      <ellipse cx="90" cy="40" rx="14" ry="7" fill="#FACC15" stroke="#713F12" strokeWidth="3" />
      {/* Glossy highlight */}
      <ellipse cx="62" cy="64" rx="10" ry="18" transform="rotate(28 62 64)" fill="#FFFFFF" opacity="0.55" />

      {/* Cheeks */}
      <ellipse cx="58" cy="104" rx="9" ry="5.5" fill="#F97316" opacity="0.38" />
      <ellipse cx="122" cy="104" rx="9" ry="5.5" fill="#F97316" opacity="0.38" />

      {/* Eyes */}
      <g className={mood === 'idle' ? 'anim-blink' : ''}>
        {mood === 'excited' || mood === 'happy' ? (
          <>
            <path d="M64 90 Q72 78 80 90" stroke="#713F12" strokeWidth="4.5" strokeLinecap="round" fill="none" />
            <path d="M100 90 Q108 78 116 90" stroke="#713F12" strokeWidth="4.5" strokeLinecap="round" fill="none" />
          </>
        ) : mood === 'oops' ? (
          <>
            <circle cx="72" cy="90" r="7" fill="#FFFFFF" stroke="#713F12" strokeWidth="3" />
            <circle cx="108" cy="90" r="7" fill="#FFFFFF" stroke="#713F12" strokeWidth="3" />
            <circle cx="72" cy="90" r="2.5" fill="#713F12" />
            <circle cx="108" cy="90" r="2.5" fill="#713F12" />
          </>
        ) : (
          <>
            <circle cx="72" cy="90" r="8" fill="#422006" />
            <circle cx="108" cy="90" r="8" fill="#422006" />
            <circle cx="75" cy="87" r="3" fill="#FFFFFF" />
            <circle cx="111" cy="87" r="3" fill="#FFFFFF" />
          </>
        )}
      </g>

      {/* Happy fizzy mouth */}
      {mood === 'oops' ? (
        <path d="M80 114 Q90 106 100 114" stroke="#713F12" strokeWidth="3.5" strokeLinecap="round" fill="none" />
      ) : (
        <path
          d="M78 106 Q90 122 102 106 Z"
          fill="#FFFFFF"
          stroke="#713F12"
          strokeWidth="3"
          strokeLinejoin="round"
        />
      )}
    </svg>
  );
};

/**
 * 클라우드 (KLOUD) 마스코트: 클라우디 (황금 왕관을 쓴 풍성한 거품 구름 캐릭터)
 */
export const KloudyMascot: React.FC<MascotProps> = ({ className = '', mood = 'idle', size = 140 }) => {
  const isExcited = mood === 'excited' || mood === 'happy';
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 180 180"
      fill="none"
      className={`${isExcited ? 'anim-hop' : 'anim-cloud'} ${className}`}
      aria-label="클라우디 캐릭터"
    >
      <defs>
        <linearGradient id="kloudFoamGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="70%" stopColor="#FFFBEB" />
          <stop offset="100%" stopColor="#FDE68A" />
        </linearGradient>
        <linearGradient id="kloudCrownGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FCD34D" />
          <stop offset="100%" stopColor="#B45309" />
        </linearGradient>
      </defs>

      {/* Soft foam puffs floating */}
      <circle cx="32" cy="84" r="7" fill="#FFFBEB" stroke="#D97706" strokeWidth="2" className="anim-bubble" />
      <circle cx="152" cy="78" r="6" fill="#FFFFFF" stroke="#D97706" strokeWidth="2" className="anim-bubble" style={{ animationDelay: '0.9s' }} />

      {/* Ground shadow */}
      <ellipse cx="90" cy="160" rx="44" ry="8" fill="#1E1B4B" opacity="0.14" />

      {/* Golden Malt Crown */}
      <path
        d="M68 54 L64 28 L80 42 L90 22 L100 42 L116 28 L112 54 Z"
        fill="url(#kloudCrownGrad)"
        stroke="#1E1B4B"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <circle cx="90" cy="44" r="4" fill="#FFFFFF" opacity="0.8" />

      {/* Golden lower draft base */}
      <path
        d="M42 118 C42 142 62 150 90 150 C118 150 138 142 138 118 Z"
        fill="#F59E0B"
        stroke="#1E1B4B"
        strokeWidth="3"
      />

      {/* Fluffy Cloud Body */}
      <path
        d="M44 126 C26 126 18 106 32 90 C28 68 50 54 68 62 C78 46 106 46 116 64 C138 56 154 74 148 94 C162 108 152 126 134 126 Z"
        fill="url(#kloudFoamGrad)"
        stroke="#1E1B4B"
        strokeWidth="3.2"
        strokeLinejoin="round"
      />

      {/* Cheeks */}
      <ellipse cx="58" cy="106" rx="9" ry="5" fill="#F59E0B" opacity="0.4" />
      <ellipse cx="122" cy="106" rx="9" ry="5" fill="#F59E0B" opacity="0.4" />

      {/* Eyes */}
      <g className={mood === 'idle' ? 'anim-blink' : ''}>
        {mood === 'excited' || mood === 'happy' ? (
          <>
            <path d="M64 95 Q72 84 80 95" stroke="#1E1B4B" strokeWidth="4.2" strokeLinecap="round" fill="none" />
            <path d="M100 95 Q108 84 116 95" stroke="#1E1B4B" strokeWidth="4.2" strokeLinecap="round" fill="none" />
          </>
        ) : mood === 'oops' ? (
          <>
            <path d="M66 93 L78 93" stroke="#1E1B4B" strokeWidth="3.8" strokeLinecap="round" />
            <path d="M102 93 L114 93" stroke="#1E1B4B" strokeWidth="3.8" strokeLinecap="round" />
          </>
        ) : (
          <>
            <ellipse cx="72" cy="94" rx="6.5" ry="7.5" fill="#1E1B4B" />
            <ellipse cx="108" cy="94" rx="6.5" ry="7.5" fill="#1E1B4B" />
            <circle cx="74" cy="91" r="2.5" fill="#FFFFFF" />
            <circle cx="110" cy="91" r="2.5" fill="#FFFFFF" />
          </>
        )}
      </g>

      {/* Cheerful mustache-free smile */}
      {mood === 'oops' ? (
        <ellipse cx="90" cy="112" rx="6" ry="4" fill="#1E1B4B" />
      ) : (
        <path
          d="M79 109 Q90 120 101 109"
          stroke="#1E1B4B"
          strokeWidth="3.2"
          strokeLinecap="round"
          fill="none"
        />
      )}

      {/* Sparkle when excited */}
      {isExcited && (
        <g>
          <path d="M26 48 L29 54 L35 57 L29 60 L26 66 L23 60 L17 57 L23 54 Z" fill="#F59E0B" />
          <path d="M156 42 L158 47 L163 49 L158 51 L156 56 L154 51 L149 49 L154 47 Z" fill="#D97706" />
        </g>
      )}
    </svg>
  );
};

export const BrandMascot: React.FC<{ brand: BrandId; mood?: MascotMood; size?: number; className?: string }> = ({
  brand,
  mood = 'idle',
  size = 120,
  className = '',
}) => {
  if (brand === 'saero') return <SaerogumiMascot mood={mood} size={size} className={className} />;
  if (brand === 'lemonjin') return <LemontokMascot mood={mood} size={size} className={className} />;
  if (brand === 'kloud') return <KloudyMascot mood={mood} size={size} className={className} />;
  return (
    <div className={`flex items-end justify-center -space-x-6 ${className}`}>
      <SaerogumiMascot mood={mood} size={Math.round(size * 0.72)} />
      <LemontokMascot mood={mood} size={Math.round(size * 0.78)} />
      <KloudyMascot mood={mood} size={Math.round(size * 0.72)} />
    </div>
  );
};

/**
 * 브랜드 제품 실루엣 SVG (새로 병 — 캘리그라피 스타일 로고 포함 / 레몬진 병 & 캔)
 */
export const SaeroBottleSVG: React.FC<{
  className?: string;
  label?: string;
  subLabel?: string;
  showCap?: boolean;
  capPopped?: boolean;
}> = ({ className = 'w-28 h-56', showCap = true, capPopped = false }) => (
  <svg viewBox="0 0 110 220" className={className} fill="none" aria-label="새로 병">
    <defs>
      <linearGradient id="saeroGlassPro" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stopColor="#99F6E4" />
        <stop offset="28%" stopColor="#FFFFFF" />
        <stop offset="68%" stopColor="#F0FDFA" />
        <stop offset="100%" stopColor="#5EEAD4" />
      </linearGradient>
      <linearGradient id="saeroCapGrad" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#2DD4BF" />
        <stop offset="100%" stopColor="#0F766E" />
      </linearGradient>
    </defs>

    {/* Cap (only when not popped open) */}
    {showCap && !capPopped && (
      <g>
        <rect x="40" y="10" width="30" height="19" rx="4" fill="url(#saeroCapGrad)" stroke="#115E59" strokeWidth="2.8" />
        <line x1="40" y1="20" x2="70" y2="20" stroke="#CCFBF1" strokeWidth="2" />
        <line x1="46" y1="12" x2="46" y2="27" stroke="#115E59" strokeWidth="1.2" opacity="0.35" />
        <line x1="55" y1="12" x2="55" y2="27" stroke="#115E59" strokeWidth="1.2" opacity="0.35" />
        <line x1="64" y1="12" x2="64" y2="27" stroke="#115E59" strokeWidth="1.2" opacity="0.35" />
      </g>
    )}
    {/* Open bottle mouth rim */}
    {capPopped && (
      <g>
        <ellipse cx="55" cy="28" rx="13" ry="4" fill="#0F766E" stroke="#115E59" strokeWidth="2.2" />
        <path d="M44 18 Q36 8 42 2" stroke="#99F6E4" strokeWidth="2.5" strokeLinecap="round" opacity="0.7" />
        <path d="M66 18 Q74 6 68 0" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" opacity="0.85" />
      </g>
    )}

    {/* Neck & twisted fluted glass body */}
    <path
      d="M42 29 L68 29 L72 68 C84 82 89 102 89 124 L89 194 C89 204 79 211 55 211 C31 211 21 204 21 194 L21 124 C21 102 26 82 38 68 Z"
      fill="url(#saeroGlassPro)"
      stroke="#134E4A"
      strokeWidth="3"
    />

    {/* Signature spiral ceramic flutes */}
    <path d="M23 94 Q55 106 87 82" stroke="#5EEAD4" strokeWidth="2.5" opacity="0.65" />
    <path d="M22 178 Q55 190 88 166" stroke="#5EEAD4" strokeWidth="2.5" opacity="0.6" />
    <path d="M29 78 L29 196" stroke="#FFFFFF" strokeWidth="4" opacity="0.65" strokeLinecap="round" />

    {/* Official-inspired clean white-porcelain label */}
    <rect x="28" y="96" width="54" height="82" rx="7" fill="#FFFFFF" stroke="#99F6E4" strokeWidth="2" />
    {/* Mint brush circle seal behind logo */}
    <circle cx="55" cy="126" r="19" fill="#CCFBF1" opacity="0.85" />
    {/* Minimal fox tail emblem */}
    <path d="M46 112 Q55 103 64 112 Q55 110 46 112 Z" fill="#0D9488" />
    {/* Crisp Korean brush-style "새로" vertical/bold wordmark */}
    <text
      x="55"
      y="133"
      textAnchor="middle"
      fill="#0F172A"
      fontSize="22"
      fontWeight="900"
      letterSpacing="-1"
    >
      새로
    </text>
    <line x1="39" y1="143" x2="71" y2="143" stroke="#0D9488" strokeWidth="2" />
    <text x="55" y="156" textAnchor="middle" fill="#0D9488" fontSize="8" fontWeight="900" letterSpacing="1.2">
      ZERO SUGAR
    </text>
    <text x="55" y="168" textAnchor="middle" fill="#64748B" fontSize="6.5" fontWeight="700">
      SAERO · 360ml
    </text>
  </svg>
);

export const LemonjinCanSVG: React.FC<{ className?: string }> = ({ className = 'w-16 h-28' }) => (
  <svg viewBox="0 0 80 140" className={className} fill="none">
    <defs>
      <linearGradient id="lemonCanGrad" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stopColor="#EAB308" />
        <stop offset="40%" stopColor="#FEF08A" />
        <stop offset="75%" stopColor="#FACC15" />
        <stop offset="100%" stopColor="#CA8A04" />
      </linearGradient>
    </defs>
    <rect x="16" y="10" width="48" height="8" rx="4" fill="#E2E8F0" stroke="#64748B" strokeWidth="2" />
    <path d="M16 18 L64 18 L66 120 C66 126 60 130 40 130 C20 130 14 126 14 120 Z" fill="url(#lemonCanGrad)" stroke="#713F12" strokeWidth="2.8" />
    <circle cx="40" cy="68" r="16" fill="#FFFFFF" stroke="#CA8A04" strokeWidth="2.5" />
    <circle cx="40" cy="68" r="11" fill="#FACC15" />
    <text x="40" y="105" textAnchor="middle" fill="#713F12" fontSize="11" fontWeight="900">LEMON</text>
  </svg>
);

/**
 * 순하리 레몬진 병 SVG (실시간 액체 채워짐 + 탄산 기포 연출)
 */
export const SunhariLemonjinBottleSVG: React.FC<{
  fillPct: number;
  juiceColor: string;
  juiceTopColor?: string;
  className?: string;
}> = ({ fillPct, juiceColor, juiceTopColor = '#FEF9C3', className = 'w-36 h-64' }) => {
  const clamped = Math.max(0, Math.min(100, fillPct));
  const bodyBottom = 236;
  const bodyTop = 104;
  const fillH = ((bodyBottom - bodyTop) * clamped) / 100;
  const fillY = bodyBottom - fillH;
  const clipId = 'lemonjinBottleClip';

  return (
    <svg viewBox="0 0 120 260" className={className} fill="none" aria-label="순하리 레몬진 병">
      <defs>
        <clipPath id={clipId}>
          <path d="M44 38 L76 38 L80 86 C94 98 98 114 98 134 L98 228 C98 238 88 244 60 244 C32 244 22 238 22 228 L22 134 C22 114 26 98 40 86 Z" />
        </clipPath>
        <linearGradient id="lemonBottleGlass" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.88" />
          <stop offset="50%" stopColor="#FEFCE8" stopOpacity="0.58" />
          <stop offset="100%" stopColor="#FEF08A" stopOpacity="0.72" />
        </linearGradient>
      </defs>

      {/* Bottle Cap */}
      <rect x="42" y="14" width="36" height="22" rx="4" fill="#FACC15" stroke="#713F12" strokeWidth="3" />
      <line x1="42" y1="25" x2="78" y2="25" stroke="#FEF9C3" strokeWidth="2.5" />

      {/* Clear glass background */}
      <path
        d="M44 36 L76 36 L80 86 C94 98 98 114 98 134 L98 228 C98 238 88 244 60 244 C32 244 22 238 22 228 L22 134 C22 114 26 98 40 86 Z"
        fill="url(#lemonBottleGlass)"
        stroke="#713F12"
        strokeWidth="3.5"
      />

      {/* Dynamic Filling Liquid clipped inside bottle */}
      <g clipPath={`url(#${clipId})`}>
        <rect
          x="18"
          y={fillY}
          width="84"
          height={fillH + 16}
          fill={juiceColor}
          style={{ transition: 'y 320ms cubic-bezier(0.22, 1, 0.36, 1), height 320ms cubic-bezier(0.22, 1, 0.36, 1)' }}
        />
        {clamped > 4 && (
          <ellipse
            cx="60"
            cy={fillY}
            rx="40"
            ry="6"
            fill={juiceTopColor}
            style={{ transition: 'cy 320ms cubic-bezier(0.22, 1, 0.36, 1)' }}
          />
        )}
        {/* Carbonation bubbles */}
        {clamped > 15 && (
          <>
            <circle cx="40" cy={fillY + 24} r="3.5" fill="#FFFFFF" opacity="0.8" className="anim-bubble" />
            <circle cx="76" cy={fillY + 38} r="4.5" fill="#FFFFFF" opacity="0.7" className="anim-bubble" style={{ animationDelay: '0.5s' }} />
            <circle cx="58" cy={fillY + 18} r="3" fill="#FFFFFF" opacity="0.85" className="anim-bubble" style={{ animationDelay: '1.1s' }} />
          </>
        )}
      </g>

      {/* Pure Lemonjin Front Label */}
      <rect x="28" y="132" width="64" height="66" rx="10" fill="#FFFFFF" fillOpacity="0.94" stroke="#CA8A04" strokeWidth="2.5" />
      <circle cx="60" cy="148" r="10" fill="#FACC15" stroke="#713F12" strokeWidth="2" />
      <path d="M60 138 C63 133 67 132 70 135 C66 138 63 139 60 138 Z" fill="#65A30D" />
      <text x="60" y="170" textAnchor="middle" fill="#854D0E" fontSize="9" fontWeight="800">
        순하리
      </text>
      <text x="60" y="187" textAnchor="middle" fill="#422006" fontSize="15" fontWeight="900">
        레몬진
      </text>

      {/* Glass specular highlight */}
      <path d="M32 108 L32 222" stroke="#FFFFFF" strokeWidth="5" strokeLinecap="round" opacity="0.65" />
      <rect
        x="22"
        y="36"
        width="76"
        height="208"
        fill="none"
        className="pointer-events-none"
      />
    </svg>
  );
};

/**
 * 가위 · 바위 · 보 손 모양 커스텀 SVG (소비자 선택 버튼 & 병뚜껑 오픈 결과용)
 */
export const HandShapeSVG: React.FC<{
  move: 'scissors' | 'rock' | 'paper';
  size?: number;
  className?: string;
}> = ({ move, size = 76, className = '' }) => {
  if (move === 'scissors') {
    return (
      <svg width={size} height={size} viewBox="0 0 96 96" fill="none" className={className} aria-label="가위 손 모양">
        {/* Two raised fingers (V) */}
        <path
          d="M35 46 L25 18 C23 12 31 9 34 15 L44 42"
          fill="#FEF3C7"
          stroke="#134E4A"
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M49 42 L58 14 C60 8 69 11 67 17 L56 46"
          fill="#FEF3C7"
          stroke="#134E4A"
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Palm */}
        <rect x="26" y="42" width="42" height="36" rx="16" fill="#FEF3C7" stroke="#134E4A" strokeWidth="3.5" />
        {/* Folded fingers */}
        <rect x="52" y="45" width="16" height="11" rx="5.5" fill="#FDE68A" stroke="#134E4A" strokeWidth="3" />
        <rect x="53" y="55" width="14" height="11" rx="5.5" fill="#FDE68A" stroke="#134E4A" strokeWidth="3" />
        {/* Thumb crossing */}
        <rect x="25" y="50" width="24" height="12" rx="6" transform="rotate(-14 37 56)" fill="#FDE68A" stroke="#134E4A" strokeWidth="3" />
        {/* Cuff */}
        <rect x="33" y="75" width="28" height="11" rx="4" fill="#0D9488" stroke="#134E4A" strokeWidth="3" />
      </svg>
    );
  }
  if (move === 'rock') {
    return (
      <svg width={size} height={size} viewBox="0 0 96 96" fill="none" className={className} aria-label="바위 손 모양">
        {/* Fist knuckles */}
        <rect x="21" y="28" width="54" height="44" rx="18" fill="#FEF3C7" stroke="#134E4A" strokeWidth="3.5" />
        <path d="M24 38 C24 26 36 26 36 38 L36 48" fill="#FDE68A" stroke="#134E4A" strokeWidth="3" strokeLinecap="round" />
        <path d="M36 36 C36 24 49 24 49 36 L49 48" fill="#FDE68A" stroke="#134E4A" strokeWidth="3" strokeLinecap="round" />
        <path d="M49 36 C49 25 61 25 61 36 L61 48" fill="#FDE68A" stroke="#134E4A" strokeWidth="3" strokeLinecap="round" />
        <path d="M61 39 C61 29 73 29 73 39 L73 51" fill="#FDE68A" stroke="#134E4A" strokeWidth="3" strokeLinecap="round" />
        {/* Thumb wrapping over */}
        <rect x="24" y="47" width="32" height="14" rx="7" transform="rotate(-6 40 54)" fill="#FEF3C7" stroke="#134E4A" strokeWidth="3.2" />
        {/* Cuff */}
        <rect x="33" y="70" width="30" height="14" rx="4" fill="#0D9488" stroke="#134E4A" strokeWidth="3" />
      </svg>
    );
  }
  return (
    <svg width={size} height={size} viewBox="0 0 96 96" fill="none" className={className} aria-label="보 손 모양">
      {/* Five open fingers */}
      <rect x="23" y="24" width="11" height="32" rx="5.5" transform="rotate(-14 28 40)" fill="#FEF3C7" stroke="#134E4A" strokeWidth="3.2" />
      <rect x="35" y="13" width="11" height="38" rx="5.5" transform="rotate(-4 40 32)" fill="#FEF3C7" stroke="#134E4A" strokeWidth="3.2" />
      <rect x="48" y="11" width="11" height="40" rx="5.5" fill="#FEF3C7" stroke="#134E4A" strokeWidth="3.2" />
      <rect x="60" y="18" width="11" height="34" rx="5.5" transform="rotate(8 65 35)" fill="#FEF3C7" stroke="#134E4A" strokeWidth="3.2" />
      {/* Palm */}
      <rect x="25" y="40" width="46" height="36" rx="16" fill="#FEF3C7" stroke="#134E4A" strokeWidth="3.5" />
      {/* Thumb */}
      <rect x="13" y="46" width="24" height="12" rx="6" transform="rotate(-38 25 52)" fill="#FEF3C7" stroke="#134E4A" strokeWidth="3.2" />
      {/* Cuff */}
      <rect x="33" y="74" width="30" height="12" rx="4" fill="#0D9488" stroke="#134E4A" strokeWidth="3" />
    </svg>
  );
};

export const PrizeVisual: React.FC<{
  prize: PrizeItem;
  size?: number;
  className?: string;
}> = ({ prize, size = 84, className = '' }) => {
  if (prize.imageUrl) {
    return (
      <img
        src={prize.imageUrl}
        alt={prize.name}
        referrerPolicy="no-referrer"
        style={{ width: size, height: size }}
        className={`object-cover rounded-2xl border border-slate-200 bg-white ${className}`}
      />
    );
  }

  const palette: Record<BrandId, { bg: string; main: string; accent: string; stroke: string }> = {
    saero: { bg: '#CCFBF1', main: '#2DD4BF', accent: '#0D9488', stroke: '#134E4A' },
    lemonjin: { bg: '#FEF9C3', main: '#FACC15', accent: '#CA8A04', stroke: '#713F12' },
    kloud: { bg: '#FEF3C7', main: '#F59E0B', accent: '#B45309', stroke: '#1E1B4B' },
    all: { bg: '#E0F2FE', main: '#38BDF8', accent: '#0D9488', stroke: '#0F172A' },
  };
  const c = palette[prize.brand] || palette.all;

  const renderIcon = (key: PrizeIconKey) => {
    switch (key) {
      case 'doll':
        return (
          <g>
            <circle cx="40" cy="40" r="21" fill="#FFFFFF" stroke={c.stroke} strokeWidth="2.8" />
            <path d="M25 27 L20 12 L34 22 Z" fill={c.main} stroke={c.stroke} strokeWidth="2.4" strokeLinejoin="round" />
            <path d="M55 27 L60 12 L46 22 Z" fill={c.main} stroke={c.stroke} strokeWidth="2.4" strokeLinejoin="round" />
            <circle cx="33" cy="39" r="3" fill={c.stroke} />
            <circle cx="47" cy="39" r="3" fill={c.stroke} />
            <path d="M36 46 Q40 50 44 46" stroke={c.stroke} strokeWidth="2.4" strokeLinecap="round" fill="none" />
            <path d="M32 58 Q40 64 48 58 L46 68 Q40 72 34 68 Z" fill={c.accent} />
          </g>
        );
      case 'keyring':
        return (
          <g>
            <circle cx="40" cy="22" r="10" fill="none" stroke={c.stroke} strokeWidth="3" />
            <line x1="40" y1="32" x2="40" y2="41" stroke={c.stroke} strokeWidth="3" />
            <rect x="24" y="40" width="32" height="28" rx="9" fill={c.main} stroke={c.stroke} strokeWidth="2.8" />
            <circle cx="40" cy="54" r="6" fill="#FFFFFF" />
          </g>
        );
      case 'glass':
        return (
          <g>
            <path d="M25 20 L55 20 L50 64 C49 67 45 69 40 69 C35 69 31 67 30 64 Z" fill="#FFFFFF" stroke={c.stroke} strokeWidth="2.8" />
            <path d="M28 38 L52 38 L49 62 C48 64 45 65 40 65 C35 65 32 64 31 62 Z" fill={c.main} />
            <path d="M27 32 C32 26 48 26 53 32 L53 39 L27 39 Z" fill="#FFFBEB" stroke={c.stroke} strokeWidth="1.5" />
          </g>
        );
      case 'icebag':
        return (
          <g>
            <path d="M28 24 C28 12 52 12 52 24" fill="none" stroke={c.stroke} strokeWidth="3.5" strokeLinecap="round" />
            <rect x="18" y="24" width="44" height="42" rx="8" fill={c.main} stroke={c.stroke} strokeWidth="2.8" />
            <line x1="18" y1="36" x2="62" y2="36" stroke={c.stroke} strokeWidth="2.2" />
            <rect x="33" y="44" width="14" height="10" rx="3" fill="#FFFFFF" stroke={c.stroke} strokeWidth="2" />
          </g>
        );
      case 'opener':
        return (
          <g transform="rotate(-32 40 40)">
            <rect x="32" y="18" width="16" height="48" rx="8" fill={c.main} stroke={c.stroke} strokeWidth="2.8" />
            <circle cx="40" cy="28" r="5" fill="#FFFFFF" stroke={c.stroke} strokeWidth="2" />
            <circle cx="40" cy="56" r="3" fill={c.stroke} />
          </g>
        );
      case 'coaster':
        return (
          <g>
            <circle cx="40" cy="42" r="24" fill={c.main} stroke={c.stroke} strokeWidth="2.8" />
            <circle cx="40" cy="42" r="17" fill="#FFFFFF" opacity="0.9" stroke={c.accent} strokeWidth="2" strokeDasharray="4 3" />
            <circle cx="40" cy="42" r="7" fill={c.accent} />
          </g>
        );
      case 'sticker':
        return (
          <g>
            <rect x="20" y="20" width="32" height="32" rx="8" transform="rotate(-8 36 36)" fill={c.main} stroke={c.stroke} strokeWidth="2.5" />
            <rect x="28" y="28" width="32" height="32" rx="8" transform="rotate(8 44 44)" fill="#FFFFFF" stroke={c.stroke} strokeWidth="2.5" />
            <path d="M44 36 L46 41 L51 42 L47 45 L48 50 L44 47 L40 50 L41 45 L37 42 L42 41 Z" fill={c.accent} />
          </g>
        );
      default:
        return (
          <g>
            <circle cx="40" cy="40" r="22" fill="#E2E8F0" stroke="#64748B" strokeWidth="2.8" />
            <path d="M32 32 L48 48 M48 32 L32 48" stroke="#475569" strokeWidth="4" strokeLinecap="round" />
          </g>
        );
    }
  };

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 80 80"
      className={`rounded-2xl shrink-0 ${className}`}
      style={{ backgroundColor: prize.isMiss ? '#F1F5F9' : c.bg }}
      aria-label={prize.name}
    >
      {renderIcon(prize.isMiss ? 'none' : prize.iconKey)}
    </svg>
  );
};
