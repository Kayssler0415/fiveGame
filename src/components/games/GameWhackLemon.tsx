import React, { useEffect, useRef, useState } from 'react';
import { Bomb } from 'lucide-react';
import type { GameConfig, RewardOutcome } from '../../types';
import { resolveSkillPrize } from '../../utils/storage';
import { soundEngine } from '../../utils/sound';
import { KloudyMascot, LemontokMascot } from '../Mascots';

interface GameWhackLemonProps {
  game: GameConfig;
  onComplete: (outcome: RewardOutcome) => void;
}

type CellKind = 'empty' | 'lemon' | 'gold' | 'kloud' | 'bomb';

interface PopCell {
  kind: CellKind;
  id: number;
}

const GAME_SECONDS = 15;

export const GameWhackLemon: React.FC<GameWhackLemonProps> = ({ game, onComplete }) => {
  const [phase, setPhase] = useState<'ready' | 'playing' | 'done'>('ready');
  const [timeLeft, setTimeLeft] = useState<number>(GAME_SECONDS);
  const [score, setScore] = useState<number>(0);
  const [combo, setCombo] = useState<number>(0);
  const [cells, setCells] = useState<PopCell[]>(
    Array.from({ length: 9 }, () => ({ kind: 'empty', id: 0 }))
  );
  const [flashMsg, setFlashMsg] = useState<{ idx: number; text: string; color: string; id: number } | null>(null);

  const scoreRef = useRef(0);
  const timerRef = useRef<number | null>(null);
  const spawnRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
      if (spawnRef.current) window.clearInterval(spawnRef.current);
    };
  }, []);

  const finishGame = () => {
    if (timerRef.current) window.clearInterval(timerRef.current);
    if (spawnRef.current) window.clearInterval(spawnRef.current);
    setPhase('done');
    setCells(Array.from({ length: 9 }, () => ({ kind: 'empty', id: 0 })));

    const finalScore = Math.max(0, scoreRef.current);
    const tierIdx = finalScore >= 220 ? 0 : finalScore >= 130 ? 1 : 2;
    const prize = resolveSkillPrize(game, tierIdx);
    soundEngine.playLand(tierIdx === 0);

    window.setTimeout(() => {
      if (!prize) {
        onComplete({ gameId: game.id, prize: null, isOutOfStock: true, detailNote: `총 ${finalScore}점` });
      } else {
        soundEngine.playWin();
        onComplete({
          gameId: game.id,
          prize,
          headline: tierIdx === 0 ? '번개 손가락 등극!' : `${finalScore}점 달성!`,
          subline: '15초 동안 상큼하게 연타 완료!',
          detailNote: `최종 ${finalScore}점`,
        });
      }
    }, 1000);
  };

  const startGame = () => {
    soundEngine.playStart();
    scoreRef.current = 0;
    setScore(0);
    setCombo(0);
    setTimeLeft(GAME_SECONDS);
    setPhase('playing');

    const endAt = Date.now() + GAME_SECONDS * 1000;
    timerRef.current = window.setInterval(() => {
      const rem = Math.max(0, (endAt - Date.now()) / 1000);
      setTimeLeft(rem);
      if (rem <= 0) {
        finishGame();
      }
    }, 100);

    const spawnTick = () => {
      setCells((prev) => {
        const next = [...prev];
        // Clear old items randomly so board stays fresh
        const clearIdx = Math.floor(Math.random() * 9);
        if (Math.random() < 0.55) {
          next[clearIdx] = { kind: 'empty', id: Date.now() + clearIdx };
        }
        // Spawn 1–2 items
        const empties = next
          .map((c, i) => (c.kind === 'empty' ? i : -1))
          .filter((i) => i >= 0);
        if (empties.length > 0) {
          const targetIdx = empties[Math.floor(Math.random() * empties.length)];
          const r = Math.random();
          const kind: CellKind =
            r < 0.42 ? 'lemon' : r < 0.62 ? 'kloud' : r < 0.77 ? 'gold' : 'bomb';
          next[targetIdx] = { kind, id: Date.now() + Math.random() };
        }
        return next;
      });
    };

    spawnTick();
    spawnRef.current = window.setInterval(spawnTick, 460);
  };

  const handleTapCell = (idx: number) => {
    if (phase !== 'playing') return;
    const cell = cells[idx];
    if (cell.kind === 'empty') return;

    let delta = 0;
    let label = '';
    let color = '#0D9488';

    if (cell.kind === 'lemon') {
      delta = 10;
      label = '+10';
      color = '#CA8A04';
      setCombo((c) => c + 1);
      soundEngine.playLemonPop(1);
    } else if (cell.kind === 'kloud') {
      delta = 20;
      label = '+20';
      color = '#B45309';
      setCombo((c) => c + 1);
      soundEngine.playLemonPop(2);
    } else if (cell.kind === 'gold') {
      delta = 30;
      label = '+30!';
      color = '#0D9488';
      setCombo((c) => c + 1);
      soundEngine.playConfirm();
    } else if (cell.kind === 'bomb') {
      delta = -20;
      label = '-20 앗!';
      color = '#E11D48';
      setCombo(0);
      soundEngine.playOopsSplash();
    }

    scoreRef.current = Math.max(0, scoreRef.current + delta);
    setScore(scoreRef.current);
    setFlashMsg({ idx, text: label, color, id: Date.now() });

    setCells((prev) => {
      const next = [...prev];
      next[idx] = { kind: 'empty', id: Date.now() + idx };
      return next;
    });
  };

  return (
    <div
      className="relative w-full h-full flex flex-col justify-between p-6 md:p-8 overflow-hidden"
      style={{
        background: 'linear-gradient(155deg, #FEFCE8 0%, #FEF08A 55%, #FDE047 100%)',
      }}
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <LemontokMascot size={66} mood={phase === 'playing' ? 'excited' : 'idle'} />
          <div>
            <p className="text-sm font-bold text-yellow-800">레몬진 · 15초 타임어택 아케이드</p>
            <h2 className="text-2xl md:text-3xl font-black text-slate-900">
              {phase === 'ready'
                ? '레몬·거품은 터치! 폭탄은 피하세요!'
                : phase === 'playing'
                ? '빠르게 톡톡 연타하세요!'
                : `종료! 최종 ${score}점!`}
            </h2>
          </div>
        </div>

        <div className="flex items-center gap-6 text-right">
          <div>
            <p className="text-xs font-semibold text-yellow-900">남은 시간</p>
            <p className={`text-3xl font-black tabular-nums ${timeLeft <= 4 && phase === 'playing' ? 'text-rose-600' : 'text-slate-900'}`}>
              {timeLeft.toFixed(1)}s
            </p>
          </div>
          <div>
            <p className="text-xs font-semibold text-yellow-900">점수 {combo >= 3 ? `(${combo}연속!)` : ''}</p>
            <p className="text-3xl font-black text-amber-800 tabular-nums">{score}점</p>
          </div>
        </div>
      </div>

      {/* 3x3 Arcade Board */}
      <div className="flex-1 flex flex-col items-center justify-center gap-4 my-2">
        <div className="grid grid-cols-3 gap-4 md:gap-5 w-full max-w-2xl">
          {cells.map((cell, idx) => (
            <button
              key={idx}
              onPointerDown={() => handleTapCell(idx)}
              className="relative h-28 md:h-32 rounded-3xl bg-yellow-950/12 border-4 border-yellow-900/25 shadow-inner flex items-center justify-center overflow-hidden active:scale-95 transition-transform touch-manipulation"
            >
              {flashMsg && flashMsg.idx === idx && (
                <span
                  key={flashMsg.id}
                  className="pointer-events-none absolute top-2 right-3 text-lg font-black anim-pop-in z-20"
                  style={{ color: flashMsg.color }}
                >
                  {flashMsg.text}
                </span>
              )}

              {cell.kind === 'lemon' && (
                <div key={cell.id} className="anim-pop-in flex flex-col items-center">
                  <LemontokMascot size={78} mood="happy" />
                  <span className="text-[11px] font-black text-yellow-950 -mt-2">+10</span>
                </div>
              )}
              {cell.kind === 'kloud' && (
                <div key={cell.id} className="anim-pop-in flex flex-col items-center">
                  <KloudyMascot size={78} mood="happy" />
                  <span className="text-[11px] font-black text-amber-900 -mt-2">+20</span>
                </div>
              )}
              {cell.kind === 'gold' && (
                <div key={cell.id} className="anim-pop-in w-20 h-20 rounded-full bg-amber-400 border-4 border-teal-700 shadow-lg flex flex-col items-center justify-center">
                  <span className="text-xs font-black text-slate-900">황금</span>
                  <span className="text-sm font-black text-teal-900">+30</span>
                </div>
              )}
              {cell.kind === 'bomb' && (
                <div key={cell.id} className="anim-pop-in w-20 h-20 rounded-full bg-rose-600 border-4 border-rose-950 text-white shadow-lg flex flex-col items-center justify-center">
                  <Bomb className="w-8 h-8" />
                  <span className="text-[11px] font-black">-20</span>
                </div>
              )}
            </button>
          ))}
        </div>

        {phase === 'ready' && (
          <button
            onClick={startGame}
            className="mt-2 px-14 py-4 rounded-3xl bg-slate-900 text-yellow-300 font-black text-2xl shadow-2xl hover:scale-105 active:scale-95 transition-transform"
          >
            15초 시작!
          </button>
        )}
      </div>

      {/* Footer Prize Guide */}
      <div className="flex items-center justify-center gap-6 text-sm text-yellow-950/80 font-semibold border-t border-yellow-900/10 pt-3">
        <span>레몬 +10 · 거품 +20 · 황금 +30 · 폭탄 -20</span>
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
