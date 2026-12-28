import React, { useMemo, useRef, useState } from 'react';
import { Bomb, Sparkles } from 'lucide-react';
import type { GameConfig, RewardOutcome } from '../../types';
import { drawWeightedPrize } from '../../utils/storage';
import { soundEngine } from '../../utils/sound';
import { SaerogumiMascot } from '../Mascots';

interface GameBombCapProps {
  game: GameConfig;
  onComplete: (outcome: RewardOutcome) => void;
}

const TOTAL_CAPS = 12;

export const GameBombCap: React.FC<GameBombCapProps> = ({ game, onComplete }) => {
  const [playerCount, setPlayerCount] = useState<number>(3);
  const [opened, setOpened] = useState<number[]>([]);
  const [turn, setTurn] = useState<number>(0);
  const [boomIdx, setBoomIdx] = useState<number | null>(null);
  const [shaking, setShaking] = useState(false);

  const bombIndexRef = useRef<number>(Math.floor(Math.random() * TOTAL_CAPS));
  const finishedRef = useRef(false);

  const remainingSafe = TOTAL_CAPS - opened.length;
  const activePlayer = (turn % playerCount) + 1;

  const tensionLevel = useMemo(() => {
    if (opened.length >= 9) return 'high';
    if (opened.length >= 5) return 'mid';
    return 'low';
  }, [opened.length]);

  const handleOpenCap = (idx: number) => {
    if (finishedRef.current || opened.includes(idx) || boomIdx !== null) return;

    if (idx === bombIndexRef.current) {
      finishedRef.current = true;
      setBoomIdx(idx);
      setShaking(true);
      soundEngine.playBottleOpen();
      window.setTimeout(() => soundEngine.playCapPop(), 120);
      window.setTimeout(() => setShaking(false), 320);

      const prize = drawWeightedPrize(game);
      window.setTimeout(() => {
        if (!prize) {
          onComplete({ gameId: game.id, prize: null, isOutOfStock: true });
        } else {
          soundEngine.playWin();
          onComplete({
            gameId: game.id,
            prize,
            headline: `팡! ${activePlayer}번 참가자 당첨!`,
            subline: `${opened.length + 1}번째 병뚜껑에서 폭탄이 터졌습니다!`,
            detailNote: `${activePlayer}번 (${playerCount}인 플레이 · ${opened.length + 1}번째)`,
          });
        }
      }, 1350);
    } else {
      soundEngine.playLemonPop(Math.min(3, Math.floor(opened.length / 3) + 1));
      setOpened((prev) => [...prev, idx]);
      setTurn((t) => t + 1);
    }
  };

  return (
    <div
      className={`relative w-full h-full flex flex-col justify-between p-6 md:p-8 overflow-hidden transition-colors duration-300 ${
        shaking ? 'anim-impact' : ''
      }`}
      style={{
        background:
          boomIdx !== null
            ? 'linear-gradient(155deg, #FEE2E2 0%, #FECACA 55%, #FCA5A5 100%)'
            : tensionLevel === 'high'
            ? 'linear-gradient(155deg, #FFF7ED 0%, #FFEDD5 55%, #FED7AA 100%)'
            : 'linear-gradient(155deg, #F0FDFA 0%, #CCFBF1 58%, #99F6E4 100%)',
      }}
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <SaerogumiMascot size={68} mood={boomIdx !== null ? 'excited' : tensionLevel === 'high' ? 'oops' : 'happy'} />
          <div>
            <p className="text-sm font-bold text-teal-800">새로 · 복불복 파티 게임</p>
            <h2 className="text-2xl md:text-3xl font-black text-slate-900">
              {boomIdx !== null
                ? `팡! ${activePlayer}번 참가자가 걸렸습니다!`
                : `${activePlayer}번 차례! 병뚜껑 하나를 터치해 열어주세요`}
            </h2>
          </div>
        </div>

        {/* Party size selector */}
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-1 p-1 rounded-xl bg-white/80 border border-teal-200">
            {[2, 3, 4].map((cnt) => (
              <button
                key={cnt}
                disabled={opened.length > 0 || boomIdx !== null}
                onClick={() => {
                  soundEngine.playTap();
                  setPlayerCount(cnt);
                }}
                className={`px-3.5 py-1.5 rounded-lg text-sm font-bold transition-colors ${
                  playerCount === cnt
                    ? 'bg-teal-700 text-white shadow-sm'
                    : 'text-slate-600 hover:bg-teal-50 disabled:opacity-40'
                }`}
              >
                {cnt}명
              </button>
            ))}
          </div>
          <div className="text-right">
            <p className="text-xs font-semibold text-teal-900">남은 뚜껑</p>
            <p className="text-2xl font-black text-slate-900 tabular-nums">
              {boomIdx !== null ? 0 : remainingSafe} / {TOTAL_CAPS}
            </p>
          </div>
        </div>
      </div>

      {/* 4x3 Bottle Cap Grid */}
      <div className="flex-1 flex items-center justify-center my-2">
        <div className="grid grid-cols-4 gap-4 md:gap-6 w-full max-w-4xl">
          {Array.from({ length: TOTAL_CAPS }, (_, idx) => {
            const isOpened = opened.includes(idx);
            const isBoom = boomIdx === idx;
            return (
              <button
                key={idx}
                disabled={isOpened || boomIdx !== null}
                onClick={() => handleOpenCap(idx)}
                className={`relative h-28 md:h-32 rounded-3xl flex flex-col items-center justify-center transition-all select-none ${
                  isBoom
                    ? 'bg-rose-600 border-4 border-rose-950 text-white scale-110 shadow-2xl anim-pop-in'
                    : isOpened
                    ? 'bg-white/55 border-2 border-dashed border-teal-300 text-teal-700 cursor-default'
                    : 'bg-white border-4 border-teal-900 shadow-lg hover:-translate-y-1.5 active:scale-95'
                }`}
              >
                {isBoom ? (
                  <>
                    <Bomb className="w-11 h-11 text-yellow-300 mb-1" />
                    <span className="text-base font-black">팡! 당첨!</span>
                  </>
                ) : isOpened ? (
                  <>
                    <Sparkles className="w-7 h-7 text-teal-400 mb-1" />
                    <span className="text-sm font-black">통과!</span>
                  </>
                ) : (
                  <>
                    <div className="w-14 h-14 md:w-16 md:h-16 rounded-full bg-teal-600 border-4 border-teal-950 shadow-inner flex items-center justify-center">
                      <span className="text-white font-black text-sm">새로</span>
                    </div>
                    <span className="mt-1 text-[11px] font-bold text-slate-500 tabular-nums">#{idx + 1}</span>
                  </>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Footer Prize Info */}
      <div className="flex items-center justify-center gap-6 text-sm text-teal-950/80 font-semibold border-t border-teal-900/10 pt-3">
        <span>확률 안내: 남은 뚜껑 중 1개가 폭탄!</span>
        <span aria-hidden="true">·</span>
        {game.prizes.map((p, i) => (
          <span key={p.id} className={p.stock <= 0 ? 'line-through opacity-40' : ''}>
            {p.tierLabel || `${i + 1}등`}: <strong className="text-slate-900">{p.name}</strong>
          </span>
        ))}
      </div>
    </div>
  );
};
