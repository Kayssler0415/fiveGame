import React, { useCallback, useEffect, useRef, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import type { CapSkillConfig, GameConfig, RewardOutcome } from '../../types';
import { resolveSkillPrize } from '../../utils/storage';
import { soundEngine } from '../../utils/sound';
import { SaerogumiMascot } from '../Mascots';

interface GameCapFlickProps {
  game: GameConfig;
  config: CapSkillConfig;
  onComplete: (outcome: RewardOutcome) => void;
}

interface CapBody {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  score: number;
  label: string;
}

const TABLE_W = 820;
const TABLE_H = 440;
const TARGET_X = TABLE_W - 210;
const TARGET_Y = TABLE_H / 2;
const START_X = 128;
const START_Y = TABLE_H / 2;
const CAP_R = 24;

const RINGS = [
  { r: 34, pts: 100, color: '#0D9488', label: '100' },
  { r: 72, pts: 70, color: '#2DD4BF', label: '70' },
  { r: 112, pts: 40, color: '#99F6E4', label: '40' },
  { r: 152, pts: 20, color: '#CCFBF1', label: '20' },
];

function scoreAt(x: number, y: number): number {
  const dist = Math.hypot(x - TARGET_X, y - TARGET_Y);
  for (const ring of RINGS) {
    if (dist <= ring.r) return ring.pts;
  }
  return 0;
}

export const GameCapFlick: React.FC<GameCapFlickProps> = ({ game, config, onComplete }) => {
  const [caps, setCaps] = useState<CapBody[]>([]);
  const [shotsThrown, setShotsThrown] = useState(0);
  const [dragVec, setDragVec] = useState<{ dx: number; dy: number } | null>(null);
  const [isMoving, setIsMoving] = useState(false);
  const [shaking, setShaking] = useState(false);
  const [statusText, setStatusText] = useState('병뚜껑을 뒤로 당겼다가 놓으세요! 이전 뚜껑과 충돌합니다.');
  const [readyPos, setReadyPos] = useState({ x: START_X, y: START_Y });

  const stageRef = useRef<HTMLDivElement | null>(null);
  const dragStartRef = useRef<{ x: number; y: number } | null>(null);
  const rafRef = useRef<number | null>(null);
  const bodiesRef = useRef<CapBody[]>([]);
  const shotsRef = useRef(0);
  const finishedRef = useRef(false);
  const lastClinkRef = useRef(0);

  const maxThrows = config.maxThrows;

  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const triggerShake = () => {
    setShaking(true);
    window.setTimeout(() => setShaking(false), 180);
  };

  const finalizeRound = useCallback(() => {
    setIsMoving(false);
    // Recalculate ALL caps' scores from their final resting positions (curling style!)
    const updated = bodiesRef.current.map((b) => ({
      ...b,
      vx: 0,
      vy: 0,
      score: scoreAt(b.x, b.y),
    }));
    bodiesRef.current = updated;
    setCaps([...updated]);

    const totalScore = updated.reduce((s, b) => s + b.score, 0);
    const lastCap = updated[updated.length - 1];
    soundEngine.playLand((lastCap?.score || 0) >= 70);

    if (shotsRef.current >= maxThrows && !finishedRef.current) {
      finishedRef.current = true;
      setStatusText(`최종 합산 ${totalScore}점! 경품을 확인합니다.`);
      const tierIdx =
        totalScore >= config.tier1MinScore
          ? 0
          : totalScore >= config.tier2MinScore
          ? 1
          : totalScore >= config.tier3MinScore
          ? 2
          : totalScore >= config.tier4MinScore
          ? 3
          : 4;
      const prize = resolveSkillPrize(game, tierIdx);
      window.setTimeout(() => {
        if (!prize) {
          onComplete({ gameId: game.id, prize: null, isOutOfStock: true, detailNote: `최종 합산 ${totalScore}점` });
        } else {
          soundEngine.playWin();
          onComplete({
            gameId: game.id,
            prize,
            headline: tierIdx === 0 ? '컬링 명사수 등극!' : `최종 합산 ${totalScore}점 달성!`,
            subline: `병뚜껑별 점수: ${updated.map((b) => `${b.score}점`).join(' · ')}`,
            detailNote: `총 ${totalScore}점 (${updated.map((b) => b.score).join(' / ')})`,
          });
        }
      }, 1150);
    } else {
      const rem = maxThrows - shotsRef.current;
      setStatusText(
        `현재 합산 ${totalScore}점! 충돌을 노려보세요 (남은 기회 ${rem}번)`
      );
      setReadyPos({ x: START_X, y: START_Y });
    }
  }, [config, game, maxThrows, onComplete]);

  const simulateStep = useCallback(() => {
    const friction = 0.962;
    const bodies = bodiesRef.current;

    // 1. Move & wall bounce
    for (const b of bodies) {
      b.x += b.vx;
      b.y += b.vy;
      b.vx *= friction;
      b.vy *= friction;

      if (b.x < CAP_R + 10) {
        b.x = CAP_R + 10;
        b.vx = Math.abs(b.vx) * 0.62;
      } else if (b.x > TABLE_W - CAP_R - 10) {
        b.x = TABLE_W - CAP_R - 10;
        b.vx = -Math.abs(b.vx) * 0.62;
      }
      if (b.y < CAP_R + 10) {
        b.y = CAP_R + 10;
        b.vy = Math.abs(b.vy) * 0.62;
      } else if (b.y > TABLE_H - CAP_R - 10) {
        b.y = TABLE_H - CAP_R - 10;
        b.vy = -Math.abs(b.vy) * 0.62;
      }
    }

    // 2. Elastic circle-to-circle collisions (curling physics!)
    const minDist = CAP_R * 2;
    for (let i = 0; i < bodies.length; i++) {
      for (let j = i + 1; j < bodies.length; j++) {
        const a = bodies[i];
        const b = bodies[j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const dist = Math.hypot(dx, dy);

        if (dist > 0 && dist < minDist) {
          const nx = dx / dist;
          const ny = dy / dist;

          // Separate overlap evenly
          const overlap = (minDist - dist) / 2;
          a.x -= nx * overlap;
          a.y -= ny * overlap;
          b.x += nx * overlap;
          b.y += ny * overlap;

          // Relative velocity along normal
          const rvx = b.vx - a.vx;
          const rvy = b.vy - a.vy;
          const velAlongNormal = rvx * nx + rvy * ny;

          if (velAlongNormal < 0) {
            const restitution = 0.88; // Crisp curling knockback
            const impulse = (-(1 + restitution) * velAlongNormal) / 2;
            a.vx -= impulse * nx;
            a.vy -= impulse * ny;
            b.vx += impulse * nx;
            b.vy += impulse * ny;

            const now = performance.now();
            if (now - lastClinkRef.current > 85) {
              lastClinkRef.current = now;
              soundEngine.playClink(Math.min(1, Math.abs(velAlongNormal) / 14));
              triggerShake();
            }
          }
        }
      }
    }

    // 3. Live score update & check rest
    let movingAny = false;
    for (const b of bodies) {
      b.score = scoreAt(b.x, b.y);
      if (Math.hypot(b.vx, b.vy) >= 0.25) {
        movingAny = true;
      } else {
        b.vx = 0;
        b.vy = 0;
      }
    }

    setCaps([...bodies]);

    if (!movingAny) {
      rafRef.current = null;
      finalizeRound();
      return;
    }
    rafRef.current = requestAnimationFrame(simulateStep);
  }, [finalizeRound]);

  const getStageCoords = (clientX: number, clientY: number) => {
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect) return { x: 0, y: 0 };
    return {
      x: ((clientX - rect.left) / rect.width) * TABLE_W,
      y: ((clientY - rect.top) / rect.height) * TABLE_H,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isMoving || shotsThrown >= maxThrows || finishedRef.current) return;
    const pt = getStageCoords(e.clientX, e.clientY);
    if (Math.hypot(pt.x - readyPos.x, pt.y - readyPos.y) > 82) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragStartRef.current = pt;
    setDragVec({ dx: 0, dy: 0 });
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragStartRef.current) return;
    const pt = getStageCoords(e.clientX, e.clientY);
    const dx = Math.max(-135, Math.min(135, dragStartRef.current.x - pt.x));
    const dy = Math.max(-135, Math.min(135, dragStartRef.current.y - pt.y));
    setDragVec({ dx, dy });
  };

  const handlePointerUp = () => {
    if (!dragStartRef.current || !dragVec) {
      dragStartRef.current = null;
      setDragVec(null);
      return;
    }
    dragStartRef.current = null;
    const mag = Math.hypot(dragVec.dx, dragVec.dy);
    if (mag < 12) {
      setDragVec(null);
      return;
    }

    const powerScale = 0.255 * config.sensitivity;
    const shotNum = shotsRef.current + 1;
    shotsRef.current = shotNum;
    setShotsThrown(shotNum);

    const newBody: CapBody = {
      id: Date.now() + shotNum,
      x: readyPos.x,
      y: readyPos.y,
      vx: dragVec.dx * powerScale,
      vy: dragVec.dy * powerScale,
      score: 0,
      label: `${shotNum}구`,
    };

    bodiesRef.current = [...bodiesRef.current, newBody];
    setCaps([...bodiesRef.current]);
    setDragVec(null);
    setIsMoving(true);
    soundEngine.playFlick();
    rafRef.current = requestAnimationFrame(simulateStep);
  };

  const totalScore = caps.reduce((s, b) => s + b.score, 0);

  return (
    <div
      className="relative w-full h-full flex flex-col justify-between p-5 md:p-7 overflow-hidden"
      style={{
        background: 'linear-gradient(155deg, #F0FDFA 0%, #E6FFFA 60%, #CCFBF1 100%)',
      }}
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <SaerogumiMascot size={62} mood={totalScore >= config.tier1MinScore ? 'excited' : 'idle'} />
          <div>
            <p className="text-xs font-bold text-teal-700">새로 · 컬링식 충돌 물리 (감도 {config.sensitivity.toFixed(1)}x)</p>
            <h2 className="text-xl md:text-2xl font-black text-slate-900">{statusText}</h2>
          </div>
        </div>

        <div className="flex items-center gap-6 text-right">
          <div>
            <p className="text-xs font-semibold text-teal-800">투구 / 현재 위치별 점수</p>
            <p className="text-lg font-black text-slate-900 tabular-nums">
              {caps.length > 0 ? caps.map((b) => `${b.score}점`).join(' · ') : '대기 중'} ({shotsThrown}/{maxThrows})
            </p>
          </div>
          <div>
            <p className="text-xs font-semibold text-teal-800">합산 점수</p>
            <p className="text-3xl font-black text-teal-700 tabular-nums">{totalScore}점</p>
          </div>
        </div>
      </div>

      {/* Top-Down Table Arena */}
      <div className="flex-1 flex items-center justify-center my-2 min-h-0">
        <div
          ref={stageRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          className={`relative w-full max-w-[880px] aspect-[820/440] rounded-[2rem] border-[10px] border-teal-950 shadow-2xl overflow-hidden touch-none select-none ${
            shaking ? 'anim-impact' : ''
          }`}
          style={{
            background: 'radial-gradient(circle at 70% 50%, #F8FAFC 0%, #E2E8F0 85%)',
          }}
        >
          <svg viewBox={`0 0 ${TABLE_W} ${TABLE_H}`} className="w-full h-full">
            <line x1={START_X + 76} y1={24} x2={START_X + 76} y2={TABLE_H - 24} stroke="#0D9488" strokeWidth="2.5" strokeDasharray="8 8" opacity="0.45" />
            <text x={START_X} y={48} textAnchor="middle" fill="#0F766E" fontSize="14" fontWeight="800">
              발사 구역
            </text>

            {/* Target Rings */}
            {[...RINGS].reverse().map((ring) => (
              <g key={ring.r}>
                <circle
                  cx={TARGET_X}
                  cy={TARGET_Y}
                  r={ring.r}
                  fill={ring.color}
                  stroke="#0F766E"
                  strokeWidth="2.5"
                />
                {ring.pts < 100 && (
                  <text
                    x={TARGET_X}
                    y={TARGET_Y - ring.r + 22}
                    textAnchor="middle"
                    fill="#134E4A"
                    fontSize="14"
                    fontWeight="900"
                  >
                    {ring.label}
                  </text>
                )}
              </g>
            ))}
            <text x={TARGET_X} y={TARGET_Y - 4} textAnchor="middle" fill="#FFFFFF" fontSize="16" fontWeight="900">
              새로
            </text>
            <text x={TARGET_X} y={TARGET_Y + 14} textAnchor="middle" fill="#CCFBF1" fontSize="12" fontWeight="800">
              100점
            </text>

            {/* Active & Previously Landed Physics Caps */}
            {caps.map((c) => (
              <g key={c.id}>
                <circle cx={c.x + 2} cy={c.y + 4} r={CAP_R} fill="#0F172A" opacity="0.22" />
                <circle cx={c.x} cy={c.y} r={CAP_R} fill="#0D9488" stroke="#134E4A" strokeWidth="3.8" />
                <circle cx={c.x} cy={c.y} r={CAP_R - 7} fill="none" stroke="#99F6E4" strokeWidth="2" strokeDasharray="4 4" />
                <text x={c.x} y={c.y + 5} textAnchor="middle" fill="#FFFFFF" fontSize="12" fontWeight="900">
                  {c.score}
                </text>
              </g>
            ))}

            {/* Aim Guide Arrow */}
            {dragVec && Math.hypot(dragVec.dx, dragVec.dy) > 8 && (
              <g>
                <line
                  x1={readyPos.x}
                  y1={readyPos.y}
                  x2={readyPos.x + dragVec.dx * 1.9}
                  y2={readyPos.y + dragVec.dy * 1.9}
                  stroke="#0D9488"
                  strokeWidth="5"
                  strokeDasharray="10 8"
                  strokeLinecap="round"
                />
                <circle cx={readyPos.x + dragVec.dx * 1.9} cy={readyPos.y + dragVec.dy * 1.9} r="8" fill="#0D9488" />
              </g>
            )}

            {/* Next Cap waiting to be flicked */}
            {!isMoving && shotsThrown < maxThrows && (
              <g style={{ cursor: 'grab' }}>
                {!dragVec && (
                  <circle
                    cx={readyPos.x}
                    cy={readyPos.y}
                    r={CAP_R + 14}
                    fill="none"
                    stroke="#0D9488"
                    strokeWidth="3"
                    opacity="0.45"
                    className="anim-pulse-ring"
                    style={{ transformOrigin: `${readyPos.x}px ${readyPos.y}px` }}
                  />
                )}
                <circle cx={readyPos.x + 2} cy={readyPos.y + 4} r={CAP_R} fill="#0F172A" opacity="0.2" />
                <circle cx={readyPos.x} cy={readyPos.y} r={CAP_R} fill="#0D9488" stroke="#134E4A" strokeWidth="4" />
                <circle cx={readyPos.x} cy={readyPos.y} r={CAP_R - 7} fill="none" stroke="#5EEAD4" strokeWidth="2.5" strokeDasharray="4 4" />
                <text x={readyPos.x} y={readyPos.y + 5} textAnchor="middle" fill="#FFFFFF" fontSize="13" fontWeight="900">
                  새로
                </text>
              </g>
            )}
          </svg>

          {shotsThrown === 0 && !dragVec && !isMoving && (
            <div className="pointer-events-none absolute left-4 bottom-4 flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-900/75 text-white text-xs font-bold">
              <RotateCcw className="w-3.5 h-3.5" />
              <span>뚜껑을 왼쪽으로 당겼다가 놓으세요 · 충돌 시 점수 재계산!</span>
            </div>
          )}
        </div>
      </div>

      {/* Bottom Tier Guide */}
      <div className="flex items-center justify-center gap-6 text-sm text-teal-950/80 font-semibold border-t border-teal-900/10 pt-2.5">
        {game.prizes.map((p, i) => {
          const minScore =
            i === 0
              ? `${config.tier1MinScore}점↑`
              : i === 1
              ? `${config.tier2MinScore}점↑`
              : i === 2
              ? `${config.tier3MinScore}점↑`
              : i === 3
              ? `${config.tier4MinScore}점↑`
              : '참가';
          return (
            <span key={p.id} className={p.stock <= 0 ? 'line-through opacity-40' : ''}>
              {minScore}: <strong className="text-slate-900">{p.name}</strong>
            </span>
          );
        })}
      </div>
    </div>
  );
};
