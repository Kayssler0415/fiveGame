import React, { useEffect, useRef, useState } from 'react';
import { Heart, HelpCircle } from 'lucide-react';
import type { GameConfig, RewardOutcome } from '../../types';
import { resolveSkillPrize } from '../../utils/storage';
import { soundEngine } from '../../utils/sound';
import { KloudyMascot, LemontokMascot, SaeroBottleSVG, SaerogumiMascot } from '../Mascots';

interface GameMemoryPairProps {
  game: GameConfig;
  onComplete: (outcome: RewardOutcome) => void;
}

type PairKey = 'saerogumi' | 'lemontok' | 'kloudy' | 'saerobottle';

interface MemoryCard {
  uid: number;
  pairKey: PairKey;
  label: string;
  matched: boolean;
}

const MAX_WRONG = 3;

function createShuffledDeck(): MemoryCard[] {
  const base: Array<{ pairKey: PairKey; label: string }> = [
    { pairKey: 'saerogumi', label: '새로구미' },
    { pairKey: 'lemontok', label: '레몬톡' },
    { pairKey: 'kloudy', label: '클라우디' },
    { pairKey: 'saerobottle', label: '새로' },
  ];
  const deck = [...base, ...base].map((item, idx) => ({
    uid: idx,
    pairKey: item.pairKey,
    label: item.label,
    matched: false,
  }));
  // Fisher-Yates shuffle
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

const CardFace: React.FC<{ pairKey: PairKey; label: string }> = ({ pairKey, label }) => {
  const bg =
    pairKey === 'saerogumi'
      ? '#CCFBF1'
      : pairKey === 'lemontok'
      ? '#FEF9C3'
      : pairKey === 'kloudy'
      ? '#FEF3C7'
      : '#E6FFFA';

  return (
    <div
      className="w-full h-full rounded-3xl flex flex-col items-center justify-center p-2 border-4 border-white shadow-inner"
      style={{ backgroundColor: bg }}
    >
      {pairKey === 'saerogumi' && <SaerogumiMascot size={78} mood="happy" />}
      {pairKey === 'lemontok' && <LemontokMascot size={78} mood="happy" />}
      {pairKey === 'kloudy' && <KloudyMascot size={78} mood="happy" />}
      {pairKey === 'saerobottle' && <SaeroBottleSVG className="w-12 h-24" />}
      <span className="mt-1 text-xs font-black text-slate-900">{label}</span>
    </div>
  );
};

export const GameMemoryPair: React.FC<GameMemoryPairProps> = ({ game, onComplete }) => {
  const [cards, setCards] = useState<MemoryCard[]>(() => createShuffledDeck());
  const [phase, setPhase] = useState<'peek' | 'playing' | 'won' | 'lost'>('peek');
  const [flipped, setFlipped] = useState<number[]>([]);
  const [wrongCount, setWrongCount] = useState<number>(0);
  const [busy, setBusy] = useState<boolean>(false);
  const [wrongFlash, setWrongFlash] = useState<boolean>(false);

  const timersRef = useRef<number[]>([]);

  useEffect(() => {
    // 1.8s exciting preview so guests memorize positions, then flip face-down!
    const t = window.setTimeout(() => {
      setPhase('playing');
      soundEngine.playTap();
    }, 1800);
    timersRef.current.push(t);
    return () => {
      timersRef.current.forEach((id) => window.clearTimeout(id));
    };
  }, []);

  const matchedPairs = cards.filter((c) => c.matched).length / 2;

  const handleCardTap = (idx: number) => {
    if (phase !== 'playing' || busy) return;
    if (cards[idx].matched || flipped.includes(idx)) return;

    soundEngine.playTap();
    const nextFlipped = [...flipped, idx];
    setFlipped(nextFlipped);

    if (nextFlipped.length === 2) {
      setBusy(true);
      const [firstIdx, secondIdx] = nextFlipped;
      const isMatch = cards[firstIdx].pairKey === cards[secondIdx].pairKey;

      if (isMatch) {
        soundEngine.playConfirm();
        const t = window.setTimeout(() => {
          setCards((prev) => {
            const updated = prev.map((c, i) =>
              i === firstIdx || i === secondIdx ? { ...c, matched: true } : c
            );
            const allDone = updated.every((c) => c.matched);
            if (allDone) {
              setPhase('won');
              soundEngine.playWin();
              const prize = resolveSkillPrize(game, 0);
              const finishT = window.setTimeout(() => {
                if (!prize) {
                  onComplete({ gameId: game.id, prize: null, isOutOfStock: true });
                } else {
                  onComplete({
                    gameId: game.id,
                    prize,
                    headline: '승리! 4쌍 모두 완성!',
                    subline: `오답 ${wrongCount}회만으로 모든 브랜드 짝을 찾았습니다!`,
                    detailNote: `클리어 승 (오답 ${wrongCount}/3)`,
                  });
                }
              }, 1150);
              timersRef.current.push(finishT);
            }
            return updated;
          });
          setFlipped([]);
          setBusy(false);
        }, 420);
        timersRef.current.push(t);
      } else {
        // Mismatch! Increment strikes (3 wrongs = OUT / DEFEAT)
        const nextWrong = wrongCount + 1;
        setWrongCount(nextWrong);
        setWrongFlash(true);
        soundEngine.playLose();

        const t = window.setTimeout(() => {
          setWrongFlash(false);
          if (nextWrong >= MAX_WRONG) {
            setPhase('lost');
            const prize = resolveSkillPrize(game, 1);
            const finishT = window.setTimeout(() => {
              if (!prize) {
                onComplete({ gameId: game.id, prize: null, isOutOfStock: true });
              } else {
                onComplete({
                  gameId: game.id,
                  prize,
                  headline: '아쉬운 아웃! (3회 오답)',
                  subline: '다음 기회에 다시 도전해 주세요! 참여 굿즈를 드립니다.',
                  detailNote: `아웃 패 (4쌍 중 ${matchedPairs}쌍 성공)`,
                });
              }
            }, 1150);
            timersRef.current.push(finishT);
          } else {
            setFlipped([]);
            setBusy(false);
          }
        }, 720);
        timersRef.current.push(t);
      }
    }
  };

  const livesLeft = Math.max(0, MAX_WRONG - wrongCount);

  return (
    <div
      className={`relative w-full h-full flex flex-col justify-between p-6 md:p-8 overflow-hidden transition-colors ${
        wrongFlash ? 'anim-impact' : ''
      }`}
      style={{
        background:
          phase === 'lost'
            ? 'linear-gradient(135deg, #FEE2E2 0%, #F1F5F9 100%)'
            : 'linear-gradient(135deg, #F0FDFA 0%, #FEFCE8 50%, #FFFBEB 100%)',
      }}
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="text-sm font-bold text-slate-600">3브랜드 통합 · 8장 메모리 게임 (3번 틀리면 아웃)</p>
          <h2 className="text-2xl md:text-3xl font-black text-slate-900">
            {phase === 'peek'
              ? '잘 기억하세요! 곧 카드가 뒤집힙니다!'
              : phase === 'won'
              ? '승리! 4쌍 모두 완벽 매칭!'
              : phase === 'lost'
              ? '3번 틀려 아웃되었습니다!'
              : '같은 브랜드 카드 2장씩 짝을 맞추세요!'}
          </h2>
        </div>

        <div className="flex items-center gap-6">
          <div className="text-right">
            <p className="text-xs font-semibold text-slate-500">맞힌 페어</p>
            <p className="text-2xl font-black text-teal-700 tabular-nums">{matchedPairs} / 4쌍</p>
          </div>
          <div className="text-right">
            <p className="text-xs font-semibold text-slate-500">남은 기회</p>
            <div className="flex items-center gap-1 mt-0.5">
              {Array.from({ length: MAX_WRONG }, (_, i) => (
                <Heart
                  key={i}
                  className={`w-7 h-7 transition-all ${
                    i < livesLeft ? 'text-rose-500 fill-rose-500' : 'text-slate-300 fill-slate-200 scale-90'
                  }`}
                />
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* 4x2 Card Grid (8 cards total, optimal for landscape tablets!) */}
      <div className="flex-1 flex items-center justify-center my-2">
        <div className="grid grid-cols-4 gap-4 md:gap-6 w-full max-w-4xl">
          {cards.map((card, idx) => {
            const isFaceUp =
              phase === 'peek' ||
              phase === 'lost' ||
              card.matched ||
              flipped.includes(idx);

            return (
              <button
                key={card.uid}
                disabled={phase !== 'playing' || card.matched || flipped.includes(idx)}
                onClick={() => handleCardTap(idx)}
                className={`relative h-36 md:h-44 rounded-3xl transition-all duration-300 select-none active:scale-95 ${
                  card.matched
                    ? 'ring-4 ring-teal-500 shadow-lg scale-[0.98]'
                    : isFaceUp
                    ? 'shadow-xl'
                    : 'shadow-md hover:-translate-y-1.5'
                }`}
              >
                {isFaceUp ? (
                  <CardFace pairKey={card.pairKey} label={card.label} />
                ) : (
                  <div className="w-full h-full rounded-3xl bg-slate-900 border-4 border-teal-400 flex flex-col items-center justify-center gap-1">
                    <HelpCircle className="w-10 h-10 text-teal-300" />
                    <span className="text-xs font-black text-white/80 tracking-widest">
                      {idx + 1}
                    </span>
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Footer Prize Guide */}
      <div className="flex items-center justify-center gap-6 text-sm text-slate-700 font-semibold border-t border-slate-200 pt-3">
        <span>규칙: 8장(4쌍) 완료 시 승리 · 3회 틀리면 아웃(패)</span>
        <span aria-hidden="true">|</span>
        {game.prizes.map((p, i) => (
          <span key={p.id} className={p.stock <= 0 ? 'line-through opacity-40' : ''}>
            {p.tierLabel || `${i + 1}등`}: <strong className="text-slate-900">{p.name}</strong>
          </span>
        ))}
      </div>
    </div>
  );
};
