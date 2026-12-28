import React, { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, Maximize2, Minimize2, Settings, Volume2, VolumeX, WifiOff } from 'lucide-react';
import type { AppStoreState, GameId, PlayLogEntry, RewardOutcome } from './types';
import { BRAND_META, createDefaultState, GAME_ORDER } from './data/defaults';
import { getAvailablePrizes, loadStoreState, saveStoreState } from './utils/storage';
import { soundEngine } from './utils/sound';
import { BrandMascot, KloudyMascot, LemontokMascot, SaerogumiMascot } from './components/Mascots';
import { LoadingScreen } from './components/LoadingScreen';
import { AgeGateModal } from './components/AgeGateModal';
import { RewardScreen } from './components/RewardScreen';
import { AdminPanel } from './components/AdminPanel';
import { GameRps } from './components/games/GameRps';
import { GameLemon } from './components/games/GameLemon';
import { GameFoam } from './components/games/GameFoam';
import { GameCapFlick } from './components/games/GameCapFlick';
import { GameCapDuel } from './components/games/GameCapDuel';
import { GameRoulette } from './components/games/GameRoulette';
import { GameBombCap } from './components/games/GameBombCap';
import { GameZeroTimer } from './components/games/GameZeroTimer';
import { GameCupShuffle } from './components/games/GameCupShuffle';
import { GameWhackLemon } from './components/games/GameWhackLemon';
import { GameReactionDuel } from './components/games/GameReactionDuel';
import { GameMemoryPair } from './components/games/GameMemoryPair';
import { useOnlineStatus, usePWAInstall } from './hooks/usePWAInstall';

type AppView = 'lobby' | 'playing' | 'reward';
type LobbyFilter = 'all' | 'draw' | 'skill' | 'party';

const PARTY_IDS: GameId[] = ['capDuel', 'bombCap', 'reactionDuel'];

export default function App() {
  const [store, setStore] = useState<AppStoreState>(() => loadStoreState());
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState<AppView>('lobby');
  const [activeGameId, setActiveGameId] = useState<GameId | null>(null);
  const [pendingGameId, setPendingGameId] = useState<GameId | null>(null);
  const [rewardOutcome, setRewardOutcome] = useState<RewardOutcome | null>(null);
  const [showAdmin, setShowAdmin] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [lobbyFilter, setLobbyFilter] = useState<LobbyFilter>('all');

  const isOnline = useOnlineStatus();
  const { isInstallable, isInstalled, install } = usePWAInstall();

  // Persist every store update to localStorage
  useEffect(() => {
    saveStoreState(store);
  }, [store]);

  // Sync mute state with Web Audio engine
  useEffect(() => {
    soundEngine.setMuted(store.settings.muted);
  }, [store.settings.muted]);

  // Track fullscreen status
  useEffect(() => {
    const onFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFs);
    return () => document.removeEventListener('fullscreenchange', onFs);
  }, []);

  const updateStore = useCallback((updater: (prev: AppStoreState) => AppStoreState) => {
    setStore((prev) => updater(prev));
  }, []);

  const toggleMute = () => {
    const nextMuted = !store.settings.muted;
    soundEngine.setMuted(nextMuted);
    if (!nextMuted) soundEngine.playTap();
    updateStore((prev) => ({
      ...prev,
      settings: { ...prev.settings, muted: nextMuted },
    }));
  };

  const toggleFullscreen = async () => {
    soundEngine.playTap();
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Ignore fullscreen denial inside sandboxed iframes
    }
  };

  const handleSelectGame = (gid: GameId) => {
    soundEngine.playTap();
    if (store.settings.requireAgeGate) {
      setPendingGameId(gid);
    } else {
      soundEngine.playStart();
      setActiveGameId(gid);
      setRewardOutcome(null);
      setView('playing');
    }
  };

  const handleAgeConfirm = () => {
    if (!pendingGameId) return;
    soundEngine.playStart();
    setActiveGameId(pendingGameId);
    setPendingGameId(null);
    setRewardOutcome(null);
    setView('playing');
  };

  const handleGameComplete = useCallback((outcome: RewardOutcome) => {
    setRewardOutcome(outcome);
    setView('reward');
  }, []);

  const handleConfirmDelivery = () => {
    if (rewardOutcome && activeGameId) {
      const game = store.games[activeGameId];
      const won = rewardOutcome.prize;
      soundEngine.playConfirm();

      if (won && !rewardOutcome.isOutOfStock) {
        const entry: PlayLogEntry = {
          id: `log-${Date.now()}`,
          timestamp: new Date().toISOString(),
          gameId: game.id,
          gameTitle: game.title,
          prizeId: won.id,
          prizeName: won.name,
          prizeTier: won.tierLabel,
          brand: won.brand,
          delivered: !won.isMiss,
          detailNote: rewardOutcome.detailNote,
          isMiss: won.isMiss,
        };

        updateStore((prev) => ({
          ...prev,
          logs: [entry, ...prev.logs],
          games: {
            ...prev.games,
            [game.id]: {
              ...prev.games[game.id],
              prizes: prev.games[game.id].prizes.map((p) =>
                p.id === won.id && !p.isMiss ? { ...p, stock: Math.max(0, p.stock - 1) } : p
              ),
            },
          },
        }));
      }
    }

    setRewardOutcome(null);
    setActiveGameId(null);
    setView('lobby');
  };

  const handleBackToLobby = () => {
    soundEngine.stopPour();
    soundEngine.playTap();
    setRewardOutcome(null);
    setActiveGameId(null);
    setView('lobby');
  };

  const handleResetLogs = () => {
    updateStore((prev) => ({ ...prev, logs: [] }));
  };

  const handleResetAll = () => {
    setStore(createDefaultState());
  };

  const activeGame = activeGameId ? store.games[activeGameId] : null;
  const pendingGame = pendingGameId ? store.games[pendingGameId] : null;

  return (
    <div className="relative w-full h-full flex flex-col bg-[#F4F6F8] overflow-hidden">
      {/* Splash / Loading Screen with all 3 mascots */}
      {loading && <LoadingScreen onDone={() => setLoading(false)} />}

      {/* Top Navigation Bar (Compact, single-row, kiosk-ready) */}
      <header className="h-14 md:h-16 px-5 md:px-7 bg-white/95 backdrop-blur border-b border-slate-200 flex items-center justify-between gap-4 shrink-0 z-20">
        <div className="flex items-center gap-3 min-w-0">
          {view !== 'lobby' && (
            <button
              onClick={handleBackToLobby}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 text-slate-800 text-sm font-bold hover:bg-slate-200 transition-colors whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>목록</span>
            </button>
          )}
          <span className="text-base md:text-lg font-black tracking-tight text-slate-900 whitespace-nowrap shrink-0">
            {view === 'lobby' ? '롯데주류 테이블 판촉 게임' : activeGame?.title || '롯데주류 테이블 판촉 게임'}
          </span>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          {!isOnline && (
            <span className="flex items-center gap-1 text-xs font-bold text-amber-700 px-2.5 py-1.5 rounded-lg bg-amber-50">
              <WifiOff className="w-3.5 h-3.5" />
              <span>오프라인</span>
            </span>
          )}
          {!isInstalled && isInstallable && view === 'lobby' && (
            <button
              onClick={() => install()}
              className="px-3 py-2 rounded-xl bg-teal-50 text-teal-800 text-xs font-bold hover:bg-teal-100 whitespace-nowrap shrink-0"
            >
              앱 설치
            </button>
          )}
          <button
            onClick={toggleMute}
            aria-label={store.settings.muted ? '소리 켜기' : '소리 끄기'}
            className={`w-11 h-11 rounded-xl flex items-center justify-center transition-colors shrink-0 ${
              store.settings.muted
                ? 'bg-rose-50 text-rose-600'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            {store.settings.muted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
          </button>
          <button
            onClick={toggleFullscreen}
            aria-label={isFullscreen ? '전체화면 종료' : '전체화면'}
            className="hidden sm:flex w-11 h-11 rounded-xl bg-slate-100 text-slate-700 hover:bg-slate-200 items-center justify-center transition-colors shrink-0"
          >
            {isFullscreen ? <Minimize2 className="w-5 h-5" /> : <Maximize2 className="w-5 h-5" />}
          </button>
          <button
            onClick={() => {
              soundEngine.stopPour();
              soundEngine.playTap();
              setShowAdmin(true);
            }}
            className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-slate-900 text-white text-xs md:text-sm font-bold hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
          >
            <Settings className="w-4 h-4" />
            <span>직원 설정</span>
          </button>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 min-h-0 relative overflow-hidden">
        {/* VIEW 1: Landscape Tablet Game Lobby */}
        {view === 'lobby' && (
          <div className="w-full h-full flex flex-col justify-between p-5 md:p-7 gap-4">
            {/* Compact Hero + Quick Category Filter Bar */}
            <div className="relative flex flex-wrap items-center justify-between gap-4 px-6 py-4 rounded-3xl bg-white border border-slate-200 shadow-sm overflow-hidden shrink-0">
              <div
                className="pointer-events-none absolute inset-0 opacity-45"
                style={{
                  background:
                    'radial-gradient(circle at 12% 50%, #CCFBF1 0%, transparent 40%), radial-gradient(circle at 72% 40%, #FEF08A 0%, transparent 38%), radial-gradient(circle at 92% 65%, #FDE68A 0%, transparent 36%)',
                }}
              />
              <div className="relative z-10">
                <p className="text-xs font-bold text-teal-700 tracking-wide">
                  새로 · 레몬진 · 클라우드 브랜드 굿즈 이벤트 (총 {GAME_ORDER.length}종)
                </p>
                <h1 className="mt-0.5 text-2xl md:text-3xl font-black text-slate-900 tracking-tight leading-tight">
                  원하는 테이블 게임을 선택하세요
                </h1>
                <div className="mt-2.5 flex items-center gap-1 p-1 rounded-xl bg-slate-100/90 border border-slate-200 w-fit">
                  {(
                    [
                      { id: 'all', label: `전체 ${GAME_ORDER.length}` },
                      { id: 'draw', label: '추첨·복불복' },
                      { id: 'skill', label: '실력형' },
                      { id: 'party', label: '2인·파티' },
                    ] as Array<{ id: LobbyFilter; label: string }>
                  ).map((f) => (
                    <button
                      key={f.id}
                      onClick={() => {
                        soundEngine.playTap();
                        setLobbyFilter(f.id);
                      }}
                      className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
                        lobbyFilter === f.id
                          ? 'bg-slate-900 text-white shadow-sm'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="relative z-10 hidden sm:flex items-end -space-x-3 shrink-0 pr-2">
                <div className="flex flex-col items-center">
                  <SaerogumiMascot size={78} mood="happy" />
                  <span className="text-[10px] font-black text-teal-800 -mt-1">새로구미</span>
                </div>
                <div className="flex flex-col items-center -translate-y-1">
                  <LemontokMascot size={84} mood="excited" />
                  <span className="text-[10px] font-black text-yellow-800 -mt-1">레몬톡</span>
                </div>
                <div className="flex flex-col items-center">
                  <KloudyMascot size={78} mood="happy" />
                  <span className="text-[10px] font-black text-amber-900 -mt-1">클라우디</span>
                </div>
              </div>
            </div>

            {/* 12 Game Cards in a crisp scrollable 4-Column Landscape Tablet Grid */}
            <div className="flex-1 min-h-0 overflow-y-auto thin-scroll pr-1">
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3.5 pb-2">
                {GAME_ORDER.filter((gid) => {
                  const g = store.games[gid];
                  if (lobbyFilter === 'all') return true;
                  if (lobbyFilter === 'draw') return g.mode === 'draw';
                  if (lobbyFilter === 'skill') return g.mode === 'skill';
                  return PARTY_IDS.includes(gid);
                }).map((gid) => {
                  const idx = GAME_ORDER.indexOf(gid);
                  const game = store.games[gid];
                const availCount = getAvailablePrizes(game).length;
                const totalStock = game.prizes.reduce((s, p) => s + Math.max(0, p.stock), 0);
                const meta =
                  game.brand === 'all'
                    ? {
                        primary: '#0F172A',
                        softBg: '#F8FAFC',
                        border: '#CBD5E1',
                        brandLabel: '3브랜드',
                      }
                    : {
                        primary: BRAND_META[game.brand].primary,
                        softBg: BRAND_META[game.brand].softBg,
                        border: BRAND_META[game.brand].border,
                        brandLabel: BRAND_META[game.brand].name,
                      };

                return (
                  <button
                    key={gid}
                    onClick={() => handleSelectGame(gid)}
                    className="group relative flex flex-col justify-between p-5 rounded-3xl bg-white border text-left shadow-sm hover:shadow-xl hover:-translate-y-1 active:scale-[0.98] transition-all overflow-hidden"
                    style={{ borderColor: meta.border }}
                  >
                    {/* Top Index + Brand/Mode Text (Zero-pill clean typography) */}
                    <div className="flex items-center justify-between text-[11px] font-bold text-slate-500 w-full">
                      <span style={{ color: meta.primary }}>
                        {String(idx + 1).padStart(2, '0')} · {meta.brandLabel}
                      </span>
                      <span>{PARTY_IDS.includes(gid) ? '파티·대결' : game.mode === 'draw' ? '추첨형' : '실력형'}</span>
                    </div>

                    {/* Center Mascot Stage */}
                    <div
                      className="my-2 h-24 rounded-2xl flex items-center justify-center overflow-hidden transition-transform group-hover:scale-[1.03]"
                      style={{
                        background:
                          game.brand === 'all'
                            ? 'linear-gradient(135deg, #CCFBF1 0%, #FEF08A 52%, #FDE68A 100%)'
                            : meta.softBg,
                      }}
                    >
                      <BrandMascot brand={game.brand} mood="idle" size={84} />
                    </div>

                    {/* Game Title & Info */}
                    <div>
                      <h2 className="text-base md:text-lg font-black text-slate-900 leading-snug truncate">
                        {game.shortTitle}
                      </h2>
                      <p className="mt-0.5 text-[11px] text-slate-600 truncate">
                        {game.subtitle}
                      </p>
                      <div className="mt-2.5 pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] font-bold text-slate-500 tabular-nums">
                        <span>{game.durationText}</span>
                        <span className={availCount === 0 ? 'text-rose-600' : 'text-slate-700'}>
                          {availCount === 0 ? '재고 소진' : `굿즈 ${totalStock}개`}
                        </span>
                      </div>
                    </div>
                  </button>
                );
              })}
              </div>
            </div>

            {/* Legal Drinking Warning Footer */}
            <footer className="text-center text-[11px] text-slate-500 shrink-0 px-4">
              {store.settings.warningText}
            </footer>
          </div>
        )}

        {/* VIEW 2: Active Game Screen */}
        {view === 'playing' && activeGame && (
          <div className="w-full h-full">
            {activeGame.id === 'rps' && <GameRps game={activeGame} onComplete={handleGameComplete} />}
            {activeGame.id === 'lemon' && <GameLemon game={activeGame} onComplete={handleGameComplete} />}
            {activeGame.id === 'foam' && (
              <GameFoam
                game={activeGame}
                config={store.settings.foamConfig}
                onComplete={handleGameComplete}
              />
            )}
            {activeGame.id === 'cap' && (
              <GameCapFlick
                game={activeGame}
                config={store.settings.capConfig}
                onComplete={handleGameComplete}
              />
            )}
            {activeGame.id === 'capDuel' && (
              <GameCapDuel
                game={activeGame}
                config={store.settings.capConfig}
                onComplete={handleGameComplete}
              />
            )}
            {activeGame.id === 'roulette' && (
              <GameRoulette game={activeGame} onComplete={handleGameComplete} />
            )}
            {activeGame.id === 'bombCap' && (
              <GameBombCap game={activeGame} onComplete={handleGameComplete} />
            )}
            {activeGame.id === 'zeroTimer' && (
              <GameZeroTimer game={activeGame} onComplete={handleGameComplete} />
            )}
            {activeGame.id === 'cupShuffle' && (
              <GameCupShuffle game={activeGame} onComplete={handleGameComplete} />
            )}
            {activeGame.id === 'whackLemon' && (
              <GameWhackLemon game={activeGame} onComplete={handleGameComplete} />
            )}
            {activeGame.id === 'reactionDuel' && (
              <GameReactionDuel game={activeGame} onComplete={handleGameComplete} />
            )}
            {activeGame.id === 'memoryPair' && (
              <GameMemoryPair game={activeGame} onComplete={handleGameComplete} />
            )}
          </div>
        )}

        {/* VIEW 3: Reward Presentation Screen */}
        {view === 'reward' && activeGame && rewardOutcome && (
          <RewardScreen
            game={activeGame}
            outcome={rewardOutcome}
            warningText={store.settings.warningText}
            onConfirmDelivery={handleConfirmDelivery}
          />
        )}
      </main>

      {/* Age Gate Modal (19+) */}
      {pendingGame && (
        <AgeGateModal
          game={pendingGame}
          warningText={store.settings.warningText}
          onConfirm={handleAgeConfirm}
          onCancel={() => setPendingGameId(null)}
        />
      )}

      {/* PIN-Locked Staff Admin Panel */}
      {showAdmin && (
        <AdminPanel
          state={store}
          onUpdateState={updateStore}
          onResetLogs={handleResetLogs}
          onResetAll={handleResetAll}
          onClose={() => setShowAdmin(false)}
        />
      )}
    </div>
  );
}
