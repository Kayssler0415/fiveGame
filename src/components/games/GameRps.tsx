import React, { useEffect, useRef, useState } from 'react';
import type { GameConfig, PrizeItem, RewardOutcome } from '../../types';
import { drawWeightedPrize } from '../../utils/storage';
import { soundEngine } from '../../utils/sound';
import { HandShapeSVG, SaeroBottleSVG, SaerogumiMascot } from '../Mascots';

type RpsMove = 'scissors' | 'rock' | 'paper';

const MOVE_META: Record<RpsMove, { label: string; beats: RpsMove; losesTo: RpsMove; hint: string }> = {
  scissors: { label: '가위', beats: 'paper', losesTo: 'rock', hint: '보를 이김' },
  rock: { label: '바위', beats: 'scissors', losesTo: 'paper', hint: '가위를 이김' },
  paper: { label: '보', beats: 'rock', losesTo: 'scissors', hint: '바위를 이김' },
};

interface GameRpsProps {
  game: GameConfig;
  onComplete: (outcome: RewardOutcome) => void;
}

export const GameRps: React.FC<GameRpsProps> = ({ game, onComplete }) => {
  const [phase, setPhase] = useState<'ready' | 'shaking' | 'reveal' | 'draw'>('ready');
  const [playerMove, setPlayerMove] = useState<RpsMove | null>(null);
  const [botMove, setBotMove] = useState<RpsMove | null>(null);
  const [drawCount, setDrawCount] = useState(0);
  const [roundResult, setRoundResult] = useState<'win' | 'lose' | 'draw' | null>(null);
  const [capOpened, setCapOpened] = useState(false);

  const targetPrizeRef = useRef<PrizeItem | null>(null);
  const targetIdxRef = useRef<number>(0);
  const timerRef = useRef<number[]>([]);

  useEffect(() => {
    const picked = drawWeightedPrize(game);
    targetPrizeRef.current = picked;
    const idx = picked ? game.prizes.findIndex((p) => p.id === picked.id) : 0;
    targetIdxRef.current = idx >= 0 ? idx : 0;
    return () => {
      timerRef.current.forEach((id) => window.clearTimeout(id));
    };
  }, [game]);

  const schedule = (fn: () => void, ms: number) => {
    const id = window.setTimeout(fn, ms);
    timerRef.current.push(id);
  };

  const handleChoose = (move: RpsMove) => {
    if (phase !== 'ready' && phase !== 'draw') return;
    soundEngine.playTap();
    setPlayerMove(move);
    setRoundResult(null);
    setCapOpened(false);
    setBotMove(null);
    setPhase('shaking');

    const picked = targetPrizeRef.current;
    const prizesCount = game.prizes.length;
    const targetIdx = targetIdxRef.current;

    if (!picked) {
      schedule(() => {
        onComplete({ gameId: game.id, prize: null, isOutOfStock: true });
      }, 900);
      return;
    }

    // Rule: 2 consecutive draws must resolve; 3+ prizes splits first-round win vs draw-then-win
    let outcomeType: 'win' | 'lose' | 'draw' = 'win';
    if (prizesCount === 1) {
      outcomeType = 'win';
    } else if (prizesCount === 2) {
      if (targetIdx === 0) {
        outcomeType = drawCount < 2 && Math.random() < 0.28 ? 'draw' : 'win';
      } else {
        outcomeType = drawCount < 2 && Math.random() < 0.28 ? 'draw' : 'lose';
      }
    } else {
      if (targetIdx === 0) {
        outcomeType = 'win';
      } else if (targetIdx === 1) {
        outcomeType = drawCount === 0 ? 'draw' : 'win';
      } else {
        outcomeType = drawCount < 2 && Math.random() < 0.22 ? 'draw' : 'lose';
      }
    }

    if (drawCount >= 2 && outcomeType === 'draw') {
      outcomeType = targetIdx <= 1 ? 'win' : 'lose';
    }

    const chosenBot: RpsMove =
      outcomeType === 'win'
        ? MOVE_META[move].beats
        : outcomeType === 'lose'
        ? MOVE_META[move].losesTo
        : move;

    // Bottle shakes excitedly, then POPS open revealing hand stamped on cap!
    schedule(() => {
      soundEngine.playBottleOpen();
      setBotMove(chosenBot);
      setCapOpened(true);
      setRoundResult(outcomeType);
      setPhase('reveal');

      if (outcomeType === 'draw') {
        schedule(() => {
          soundEngine.playDraw();
          setDrawCount((c) => c + 1);
          setPhase('draw');
        }, 1000);
      } else if (outcomeType === 'win') {
        schedule(() => {
          soundEngine.playWin();
          onComplete({
            gameId: game.id,
            prize: picked,
            headline: drawCount > 0 ? '비긴 뒤 극적인 승리!' : '새로구미를 이겼습니다!',
            subline: '병뚜껑이 팡! 열리며 브랜드 굿즈가 확정되었습니다.',
            detailNote: drawCount > 0 ? `${drawCount}회 무승부 후 승리` : '첫 판 승리',
          });
        }, 1350);
      } else {
        schedule(() => {
          soundEngine.playLose();
          onComplete({
            gameId: game.id,
            prize: picked,
            headline: picked.isMiss ? '아쉽게도 패배했어요' : '아쉬운 패배! 참가 굿즈 증정',
            subline: picked.isMiss ? '다음 기회에 다시 도전해 주세요.' : '새로구미가 준비한 감사 굿즈를 받아 가세요.',
            detailNote: drawCount > 0 ? `${drawCount}회 무승부 후 패배` : '패배',
          });
        }, 1300);
      }
    }, 760);
  };

  return (
    <div
      className="relative w-full h-full flex flex-col justify-between p-6 md:p-8 overflow-hidden"
      style={{
        background: 'linear-gradient(160deg, #F0FDFA 0%, #CCFBF1 58%, #99F6E4 100%)',
      }}
    >
      {/* Subtle floating mint bubbles */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute left-[8%] bottom-10 w-8 h-8 rounded-full bg-white/50 anim-bubble" />
        <div className="absolute left-[86%] bottom-16 w-12 h-12 rounded-full bg-white/40 anim-bubble" style={{ animationDelay: '0.9s' }} />
        <div className="absolute left-[46%] bottom-6 w-6 h-6 rounded-full bg-white/60 anim-bubble" style={{ animationDelay: '1.5s' }} />
      </div>

      {/* Top instruction bar */}
      <div className="relative z-10 flex items-center justify-between">
        <div>
          <p className="text-sm font-bold text-teal-700">새로 · 추첨형 게임</p>
          <h2 className="text-2xl md:text-3xl font-black text-slate-900">
            {phase === 'shaking'
              ? '새로 병뚜껑이 열립니다... 팡!'
              : phase === 'draw'
              ? '비겼습니다! 손을 다시 골라주세요'
              : roundResult === 'win'
              ? '승리! 뚜껑 속 승부가 결정됐습니다!'
              : roundResult === 'lose'
              ? '아쉽네요! 결과를 확인하세요'
              : '가위 · 바위 · 보 손 모양을 선택하세요!'}
          </h2>
        </div>
        <div className="text-right">
          <p className="text-xs font-semibold text-teal-800">연속 무승부</p>
          <p className="text-2xl font-black text-teal-900 tabular-nums">{drawCount} / 2</p>
        </div>
      </div>

      {/* Center Stage: Saerogumi + Standing Saero Bottle (Left) VS Player Hand Choices (Right) */}
      <div className="relative z-10 flex-1 grid grid-cols-12 items-center gap-6 my-2">
        {/* Left: Saerogumi + Standing Saero Bottle whose cap pops open to reveal hand */}
        <div className="col-span-5 flex items-end justify-center gap-2 md:gap-5 relative">
          <SaerogumiMascot
            size={180}
            mood={roundResult === 'win' ? 'excited' : roundResult === 'lose' ? 'happy' : 'idle'}
          />

          <div className="relative flex flex-col items-center">
            {/* Popped Bottle Cap revealing RPS Hand Shape */}
            <div className="relative h-28 flex items-end justify-center mb-1">
              {capOpened && botMove ? (
                <div className="anim-cap-reveal flex flex-col items-center">
                  <div className="w-28 h-28 rounded-full bg-teal-600 border-[6px] border-teal-950 shadow-2xl flex flex-col items-center justify-center relative">
                    <div className="w-20 h-20 rounded-full bg-white flex items-center justify-center border-2 border-dashed border-teal-300">
                      <HandShapeSVG move={botMove} size={58} />
                    </div>
                  </div>
                  <span className="mt-1 px-2.5 py-0.5 rounded-full bg-teal-950 text-teal-200 text-xs font-black">
                    뚜껑 공개: {MOVE_META[botMove].label}
                  </span>
                </div>
              ) : phase === 'shaking' ? (
                <div className="px-3 py-1 rounded-full bg-teal-900/80 text-white text-xs font-black mb-2 animate-pulse">
                  두근두근...
                </div>
              ) : (
                <div className="text-xs font-bold text-teal-800/80 mb-2">
                  뚜껑이 열리며 공개!
                </div>
              )}
            </div>

            {/* Standing Saero Bottle with logo */}
            <div className={phase === 'shaking' ? 'anim-bottle-shake' : ''}>
              <SaeroBottleSVG
                className="w-28 h-52 md:w-32 md:h-56 drop-shadow-2xl"
                capPopped={capOpened}
              />
            </div>

            {phase === 'reveal' && roundResult === 'draw' && (
              <div className="absolute -bottom-3 px-4 py-1.5 rounded-full bg-teal-800 text-white text-sm font-black shadow-lg anim-pop-in whitespace-nowrap">
                무승부! 다시 선택하세요
              </div>
            )}
          </div>
        </div>

        {/* Center VS Badge & Player Selected Hand */}
        <div className="col-span-2 flex flex-col items-center justify-center gap-3">
          <div className="w-16 h-16 rounded-full bg-white/95 shadow-md border-2 border-teal-300 flex items-center justify-center text-xl font-black text-teal-900">
            VS
          </div>
          {playerMove && (
            <div className="flex flex-col items-center p-3 rounded-2xl bg-white border-2 border-teal-600 shadow-lg anim-pop-in">
              <HandShapeSVG move={playerMove} size={60} />
              <span className="mt-1 text-xs font-black text-teal-950">내 선택: {MOVE_META[playerMove].label}</span>
            </div>
          )}
        </div>

        {/* Right: 3 Expressive Hand-Shape Selection Buttons */}
        <div className="col-span-5 grid grid-cols-3 gap-3 md:gap-4 items-center">
          {(['scissors', 'rock', 'paper'] as RpsMove[]).map((move) => {
            const disabled = phase === 'shaking' || (phase === 'reveal' && roundResult !== 'draw');
            const selected = playerMove === move && phase !== 'ready';
            return (
              <button
                key={move}
                disabled={disabled}
                onClick={() => handleChoose(move)}
                className={`group flex flex-col items-center justify-center py-6 px-3 rounded-[2rem] bg-white border-4 shadow-lg transition-all ${
                  selected
                    ? 'border-teal-600 ring-4 ring-teal-300/60 -translate-y-1'
                    : 'border-white hover:border-teal-400 hover:-translate-y-2'
                } ${disabled && !selected ? 'opacity-50 cursor-not-allowed' : 'active:scale-95'}`}
              >
                <div className="p-2 rounded-2xl bg-teal-50 group-hover:bg-teal-100 transition-colors">
                  <HandShapeSVG move={move} size={82} />
                </div>
                <span className="mt-3 text-xl md:text-2xl font-black text-slate-900">
                  {MOVE_META[move].label}
                </span>
                <span className="mt-0.5 text-[11px] font-bold text-teal-700">
                  {MOVE_META[move].hint}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Bottom Prize Guide */}
      <div className="relative z-10 flex items-center justify-center gap-6 text-sm text-teal-900/80 font-semibold border-t border-teal-900/10 pt-3">
        {game.prizes.map((p, i) => (
          <span key={p.id} className={p.stock <= 0 ? 'line-through opacity-40' : ''}>
            {p.tierLabel || `${i + 1}등`}: <strong className="text-slate-900">{p.name}</strong>
          </span>
        ))}
      </div>
    </div>
  );
};
