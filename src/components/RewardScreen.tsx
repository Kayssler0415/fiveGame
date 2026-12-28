import React, { useMemo } from 'react';
import { CheckCircle2, Gift, RotateCcw } from 'lucide-react';
import type { GameConfig, RewardOutcome } from '../types';
import { BRAND_META } from '../data/defaults';
import { BrandMascot, PrizeVisual } from './Mascots';

interface RewardScreenProps {
  game: GameConfig;
  outcome: RewardOutcome;
  warningText: string;
  onConfirmDelivery: () => void;
  onReplayWithoutStock?: () => void;
}

const CONFETTI_COLORS = ['#2DD4BF', '#0D9488', '#FACC15', '#EAB308', '#F59E0B', '#D97706', '#FFFFFF'];

export const RewardScreen: React.FC<RewardScreenProps> = ({
  game,
  outcome,
  warningText,
  onConfirmDelivery,
}) => {
  const { prize, detailNote, headline, subline, isOutOfStock } = outcome;
  const isMiss = Boolean(prize?.isMiss);
  const mascotBrand = prize && prize.brand !== 'all' ? prize.brand : game.brand;
  const brandMeta = mascotBrand === 'all' ? BRAND_META.saero : BRAND_META[mascotBrand];

  const confettiPieces = useMemo(() => {
    if (isMiss || isOutOfStock) return [];
    return Array.from({ length: 34 }, (_, i) => ({
      id: i,
      left: `${(i * 19 + 7) % 98}%`,
      delay: `${(i % 11) * 0.16}s`,
      duration: `${2.1 + (i % 5) * 0.35}s`,
      color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
      size: 9 + (i % 4) * 4,
      rotate: (i * 37) % 360,
    }));
  }, [isMiss, isOutOfStock]);

  return (
    <div
      className="relative w-full h-full flex flex-col items-center justify-center p-6 overflow-hidden"
      style={{
        background: isMiss || isOutOfStock
          ? 'linear-gradient(135deg, #F8FAFC 0%, #E2E8F0 100%)'
          : `radial-gradient(circle at 50% 30%, #FFFFFF 0%, ${brandMeta.softBg} 65%, ${brandMeta.border} 100%)`,
      }}
    >
      {/* Celebratory Confetti */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {confettiPieces.map((c) => (
          <div
            key={c.id}
            className="absolute -top-6 rounded-sm anim-confetti"
            style={{
              left: c.left,
              width: c.size,
              height: c.size * 0.65,
              backgroundColor: c.color,
              animationDelay: c.delay,
              animationDuration: c.duration,
              transform: `rotate(${c.rotate}deg)`,
            }}
          />
        ))}
      </div>

      {/* Main Horizontal Reward Card */}
      <div className="relative z-10 w-full max-w-4xl bg-white/95 backdrop-blur-md rounded-[2rem] shadow-2xl border border-white/80 overflow-hidden anim-pop-in">
        <div className="grid grid-cols-1 md:grid-cols-12 items-stretch">
          {/* Left: Mascot Celebration Zone */}
          <div
            className="md:col-span-5 flex flex-col items-center justify-center p-8 text-center"
            style={{ backgroundColor: isMiss || isOutOfStock ? '#F1F5F9' : brandMeta.softBg }}
          >
            <BrandMascot
              brand={mascotBrand}
              mood={isMiss || isOutOfStock ? 'oops' : 'excited'}
              size={190}
            />
            <p className="mt-4 text-sm font-bold text-slate-600">{game.title}</p>
            {detailNote && (
              <p className="mt-1 text-base font-black tabular-nums" style={{ color: isMiss ? '#475569' : brandMeta.primary }}>
                {detailNote}
              </p>
            )}
          </div>

          {/* Right: Prize Display & Staff Action */}
          <div className="md:col-span-7 p-8 md:p-10 flex flex-col justify-between gap-6">
            <div>
              <p className="text-sm font-bold tracking-wide text-slate-500">
                {isOutOfStock
                  ? '경품 재고 소진 안내'
                  : isMiss
                  ? '아쉽지만 다음 기회에!'
                  : prize?.tierLabel
                  ? `${prize.tierLabel} · 브랜드 굿즈 당첨`
                  : '브랜드 굿즈 당첨을 축하합니다'}
              </p>
              <h2 className="mt-1 text-4xl font-black text-slate-900 tracking-tight leading-tight">
                {isOutOfStock
                  ? '준비된 경품이 모두 소진되었습니다'
                  : headline || (isMiss ? '다음에 다시 도전해 주세요' : prize?.name || '경품 당첨')}
              </h2>
              {subline && <p className="mt-2 text-base text-slate-600">{subline}</p>}

              {prize && !isOutOfStock && (
                <div className="mt-6 flex items-center gap-5 p-5 rounded-2xl bg-slate-50 border border-slate-200">
                  <PrizeVisual prize={prize} size={96} />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 text-xs font-bold text-slate-500">
                      <Gift className="w-4 h-4" style={{ color: brandMeta.primary }} />
                      <span>
                        {prize.brand === 'saero'
                          ? '새로 공식 굿즈'
                          : prize.brand === 'lemonjin'
                          ? '레몬진 공식 굿즈'
                          : prize.brand === 'kloud'
                          ? '클라우드 공식 굿즈'
                          : '롯데주류 3브랜드 굿즈'}
                      </span>
                    </div>
                    <p className="mt-1 text-2xl font-black text-slate-900 truncate">{prize.name}</p>
                    {!isMiss && (
                      <p className="mt-1 text-xs text-slate-500 tabular-nums">
                        직원 확인용 잔여 수량: {Math.max(0, prize.stock)}개 (지급 완료 시 1개 차감)
                      </p>
                    )}
                  </div>
                </div>
              )}
            </div>

            <div className="space-y-4">
              <button
                onClick={onConfirmDelivery}
                className="w-full py-5 px-8 rounded-2xl text-white font-black text-xl shadow-lg flex items-center justify-center gap-3 active:scale-[0.98] transition-transform"
                style={{ backgroundColor: isMiss || isOutOfStock ? '#334155' : brandMeta.primary }}
              >
                {isMiss || isOutOfStock ? (
                  <>
                    <RotateCcw className="w-6 h-6" />
                    <span>처음 화면으로 돌아가기</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-6 h-6" />
                    <span>지급 완료 (처음으로)</span>
                  </>
                )}
              </button>

              <p className="text-[11px] text-slate-400 leading-relaxed text-center">
                {warningText}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
