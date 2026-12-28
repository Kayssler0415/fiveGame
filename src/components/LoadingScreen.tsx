import React, { useEffect, useState } from 'react';
import { KloudyMascot, LemontokMascot, SaerogumiMascot } from './Mascots';

interface LoadingScreenProps {
  onDone: () => void;
}

export const LoadingScreen: React.FC<LoadingScreenProps> = ({ onDone }) => {
  const [progress, setProgress] = useState(12);

  useEffect(() => {
    const start = Date.now();
    const duration = 1150;
    const timer = window.setInterval(() => {
      const elapsed = Date.now() - start;
      const pct = Math.min(100, Math.round((elapsed / duration) * 100));
      setProgress(pct);
      if (pct >= 100) {
        window.clearInterval(timer);
        window.setTimeout(onDone, 180);
      }
    }, 30);
    return () => window.clearInterval(timer);
  }, [onDone]);

  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#F4F6F8] p-8">
      <div className="flex items-end justify-center gap-6 mb-8">
        <div className="flex flex-col items-center gap-2">
          <SaerogumiMascot size={132} mood="happy" />
          <span className="text-sm font-bold tracking-wide text-teal-800">새로</span>
        </div>
        <div className="flex flex-col items-center gap-2 -translate-y-3">
          <LemontokMascot size={146} mood="excited" />
          <span className="text-sm font-bold tracking-wide text-yellow-800">레몬진</span>
        </div>
        <div className="flex flex-col items-center gap-2">
          <KloudyMascot size={132} mood="happy" />
          <span className="text-sm font-bold tracking-wide text-amber-900">클라우드</span>
        </div>
      </div>

      <h1 className="text-3xl font-black tracking-tight text-slate-900 mb-2">
        롯데주류 테이블 판촉 게임 5종
      </h1>
      <p className="text-base text-slate-500 mb-8">
        새로 · 레몬진 · 클라우드 브랜드 굿즈 이벤트 준비 중
      </p>

      <div className="w-72 h-2.5 bg-slate-200 rounded-full overflow-hidden">
        <div
          className="h-full rounded-full transition-all duration-100"
          style={{
            width: `${progress}%`,
            background: 'linear-gradient(90deg, #0D9488 0%, #FACC15 52%, #F59E0B 100%)',
          }}
        />
      </div>
    </div>
  );
};
