import React, { useCallback, useEffect, useRef, useState } from 'react';
import { RotateCcw, Swords } from 'lucide-react';
import type { CapSkillConfig, GameConfig, RewardOutcome } from '../../types';
import { resolveSkillPrize } from '../../utils/storage';
import { soundEngine } from '../../utils/sound';
import { LemontokMascot, SaerogumiMascot } from '../Mascots';

interface GameCapDuelProps {
  game: GameConfig;
  config: CapSkillConfig;
  onComplete: (outcome: RewardOutcome) => void;
}

type PlayerId = 1 | 2;

interface DuelCap {
  id: number;
  owner: PlayerId;
  x: number;
  y: number;
  vx: number;
  vy: number;
  score: number;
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

const PLAYER_META: Record<PlayerId, { name: string; short: string; fill: string; stroke: string; text: string; ring: string }> = {
  1: { name: '선공 (민트 팀)', short: '선공', fill: '#0D9488', stroke: '#134E4A', text: '#FFFFFF', ring: '#5EEAD4' },
  2: { name: '후공 (골드 팀)', short: '후공', fill: '#EAB308', stroke: '#713F12', text: '#422006', ring: '#FEF08A' },
};

function scoreAt(x: number, y: number): number {
  const dist = Math.hypot(x - TARGET_X, y - TARGET_Y);
  for (const ring of RINGS) {
    if (dist <= ring.r) return ring.pts;
  }
  return 0;
}

export const GameCapDuel: React.FC<GameCapDuelProps> = ({ game, config, onComplete }) => {
  const [caps, setCaps] = useState<DuelCap[]>([]);
  const [turnIndex, setTurnIndex] = useState(0); // 0:P1, 1:P2, 2:P1, 3:P2 (extra if sudden death)
  const [isSuddenDeath, setIsSuddenDeath] = useState(false);
  const [dragVec, setDragVec] = useState<{ dx: number; dy: number } | null>(null);
  const [isMoving, setIsMoving] = useState(false);
  const [shaking, setShaking] = useState(false);
  const [tieBanner, setTieBanner] = useState(false);
  const [statusText, setStatusText] = useState('선공(민트 팀)부터 시작! 상대 뚜껑을 밀어낼 수 있어요!');

  const stageRef = useRef<HTMLDivElement | null>(null);
  const dragStartRef = useRef<{ x: number; y: number } | null>(null);
  const rafRef = useRef<number | null>(null);
  const bodiesRef = useRef<DuelCap[]>([]);
  const turnRef = useRef(0);
  const totalTurnsRef = useRef(4); // 2 shots each = 4 turns total
  const finishedRef = useRef(false);
  const lastClinkRef = useRef(0);

  const currentPlayer: PlayerId = turnIndex % 2 === 0 ? 1 : 2;
  const p1Score = caps.filter((c) => c.owner === 1).reduce((s, c) => s + c.score, 0);
  const p2Score = caps.filter((c) => c.owner === 2).reduce((s, c) => s + c.score, 0);

  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const triggerShake = () => {
    setShaking(true);
    window.setTimeout(() => setShaking(false), 180);
  };

  const concludeMatch = useCallback(
    (s1: number, s2: number) => {
      finishedRef.current = true;
      const winner: PlayerId = s1 > s2 ? 1 : 2;
      const winMeta = PLAYER_META[winner];
      setStatusText(`${winMeta.name} 최종 승리! (${s1}점 vs ${s2}점)`);
      const prize = resolveSkillPrize(game, 0);
      soundEngine.playWin();
      window.setTimeout(() => {
        if (!prize) {
          onComplete({ gameId: game.id, prize: null, isOutOfStock: true, detailNote: `${s1}점 vs ${s2}점` });
        } else {
          onComplete({
            gameId: game.id,
            prize,
            headline: `${winMeta.name} 승리!`,
            subline: `민트 팀 ${s1}점 vs 골드 팀 ${s2}점! 짜릿한 승부였습니다.`,
            detailNote: `${winMeta.short} 승 (${s1} : ${s2})`,
          });
        }
      }, 1300);
    },
    [game, onComplete]
  );

  const finalizeTurn = useCallback(() => {
    setIsMoving(false);
    const updated = bodiesRef.current.map((b) => ({
      ...b,
      vx: 0,
      vy: 0,
      score: scoreAt(b.x, b.y),
    }));
    bodiesRef.current = updated;
    setCaps([...updated]);

    const s1 = updated.filter((c) => c.owner === 1).reduce((s, c) => s + c.score, 0);
    const s2 = updated.filter((c) => c.owner === 2).reduce((s, c) => s + c.score, 0);
    soundEngine.playLand(s1 !== s2);

    const nextTurn = turnRef.current + 1;
    turnRef.current = nextTurn;
    setTurnIndex(nextTurn);

    if (nextTurn >= totalTurnsRef.current) {
      if (s1 === s2) {
        // Sudden death tie-breaker (1 extra shot each!)
        setTieBanner(true);
        setIsSuddenDeath(true);
        totalTurnsRef.current += 2;
        setStatusText(`동점(${s1} : ${s2})! 연장 서든데스 1구씩 대결!`);
        soundEngine.playDraw();
        window.setTimeout(() => setTieBanner(false), 1800);
      } else {
        concludeMatch(s1, s2);
      }
    } else {
      const nextOwner: PlayerId = nextTurn % 2 === 0 ? 1 : 2;
      setStatusText(
        `${PLAYER_META[nextOwner].name} 차례! (현재 ${s1}점 : ${s2}점)`
      );
    }
  }, [concludeMatch]);

  const simulateStep = useCallback(() => {
    const friction = 0.962;
    const bodies = bodiesRef.current;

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

    // Full elastic circle-to-circle collisions (knock opponent's cap off the bullseye!)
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
          const overlap = (minDist - dist) / 2;
          a.x -= nx * overlap;
          a.y -= ny * overlap;
          b.x += nx * overlap;
          b.y += ny * overlap;

          const rvx = b.vx - a.vx;
          const rvy = b.vy - a.vy;
          const velAlongNormal = rvx * nx + rvy * ny;
          if (velAlongNormal < 0) {
            const restitution = 0.9;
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
      finalizeTurn();
      return;
    }
    rafRef.current = requestAnimationFrame(simulateStep);
  }, [finalizeTurn]);

  const getStageCoords = (clientX: number, clientY: number) => {
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect) return { x: 0, y: 0 };
    return {
      x: ((clientX - rect.left) / rect.width) * TABLE_W,
      y: ((clientY - rect.top) / rect.height) * TABLE_H,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isMoving || finishedRef.current || turnIndex >= totalTurnsRef.current) return;
    const pt = getStageCoords(e.clientX, e.clientY);
    if (Math.hypot(pt.x - START_X, pt.y - START_Y) > 84) return;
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
    const owner: PlayerId = turnRef.current % 2 === 0 ? 1 : 2;
    const newBody: DuelCap = {
      id: Date.now() + turnRef.current,
      owner,
      x: START_X,
      y: START_Y,
      vx: dragVec.dx * powerScale,
      vy: dragVec.dy * powerScale,
      score: 0,
    };
    bodiesRef.current = [...bodiesRef.current, newBody];
    setCaps([...bodiesRef.current]);
    setDragVec(null);
    setIsMoving(true);
    soundEngine.playFlick();
    rafRef.current = requestAnimationFrame(simulateStep);
  };

  const p1ShotsUsed = caps.filter((c) => c.owner === 1).length;
  const p2ShotsUsed = caps.filter((c) => c.owner === 2).length;
  const perPlayerMax = totalTurnsRef.current / 2;
  const curMeta = PLAYER_META[currentPlayer];

  return (
    <div
      className="relative w-full h-full flex flex-col justify-between p-5 md:p-6 overflow-hidden"
      style={{
        background: 'linear-gradient(135deg, #F0FDFA 0%, #F8FAFC 50%, #FEFCE8 100%)',
      }}
    >
      {/* Duel Scoreboard Header */}
      <div className="flex items-center justify-between gap-4">
        {/* Player 1 (Mint) */}
        <div
          className={`flex items-center gap-3 px-4 py-2 rounded-2xl border-2 transition-all ${
            currentPlayer === 1 && !finishedRef.current
              ? 'bg-teal-600 text-white border-teal-900 shadow-lg scale-[1.03]'
              : 'bg-white text-slate-900 border-teal-200'
          }`}
        >
          <SaerogumiMascot size={50} mood={currentPlayer === 1 ? 'happy' : 'idle'} />
          <div>
            <p className={`text-[11px] font-bold ${currentPlayer === 1 ? 'text-teal-100' : 'text-teal-700'}`}>
              선공 · 민트 팀 ({p1ShotsUsed}/{perPlayerMax})
            </p>
            <p className="text-2xl font-black tabular-nums leading-tight">{p1Score}점</p>
          </div>
        </div>

        {/* Center Status */}
        <div className="text-center flex-1 min-w-0">
          <div className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500">
            <Swords className="w-4 h-4 text-slate-700" />
            <span>{isSuddenDeath ? '연장 서든데스!' : '2인 컬링 대결 (각 2회 · 충돌 적용)'}</span>
          </div>
          <h2 className="text-lg md:text-xl font-black text-slate-900 truncate">{statusText}</h2>
        </div>

        {/* Player 2 (Gold) */}
        <div
          className={`flex items-center gap-3 px-4 py-2 rounded-2xl border-2 transition-all ${
            currentPlayer === 2 && !finishedRef.current
              ? 'bg-yellow-400 text-slate-900 border-yellow-700 shadow-lg scale-[1.03]'
              : 'bg-white text-slate-900 border-yellow-200'
          }`}
        >
          <div className="text-right">
            <p className={`text-[11px] font-bold ${currentPlayer === 2 ? 'text-yellow-950' : 'text-yellow-700'}`}>
              후공 · 골드 팀 ({p2ShotsUsed}/{perPlayerMax})
            </p>
            <p className="text-2xl font-black tabular-nums leading-tight">{p2Score}점</p>
          </div>
          <LemontokMascot size={50} mood={currentPlayer === 2 ? 'happy' : 'idle'} />
        </div>
      </div>

      {/* Arena */}
      <div className="flex-1 flex items-center justify-center my-2 min-h-0 relative">
        {tieBanner && (
          <div className="absolute z-30 px-8 py-4 rounded-3xl bg-slate-900 text-yellow-300 text-2xl font-black shadow-2xl anim-pop-in">
            동점! 연장 서든데스 시작!
          </div>
        )}

        <div
          ref={stageRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          className={`relative w-full max-w-[880px] aspect-[820/440] rounded-[2rem] border-[10px] border-slate-900 shadow-2xl overflow-hidden touch-none select-none ${
            shaking ? 'anim-impact' : ''
          }`}
          style={{
            background: 'radial-gradient(circle at 70% 50%, #F8FAFC 0%, #E2E8F0 85%)',
          }}
        >
          <svg viewBox={`0 0 ${TABLE_W} ${TABLE_H}`} className="w-full h-full">
            <line x1={START_X + 76} y1={24} x2={START_X + 76} y2={TABLE_H - 24} stroke="#475569" strokeWidth="2.5" strokeDasharray="8 8" opacity="0.4" />
            <text x={START_X} y={48} textAnchor="middle" fill="#334155" fontSize="14" fontWeight="800">
              {curMeta.short} 발사 구역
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

            {/* Active / Landed Caps */}
            {caps.map((c) => {
              const m = PLAYER_META[c.owner];
              return (
                <g key={c.id}>
                  <circle cx={c.x + 2} cy={c.y + 4} r={CAP_R} fill="#0F172A" opacity="0.22" />
                  <circle cx={c.x} cy={c.y} r={CAP_R} fill={m.fill} stroke={m.stroke} strokeWidth="4" />
                  <circle cx={c.x} cy={c.y} r={CAP_R - 7} fill="none" stroke={m.ring} strokeWidth="2" strokeDasharray="4 4" />
                  <text x={c.x} y={c.y + 5} textAnchor="middle" fill={m.text} fontSize="12" fontWeight="900">
                    {c.score}
                  </text>
                </g>
              );
            })}

            {/* Aim Line */}
            {dragVec && Math.hypot(dragVec.dx, dragVec.dy) > 8 && (
              <g>
                <line
                  x1={START_X}
                  y1={START_Y}
                  x2={START_X + dragVec.dx * 1.9}
                  y2={START_Y + dragVec.dy * 1.9}
                  stroke={curMeta.fill}
                  strokeWidth="5"
                  strokeDasharray="10 8"
                  strokeLinecap="round"
                />
                <circle cx={START_X + dragVec.dx * 1.9} cy={START_Y + dragVec.dy * 1.9} r="8" fill={curMeta.fill} />
              </g>
            )}

            {/* Next Active Player Cap */}
            {!isMoving && !finishedRef.current && turnIndex < totalTurnsRef.current && (
              <g style={{ cursor: 'grab' }}>
                {!dragVec && (
                  <circle
                    cx={START_X}
                    cy={START_Y}
                    r={CAP_R + 14}
                    fill="none"
                    stroke={curMeta.fill}
                    strokeWidth="3.5"
                    opacity="0.5"
                    className="anim-pulse-ring"
                    style={{ transformOrigin: `${START_X}px ${START_Y}px` }}
                  />
                )}
                <circle cx={START_X + 2} cy={START_Y + 4} r={CAP_R} fill="#0F172A" opacity="0.2" />
                <circle cx={START_X} cy={START_Y} r={CAP_R} fill={curMeta.fill} stroke={curMeta.stroke} strokeWidth="4" />
                <circle cx={START_X} cy={START_Y} r={CAP_R - 7} fill="none" stroke={curMeta.ring} strokeWidth="2.5" strokeDasharray="4 4" />
                <text x={START_X} y={START_Y + 5} textAnchor="middle" fill={curMeta.text} fontSize="11" fontWeight="900">
                  {curMeta.short}
                </text>
              </g>
            )}
          </svg>

          {caps.length === 0 && !dragVec && !isMoving && (
            <div className="pointer-events-none absolute left-4 bottom-4 flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-900/75 text-white text-xs font-bold">
              <RotateCcw className="w-3.5 h-3.5" />
              <span>선공·후공 교대로 2번씩! 상대 뚜껑을 튕겨내세요</span>
            </div>
          )}
        </div>
      </div>

      {/* Bottom Legend */}
      <div className="flex items-center justify-center gap-6 text-sm text-slate-700 font-semibold border-t border-slate-200 pt-2">
        <span>민트 팀: 선공 (2회)</span>
        <span aria-hidden="true">·</span>
        <span>골드 팀: 후공 (2회)</span>
        <span aria-hidden="true">·</span>
        <span>최종 승자 굿즈: <strong className="text-slate-900">{game.prizes[0]?.name || '브랜드 굿즈'}</strong></span>
      </div>
    </div>
  );
};
