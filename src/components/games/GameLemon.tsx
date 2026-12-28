import React, { useEffect, useRef, useState } from 'react';
import type { GameConfig, PrizeItem, RewardOutcome } from '../../types';
import { drawWeightedPrize } from '../../utils/storage';
import { soundEngine } from '../../utils/sound';
import { LemontokMascot, SunhariLemonjinBottleSVG } from '../Mascots';

interface GameLemonProps {
  game: GameConfig;
  onComplete: (outcome: RewardOutcome) => void;
}

type LemonColor = 'gold' | 'yellow' | 'green';

function getColorForTier(idx: number): LemonColor {
  if (idx === 0) return 'gold';
  if (idx === 1) return 'yellow';
  return 'green';
}

const LEMON_STYLE: Record<LemonColor, { bg: string; border: string; label: string; juice: string; top: string }> = {
  gold: { bg: '#F59E0B', border: '#78350F', label: '황금 레몬', juice: '#F59E0B', top: '#FEF08A' },
  yellow: { bg: '#FACC15', border: '#854D0E', label: '노란 레몬', juice: '#EAB308', top: '#FEF9C3' },
  green: { bg: '#84CC16', border: '#365314', label: '초록 레몬', juice: '#65A30D', top: '#D9F99D' },
};

const LEMON_TYPES = [
  { name: '윙크 레몬', vibe: '새콤달콤' },
  { name: '쌍둥이 레몬', vibe: '더블 탄산' },
  { name: '왕관 레몬', vibe: '로열 과즙' },
  { name: '반달 슬라이스', vibe: '상큼 폭탄' },
  { name: '통통 구슬', vibe: '톡톡 팡팡' },
  { name: '길쭉이 레몬', vibe: '스퀴즈 강자' },
  { name: '별빛 레몬', vibe: '행운 예감' },
  { name: '꼬마 레몬', vibe: '알찬 과즙' },
  { name: '선글라스 레몬', vibe: '쿨한 한 방' },
];

const UniqueLemonSVG: React.FC<{ variant: number; fill?: string; stroke?: string; className?: string }> = ({
  variant,
  fill = '#FACC15',
  stroke = '#713F12',
  className = 'w-16 h-16',
}) => {
  switch (variant % 9) {
    case 0: // 윙크 레몬
      return (
        <svg viewBox="0 0 90 74" className={className}>
          <path d="M45 14 C65 14 78 26 78 40 C78 55 65 64 45 64 C25 64 12 55 12 40 C12 26 25 14 45 14 Z" fill={fill} stroke={stroke} strokeWidth="3.5" />
          <path d="M45 14 C49 5 59 4 64 10 C56 16 49 16 45 14 Z" fill="#65A30D" stroke="#365314" strokeWidth="2" />
          <path d="M29 37 L38 35" stroke={stroke} strokeWidth="3.2" strokeLinecap="round" />
          <circle cx="56" cy="36" r="4" fill={stroke} />
          <path d="M38 48 Q45 55 53 47" stroke={stroke} strokeWidth="3" strokeLinecap="round" fill="none" />
        </svg>
      );
    case 1: // 쌍둥이 레몬
      return (
        <svg viewBox="0 0 90 74" className={className}>
          <circle cx="32" cy="40" r="19" fill={fill} stroke={stroke} strokeWidth="3.2" />
          <circle cx="58" cy="40" r="19" fill={fill} stroke={stroke} strokeWidth="3.2" />
          <path d="M45 22 C49 11 58 8 66 13 C57 20 50 23 45 22 Z" fill="#84CC16" stroke="#365314" strokeWidth="2" />
          <circle cx="30" cy="38" r="2.8" fill={stroke} />
          <circle cx="60" cy="38" r="2.8" fill={stroke} />
          <ellipse cx="26" cy="30" rx="4" ry="6" fill="#FFFFFF" opacity="0.55" />
        </svg>
      );
    case 2: // 왕관 레몬
      return (
        <svg viewBox="0 0 90 74" className={className}>
          <path d="M31 20 L29 6 L40 15 L45 3 L50 15 L61 6 L59 20 Z" fill="#F59E0B" stroke="#78350F" strokeWidth="2.5" strokeLinejoin="round" />
          <ellipse cx="45" cy="44" rx="28" ry="22" fill={fill} stroke={stroke} strokeWidth="3.5" />
          <circle cx="35" cy="41" r="3.5" fill={stroke} />
          <circle cx="55" cy="41" r="3.5" fill={stroke} />
          <path d="M39 51 Q45 56 51 51" stroke={stroke} strokeWidth="2.8" strokeLinecap="round" fill="none" />
        </svg>
      );
    case 3: // 반달 슬라이스
      return (
        <svg viewBox="0 0 90 74" className={className}>
          <path d="M12 30 A33 33 0 0 0 78 30 Z" fill={fill} stroke={stroke} strokeWidth="3.5" strokeLinejoin="round" />
          <path d="M19 32 A26 26 0 0 0 71 32 Z" fill="#FEF9C3" stroke={stroke} strokeWidth="2" />
          <line x1="45" y1="32" x2="45" y2="56" stroke="#EAB308" strokeWidth="2.5" />
          <line x1="45" y1="32" x2="27" y2="49" stroke="#EAB308" strokeWidth="2.5" />
          <line x1="45" y1="32" x2="63" y2="49" stroke="#EAB308" strokeWidth="2.5" />
        </svg>
      );
    case 4: // 통통 구슬 (배모양/동글이)
      return (
        <svg viewBox="0 0 90 74" className={className}>
          <circle cx="45" cy="40" r="26" fill={fill} stroke={stroke} strokeWidth="3.5" />
          <path d="M45 14 L48 5 L55 11" fill="#65A30D" stroke="#365314" strokeWidth="2.5" strokeLinejoin="round" />
          <ellipse cx="32" cy="30" rx="5" ry="9" transform="rotate(30 32 30)" fill="#FFFFFF" opacity="0.6" />
          <circle cx="38" cy="42" r="3" fill={stroke} />
          <circle cx="52" cy="42" r="3" fill={stroke} />
          <ellipse cx="45" cy="51" rx="6" ry="3.5" fill="#F97316" opacity="0.55" />
        </svg>
      );
    case 5: // 길쭉이 레몬
      return (
        <svg viewBox="0 0 90 74" className={className}>
          <rect x="28" y="8" width="34" height="58" rx="17" transform="rotate(-10 45 37)" fill={fill} stroke={stroke} strokeWidth="3.5" />
          <path d="M42 10 C40 3 32 1 28 7 C34 11 40 12 42 10 Z" fill="#65A30D" stroke="#365314" strokeWidth="2" />
          <ellipse cx="38" cy="24" rx="4" ry="8" transform="rotate(-10 38 24)" fill="#FFFFFF" opacity="0.5" />
          <path d="M36 39 Q45 45 54 37" stroke={stroke} strokeWidth="3" strokeLinecap="round" fill="none" />
        </svg>
      );
    case 6: // 별빛 레몬
      return (
        <svg viewBox="0 0 90 74" className={className}>
          <ellipse cx="45" cy="40" rx="28" ry="22" fill={fill} stroke={stroke} strokeWidth="3.5" />
          <path d="M45 22 L48 31 L58 32 L50 38 L52 47 L45 42 L38 47 L40 38 L32 32 L42 31 Z" fill="#FFFFFF" stroke="#CA8A04" strokeWidth="2" />
        </svg>
      );
    case 7: // 꼬마 레몬 + 큰 잎사귀
      return (
        <svg viewBox="0 0 90 74" className={className}>
          <path d="M45 28 C28 6 14 8 10 18 C22 28 34 30 45 28 Z" fill="#84CC16" stroke="#365314" strokeWidth="2.5" />
          <path d="M45 28 C62 6 76 8 80 18 C68 28 56 30 45 28 Z" fill="#65A30D" stroke="#365314" strokeWidth="2.5" />
          <ellipse cx="45" cy="46" rx="21" ry="18" fill={fill} stroke={stroke} strokeWidth="3.5" />
          <circle cx="38" cy="45" r="2.8" fill={stroke} />
          <circle cx="52" cy="45" r="2.8" fill={stroke} />
          <path d="M41 52 Q45 56 49 52" stroke={stroke} strokeWidth="2.5" strokeLinecap="round" fill="none" />
        </svg>
      );
    default: // 선글라스 레몬
      return (
        <svg viewBox="0 0 90 74" className={className}>
          <ellipse cx="45" cy="39" rx="29" ry="23" fill={fill} stroke={stroke} strokeWidth="3.5" />
          <path d="M45 16 C49 7 58 6 62 12 C55 17 49 17 45 16 Z" fill="#65A30D" stroke="#365314" strokeWidth="2" />
          <rect x="24" y="29" width="18" height="12" rx="4" fill="#1E293B" />
          <rect x="48" y="29" width="18" height="12" rx="4" fill="#1E293B" />
          <line x1="42" y1="34" x2="48" y2="34" stroke="#1E293B" strokeWidth="3.5" />
          <path d="M36 50 Q45 55 55 49" stroke={stroke} strokeWidth="3" strokeLinecap="round" fill="none" />
        </svg>
      );
  }
};

export const GameLemon: React.FC<GameLemonProps> = ({ game, onComplete }) => {
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [spotlightIdx, setSpotlightIdx] = useState<number>(0);
  const [taps, setTaps] = useState(0);
  const [fillPct, setFillPct] = useState(0);
  const [gaugePos, setGaugePos] = useState(50);
  const [tapFeedback, setTapFeedback] = useState<{ label: string; color: string; missed: boolean; id: number } | null>(null);
  const [wobble, setWobble] = useState(false);
  const [revealed, setRevealed] = useState(false);

  const pickedPrizeRef = useRef<PrizeItem | null>(null);
  const pickedColorRef = useRef<LemonColor>('yellow');
  const timerRef = useRef<number | null>(null);
  const gaugeRafRef = useRef<number | null>(null);
  const gaugeDirRef = useRef(1);
  const gaugeValRef = useRef(50);

  useEffect(() => {
    const p = drawWeightedPrize(game);
    pickedPrizeRef.current = p;
    const idx = p ? game.prizes.findIndex((item) => item.id === p.id) : 2;
    pickedColorRef.current = getColorForTier(idx >= 0 ? idx : 2);
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
      if (gaugeRafRef.current) cancelAnimationFrame(gaugeRafRef.current);
    };
  }, [game]);

  // Playful wandering spotlight over the 9 unique lemons before picking
  useEffect(() => {
    if (selectedIdx !== null) return;
    const id = window.setInterval(() => {
      setSpotlightIdx(Math.floor(Math.random() * 9));
    }, 520);
    return () => window.clearInterval(id);
  }, [selectedIdx]);

  // Moving timing gauge during the 3-tap squeeze phase
  useEffect(() => {
    if (selectedIdx === null || revealed) return;
    let last = performance.now();
    const speed = 95 + taps * 32; // Gets faster & more thrilling on each tap!
    const tick = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      let next = gaugeValRef.current + gaugeDirRef.current * speed * dt;
      if (next >= 96) {
        next = 96;
        gaugeDirRef.current = -1;
      } else if (next <= 4) {
        next = 4;
        gaugeDirRef.current = 1;
      }
      gaugeValRef.current = next;
      setGaugePos(next);
      gaugeRafRef.current = requestAnimationFrame(tick);
    };
    gaugeRafRef.current = requestAnimationFrame(tick);
    return () => {
      if (gaugeRafRef.current) cancelAnimationFrame(gaugeRafRef.current);
    };
  }, [selectedIdx, revealed, taps]);

  const handleSelectLemon = (idx: number) => {
    if (selectedIdx !== null) return;
    if (!pickedPrizeRef.current) {
      soundEngine.playLose();
      onComplete({ gameId: game.id, prize: null, isOutOfStock: true });
      return;
    }
    soundEngine.playTap();
    setSelectedIdx(idx);
  };

  const handleSqueeze = () => {
    if (selectedIdx === null || revealed) return;
    const nextTap = taps + 1;
    const pos = gaugeValRef.current;
    const distFromCenter = Math.abs(pos - 50);

    // Timing outcome: sweet spot = huge splash! Edge = funny leak miss outside bottle!
    let gained = 34;
    let label = '톡! 상큼 스퀴즈!';
    let color = '#0D9488';
    let missed = false;

    if (distFromCenter <= 15) {
      gained = 40 + Math.floor(Math.random() * 12);
      label = '퍼펙트! 과즙 폭발!';
      color = '#B45309';
      soundEngine.playLemonPop(nextTap + 1);
    } else if (distFromCenter <= 30) {
      gained = 24 + Math.floor(Math.random() * 10);
      label = '좋아요! 톡!';
      color = '#CA8A04';
      soundEngine.playLemonPop(nextTap);
    } else {
      gained = 10 + Math.floor(Math.random() * 9);
      label = pos < 50 ? '아앗! 너무 빨라 옆으로 튐!' : '앗! 힘이 넘쳐 흘렸어요!';
      color = '#E11D48';
      missed = true;
      soundEngine.playOopsSplash();
    }

    setTaps(nextTap);
    setTapFeedback({ label, color, missed, id: Date.now() });
    setWobble(true);
    window.setTimeout(() => setWobble(false), 320);

    const nextFill = nextTap >= 3 ? Math.max(85, Math.min(100, fillPct + gained)) : Math.min(92, fillPct + gained);
    setFillPct(nextFill);

    if (nextTap >= 3) {
      setRevealed(true);
      if (gaugeRafRef.current) cancelAnimationFrame(gaugeRafRef.current);
      timerRef.current = window.setTimeout(() => {
        soundEngine.playWin();
        const colorLabel = LEMON_STYLE[pickedColorRef.current].label;
        onComplete({
          gameId: game.id,
          prize: pickedPrizeRef.current,
          headline: `${colorLabel} 당첨!`,
          subline: `${LEMON_TYPES[selectedIdx].name}으로 순하리 레몬진 병을 가득 채웠습니다!`,
          detailNote: `${colorLabel} · ${LEMON_TYPES[selectedIdx].name}`,
        });
      }, 1250);
    }
  };

  const activeColor = revealed ? pickedColorRef.current : 'yellow';

  return (
    <div
      className="relative w-full h-full flex flex-col justify-between p-6 md:p-8 overflow-hidden"
      style={{
        background: 'linear-gradient(155deg, #FEFCE8 0%, #FEF08A 58%, #FDE047 100%)',
      }}
    >
      {/* Rising sparkling soda bubbles */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {Array.from({ length: 10 }, (_, i) => (
          <div
            key={`${i}-${tapFeedback?.id || 0}`}
            className="absolute bottom-6 rounded-full bg-white/65 anim-bubble"
            style={{
              left: `${8 + i * 9}%`,
              width: 10 + (i % 4) * 6,
              height: 10 + (i % 4) * 6,
              animationDelay: `${(i % 5) * 0.35}s`,
            }}
          />
        ))}
      </div>

      {/* Header */}
      <div className="relative z-10 flex items-center justify-between">
        <div>
          <p className="text-sm font-bold text-yellow-800">레몬진 · 추첨형 게임</p>
          <h2 className="text-2xl md:text-3xl font-black text-slate-900">
            {selectedIdx === null
              ? '9가지 개성 만점 레몬 중 1개를 골라주세요!'
              : !revealed
              ? `중앙 황금 구역에 맞춰 톡! (${3 - taps}회 남음)`
              : `${LEMON_STYLE[pickedColorRef.current].label}이 병에 가득 찼습니다!`}
          </h2>
        </div>
        <div className="text-right">
          <p className="text-xs font-semibold text-yellow-900">짜내기 진행</p>
          <p className="text-2xl font-black text-yellow-950 tabular-nums">{taps} / 3</p>
        </div>
      </div>

      {/* Main Split Stage */}
      <div className="relative z-10 flex-1 grid grid-cols-12 items-center gap-5 my-2">
        {/* Left: Mascot + Sunhari Lemonjin Bottle */}
        <div className="col-span-4 flex items-end justify-center gap-2 relative">
          <LemontokMascot size={145} mood={revealed ? 'excited' : tapFeedback?.missed ? 'oops' : taps > 0 ? 'happy' : 'idle'} />

          <div className="relative flex flex-col items-center">
            {/* Splash miss droplets flying outside the bottle */}
            {tapFeedback?.missed && (
              <div key={tapFeedback.id} className="pointer-events-none absolute -top-2 left-1/2 z-30">
                <div
                  className="w-5 h-5 rounded-full bg-yellow-400 border-2 border-yellow-800 anim-droplet"
                  style={{ '--dx': '-78px', '--dy': '-36px' } as React.CSSProperties}
                />
                <div
                  className="w-4 h-4 rounded-full bg-lime-400 border border-lime-800 anim-droplet absolute top-2 left-2"
                  style={{ '--dx': '68px', '--dy': '-48px' } as React.CSSProperties}
                />
              </div>
            )}

            <SunhariLemonjinBottleSVG
              fillPct={fillPct}
              juiceColor={LEMON_STYLE[activeColor].juice}
              juiceTopColor={LEMON_STYLE[activeColor].top}
              className={`w-32 h-60 md:w-36 md:h-64 drop-shadow-2xl ${wobble ? 'anim-wiggle' : ''}`}
            />
            <span className="mt-1 text-sm font-black text-yellow-950 tabular-nums">
              {Math.round(fillPct)}%
            </span>
          </div>
        </div>

        {/* Right: 9 Distinct Lemons Grid OR Timing Squeeze Pad */}
        <div className="col-span-8 flex items-center justify-center">
          {selectedIdx === null ? (
            <div className="grid grid-cols-3 gap-3.5 md:gap-4 w-full max-w-2xl">
              {LEMON_TYPES.map((info, i) => {
                const isLit = spotlightIdx === i;
                return (
                  <button
                    key={info.name}
                    onClick={() => handleSelectLemon(i)}
                    className={`group h-28 md:h-32 rounded-3xl bg-white/90 border-3 shadow-md hover:shadow-xl hover:-translate-y-1.5 active:scale-95 transition-all flex flex-col items-center justify-center gap-0.5 ${
                      isLit ? 'border-amber-600 scale-[1.03] bg-amber-50' : 'border-yellow-500/35'
                    }`}
                  >
                    <UniqueLemonSVG
                      variant={i}
                      className="w-16 h-14 group-hover:scale-110 group-hover:rotate-6 transition-transform"
                    />
                    <span className="text-xs font-black text-yellow-950">{info.name}</span>
                    <span className="text-[10px] font-bold text-yellow-700">{info.vibe}</span>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="w-full max-w-lg flex flex-col items-center gap-4">
              {/* Moving Timing Gauge Bar */}
              {!revealed && (
                <div className="w-full px-1">
                  <div className="flex items-center justify-between text-xs font-bold text-yellow-950 mb-1.5">
                    <span>삐끗 (흐름)</span>
                    <span className="text-amber-700">황금 과즙 존!</span>
                    <span>삐끗 (넘침)</span>
                  </div>
                  <div className="relative w-full h-9 rounded-full bg-rose-200 border-3 border-yellow-950 overflow-hidden shadow-inner">
                    {/* OK zone */}
                    <div className="absolute top-0 bottom-0 left-[20%] right-[20%] bg-yellow-300" />
                    {/* Sweet spot center */}
                    <div className="absolute top-0 bottom-0 left-[35%] right-[35%] bg-emerald-400 border-x-2 border-emerald-700" />
                    {/* Moving Indicator */}
                    <div
                      className="absolute top-0 bottom-0 w-3.5 -ml-1.5 bg-slate-900 rounded-full shadow-lg"
                      style={{ left: `${gaugePos}%` }}
                    />
                  </div>
                </div>
              )}

              {/* Big Squeezeable Selected Lemon Button */}
              <button
                onClick={handleSqueeze}
                disabled={revealed}
                className={`relative w-full h-72 rounded-[2.5rem] bg-white/95 border-4 shadow-2xl flex flex-col items-center justify-center gap-2 active:scale-95 transition-all ${
                  wobble ? 'anim-wiggle' : ''
                }`}
                style={{
                  borderColor: revealed ? LEMON_STYLE[pickedColorRef.current].border : '#CA8A04',
                }}
              >
                <UniqueLemonSVG
                  variant={selectedIdx}
                  fill={revealed ? LEMON_STYLE[pickedColorRef.current].bg : '#FACC15'}
                  stroke={revealed ? LEMON_STYLE[pickedColorRef.current].border : '#713F12'}
                  className="w-40 h-36 transition-transform duration-150"
                />

                {tapFeedback && (
                  <p
                    key={tapFeedback.id}
                    className="text-lg font-black anim-pop-in"
                    style={{ color: tapFeedback.color }}
                  >
                    {tapFeedback.label}
                  </p>
                )}

                <p className="text-xl font-black text-slate-900">
                  {revealed
                    ? `${LEMON_STYLE[pickedColorRef.current].label} 완성!`
                    : '타이밍에 맞춰 톡! 누르세요'}
                </p>
                <p className="text-xs font-bold text-yellow-700">
                  선택한 레몬: {LEMON_TYPES[selectedIdx].name}
                </p>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Bottom Prize Guide */}
      <div className="relative z-10 flex items-center justify-center gap-6 text-sm text-yellow-950/80 font-semibold border-t border-yellow-900/10 pt-3">
        {game.prizes.map((p, i) => (
          <span key={p.id} className={p.stock <= 0 ? 'line-through opacity-40' : ''}>
            {p.tierLabel || `${i + 1}등`}: <strong className="text-slate-900">{p.name}</strong>
          </span>
        ))}
      </div>
    </div>
  );
};
