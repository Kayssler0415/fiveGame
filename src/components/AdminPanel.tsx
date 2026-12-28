import React, { useMemo, useState } from 'react';
import {
  BarChart3,
  Check,
  Download,
  Image as ImageIcon,
  Lock,
  Plus,
  RotateCcw,
  Settings,
  SlidersHorizontal,
  Trash2,
  X,
} from 'lucide-react';
import type {
  AppStoreState,
  BrandId,
  GameId,
  PrizeIconKey,
  PrizeItem,
} from '../types';
import { BRAND_META, GAME_ORDER } from '../data/defaults';
import {
  exportLogsToCSV,
  formatShortTime,
  makePrizeId,
  normalizeProbabilitiesTo100,
} from '../utils/storage';
import { soundEngine } from '../utils/sound';
import { PrizeVisual } from './Mascots';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

interface AdminPanelProps {
  state: AppStoreState;
  onUpdateState: (updater: (prev: AppStoreState) => AppStoreState) => void;
  onResetLogs: () => void;
  onResetAll: () => void;
  onClose: () => void;
}

type AdminTab = 'prizes' | 'stats' | 'settings';

const ICON_OPTIONS: Array<{ value: PrizeIconKey; label: string }> = [
  { value: 'doll', label: '인형' },
  { value: 'keyring', label: '키링' },
  { value: 'glass', label: '전용 잔' },
  { value: 'icebag', label: '아이스백' },
  { value: 'opener', label: '병따개' },
  { value: 'coaster', label: '코스터' },
  { value: 'sticker', label: '스티커' },
  { value: 'none', label: '꽝/없음' },
];

export const AdminPanel: React.FC<AdminPanelProps> = ({
  state,
  onUpdateState,
  onResetLogs,
  onResetAll,
  onClose,
}) => {
  const [unlocked, setUnlocked] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState('');

  const [tab, setTab] = useState<AdminTab>('prizes');
  const [selectedGameId, setSelectedGameId] = useState<GameId>('rps');
  const [confirmAction, setConfirmAction] = useState<'logs' | 'all' | null>(null);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const [newPin, setNewPin] = useState('');
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const isOnline = useOnlineStatus();

  const flashSaved = (msg: string) => {
    setSavedNotice(msg);
    window.setTimeout(() => setSavedNotice(null), 1800);
  };

  // PIN keypad handlers
  const handleDigit = (d: string) => {
    soundEngine.playTap();
    setPinError('');
    if (pinInput.length < 4) {
      const next = pinInput + d;
      setPinInput(next);
      if (next.length === 4) {
        if (next === state.settings.pin) {
          soundEngine.playConfirm();
          setUnlocked(true);
        } else {
          soundEngine.playLose();
          setPinError('PIN 번호가 일치하지 않습니다.');
          window.setTimeout(() => setPinInput(''), 300);
        }
      }
    }
  };

  const handleBackspace = () => {
    soundEngine.playTap();
    setPinInput((p) => p.slice(0, -1));
    setPinError('');
  };

  const selectedGame = state.games[selectedGameId];
  const probSum = selectedGame.prizes.reduce((s, p) => s + Math.max(0, Number(p.probability) || 0), 0);

  const updatePrize = (prizeId: string, patch: Partial<PrizeItem>) => {
    onUpdateState((prev) => {
      const g = prev.games[selectedGameId];
      return {
        ...prev,
        games: {
          ...prev.games,
          [selectedGameId]: {
            ...g,
            prizes: g.prizes.map((p) => (p.id === prizeId ? { ...p, ...patch } : p)),
          },
        },
      };
    });
  };

  const handlePhotoUpload = (prizeId: string, file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        // Resize smoothly to keep localStorage fast & small
        const canvas = document.createElement('canvas');
        const maxSide = 240;
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          const dataUrl = canvas.toDataURL('image/jpeg', 0.82);
          updatePrize(prizeId, { imageUrl: dataUrl });
          flashSaved('경품 사진이 등록되었습니다.');
        }
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleAddPrize = () => {
    if (selectedGame.prizes.length >= 5) return;
    soundEngine.playTap();
    onUpdateState((prev) => {
      const g = prev.games[selectedGameId];
      const nextPrize: PrizeItem = {
        id: makePrizeId(selectedGameId),
        name: `신규 굿즈 ${g.prizes.length + 1}`,
        brand: g.brand === 'all' ? 'saero' : g.brand,
        stock: 20,
        initialStock: 20,
        probability: 10,
        iconKey: 'sticker',
        tierLabel: `${g.prizes.length + 1}등`,
      };
      const updated = normalizeProbabilitiesTo100([...g.prizes, nextPrize]);
      return {
        ...prev,
        games: { ...prev.games, [selectedGameId]: { ...g, prizes: updated } },
      };
    });
    flashSaved('경품이 추가되었습니다.');
  };

  const handleRemovePrize = (prizeId: string) => {
    if (selectedGame.prizes.length <= 1) return;
    soundEngine.playTap();
    onUpdateState((prev) => {
      const g = prev.games[selectedGameId];
      const filtered = g.prizes.filter((p) => p.id !== prizeId);
      const updated = g.mode === 'draw' ? normalizeProbabilitiesTo100(filtered) : filtered;
      return {
        ...prev,
        games: { ...prev.games, [selectedGameId]: { ...g, prizes: updated } },
      };
    });
    flashSaved('경품이 삭제되었습니다.');
  };

  const handleAutoNormalize = () => {
    soundEngine.playConfirm();
    onUpdateState((prev) => {
      const g = prev.games[selectedGameId];
      return {
        ...prev,
        games: {
          ...prev.games,
          [selectedGameId]: {
            ...g,
            prizes: normalizeProbabilitiesTo100(g.prizes),
          },
        },
      };
    });
    flashSaved('확률 합계를 100%로 맞추었습니다.');
  };

  // Aggregated statistics
  const stats = useMemo(() => {
    const totalPlays = state.logs.length;
    const totalDelivered = state.logs.filter((l) => l.delivered && !l.isMiss).length;
    const todayKey = new Date().toISOString().slice(0, 10);
    const todayPlays = state.logs.filter((l) => l.timestamp.slice(0, 10) === todayKey).length;
    const byGame = GAME_ORDER.map((gid) => {
      const g = state.games[gid];
      const gameLogs = state.logs.filter((l) => l.gameId === gid);
      const delivered = gameLogs.filter((l) => l.delivered && !l.isMiss).length;
      const stockLeft = g.prizes.reduce((s, p) => s + Math.max(0, p.stock), 0);
      return { game: g, plays: gameLogs.length, delivered, stockLeft };
    });
    return { totalPlays, totalDelivered, todayPlays, byGame };
  }, [state.logs, state.games]);

  // PIN Lock Overlay
  if (!unlocked) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/65 backdrop-blur-sm p-6">
        <div className="relative w-full max-w-sm bg-white rounded-3xl shadow-2xl p-8 text-center anim-pop-in border border-slate-200">
          <button
            onClick={onClose}
            aria-label="닫기"
            className="absolute top-4 right-4 w-10 h-10 rounded-full bg-slate-100 text-slate-600 flex items-center justify-center hover:bg-slate-200"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="w-14 h-14 mx-auto rounded-2xl bg-slate-900 text-white flex items-center justify-center mb-4">
            <Lock className="w-7 h-7" />
          </div>
          <h2 className="text-xl font-black text-slate-900">직원 설정 (PIN 잠금)</h2>
          <p className="mt-1 text-xs text-slate-500">4자리 PIN 번호를 입력하세요 (초기값: 1234)</p>

          {/* Pin dots */}
          <div className="flex items-center justify-center gap-4 my-6">
            {[0, 1, 2, 3].map((idx) => (
              <div
                key={idx}
                className={`w-4 h-4 rounded-full transition-colors ${
                  idx < pinInput.length ? 'bg-teal-600' : 'bg-slate-200'
                }`}
              />
            ))}
          </div>

          {pinError && <p className="text-xs font-bold text-rose-600 mb-3">{pinError}</p>}

          {/* Touch Keypad */}
          <div className="grid grid-cols-3 gap-2.5">
            {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => (
              <button
                key={d}
                onClick={() => handleDigit(d)}
                className="h-14 rounded-2xl bg-slate-100 text-slate-900 text-xl font-black hover:bg-slate-200 active:scale-95 transition-all"
              >
                {d}
              </button>
            ))}
            <button
              onClick={() => setPinInput('')}
              className="h-14 rounded-2xl bg-slate-100 text-slate-600 text-sm font-bold hover:bg-slate-200"
            >
              지우기
            </button>
            <button
              onClick={() => handleDigit('0')}
              className="h-14 rounded-2xl bg-slate-100 text-slate-900 text-xl font-black hover:bg-slate-200 active:scale-95 transition-all"
            >
              0
            </button>
            <button
              onClick={handleBackspace}
              className="h-14 rounded-2xl bg-slate-100 text-slate-600 text-sm font-bold hover:bg-slate-200"
            >
              ←
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-[#F4F6F8]">
      {/* Admin Top Header */}
      <header className="h-16 px-6 bg-white border-b border-slate-200 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-6">
          <h1 className="text-lg font-black text-slate-900 whitespace-nowrap">직원 관리자 설정</h1>
          <nav className="flex items-center gap-1 p-1 rounded-xl bg-slate-100">
            <button
              onClick={() => setTab('prizes')}
              className={`flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-sm font-bold transition-colors whitespace-nowrap ${
                tab === 'prizes' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <SlidersHorizontal className="w-4 h-4" />
              <span>경품·확률</span>
            </button>
            <button
              onClick={() => setTab('stats')}
              className={`flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-sm font-bold transition-colors whitespace-nowrap ${
                tab === 'stats' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <BarChart3 className="w-4 h-4" />
              <span>통계·기록</span>
            </button>
            <button
              onClick={() => setTab('settings')}
              className={`flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-sm font-bold transition-colors whitespace-nowrap ${
                tab === 'settings' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Settings className="w-4 h-4" />
              <span>기기·초기화</span>
            </button>
          </nav>
        </div>

        <div className="flex items-center gap-4">
          {savedNotice && (
            <span className="flex items-center gap-1.5 text-sm font-bold text-teal-700 anim-pop-in">
              <Check className="w-4 h-4" />
              {savedNotice}
            </span>
          )}
          <button
            onClick={onClose}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-900 text-white text-sm font-bold hover:bg-slate-800 whitespace-nowrap"
          >
            <X className="w-4 h-4" />
            <span>행사 화면으로 돌아가기</span>
          </button>
        </div>
      </header>

      {/* Body */}
      <div className="flex-1 overflow-y-auto thin-scroll p-6">
        <div className="max-w-6xl mx-auto">
          {/* TAB 1: Prizes, Probabilities, Skill Thresholds */}
          {tab === 'prizes' && (
            <div className="space-y-6">
              {/* Game Selector Bar (12 games in 2 neat rows) */}
              <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2.5">
                {GAME_ORDER.map((gid, idx) => {
                  const g = state.games[gid];
                  const active = gid === selectedGameId;
                  const dotColor = g.brand === 'all' ? '#0D9488' : BRAND_META[g.brand].primary;
                  return (
                    <button
                      key={gid}
                      onClick={() => {
                        soundEngine.playTap();
                        setSelectedGameId(gid);
                      }}
                      className={`p-3 rounded-2xl text-left transition-all border ${
                        active
                          ? 'bg-slate-900 text-white border-slate-900 shadow-md'
                          : 'bg-white text-slate-800 border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-center justify-between text-xs opacity-75">
                        <span className="font-bold">{String(idx + 1).padStart(2, '0')}</span>
                        <span>{g.mode === 'draw' ? '추첨형' : '실력형'}</span>
                      </div>
                      <p className="mt-1 text-sm font-black truncate">{g.shortTitle}</p>
                      <div className="mt-2 h-1 w-8 rounded-full" style={{ backgroundColor: dotColor }} />
                    </button>
                  );
                })}
              </div>

              {/* Selected Game Header & Controls */}
              <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-slate-100">
                  <div>
                    <h2 className="text-xl font-black text-slate-900">
                      {selectedGame.title} ({selectedGame.prizes.length}/5단계)
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {selectedGame.mode === 'draw'
                        ? '재고가 0개인 경품은 추첨 및 룰렛에서 자동 제외됩니다. 확률 합계를 100%로 맞춰주세요.'
                        : '실력형 게임은 아래 점수/오차 기준에 따라 위에서부터 순서대로 굿즈가 지급됩니다.'}
                    </p>
                  </div>

                  <div className="flex items-center gap-2.5">
                    {selectedGame.mode === 'draw' && (
                      <button
                        onClick={handleAutoNormalize}
                        className={`px-4 py-2 rounded-xl text-sm font-bold border transition-colors whitespace-nowrap ${
                          probSum === 100
                            ? 'bg-teal-50 text-teal-800 border-teal-200'
                            : 'bg-amber-100 text-amber-900 border-amber-300'
                        }`}
                      >
                        합계 {probSum}% · 100% 자동 맞춤
                      </button>
                    )}
                    <button
                      onClick={handleAddPrize}
                      disabled={selectedGame.prizes.length >= 5}
                      className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 text-white text-sm font-bold hover:bg-slate-800 disabled:opacity-40 whitespace-nowrap"
                    >
                      <Plus className="w-4 h-4" />
                      <span>경품 추가</span>
                    </button>
                  </div>
                </div>

                {/* Prize List (1–5) */}
                <div className="mt-5 space-y-4">
                  {selectedGame.prizes.map((p, idx) => (
                    <div
                      key={p.id}
                      className="grid grid-cols-12 items-center gap-4 p-4 rounded-2xl bg-slate-50 border border-slate-200"
                    >
                      {/* Thumbnail & Upload */}
                      <div className="col-span-2 flex items-center gap-3">
                        <PrizeVisual prize={p} size={58} />
                        <div className="flex flex-col gap-1">
                          <label className="flex items-center gap-1 text-xs font-bold text-teal-700 hover:underline cursor-pointer">
                            <ImageIcon className="w-3.5 h-3.5" />
                            <span>사진</span>
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={(e) => handlePhotoUpload(p.id, e.target.files?.[0])}
                            />
                          </label>
                          {p.imageUrl && (
                            <button
                              onClick={() => updatePrize(p.id, { imageUrl: undefined })}
                              className="text-[11px] text-slate-400 hover:text-rose-600 text-left"
                            >
                              초기화
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Name & Tier */}
                      <div className="col-span-3 space-y-1.5">
                        <input
                          type="text"
                          value={p.name}
                          onChange={(e) => updatePrize(p.id, { name: e.target.value })}
                          placeholder="경품명"
                          className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm font-bold text-slate-900"
                        />
                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            value={p.tierLabel || ''}
                            onChange={(e) => updatePrize(p.id, { tierLabel: e.target.value })}
                            placeholder={`${idx + 1}등`}
                            className="w-24 px-2.5 py-1 rounded-lg border border-slate-200 bg-white text-xs text-slate-700"
                          />
                          <label className="flex items-center gap-1 text-xs text-slate-600 cursor-pointer whitespace-nowrap">
                            <input
                              type="checkbox"
                              checked={Boolean(p.isMiss)}
                              onChange={(e) =>
                                updatePrize(p.id, {
                                  isMiss: e.target.checked,
                                  iconKey: e.target.checked ? 'none' : p.iconKey === 'none' ? 'sticker' : p.iconKey,
                                })
                              }
                            />
                            <span>꽝 처리</span>
                          </label>
                        </div>
                      </div>

                      {/* Brand & Icon */}
                      <div className="col-span-2 space-y-1.5">
                        <select
                          value={p.brand}
                          onChange={(e) => updatePrize(p.id, { brand: e.target.value as BrandId })}
                          className="w-full px-2.5 py-2 rounded-xl border border-slate-300 bg-white text-xs font-bold"
                        >
                          <option value="saero">새로</option>
                          <option value="lemonjin">레몬진</option>
                          <option value="kloud">클라우드</option>
                          <option value="all">3브랜드 공통</option>
                        </select>
                        <select
                          value={p.iconKey}
                          onChange={(e) => updatePrize(p.id, { iconKey: e.target.value as PrizeIconKey })}
                          className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs"
                        >
                          {ICON_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              아이콘: {opt.label}
                            </option>
                          ))}
                        </select>
                      </div>

                      {/* Stock */}
                      <div className="col-span-2">
                        <label className="block text-[11px] font-bold text-slate-500 mb-1">잔여 재고</label>
                        <input
                          type="number"
                          min={0}
                          max={9999}
                          value={p.stock}
                          onChange={(e) => updatePrize(p.id, { stock: Math.max(0, Number(e.target.value) || 0) })}
                          className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm font-black tabular-nums"
                        />
                      </div>

                      {/* Probability (Draw games) OR Rank Label (Skill games) */}
                      <div className="col-span-2">
                        {selectedGame.mode === 'draw' ? (
                          <>
                            <label className="block text-[11px] font-bold text-slate-500 mb-1">당첨 확률 (%)</label>
                            <input
                              type="number"
                              min={0}
                              max={100}
                              value={p.probability}
                              onChange={(e) =>
                                updatePrize(p.id, { probability: Math.max(0, Math.min(100, Number(e.target.value) || 0)) })
                              }
                              className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm font-black tabular-nums"
                            />
                          </>
                        ) : (
                          <div>
                            <p className="text-[11px] font-bold text-slate-500 mb-1">지급 순위</p>
                            <p className="text-sm font-black text-slate-800">{idx + 1}순위 등급</p>
                          </div>
                        )}
                      </div>

                      {/* Delete */}
                      <div className="col-span-1 flex justify-end">
                        <button
                          disabled={selectedGame.prizes.length <= 1}
                          onClick={() => handleRemovePrize(p.id)}
                          aria-label="경품 삭제"
                          className="w-10 h-10 rounded-xl bg-white border border-slate-200 text-slate-400 hover:text-rose-600 hover:border-rose-200 flex items-center justify-center disabled:opacity-30"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Probability visual bar for draw games */}
                {selectedGame.mode === 'draw' && (
                  <div className="mt-5">
                    <div className="flex items-center justify-between text-xs font-bold mb-1.5">
                      <span className="text-slate-600">설정 확률 합계</span>
                      <span className={`tabular-nums ${probSum === 100 ? 'text-teal-700' : 'text-rose-600'}`}>
                        {probSum}% {probSum === 100 ? '(정상)' : '(100% 권장)'}
                      </span>
                    </div>
                    <div className="w-full h-3 rounded-full bg-slate-200 overflow-hidden flex">
                      {selectedGame.prizes.map((p, idx) => {
                        const colors = ['#0D9488', '#FACC15', '#D97706', '#2DD4BF', '#64748B'];
                        const pct = probSum > 0 ? (Math.max(0, p.probability) / Math.max(100, probSum)) * 100 : 0;
                        return (
                          <div
                            key={p.id}
                            style={{ width: `${pct}%`, backgroundColor: colors[idx % colors.length] }}
                            title={`${p.name}: ${p.probability}%`}
                          />
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Skill Game Difficulty Settings */}
                {selectedGameId === 'foam' && (
                  <div className="mt-6 pt-5 border-t border-slate-100">
                    <h3 className="text-sm font-black text-slate-900 mb-3">클라우드 거품 맞추기 난이도 기준</h3>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                      <div>
                        <label className="text-xs font-bold text-slate-600">1순위 오차 이내 (%)</label>
                        <input
                          type="number"
                          min={0.5}
                          max={20}
                          step={0.5}
                          value={state.settings.foamConfig.tier1MaxError}
                          onChange={(e) =>
                            onUpdateState((prev) => ({
                              ...prev,
                              settings: {
                                ...prev.settings,
                                foamConfig: { ...prev.settings.foamConfig, tier1MaxError: Number(e.target.value) || 3 },
                              },
                            }))
                          }
                          className="mt-1 w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-black tabular-nums"
                        />
                      </div>
                      <div>
                        <label className="text-xs font-bold text-slate-600">2순위 오차 이내 (%)</label>
                        <input
                          type="number"
                          min={1}
                          max={40}
                          value={state.settings.foamConfig.tier2MaxError}
                          onChange={(e) =>
                            onUpdateState((prev) => ({
                              ...prev,
                              settings: {
                                ...prev.settings,
                                foamConfig: { ...prev.settings.foamConfig, tier2MaxError: Number(e.target.value) || 10 },
                              },
                            }))
                          }
                          className="mt-1 w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-black tabular-nums"
                        />
                      </div>
                      <div>
                        <label className="text-xs font-bold text-slate-600">목표선 높이 (%)</label>
                        <input
                          type="number"
                          min={50}
                          max={90}
                          value={state.settings.foamConfig.targetLinePercent}
                          onChange={(e) =>
                            onUpdateState((prev) => ({
                              ...prev,
                              settings: {
                                ...prev.settings,
                                foamConfig: {
                                  ...prev.settings.foamConfig,
                                  targetLinePercent: Math.max(50, Math.min(90, Number(e.target.value) || 78)),
                                },
                              },
                            }))
                          }
                          className="mt-1 w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-black tabular-nums"
                        />
                      </div>
                      <div>
                        <label className="text-xs font-bold text-slate-600">맥주 따르는 속도 (%/초)</label>
                        <input
                          type="number"
                          min={20}
                          max={80}
                          value={state.settings.foamConfig.pourSpeed}
                          onChange={(e) =>
                            onUpdateState((prev) => ({
                              ...prev,
                              settings: {
                                ...prev.settings,
                                foamConfig: {
                                  ...prev.settings.foamConfig,
                                  pourSpeed: Math.max(20, Math.min(80, Number(e.target.value) || 38)),
                                },
                              },
                            }))
                          }
                          className="mt-1 w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-black tabular-nums"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {(selectedGameId === 'cap' || selectedGameId === 'capDuel') && (
                  <div className="mt-6 pt-5 border-t border-slate-100">
                    <h3 className="text-sm font-black text-slate-900 mb-3">
                      {selectedGameId === 'capDuel'
                        ? '새로 병뚜껑 날리기 2 (2인 대결) 터치 감도'
                        : '새로 병뚜껑 날리기 터치 감도 및 점수 기준'}
                    </h3>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                      <div>
                        <label className="text-xs font-bold text-slate-600">
                          터치 감도 ({state.settings.capConfig.sensitivity.toFixed(1)}x)
                        </label>
                        <input
                          type="range"
                          min={0.6}
                          max={1.8}
                          step={0.1}
                          value={state.settings.capConfig.sensitivity}
                          onChange={(e) =>
                            onUpdateState((prev) => ({
                              ...prev,
                              settings: {
                                ...prev.settings,
                                capConfig: { ...prev.settings.capConfig, sensitivity: Number(e.target.value) },
                              },
                            }))
                          }
                          className="mt-3 w-full accent-teal-600"
                        />
                      </div>
                      <div>
                        <label className="text-xs font-bold text-slate-600">1순위 최소 점수</label>
                        <input
                          type="number"
                          min={0}
                          max={300}
                          value={state.settings.capConfig.tier1MinScore}
                          onChange={(e) =>
                            onUpdateState((prev) => ({
                              ...prev,
                              settings: {
                                ...prev.settings,
                                capConfig: { ...prev.settings.capConfig, tier1MinScore: Number(e.target.value) || 220 },
                              },
                            }))
                          }
                          className="mt-1 w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-black tabular-nums"
                        />
                      </div>
                      <div>
                        <label className="text-xs font-bold text-slate-600">2순위 최소 점수</label>
                        <input
                          type="number"
                          min={0}
                          max={300}
                          value={state.settings.capConfig.tier2MinScore}
                          onChange={(e) =>
                            onUpdateState((prev) => ({
                              ...prev,
                              settings: {
                                ...prev.settings,
                                capConfig: { ...prev.settings.capConfig, tier2MinScore: Number(e.target.value) || 150 },
                              },
                            }))
                          }
                          className="mt-1 w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-black tabular-nums"
                        />
                      </div>
                      <div>
                        <label className="text-xs font-bold text-slate-600">3순위 최소 점수</label>
                        <input
                          type="number"
                          min={0}
                          max={300}
                          value={state.settings.capConfig.tier3MinScore}
                          onChange={(e) =>
                            onUpdateState((prev) => ({
                              ...prev,
                              settings: {
                                ...prev.settings,
                                capConfig: { ...prev.settings.capConfig, tier3MinScore: Number(e.target.value) || 80 },
                              },
                            }))
                          }
                          className="mt-1 w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-black tabular-nums"
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 2: Statistics & Play Logs */}
          {tab === 'stats' && (
            <div className="space-y-6">
              {/* Top KPI row */}
              <div className="grid grid-cols-3 gap-4">
                <div className="bg-white rounded-3xl border border-slate-200 p-6">
                  <p className="text-xs font-bold text-slate-500">누적 참여 수</p>
                  <p className="mt-2 text-4xl font-black text-slate-900 tabular-nums">{stats.totalPlays}회</p>
                </div>
                <div className="bg-white rounded-3xl border border-slate-200 p-6">
                  <p className="text-xs font-bold text-slate-500">경품 지급 완료</p>
                  <p className="mt-2 text-4xl font-black text-teal-700 tabular-nums">{stats.totalDelivered}개</p>
                </div>
                <div className="bg-white rounded-3xl border border-slate-200 p-6">
                  <p className="text-xs font-bold text-slate-500">오늘 참여 수</p>
                  <p className="mt-2 text-4xl font-black text-amber-600 tabular-nums">{stats.todayPlays}회</p>
                </div>
              </div>

              {/* Per-Game Table */}
              <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden">
                <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
                  <h2 className="text-base font-black text-slate-900">게임별 참여 및 재고 현황</h2>
                  <button
                    onClick={() => exportLogsToCSV(state.logs)}
                    disabled={state.logs.length === 0}
                    className="flex items-center gap-2 px-4 py-2 rounded-xl bg-teal-600 text-white text-sm font-bold hover:bg-teal-700 disabled:opacity-40"
                  >
                    <Download className="w-4 h-4" />
                    <span>CSV 저장</span>
                  </button>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="bg-slate-50 text-slate-500 text-xs font-bold border-b border-slate-100">
                      <tr>
                        <th className="px-6 py-3">게임명</th>
                        <th className="px-4 py-3">방식</th>
                        <th className="px-4 py-3 text-right">참여 수</th>
                        <th className="px-4 py-3 text-right">지급 수</th>
                        <th className="px-6 py-3 text-right">남은 재고 합계</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {stats.byGame.map(({ game, plays, delivered, stockLeft }) => (
                        <tr key={game.id}>
                          <td className="px-6 py-3.5 font-bold text-slate-900">{game.title}</td>
                          <td className="px-4 py-3.5 text-slate-600">{game.mode === 'draw' ? '추첨형' : '실력형'}</td>
                          <td className="px-4 py-3.5 text-right font-bold tabular-nums">{plays}</td>
                          <td className="px-4 py-3.5 text-right font-bold text-teal-700 tabular-nums">{delivered}</td>
                          <td className="px-6 py-3.5 text-right font-bold tabular-nums">{stockLeft}개</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Recent Logs */}
              <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden">
                <div className="px-6 py-4 border-b border-slate-100">
                  <h2 className="text-base font-black text-slate-900">최근 참여 기록 (개인정보 미수집)</h2>
                </div>
                {state.logs.length === 0 ? (
                  <p className="p-8 text-center text-sm text-slate-400">아직 기록된 참여 내역이 없습니다.</p>
                ) : (
                  <div className="max-h-72 overflow-y-auto thin-scroll">
                    <table className="w-full text-sm text-left">
                      <thead className="bg-slate-50 text-slate-500 text-xs font-bold sticky top-0 border-b border-slate-100">
                        <tr>
                          <th className="px-6 py-2.5">일시</th>
                          <th className="px-4 py-2.5">게임</th>
                          <th className="px-4 py-2.5">경품</th>
                          <th className="px-4 py-2.5">기록 메모</th>
                          <th className="px-6 py-2.5 text-right">상태</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {state.logs.slice(0, 60).map((log) => (
                          <tr key={log.id}>
                            <td className="px-6 py-2.5 text-slate-500 tabular-nums">{formatShortTime(log.timestamp)}</td>
                            <td className="px-4 py-2.5 font-semibold text-slate-800">{log.gameTitle}</td>
                            <td className="px-4 py-2.5 font-bold text-slate-900">{log.prizeName}</td>
                            <td className="px-4 py-2.5 text-slate-500 tabular-nums">{log.detailNote || '-'}</td>
                            <td className="px-6 py-2.5 text-right font-bold">
                              {log.isMiss ? '미당첨' : log.delivered ? '지급완료' : '미지급'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 3: Device, Warning Copy, PIN & Reset */}
          {tab === 'settings' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* General Options */}
              <div className="bg-white rounded-3xl border border-slate-200 p-6 space-y-5">
                <h2 className="text-base font-black text-slate-900">기본 운영 설정</h2>

                <label className="flex items-center justify-between gap-4 cursor-pointer">
                  <div>
                    <p className="text-sm font-bold text-slate-900">성인 확인(만 19세 이상) 안내 표시</p>
                    <p className="text-xs text-slate-500">게임 진입 전 직원의 신분 확인 화면을 띄웁니다.</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={state.settings.requireAgeGate}
                    onChange={(e) =>
                      onUpdateState((prev) => ({
                        ...prev,
                        settings: { ...prev.settings, requireAgeGate: e.target.checked },
                      }))
                    }
                    className="w-5 h-5 accent-teal-600"
                  />
                </label>

                <div>
                  <label className="block text-sm font-bold text-slate-900 mb-1.5">음주 경고 문구 (법무팀 확정 문구)</label>
                  <textarea
                    rows={3}
                    value={state.settings.warningText}
                    onChange={(e) =>
                      onUpdateState((prev) => ({
                        ...prev,
                        settings: { ...prev.settings, warningText: e.target.value },
                      }))
                    }
                    className="w-full p-3 rounded-xl border border-slate-300 text-xs leading-relaxed text-slate-700"
                  />
                </div>

                <div>
                  <label className="block text-sm font-bold text-slate-900 mb-1.5">직원 PIN 번호 변경 (4자리 숫자)</label>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      maxLength={4}
                      inputMode="numeric"
                      value={newPin}
                      onChange={(e) => setNewPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                      placeholder={`현재: ${state.settings.pin}`}
                      className="flex-1 px-3 py-2.5 rounded-xl border border-slate-300 text-sm font-bold tabular-nums"
                    />
                    <button
                      disabled={newPin.length !== 4}
                      onClick={() => {
                        onUpdateState((prev) => ({
                          ...prev,
                          settings: { ...prev.settings, pin: newPin },
                        }));
                        setNewPin('');
                        flashSaved('PIN 번호가 변경되었습니다.');
                      }}
                      className="px-4 py-2.5 rounded-xl bg-slate-900 text-white text-sm font-bold disabled:opacity-40"
                    >
                      변경
                    </button>
                  </div>
                </div>
              </div>

              {/* PWA Offline & Data Reset */}
              <div className="bg-white rounded-3xl border border-slate-200 p-6 flex flex-col justify-between gap-6">
                <div className="space-y-4">
                  <h2 className="text-base font-black text-slate-900">오프라인 웹앱(PWA) 및 데이터 관리</h2>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    현재 네트워크 상태: <strong>{isOnline ? '온라인' : '오프라인 (로컬 저장소 정상 작동)'}</strong>. 모든 경품 재고·확률·기록은 이 태블릿의 브라우저 로컬 스토리지에 저장됩니다.
                  </p>

                  {!isInstalled && isInstallable && (
                    <button
                      onClick={() => install()}
                      className="w-full py-3 rounded-xl bg-teal-600 text-white font-bold text-sm hover:bg-teal-700"
                    >
                      태블릿 홈 화면에 앱 설치하기
                    </button>
                  )}
                  {!isInstalled && isIOS && (
                    <button
                      onClick={() => setShowIOSGuide((v) => !v)}
                      className="w-full py-3 rounded-xl bg-slate-100 text-slate-800 font-bold text-sm hover:bg-slate-200"
                    >
                      iPad 홈 화면 추가 안내 보기
                    </button>
                  )}
                  {showIOSGuide && (
                    <p className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600">
                      Safari 상단의 <strong>공유</strong> 버튼을 누른 뒤 <strong>홈 화면에 추가</strong>를 선택하세요.
                    </p>
                  )}
                </div>

                <div className="space-y-3 pt-4 border-t border-slate-100">
                  {confirmAction === 'logs' ? (
                    <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 space-y-3">
                      <p className="text-xs font-bold text-amber-900">모든 참여 통계 및 기록을 삭제할까요? (경품 설정 유지)</p>
                      <div className="flex gap-2">
                        <button
                          onClick={() => {
                            onResetLogs();
                            setConfirmAction(null);
                            flashSaved('참여 기록이 초기화되었습니다.');
                          }}
                          className="flex-1 py-2 rounded-xl bg-amber-600 text-white text-xs font-bold"
                        >
                          삭제 확인
                        </button>
                        <button
                          onClick={() => setConfirmAction(null)}
                          className="flex-1 py-2 rounded-xl bg-white border border-slate-200 text-slate-700 text-xs font-bold"
                        >
                          취소
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button
                      onClick={() => setConfirmAction('logs')}
                      className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-amber-50 text-amber-900 border border-amber-200 font-bold text-sm hover:bg-amber-100"
                    >
                      <RotateCcw className="w-4 h-4" />
                      <span>통계·기록만 초기화</span>
                    </button>
                  )}

                  {confirmAction === 'all' ? (
                    <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 space-y-3">
                      <p className="text-xs font-bold text-rose-900">경품·확률·사진·PIN·기록이 모두 초기 기본값으로 돌아갑니다.</p>
                      <div className="flex gap-2">
                        <button
                          onClick={() => {
                            onResetAll();
                            setConfirmAction(null);
                            flashSaved('전체 설정이 기본값으로 복원되었습니다.');
                          }}
                          className="flex-1 py-2 rounded-xl bg-rose-600 text-white text-xs font-bold"
                        >
                          복원 확인
                        </button>
                        <button
                          onClick={() => setConfirmAction(null)}
                          className="flex-1 py-2 rounded-xl bg-white border border-slate-200 text-slate-700 text-xs font-bold"
                        >
                          취소
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button
                      onClick={() => setConfirmAction('all')}
                      className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-rose-50 text-rose-700 border border-rose-200 font-bold text-sm hover:bg-rose-100"
                    >
                      <Trash2 className="w-4 h-4" />
                      <span>전체 데이터 기본값 복원</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
