import React, { useEffect, useRef, useState } from 'react';
import { Play, Square } from 'lucide-react';
import type { GameConfig, RewardOutcome } from '../../types';
import { resolveSkillPrize } from '../../utils/storage';
import { soundEngine } from '../../utils/sound';
import { SaerogumiMascot } from '../Mascots';

interface GameZeroTimerProps {
  game: GameConfig;
  onComplete: (outcome: RewardOutcome) => void;
}

export const GameZeroTimer: React.FC<GameZeroTimerProps> = ({ game, onComplete }) => {
  const [targetSec, setTargetSec] = useState<number>(3.0);
  const [blindMode, setBlindMode] = useState<boolean>(false);
  const [phase, setPhase] = useState<'ready' | 'running' | 'stopped'>('ready');
  const [elapsed, setElapsed] = useState<number>(0);
  const [diff, setDiff] = useState<number | null>(null);

  const rafRef = useRef<number | null>(null);
  const startTimeRef = useRef<number>(0);

  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const tick = (now: number) => {
    const sec = (now - startTimeRef.current) / 1000;
    setElapsed(sec);
    if (sec >= targetSec + 5) {
      stopTimer(sec);
      return;
    }
    rafRef.current = requestAnimationFrame(tick);
  };

  const startTimer = () => {
    if (phase !== 'ready') return;
    soundEngine.playStart();
    startTimeRef.current = performance.now();
    setElapsed(0);
    setDiff(null);
    setPhase('running');
    rafRef.current = requestAnimationFrame(tick);
  };

  const stopTimer = (forcedSec?: number) => {
    if (phase !== 'running') return;
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    const finalSec = forcedSec ?? (performance.now() - startTimeRef.current) / 1000;
    const error = Math.abs(finalSec - targetSec);
    setElapsed(finalSec);
    setDiff(error);
    setPhase('stopped');

    const tierIdx = error <= 0.05 ? 0 : error <= 0.2 ? 1 : 2;
    const prize = resolveSkillPrize(game, tierIdx);
    soundEngine.playLand(tierIdx === 0);

    window.setTimeout(() => {
      if (!prize) {
        onComplete({
          gameId: game.id,
          prize: null,
          isOutOfStock: true,
          detailNote: `${finalSec.toFixed(2)}초 (오차 ${error.toFixed(2)}초)`,
        });
      } else {
        soundEngine.playWin();
        onComplete({
          gameId: game.id,
          prize,
          headline:
            error <= 0.02
              ? '신내린 감각! 거의 정확!'
              : tierIdx === 0
              ? '초정밀 ZERO 타이밍 성공!'
              : `${finalSec.toFixed(2)}초 정지!`,
          subline: `목표 ${targetSec.toFixed(2)}초 대비 오차 ${error.toFixed(2)}초!`,
          detailNote: `${finalSec.toFixed(2)}초 (목표 ${targetSec.toFixed(2)}초 / 오차 ${error.toFixed(2)}초)`,
        });
      }
    }, 1350);
  };

  const isBlinded = blindMode && phase === 'running' && elapsed >= targetSec * 0.48;

  return (
    <div
      className="relative w-full h-full flex flex-col justify-between p-6 md:p-8 overflow-hidden"
      style={{
        background:
          phase === 'stopped' && diff !== null && diff <= 0.05
            ? 'linear-gradient(155deg, #FEFCE8 0%, #CCFBF1 55%, #5EEAD4 100%)'
            : 'linear-gradient(155deg, #F0FDFA 0%, #E6FFFA 55%, #CCFBF1 100%)',
      }}
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <SaerogumiMascot size={66} mood={diff !== null && diff <= 0.05 ? 'excited' : phase === 'running' ? 'happy' : 'idle'} />
          <div>
            <p className="text-sm font-bold text-teal-700">새로 · 초스피드 실력형 (10초 컷)</p>
            <h2 className="text-2xl md:text-3xl font-black text-slate-900">
              {phase === 'ready'
                ? `정확히 ${targetSec.toFixed(2)}초에 멈춰보세요!`
                : phase === 'running'
                ? isBlinded
                  ? '숫자가 가려졌어요! 감으로 멈추세요!'
                  : '집중! 목표 숫자에서 정지 버튼!'
                : `오차 ${diff?.toFixed(2)}초 기록!`}
            </h2>
          </div>
        </div>

        {/* Target & Blind options (only before starting) */}
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 p-1 rounded-xl bg-white border border-teal-200">
            {[3.0, 5.0, 7.77].map((val) => (
              <button
                key={val}
                disabled={phase !== 'ready'}
                onClick={() => {
                  soundEngine.playTap();
                  setTargetSec(val);
                }}
                className={`px-3 py-1.5 rounded-lg text-sm font-black tabular-nums transition-colors ${
                  targetSec === val ? 'bg-teal-700 text-white' : 'text-slate-600 hover:bg-teal-50 disabled:opacity-40'
                }`}
              >
                {val.toFixed(2)}초
              </button>
            ))}
          </div>
          <button
            disabled={phase !== 'ready'}
            onClick={() => {
              soundEngine.playTap();
              setBlindMode((b) => !b);
            }}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-colors ${
              blindMode
                ? 'bg-slate-900 text-yellow-300 border-slate-900'
                : 'bg-white text-slate-600 border-teal-200'
            } disabled:opacity-40`}
          >
            {blindMode ? '블라인드 ON' : '블라인드 OFF'}
          </button>
        </div>
      </div>

      {/* Giant Stopwatch Stage */}
      <div className="flex-1 flex flex-col items-center justify-center gap-8">
        <div className="relative px-12 md:px-20 py-8 rounded-[2.5rem] bg-slate-900 border-[8px] border-teal-400 shadow-2xl text-center min-w-[340px]">
          <p className="text-xs font-bold tracking-widest text-teal-300 mb-2">
            목표 {targetSec.toFixed(2)}초
          </p>
          <p
            className="font-mono text-7xl md:text-8xl font-black tracking-tight tabular-nums leading-none"
            style={{
              color:
                phase === 'stopped' && diff !== null && diff <= 0.05
                  ? '#FACC15'
                  : isBlinded
                  ? '#334155'
                  : '#FFFFFF',
            }}
          >
            {isBlinded ? '?.??' : elapsed.toFixed(2)}
            <span className="text-3xl md:text-4xl ml-1 text-teal-400">s</span>
          </p>
          {phase === 'stopped' && diff !== null && (
            <p className="mt-3 text-lg font-black text-teal-300 tabular-nums anim-pop-in">
              오차: {diff.toFixed(3)}초
            </p>
          )}
        </div>

        <button
          onClick={phase === 'ready' ? startTimer : () => stopTimer()}
          disabled={phase === 'stopped'}
          className={`w-72 py-6 rounded-3xl font-black text-3xl shadow-2xl flex items-center justify-center gap-3 active:scale-95 transition-all ${
            phase === 'ready'
              ? 'bg-teal-600 text-white hover:bg-teal-700'
              : phase === 'running'
              ? 'bg-rose-600 text-white hover:bg-rose-700 anim-speed-pulse'
              : 'bg-slate-300 text-slate-500 cursor-not-allowed'
          }`}
        >
          {phase === 'ready' ? (
            <>
              <Play className="w-8 h-8 fill-current" />
              <span>시작!</span>
            </>
          ) : (
            <>
              <Square className="w-8 h-8 fill-current" />
              <span>정지!</span>
            </>
          )}
        </button>
      </div>

      {/* Bottom Tier Guide */}
      <div className="flex items-center justify-center gap-6 text-sm text-teal-950/80 font-semibold border-t border-teal-900/10 pt-3">
        {game.prizes.map((p, i) => (
          <span key={p.id} className={p.stock <= 0 ? 'line-through opacity-40' : ''}>
            {p.tierLabel || `${i + 1}등`}: <strong className="text-slate-900">{p.name}</strong>
          </span>
        ))}
      </div>
    </div>
  );
};
