import React, { useEffect, useRef, useState } from 'react';
import type { GameConfig, RewardOutcome } from '../../types';
import { resolveSkillPrize } from '../../utils/storage';
import { soundEngine } from '../../utils/sound';
import { KloudyMascot } from '../Mascots';

interface GameCupShuffleProps {
  game: GameConfig;
  onComplete: (outcome: RewardOutcome) => void;
}

export const GameCupShuffle: React.FC<GameCupShuffleProps> = ({ game, onComplete }) => {
  const [cupCount, setCupCount] = useState<3 | 4>(3);
  const [phase, setPhase] = useState<'ready' | 'peek' | 'shuffling' | 'pick' | 'reveal'>('ready');
  // slotOfCup[cupId] = current visual slot index (0..cupCount-1)
  const [slotOfCup, setSlotOfCup] = useState<number[]>([0, 1, 2]);
  const [ballCupId, setBallCupId] = useState<number>(1);
  const [pickedCupId, setPickedCupId] = useState<number | null>(null);
  const [swapSpeedMs, setSwapSpeedMs] = useState<number>(360);

  const timersRef = useRef<number[]>([]);

  useEffect(() => {
    setSlotOfCup(Array.from({ length: cupCount }, (_, i) => i));
    setBallCupId(Math.floor(cupCount / 2));
  }, [cupCount]);

  useEffect(() => {
    return () => {
      timersRef.current.forEach((id) => window.clearTimeout(id));
    };
  }, []);

  const schedule = (fn: () => void, ms: number) => {
    const id = window.setTimeout(fn, ms);
    timersRef.current.push(id);
  };

  const handleStart = () => {
    if (phase !== 'ready') return;
    soundEngine.playStart();
    const chosenBall = Math.floor(Math.random() * cupCount);
    const initialSlots = Array.from({ length: cupCount }, (_, i) => i);
    setBallCupId(chosenBall);
    setSlotOfCup(initialSlots);
    setPickedCupId(null);
    setPhase('peek');

    // Step 1: Show golden cap under cup for 1.3s, then drop cup down
    schedule(() => {
      setPhase('shuffling');
      let currentSlots = [...initialSlots];
      const totalSwaps = cupCount === 4 ? 10 : 8;
      let accDelay = 300;

      for (let step = 0; step < totalSwaps; step++) {
        const dur = Math.max(210, 390 - step * 20);
        schedule(() => {
          // Pick two distinct cups to swap slots
          const a = Math.floor(Math.random() * cupCount);
          let b = Math.floor(Math.random() * cupCount);
          while (b === a) b = Math.floor(Math.random() * cupCount);

          const next = [...currentSlots];
          const tmp = next[a];
          next[a] = next[b];
          next[b] = tmp;
          currentSlots = next;

          setSwapSpeedMs(dur);
          setSlotOfCup(next);
          soundEngine.playFlick();
        }, accDelay);
        accDelay += dur + 45;
      }

      schedule(() => {
        setPhase('pick');
        soundEngine.playTap();
      }, accDelay + 120);
    }, 1350);
  };

  const handlePickCup = (cupId: number) => {
    if (phase !== 'pick') return;
    setPickedCupId(cupId);
    setPhase('reveal');

    const isCorrect = cupId === ballCupId;
    const prize = resolveSkillPrize(game, isCorrect ? 0 : 1);
    if (isCorrect) {
      soundEngine.playBottleOpen();
    } else {
      soundEngine.playLose();
    }

    schedule(() => {
      if (!prize) {
        onComplete({ gameId: game.id, prize: null, isOutOfStock: true });
      } else {
        if (isCorrect) soundEngine.playWin();
        onComplete({
          gameId: game.id,
          prize,
          headline: isCorrect ? '정답! 황금 병뚜껑 발견!' : '아쉽네요! 다른 컵에 있었어요',
          subline: isCorrect
            ? '대단한 집중력! 클라우드 굿즈를 받아 가세요.'
            : '그래도 참여해 주신 감사 굿즈를 드립니다.',
          detailNote: isCorrect ? `${cupCount}컵 야바위 성공` : `${cupCount}컵 야바위 오답`,
        });
      }
    }, 1350);
  };

  const slotSpacing = cupCount === 4 ? 175 : 220;
  const stageWidth = cupCount * slotSpacing;

  return (
    <div
      className="relative w-full h-full flex flex-col justify-between p-6 md:p-8 overflow-hidden"
      style={{
        background: 'linear-gradient(155deg, #FFFBEB 0%, #FEF3C7 55%, #FDE68A 100%)',
      }}
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <KloudyMascot
            size={68}
            mood={
              phase === 'reveal'
                ? pickedCupId === ballCupId
                  ? 'excited'
                  : 'oops'
                : 'happy'
            }
          />
          <div>
            <p className="text-sm font-bold text-amber-800">클라우드 · 눈치 추적 야바위 게임</p>
            <h2 className="text-2xl md:text-3xl font-black text-slate-900">
              {phase === 'ready'
                ? '황금 병뚜껑이 숨겨진 컵을 끝까지 쫓아보세요!'
                : phase === 'peek'
                ? '잘 기억하세요! 여기에 숨깁니다!'
                : phase === 'shuffling'
                ? '눈을 떼지 마세요! 빠르게 섞는 중...'
                : phase === 'pick'
                ? '황금 병뚜껑이 들어 있는 컵을 눌러주세요!'
                : pickedCupId === ballCupId
                ? '정답입니다! 완벽하게 찾았어요!'
                : '앗! 여기가 아니었어요!'}
            </h2>
          </div>
        </div>

        {/* Difficulty toggle */}
        <div className="flex items-center gap-1 p-1 rounded-xl bg-white border border-amber-300">
          {([3, 4] as const).map((cnt) => (
            <button
              key={cnt}
              disabled={phase !== 'ready'}
              onClick={() => {
                soundEngine.playTap();
                setCupCount(cnt);
              }}
              className={`px-3.5 py-1.5 rounded-lg text-sm font-bold transition-colors ${
                cupCount === cnt ? 'bg-indigo-950 text-amber-300' : 'text-slate-600 hover:bg-amber-50 disabled:opacity-40'
              }`}
            >
              {cnt}컵 {cnt === 3 ? '(기본)' : '(고수)'}
            </button>
          ))}
        </div>
      </div>

      {/* Cup Shuffle Stage */}
      <div className="flex-1 flex flex-col items-center justify-center gap-8">
        <div
          className="relative h-72 flex items-end justify-center"
          style={{ width: `min(100%, ${stageWidth}px)` }}
        >
          {/* Wooden table surface bar */}
          <div className="absolute bottom-3 left-0 right-0 h-5 rounded-full bg-amber-900/20" />

          {Array.from({ length: cupCount }, (_, cupId) => {
            const slotIdx = slotOfCup[cupId] ?? cupId;
            const xOffset = (slotIdx - (cupCount - 1) / 2) * slotSpacing;
            const hasBall = cupId === ballCupId;
            const isLifted =
              (phase === 'peek' && hasBall) ||
              (phase === 'reveal' && (cupId === pickedCupId || hasBall));

            return (
              <div
                key={cupId}
                className="absolute bottom-6 left-1/2 -ml-16 w-32 flex flex-col items-center"
                style={{
                  transform: `translateX(${xOffset}px)`,
                  transition: `transform ${swapSpeedMs}ms cubic-bezier(0.32, 0.72, 0, 1)`,
                }}
              >
                {/* Golden Cap hiding underneath */}
                {hasBall && (
                  <div className="absolute bottom-1 w-16 h-16 rounded-full bg-amber-400 border-4 border-amber-900 shadow-lg flex items-center justify-center">
                    <span className="text-[11px] font-black text-amber-950">황금</span>
                  </div>
                )}

                {/* Inverted Brand Cup */}
                <button
                  disabled={phase !== 'pick'}
                  onClick={() => handlePickCup(cupId)}
                  className={`relative z-10 w-32 h-36 flex flex-col items-center justify-center transition-transform duration-300 ${
                    phase === 'pick' ? 'cursor-pointer hover:scale-105' : 'cursor-default'
                  }`}
                  style={{
                    transform: isLifted ? 'translateY(-86px)' : 'translateY(0px)',
                  }}
                >
                  <svg viewBox="0 0 120 135" className="w-full h-full drop-shadow-2xl">
                    <path
                      d="M24 12 L96 12 L112 126 C112 131 88 134 60 134 C32 134 8 131 8 126 Z"
                      fill="#1E1B4B"
                      stroke="#F59E0B"
                      strokeWidth="4"
                    />
                    <rect x="28" y="42" width="64" height="38" rx="10" fill="#F59E0B" />
                    <text x="60" y="67" textAnchor="middle" fill="#1E1B4B" fontSize="18" fontWeight="900">
                      KLOUD
                    </text>
                  </svg>
                </button>
              </div>
            );
          })}
        </div>

        {phase === 'ready' && (
          <button
            onClick={handleStart}
            className="px-14 py-5 rounded-3xl bg-indigo-950 text-amber-300 font-black text-2xl shadow-2xl hover:scale-105 active:scale-95 transition-transform"
          >
            섞기 시작!
          </button>
        )}
      </div>

      {/* Footer Prize Guide */}
      <div className="flex items-center justify-center gap-6 text-sm text-amber-950/80 font-semibold border-t border-amber-900/10 pt-3">
        {game.prizes.map((p, i) => (
          <span key={p.id} className={p.stock <= 0 ? 'line-through opacity-40' : ''}>
            {p.tierLabel || `${i + 1}등`}: <strong className="text-slate-900">{p.name}</strong>
          </span>
        ))}
      </div>
    </div>
  );
};
