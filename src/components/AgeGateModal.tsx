import React from 'react';
import { ShieldCheck, X } from 'lucide-react';
import type { GameConfig } from '../types';
import { BRAND_META } from '../data/defaults';
import { BrandMascot } from './Mascots';

interface AgeGateModalProps {
  game: GameConfig;
  warningText: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export const AgeGateModal: React.FC<AgeGateModalProps> = ({ game, warningText, onConfirm, onCancel }) => {
  const accent = game.brand === 'all' ? '#0D9488' : BRAND_META[game.brand].primary;

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-900/55 backdrop-blur-sm p-6">
      <div className="relative w-full max-w-2xl bg-white rounded-3xl shadow-2xl overflow-hidden anim-pop-in border border-slate-200">
        <button
          onClick={onCancel}
          aria-label="닫기"
          className="absolute top-5 right-5 w-11 h-11 rounded-full bg-slate-100 text-slate-600 flex items-center justify-center hover:bg-slate-200 transition-colors"
        >
          <X className="w-6 h-6" />
        </button>

        <div className="grid grid-cols-1 md:grid-cols-12 items-stretch">
          {/* Left Mascot Column */}
          <div
            className="md:col-span-5 flex flex-col items-center justify-center p-8 text-center"
            style={{
              backgroundColor: game.brand === 'all' ? '#F0FDFA' : BRAND_META[game.brand].softBg,
            }}
          >
            <BrandMascot brand={game.brand} mood="happy" size={160} />
            <p className="mt-4 text-lg font-black text-slate-900">{game.title}</p>
            <p className="mt-1 text-sm text-slate-600">{game.roundsText} · {game.durationText}</p>
          </div>

          {/* Right Confirmation Column */}
          <div className="md:col-span-7 p-8 flex flex-col justify-between gap-6">
            <div>
              <div className="flex items-center gap-2 text-slate-500 text-sm font-semibold mb-2">
                <ShieldCheck className="w-5 h-5" style={{ color: accent }} />
                <span>직원 신분 확인 및 성인 인증</span>
              </div>
              <h2 className="text-2xl font-black text-slate-900 leading-snug">
                만 19세 이상 성인만<br />참여할 수 있습니다
              </h2>
              <p className="mt-3 text-sm text-slate-600 leading-relaxed">
                직원이 참여자의 신분증을 먼저 확인한 후 아래 버튼을 눌러 게임을 시작해 주세요. 이름·연락처 등 개인정보는 수집하지 않습니다.
              </p>
              <div className="mt-4 p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-500 leading-relaxed">
                {warningText}
              </div>
            </div>

            <div className="flex items-center gap-3">
              <button
                onClick={onCancel}
                className="px-5 py-4 rounded-2xl bg-slate-100 text-slate-700 font-bold text-base hover:bg-slate-200 transition-colors whitespace-nowrap shrink-0"
              >
                취소
              </button>
              <button
                onClick={onConfirm}
                className="flex-1 py-4 px-6 rounded-2xl text-white font-black text-lg shadow-lg active:scale-[0.98] transition-transform whitespace-nowrap"
                style={{ backgroundColor: accent }}
              >
                만 19세 이상 확인 · 게임 시작
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
