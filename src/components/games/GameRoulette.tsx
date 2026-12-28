import React, { useEffect, useMemo, useRef, useState } from 'react';
import type { GameConfig, RewardOutcome } from '../../types';
import { getNormalizedDrawPrizes } from '../../utils/storage';
import { soundEngine } from '../../utils/sound';
import { KloudyMascot, LemontokMascot, SaerogumiMascot } from '../Mascots';

interface GameRouletteProps {
  game: GameConfig;
  onComplete: (outcome: RewardOutcome) => void;
}

const SLICE_PALETTE = [
  { fill: '#0D9488', text: '#FFFFFF' }, // Saero deep mint
  { fill: '#FACC15', text: '#422006' }, // Lemonjin bright yellow
  { fill: '#D97706', text: '#FFFFFF' }, // Kloud rich amber
  { fill: '#2DD4BF', text: '#134E4A' }, // Saero bright mint
  { fill: '#F59E0B', text: '#1E1B4B' }, // Kloud gold
];

function polarToXY(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
}

function makeSlicePath(cx: number, cy: number, r: number, startAngle: number, endAngle: number) {
  if (endAngle - startAngle >= 359.99) {
    return `M ${cx} ${cy - r} A ${r} ${r} 0 1 1 ${cx - 0.01} ${cy - r} Z`;
  }
  const start = polarToXY(cx, cy, r, endAngle);
  const end = polarToXY(cx, cy, r, startAngle);
  const largeArc = endAngle - startAngle <= 180 ? '0' : '1';
  return `M ${cx} ${cy} L ${start.x} ${start.y} A ${r} ${r} 0 ${largeArc} 0 ${end.x} ${end.y} Z`;
}

export const GameRoulette: React.FC<GameRouletteProps> = ({ game, onComplete }) => {
  const [rotation, setRotation] = useState(0);
  const [isSpinning, setIsSpinning] = useState(false);
  const [pointerAngle, setPointerAngle] = useState(0);
  const [liveSliceIdx, setLiveSliceIdx] = useState<number>(0);
  const [tensionStage, setTensionStage] = useState<'idle' | 'fast' | 'crawl' | 'done'>('idle');
  const [wonIdx, setWonIdx] = useState<number | null>(null);

  const rafRef = useRef<number | null>(null);
  const lastSliceRef = useRef<number>(-1);
  const lastBeatRef = useRef<number>(0);
  const dragStartRef = useRef<{ angle: number; t: number } | null>(null);
  const wheelRef = useRef<HTMLDivElement | null>(null);

  const slices = useMemo(() => {
    const normalized = getNormalizedDrawPrizes(game);
    let cursor = 0;
    return normalized.map((entry, idx) => {
      const span = (entry.weight / 100) * 360;
      const startAngle = cursor;
      const endAngle = cursor + span;
      cursor = endAngle;
      const color = SLICE_PALETTE[idx % SLICE_PALETTE.length];
      return {
        ...entry,
        startAngle,
        endAngle,
        midAngle: (startAngle + endAngle) / 2,
        fill: color.fill,
        textColor: color.text,
      };
    });
  }, [game]);

  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const findSliceAtAngle = (rotDeg: number) => {
    const normalized = ((360 - (rotDeg % 360)) + 360) % 360;
    return slices.findIndex((s) => normalized >= s.startAngle && normalized < s.endAngle);
  };

  /**
   * Custom high-suspense easing:
   * - 0.00 -> 0.35: explosive rapid launch spin
   * - 0.35 -> 0.72: smooth dramatic slowdown
   * - 0.72 -> 0.93: agonizing slow crawl across borders!
   * - 0.93 -> 1.00: tiny edge-tease overshoot & rebound settle
   */
  const suspenseEase = (t: number, teaseAmt: number) => {
    if (t < 0.72) {
      const u = t / 0.72;
      return 0.88 * (1 - Math.pow(1 - u, 2.8));
    }
    if (t < 0.93) {
      const u = (t - 0.72) / 0.21;
      const eased = 1 - Math.pow(1 - u, 2.2);
      return 0.88 + (0.12 + teaseAmt) * eased;
    }
    const u = (t - 0.93) / 0.07;
    return 1 + teaseAmt * (1 - Math.sin((u * Math.PI) / 2));
  };

  const triggerSpin = () => {
    if (isSpinning) return;
    if (slices.length === 0) {
      soundEngine.playLose();
      onComplete({ gameId: game.id, prize: null, isOutOfStock: true });
      return;
    }

    setIsSpinning(true);
    setWonIdx(null);
    setTensionStage('fast');
    soundEngine.playStart();

    // Pick winner strictly by normalized probability
    const r = Math.random() * 100;
    let acc = 0;
    let targetSliceIdx = slices.length - 1;
    for (let i = 0; i < slices.length; i++) {
      acc += slices[i].weight;
      if (r <= acc) {
        targetSliceIdx = i;
        break;
      }
    }

    const chosen = slices[targetSliceIdx];
    const span = chosen.endAngle - chosen.startAngle;
    // Land dramatically near an edge (either start or end of slice!) for extra suspense!
    const nearEdge = Math.random() < 0.65;
    const edgePad = Math.max(1.2, Math.min(6, span * 0.14));
    const localTarget = nearEdge
      ? Math.random() < 0.5
        ? chosen.startAngle + edgePad
        : chosen.endAngle - edgePad
      : chosen.startAngle + span * (0.25 + Math.random() * 0.5);

    const desiredFinalMod = (360 - localTarget) % 360;
    const currentMod = rotation % 360;
    let delta = desiredFinalMod - currentMod;
    if (delta < 0) delta += 360;

    // 9 full high-speed rotations + final suspense crawl!
    const totalDelta = 360 * 9 + delta;
    const teaseAmt = nearEdge ? 0.004 : 0.0018;
    const startRot = rotation;
    const duration = 6400; // Long, thrilling build-up!
    const startTime = performance.now();

    const animate = (now: number) => {
      const t = Math.min(1, (now - startTime) / duration);
      const progress = suspenseEase(t, teaseAmt);
      const cur = startRot + totalDelta * progress;
      setRotation(cur);

      const sIdx = findSliceAtAngle(cur);
      if (sIdx >= 0) {
        setLiveSliceIdx(sIdx);
        if (sIdx !== lastSliceRef.current) {
          lastSliceRef.current = sIdx;
          soundEngine.playTick();
          // Stronger pointer flick during fast spin, gentle bend during slow crawl
          setPointerAngle(t < 0.65 ? -26 : -14);
          window.setTimeout(() => setPointerAngle(0), t < 0.65 ? 65 : 140);
        }
      }

      if (t >= 0.72 && t < 1) {
        setTensionStage('crawl');
        if (now - lastBeatRef.current > 460) {
          lastBeatRef.current = now;
          soundEngine.playTension();
        }
      }

      if (t < 1) {
        rafRef.current = requestAnimationFrame(animate);
      } else {
        rafRef.current = null;
        setPointerAngle(0);
        setTensionStage('done');
        setWonIdx(targetSliceIdx);
        setLiveSliceIdx(targetSliceIdx);
        soundEngine.playWin();
        window.setTimeout(() => {
          onComplete({
            gameId: game.id,
            prize: chosen.prize,
            headline: chosen.prize.isMiss ? '아쉽지만 다음 기회에!' : `${chosen.prize.name} 당첨!`,
            subline: '아슬아슬한 멈춤 끝에 행운이 확정되었습니다!',
            detailNote: `${chosen.prize.tierLabel || `${targetSliceIdx + 1}등`} (${chosen.weight.toFixed(1)}%)`,
          });
        }, 1100);
      }
    };

    rafRef.current = requestAnimationFrame(animate);
  };

  const handleWheelPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isSpinning || !wheelRef.current) return;
    const rect = wheelRef.current.getBoundingClientRect();
    const angle = Math.atan2(e.clientY - (rect.top + rect.height / 2), e.clientX - (rect.left + rect.width / 2));
    dragStartRef.current = { angle, t: performance.now() };
  };

  const handleWheelPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragStartRef.current || !wheelRef.current || isSpinning) return;
    const rect = wheelRef.current.getBoundingClientRect();
    const endAngle = Math.atan2(e.clientY - (rect.top + rect.height / 2), e.clientX - (rect.left + rect.width / 2));
    const moved = Math.abs(endAngle - dragStartRef.current.angle);
    dragStartRef.current = null;
    if (moved > 0.12) {
      triggerSpin();
    }
  };

  const currentLiveSlice = slices[liveSliceIdx];

  return (
    <div
      className="relative w-full h-full flex flex-col justify-between p-6 md:p-8 overflow-hidden transition-colors duration-500"
      style={{
        background:
          tensionStage === 'crawl'
            ? 'linear-gradient(135deg, #FEF2F2 0%, #FEF08A 50%, #FDE68A 100%)'
            : 'linear-gradient(135deg, #F0FDFA 0%, #FEFCE8 50%, #FFFBEB 100%)',
      }}
    >
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-bold text-slate-600">새로 · 레몬진 · 클라우드 통합 추첨형</p>
          <h2 className="text-2xl md:text-3xl font-black text-slate-900">
            {tensionStage === 'fast'
              ? '초고속 회전! 과연 어디에 멈출까요?'
              : tensionStage === 'crawl'
              ? '두근두근... 아슬아슬하게 멈추는 중!'
              : tensionStage === 'done'
              ? '정지! 결과가 확정되었습니다!'
              : '원판을 손가락으로 휙! 돌리거나 버튼을 눌러주세요!'}
          </h2>
        </div>
        <div className="flex items-end -space-x-3">
          <SaerogumiMascot size={64} mood={tensionStage === 'crawl' ? 'oops' : wonIdx !== null ? 'excited' : 'idle'} />
          <LemontokMascot size={64} mood={tensionStage === 'crawl' ? 'oops' : wonIdx !== null ? 'excited' : 'idle'} />
          <KloudyMascot size={64} mood={tensionStage === 'crawl' ? 'oops' : wonIdx !== null ? 'excited' : 'idle'} />
        </div>
      </div>

      {/* Main Split: Wheel + Suspense Live Indicator */}
      <div className="flex-1 grid grid-cols-12 items-center gap-6 my-1 min-h-0">
        {/* Wheel */}
        <div className="col-span-7 flex flex-col items-center justify-center gap-2">
          {/* Live pointer readout for extra nail-biting drama */}
          <div
            className={`px-5 py-1.5 rounded-full text-sm font-black shadow-md transition-all ${
              tensionStage === 'crawl'
                ? 'bg-rose-600 text-white anim-speed-pulse'
                : tensionStage === 'done'
                ? 'bg-slate-900 text-amber-300'
                : 'bg-white text-slate-700 border border-slate-200'
            }`}
          >
            {currentLiveSlice
              ? `현재 칸: ${currentLiveSlice.prize.name}`
              : '준비 중'}
          </div>

          <div className="relative w-[320px] h-[320px] md:w-[390px] md:h-[390px] flex items-center justify-center">
            {/* Outer rim with glowing bulb dots */}
            <div
              className={`absolute inset-0 rounded-full border-[12px] shadow-2xl transition-colors duration-300 ${
                tensionStage === 'crawl' ? 'border-rose-700 bg-rose-900' : 'border-slate-900 bg-slate-900'
              }`}
            />

            {/* Spring-flicked Top Pointer */}
            <div
              className="absolute -top-5 left-1/2 -translate-x-1/2 z-30 transition-transform duration-75"
              style={{
                transformOrigin: '50% 18%',
                transform: `rotate(${pointerAngle}deg)`,
              }}
            >
              <svg width="46" height="52" viewBox="0 0 46 52">
                <path
                  d="M23 50 L4 10 C2 5 6 2 11 2 L35 2 C40 2 44 5 42 10 Z"
                  fill="#E11D48"
                  stroke="#FFFFFF"
                  strokeWidth="4"
                  strokeLinejoin="round"
                />
              </svg>
            </div>

            {/* Rotating SVG Wheel */}
            <div
              ref={wheelRef}
              onPointerDown={handleWheelPointerDown}
              onPointerUp={handleWheelPointerUp}
              className="relative w-[calc(100%-24px)] h-[calc(100%-24px)] rounded-full overflow-hidden touch-none cursor-grab active:cursor-grabbing"
              style={{
                transform: `rotate(${rotation}deg)`,
                filter: tensionStage === 'fast' ? 'blur(0.6px)' : 'none',
              }}
            >
              <svg viewBox="0 0 400 400" className="w-full h-full">
                {slices.map((s, idx) => {
                  const pathD = makeSlicePath(200, 200, 200, s.startAngle, s.endAngle);
                  const labelPos = polarToXY(200, 200, 128, s.midAngle);
                  const pegPos = polarToXY(200, 200, 188, s.startAngle);
                  const span = s.endAngle - s.startAngle;
                  return (
                    <g key={s.prize.id}>
                      <path d={pathD} fill={s.fill} stroke="#FFFFFF" strokeWidth="3.5" />
                      {span >= 18 && (
                        <text
                          x={labelPos.x}
                          y={labelPos.y}
                          fill={s.textColor}
                          fontSize={span >= 55 ? '18' : span >= 34 ? '14' : '12'}
                          fontWeight="900"
                          textAnchor="middle"
                          dominantBaseline="middle"
                          transform={`rotate(${s.midAngle - 90}, ${labelPos.x}, ${labelPos.y})`}
                        >
                          {s.prize.name.length > 7 ? `${s.prize.name.slice(0, 6)}..` : s.prize.name}
                        </text>
                      )}
                      <circle cx={pegPos.x} cy={pegPos.y} r="6" fill="#FFFFFF" stroke="#0F172A" strokeWidth="2.5" />
                    </g>
                  );
                })}
              </svg>
            </div>

            {/* Center Bottle Cap Button */}
            <button
              onClick={triggerSpin}
              disabled={isSpinning}
              className={`absolute z-20 w-24 h-24 md:w-28 md:h-28 rounded-full border-4 border-white shadow-2xl flex flex-col items-center justify-center transition-transform ${
                isSpinning
                  ? tensionStage === 'crawl'
                    ? 'bg-rose-700 text-white scale-95'
                    : 'bg-slate-700 text-slate-200 scale-95'
                  : 'bg-slate-900 text-white hover:scale-105 active:scale-95'
              }`}
            >
              <span className="text-xs font-bold text-teal-300">
                {tensionStage === 'crawl' ? '두근!' : '돌리기'}
              </span>
              <span className="text-2xl font-black tracking-tight">SPIN</span>
            </button>
          </div>
        </div>

        {/* Right: Live Highlighting Prize Legend */}
        <div className="col-span-5 flex flex-col justify-center gap-3 pr-2">
          <p className="text-sm font-bold text-slate-500">경품 구성 (원판 크기 = 당첨 확률)</p>
          <div className="space-y-2.5">
            {slices.map((s, idx) => {
              const isHighlighted = (tensionStage === 'crawl' && liveSliceIdx === idx) || wonIdx === idx;
              return (
                <div
                  key={s.prize.id}
                  className={`flex items-center justify-between px-4 py-3 rounded-2xl border transition-all ${
                    isHighlighted
                      ? 'bg-slate-900 text-white border-slate-900 shadow-lg scale-[1.03]'
                      : 'bg-white text-slate-900 border-slate-200 shadow-sm'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className="w-5 h-5 rounded-md shrink-0 border border-black/10"
                      style={{ backgroundColor: s.fill }}
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-black truncate">{s.prize.name}</p>
                      <p className={`text-xs tabular-nums ${isHighlighted ? 'text-slate-300' : 'text-slate-500'}`}>
                        {s.prize.tierLabel || `${idx + 1}등`} · 잔여 {s.prize.stock}개
                      </p>
                    </div>
                  </div>
                  <span className="text-base font-black tabular-nums shrink-0 ml-2">
                    {s.weight.toFixed(1)}%
                  </span>
                </div>
              );
            })}
          </div>

          <button
            onClick={triggerSpin}
            disabled={isSpinning || slices.length === 0}
            className="mt-2 py-4 px-6 rounded-2xl bg-slate-900 text-white font-black text-lg shadow-lg hover:bg-slate-800 disabled:opacity-50 active:scale-[0.98] transition-all"
          >
            {isSpinning ? (tensionStage === 'crawl' ? '아슬아슬 정지 중...' : '초고속 회전 중!') : '룰렛 돌리기'}
          </button>
        </div>
      </div>
    </div>
  );
};
