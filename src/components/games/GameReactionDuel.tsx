import React, { useEffect, useRef, useState } from 'react';
import { Zap } from 'lucide-react';
import type { GameConfig, RewardOutcome } from '../../types';
import { resolveSkillPrize } from '../../utils/storage';
import { soundEngine } from '../../utils/sound';
import { LemontokMascot, SaerogumiMascot } from '../Mascots';

interface GameReactionDuelProps {
  game: GameConfig;
  onComplete: (outcome: RewardOutcome) => void;
}

export const GameReactionDuel: React.FC<GameReactionDuelProps> = ({ game, onComplete }) => {
  const [phase, setPhase] = useState<'ready' | 'waiting' | 'go' | 'result'>('ready');
  const [winner, setWinner] = useState<1 | 2 | null>(null);
  const [reactionMs, setReactionMs] = useState<number | null>(null);
  const [falseStarter, setFalseStarter] = useState<1 | 2 | null>(null);

  const goTimeRef = useRef<number>(0);
  const waitTimerRef = useRef<number | null>(null);
  const finishedRef = useRef(false);

  useEffect(() => {
    return () => {
      if (waitTimerRef.current) window.clearTimeout(waitTimerRef.current);
    };
  }, []);

  const startRound = () => {
    if (phase !== 'ready') return;
    soundEngine.playTap();
    setWinner(null);
    setFalseStarter(null);
    setReactionMs(null);
    setPhase('waiting');
    finishedRef.current = false;

    const delay = 1900 + Math.random() * 2800; // Unpredictable 1.9~4.7s suspense!
    waitTimerRef.current = window.setTimeout(() => {
      goTimeRef.current = performance.now();
      setPhase('go');
      soundEngine.playBottleOpen();
    }, delay);
  };

  const conclude = (winPlayer: 1 | 2, ms: number | null, foulPlayer: 1 | 2 | null) => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    if (waitTimerRef.current) window.clearTimeout(waitTimerRef.current);

    setWinner(winPlayer);
    setReactionMs(ms);
    setFalseStarter(foulPlayer);
    setPhase('result');

    if (foulPlayer) {
      soundEngine.playLose();
    } else {
      soundEngine.playWin();
    }

    const prize = resolveSkillPrize(game, 0);
    const winName = winPlayer === 1 ? '민트 팀(왼쪽)' : '골드 팀(오른쪽)';
    const detail = foulPlayer
      ? `${foulPlayer === 1 ? '민트 팀' : '골드 팀'} 부정출발! ${winName} 승`
      : `${winName} 승 · ${ms ? `${(ms / 1000).toFixed(3)}초` : ''}`;

    window.setTimeout(() => {
      if (!prize) {
        onComplete({ gameId: game.id, prize: null, isOutOfStock: true, detailNote: detail });
      } else {
        onComplete({
          gameId: game.id,
          prize,
          headline: `${winName} 승리!`,
          subline: foulPlayer
            ? '신호보다 먼저 눌러 부정출발 판정되었습니다!'
            : `반응속도 ${ms ? `${(ms / 1000).toFixed(3)}초` : ''} 번개 터치!`,
          detailNote: detail,
        });
      }
    }, 1500);
  };

  const handleTapSide = (player: 1 | 2) => {
    if (phase === 'waiting') {
      // False start! Opponent wins immediately
      conclude(player === 1 ? 2 : 1, null, player);
    } else if (phase === 'go') {
      const ms = Math.round(performance.now() - goTimeRef.current);
      conclude(player, ms, null);
    }
  };

  return (
    <div className="relative w-full h-full grid grid-cols-2 select-none overflow-hidden">
      {/* Left Side: Player 1 (Mint / Saero) */}
      <button
        onPointerDown={() => handleTapSide(1)}
        className={`relative flex flex-col items-center justify-center p-8 transition-colors touch-manipulation border-r-4 border-slate-900 ${
          phase === 'go'
            ? 'bg-emerald-400 text-slate-950'
            : winner === 1
            ? 'bg-teal-600 text-white'
            : falseStarter === 1
            ? 'bg-rose-500 text-white'
            : 'bg-teal-50 text-teal-950 active:bg-teal-200'
        }`}
      >
        <SaerogumiMascot
          size={150}
          mood={winner === 1 ? 'excited' : falseStarter === 1 ? 'oops' : phase === 'go' ? 'happy' : 'idle'}
        />
        <p className="mt-4 text-3xl md:text-4xl font-black">민트 팀</p>
        <p className="mt-2 text-lg font-bold opacity-80">
          {phase === 'go'
            ? '지금 터치!!'
            : winner === 1
            ? falseStarter
              ? '상대 부정출발 · 승리!'
              : `승리! ${reactionMs ? `${(reactionMs / 1000).toFixed(3)}초` : ''}`
            : falseStarter === 1
            ? '앗! 부정출발!'
            : phase === 'waiting'
            ? '신호 기다리는 중...'
            : '이쪽 영역 터치 준비'}
        </p>
      </button>

      {/* Right Side: Player 2 (Gold / Lemonjin) */}
      <button
        onPointerDown={() => handleTapSide(2)}
        className={`relative flex flex-col items-center justify-center p-8 transition-colors touch-manipulation ${
          phase === 'go'
            ? 'bg-yellow-300 text-slate-950'
            : winner === 2
            ? 'bg-amber-500 text-slate-950'
            : falseStarter === 2
            ? 'bg-rose-500 text-white'
            : 'bg-amber-50 text-amber-950 active:bg-amber-200'
        }`}
      >
        <LemontokMascot
          size={150}
          mood={winner === 2 ? 'excited' : falseStarter === 2 ? 'oops' : phase === 'go' ? 'happy' : 'idle'}
        />
        <p className="mt-4 text-3xl md:text-4xl font-black">골드 팀</p>
        <p className="mt-2 text-lg font-bold opacity-80">
          {phase === 'go'
            ? '지금 터치!!'
            : winner === 2
            ? falseStarter
              ? '상대 부정출발 · 승리!'
              : `승리! ${reactionMs ? `${(reactionMs / 1000).toFixed(3)}초` : ''}`
            : falseStarter === 2
            ? '앗! 부정출발!'
            : phase === 'waiting'
            ? '신호 기다리는 중...'
            : '이쪽 영역 터치 준비'}
        </p>
      </button>

      {/* Center Signal Hub */}
      <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
        {phase === 'ready' ? (
          <button
            onClick={startRound}
            className="pointer-events-auto w-48 h-48 rounded-full bg-slate-900 text-white border-8 border-white shadow-2xl flex flex-col items-center justify-center hover:scale-105 active:scale-95 transition-transform"
          >
            <Zap className="w-10 h-10 text-yellow-300 mb-1" />
            <span className="text-2xl font-black">대결 시작</span>
            <span className="text-xs text-slate-300 mt-1">5초 순발력 승부</span>
          </button>
        ) : (
          <div
            className={`w-44 h-44 rounded-full border-8 border-white shadow-2xl flex flex-col items-center justify-center ${
              phase === 'go'
                ? 'bg-rose-600 text-white scale-115 anim-speed-pulse'
                : phase === 'waiting'
                ? 'bg-slate-900 text-amber-300'
                : 'bg-slate-900 text-white'
            }`}
          >
            {phase === 'waiting' && (
              <>
                <span className="text-xl font-black">대기...</span>
                <span className="text-xs text-slate-300 mt-1">먼저 누르면 반칙!</span>
              </>
            )}
            {phase === 'go' && <span className="text-4xl font-black">지금!!</span>}
            {phase === 'result' && (
              <span className="text-2xl font-black">
                {winner === 1 ? '민트 승!' : '골드 승!'}
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
