import React, { useEffect, useRef, useState } from 'react';
import { Flame } from 'lucide-react';
import type { FoamSkillConfig, GameConfig, RewardOutcome } from '../../types';
import { resolveSkillPrize } from '../../utils/storage';
import { soundEngine } from '../../utils/sound';
import { KloudyMascot } from '../Mascots';

interface GameFoamProps {
  game: GameConfig;
  config: FoamSkillConfig;
  onComplete: (outcome: RewardOutcome) => void;
}

type SpeedMode = 'slow' | 'normal' | 'turbo';

export const GameFoam: React.FC<GameFoamProps> = ({ game, config, onComplete }) => {
  const [fillPct, setFillPct] = useState(0);
  const [isPouring, setIsPouring] = useState(false);
  const [speedMode, setSpeedMode] = useState<SpeedMode>('normal');
  const [roundMessage, setRoundMessage] = useState<string>('단 1번의 기회! 속도 변속을 조심하며 목표선에 멈추세요!');
  const [isLocked, setIsLocked] = useState(false);
  const [finalResult, setFinalResult] = useState<{ pct: number; error: number } | null>(null);

  const rafRef = useRef<number | null>(null);
  const lastTimeRef = useRef<number | null>(null);
  const currentPctRef = useRef<number>(0);
  const speedFactorRef = useRef<number>(1.0);
  const nextShiftPctRef = useRef<number>(18);
  const surgeCountRef = useRef<number>(0);

  const target = config.targetLinePercent;

  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      soundEngine.stopPour();
    };
  }, []);

  const pickNextSpeedShift = (pct: number) => {
    // Guarantees thrilling unpredictable speed changes (slow creep vs sudden turbo surge!)
    const r = Math.random();
    let mode: SpeedMode = 'normal';
    let factor = 1.0;

    if (pct >= target - 28 && surgeCountRef.current === 0) {
      // Always give at least one heart-pounding turbo surge before the goal line!
      mode = 'turbo';
      factor = 2.15 + Math.random() * 0.45;
      surgeCountRef.current += 1;
      soundEngine.playSpeedSurge();
    } else if (r < 0.34) {
      mode = 'slow';
      factor = 0.42 + Math.random() * 0.18;
    } else if (r < 0.72) {
      mode = 'turbo';
      factor = 1.9 + Math.random() * 0.55;
      surgeCountRef.current += 1;
      soundEngine.playSpeedSurge();
    } else {
      mode = 'normal';
      factor = 0.95 + Math.random() * 0.25;
    }

    speedFactorRef.current = factor;
    setSpeedMode(mode);
    soundEngine.setPourPitch(factor);
    nextShiftPctRef.current = pct + 14 + Math.random() * 14;
  };

  const stepPour = (timestamp: number) => {
    if (lastTimeRef.current === null) lastTimeRef.current = timestamp;
    const dt = (timestamp - lastTimeRef.current) / 1000;
    lastTimeRef.current = timestamp;

    if (currentPctRef.current >= nextShiftPctRef.current && currentPctRef.current < 94) {
      pickNextSpeedShift(currentPctRef.current);
    }

    const next = Math.min(100, currentPctRef.current + dt * config.pourSpeed * speedFactorRef.current);
    currentPctRef.current = next;
    setFillPct(next);

    if (next >= 100) {
      finishAttempt(next);
      return;
    }
    rafRef.current = requestAnimationFrame(stepPour);
  };

  const handleStartPour = () => {
    if (isLocked || isPouring) return;
    currentPctRef.current = 0;
    speedFactorRef.current = 0.8 + Math.random() * 0.4;
    nextShiftPctRef.current = 18 + Math.random() * 12;
    surgeCountRef.current = 0;
    setSpeedMode('normal');
    setFillPct(0);
    setFinalResult(null);
    setIsPouring(true);
    setRoundMessage('따르는 중... 언제 빨라질지 몰라요!');
    lastTimeRef.current = null;
    soundEngine.startPour();
    rafRef.current = requestAnimationFrame(stepPour);
  };

  const finishAttempt = (finalPct: number) => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    soundEngine.stopPour();
    setIsPouring(false);
    setIsLocked(true);

    const err = Math.round(Math.abs(finalPct - target) * 10) / 10;
    const roundedPct = Math.round(finalPct * 10) / 10;
    setFinalResult({ pct: roundedPct, error: err });

    const tierIndex =
      err <= config.tier1MaxError
        ? 0
        : err <= config.tier2MaxError
        ? 1
        : err <= config.tier3MaxError
        ? 2
        : err <= config.tier4MaxError
        ? 3
        : 4;

    const wonPrize = resolveSkillPrize(game, tierIndex);
    soundEngine.playLand(tierIndex === 0);
    setRoundMessage(
      tierIndex === 0
        ? `대박! 단 1번 만에 오차 ${err}% 달성!`
        : finalPct >= 100
        ? '아앗! 거품이 넘쳐버렸습니다!'
        : `정지! 최종 오차 ${err}% 기록!`
    );

    window.setTimeout(() => {
      if (!wonPrize) {
        onComplete({ gameId: game.id, prize: null, isOutOfStock: true, detailNote: `오차 ${err}%` });
      } else {
        soundEngine.playWin();
        onComplete({
          gameId: game.id,
          prize: wonPrize,
          headline: tierIndex === 0 ? '황금 거품 마스터!' : '도전 결과 확인!',
          subline: `단 1회 도전으로 목표선 오차 ${err}%를 기록했습니다.`,
          detailNote: `오차 ${err}% (${roundedPct}% / 목표 ${target}%)`,
        });
      }
    }, 1150);
  };

  const handleStopPour = () => {
    if (!isPouring) return;
    finishAttempt(currentPctRef.current);
  };

  const speedLabel =
    speedMode === 'turbo' ? '급가속!' : speedMode === 'slow' ? '살금살금' : '보통 속도';

  return (
    <div
      className="relative w-full h-full flex flex-col justify-between p-6 md:p-8 overflow-hidden transition-colors duration-200"
      style={{
        background:
          isPouring && speedMode === 'turbo'
            ? 'linear-gradient(155deg, #FEF2F2 0%, #FED7AA 55%, #FDBA74 100%)'
            : 'linear-gradient(155deg, #FFFBEB 0%, #FEF3C7 55%, #FDE68A 100%)',
      }}
    >
      {/* Header */}
      <div className="relative z-10 flex items-center justify-between">
        <div>
          <p className="text-sm font-bold text-amber-800">클라우드 · 실력형 게임 (단판 승부)</p>
          <h2 className="text-2xl md:text-3xl font-black text-slate-900">{roundMessage}</h2>
        </div>
        <div className="flex items-center gap-6 text-right">
          <div>
            <p className="text-xs font-semibold text-amber-900">기회</p>
            <p className="text-2xl font-black text-slate-900 tabular-nums">단 1회</p>
          </div>
          <div>
            <p className="text-xs font-semibold text-amber-900">목표선</p>
            <p className="text-2xl font-black text-rose-600 tabular-nums">{target}%</p>
          </div>
        </div>
      </div>

      {/* Main Split Stage */}
      <div className="relative z-10 flex-1 grid grid-cols-12 items-center gap-6 my-2">
        {/* Left: Kloudy Mascot & Live Speed Warning */}
        <div className="col-span-4 flex flex-col items-center justify-center gap-4">
          <KloudyMascot
            size={180}
            mood={
              finalResult && finalResult.error <= config.tier1MaxError
                ? 'excited'
                : isPouring && speedMode === 'turbo'
                ? 'oops'
                : isPouring
                ? 'happy'
                : 'idle'
            }
          />

          <div
            className={`w-full max-w-xs px-5 py-4 rounded-2xl border-2 text-center shadow-sm transition-all ${
              isPouring && speedMode === 'turbo'
                ? 'bg-rose-600 border-rose-800 text-white anim-speed-pulse'
                : isPouring && speedMode === 'slow'
                ? 'bg-sky-50 border-sky-300 text-sky-900'
                : 'bg-white/90 border-amber-200 text-slate-800'
            }`}
          >
            <p className="text-xs font-bold opacity-80">현재 맥주 속도</p>
            <p className="mt-1 flex items-center justify-center gap-1.5 text-2xl font-black">
              {isPouring && speedMode === 'turbo' && <Flame className="w-6 h-6" />}
              <span>{isPouring ? speedLabel : finalResult ? `오차 ${finalResult.error}%` : '대기 중'}</span>
            </p>
          </div>
        </div>

        {/* Center: Draft Beer Glass & Cloud Foam */}
        <div className="col-span-4 flex flex-col items-center justify-center">
          <div className="relative w-52 h-80 md:h-96 flex flex-col items-center">
            {/* Dynamic Pouring Stream */}
            {isPouring && (
              <div
                className="absolute -top-6 left-1/2 -translate-x-1/2 rounded-full z-20 transition-all duration-100"
                style={{
                  width: speedMode === 'turbo' ? 28 : speedMode === 'slow' ? 7 : 15,
                  height: 52,
                  backgroundColor: speedMode === 'turbo' ? '#EA580C' : '#F59E0B',
                }}
              />
            )}

            {/* Glass */}
            <div className="relative w-44 h-full rounded-b-[2.5rem] rounded-t-xl border-[6px] border-indigo-950/85 bg-white/75 shadow-2xl overflow-hidden">
              {/* Target Line */}
              <div
                className="absolute left-0 right-0 z-20 flex items-center"
                style={{ bottom: `${target}%` }}
              >
                <div className="w-full border-t-4 border-dashed border-rose-600" />
                <span className="absolute -top-6 right-2 px-2 py-0.5 rounded bg-rose-600 text-white text-[11px] font-black tabular-nums">
                  목표 {target}%
                </span>
              </div>

              {/* Beer liquid */}
              <div
                className="absolute bottom-0 left-0 right-0"
                style={{
                  height: `${fillPct}%`,
                  background: 'linear-gradient(180deg, #F59E0B 0%, #D97706 60%, #B45309 100%)',
                }}
              >
                <div className="absolute -top-7 -left-3 -right-3 h-12 bg-[#FFFBEB] rounded-[50%] shadow-inner flex items-end justify-around overflow-hidden">
                  <div className="w-12 h-12 bg-white rounded-full -mb-4" />
                  <div className="w-14 h-14 bg-white rounded-full -mb-5" />
                  <div className="w-12 h-12 bg-white rounded-full -mb-4" />
                </div>
                {fillPct > 8 && (
                  <>
                    <div className="absolute bottom-4 left-6 w-2 h-2 rounded-full bg-amber-200/80 anim-bubble" />
                    <div className="absolute bottom-6 left-20 w-1.5 h-1.5 rounded-full bg-amber-100/90 anim-bubble" style={{ animationDelay: '0.5s' }} />
                    <div className="absolute bottom-2 right-8 w-2 h-2 rounded-full bg-amber-200/75 anim-bubble" style={{ animationDelay: '1.1s' }} />
                  </>
                )}
              </div>

              <div className="absolute top-4 bottom-8 left-3 w-3 rounded-full bg-white/50 pointer-events-none" />
            </div>

            <div className="w-36 h-4 bg-indigo-950/85 rounded-b-xl -mt-1" />
          </div>
        </div>

        {/* Right: Hold-to-Pour Button */}
        <div className="col-span-4 flex flex-col items-center justify-center gap-5">
          <div className="text-center">
            <p className="text-sm font-bold text-amber-900">현재 거품 높이</p>
            <p className="text-5xl font-black text-indigo-950 tabular-nums">{fillPct.toFixed(1)}%</p>
          </div>

          <button
            disabled={isLocked}
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              handleStartPour();
            }}
            onPointerUp={handleStopPour}
            onPointerCancel={handleStopPour}
            className={`w-56 h-56 rounded-full shadow-2xl border-8 flex flex-col items-center justify-center select-none transition-transform touch-none ${
              isPouring
                ? speedMode === 'turbo'
                  ? 'scale-95 bg-rose-600 border-amber-200 text-white'
                  : 'scale-95 bg-amber-600 border-amber-200 text-white'
                : isLocked
                ? 'bg-slate-300 border-slate-200 text-slate-500 cursor-not-allowed'
                : 'bg-indigo-950 border-amber-400 text-amber-100 hover:scale-105'
            }`}
          >
            <span className="text-2xl font-black">{isPouring ? '손을 떼세요!' : '꾹 누르기'}</span>
            <span className="mt-1.5 text-sm font-semibold opacity-85">
              {isPouring ? '지금 멈춰!' : '단 1회 도전!'}
            </span>
          </button>

          <p className="text-xs font-semibold text-amber-900/80 text-center">
            느리게 흐르다가 갑자기 급가속합니다! 긴장을 놓지 마세요.
          </p>
        </div>
      </div>

      {/* Bottom Prize Guide */}
      <div className="relative z-10 flex items-center justify-center gap-6 text-sm text-amber-950/80 font-semibold border-t border-amber-900/10 pt-3">
        {game.prizes.map((p, i) => {
          const rule =
            i === 0
              ? `오차 ${config.tier1MaxError}% 이내`
              : i === 1
              ? `오차 ${config.tier2MaxError}% 이내`
              : i === 2
              ? game.prizes.length > 3
                ? `오차 ${config.tier3MaxError}% 이내`
                : '참가 굿즈'
              : i === 3
              ? game.prizes.length > 4
                ? `오차 ${config.tier4MaxError}% 이내`
                : '참가 굿즈'
              : '참가 굿즈';
          return (
            <span key={p.id} className={p.stock <= 0 ? 'line-through opacity-40' : ''}>
              {rule}: <strong className="text-slate-900">{p.name}</strong>
            </span>
          );
        })}
      </div>
    </div>
  );
};
