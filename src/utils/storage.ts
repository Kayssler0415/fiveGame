import { createDefaultState, GAME_ORDER } from '../data/defaults';
import type { AppStoreState, GameConfig, GameId, PlayLogEntry, PrizeItem } from '../types';

const STORAGE_KEY = 'lotte_promo_games_state_v2';

export function loadStoreState(): AppStoreState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultState();
    const parsed = JSON.parse(raw) as Partial<AppStoreState>;
    const defaults = createDefaultState();

    // Merge safely so schema additions always have defaults
    const mergedGames = { ...defaults.games };
    for (const gid of GAME_ORDER) {
      if (parsed.games && parsed.games[gid]) {
        const g = parsed.games[gid];
        mergedGames[gid] = {
          ...defaults.games[gid],
          ...g,
          prizes: Array.isArray(g.prizes) && g.prizes.length > 0 ? g.prizes.slice(0, 5) : defaults.games[gid].prizes,
        };
      }
    }

    return {
      games: mergedGames,
      logs: Array.isArray(parsed.logs) ? parsed.logs : [],
      settings: {
        ...defaults.settings,
        ...(parsed.settings || {}),
        foamConfig: {
          ...defaults.settings.foamConfig,
          ...(parsed.settings?.foamConfig || {}),
        },
        capConfig: {
          ...defaults.settings.capConfig,
          ...(parsed.settings?.capConfig || {}),
        },
      },
    };
  } catch {
    return createDefaultState();
  }
}

export function saveStoreState(state: AppStoreState): boolean {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

export function getAvailablePrizes(game: GameConfig): PrizeItem[] {
  return game.prizes.filter((p) => p.stock > 0);
}

/**
 * Returns prizes with normalized probabilities summing to 100%,
 * automatically excluding out-of-stock prizes (stock <= 0).
 */
export function getNormalizedDrawPrizes(game: GameConfig): Array<{ prize: PrizeItem; weight: number }> {
  const available = getAvailablePrizes(game);
  if (available.length === 0) return [];
  const totalProb = available.reduce((sum, p) => sum + Math.max(0, p.probability), 0);
  if (totalProb <= 0) {
    const equal = 100 / available.length;
    return available.map((prize) => ({ prize, weight: equal }));
  }
  return available.map((prize) => ({
    prize,
    weight: (Math.max(0, prize.probability) / totalProb) * 100,
  }));
}

export function drawWeightedPrize(game: GameConfig): PrizeItem | null {
  const normalized = getNormalizedDrawPrizes(game);
  if (normalized.length === 0) return null;
  if (normalized.length === 1) return normalized[0].prize;

  const r = Math.random() * 100;
  let acc = 0;
  for (const entry of normalized) {
    acc += entry.weight;
    if (r <= acc) return entry.prize;
  }
  return normalized[normalized.length - 1].prize;
}

/**
 * For skill-based games, map a 0-based rank index (0 = best tier) to the closest available prize.
 */
export function resolveSkillPrize(game: GameConfig, tierIndex: number): PrizeItem | null {
  const total = game.prizes.length;
  if (total === 0) return null;
  const clamped = Math.min(Math.max(0, tierIndex), total - 1);

  // First try exact tier
  if (game.prizes[clamped].stock > 0) return game.prizes[clamped];

  // Fall downward to lower tier if best tier is sold out
  for (let i = clamped + 1; i < total; i++) {
    if (game.prizes[i].stock > 0) return game.prizes[i];
  }
  // Otherwise look upward
  for (let i = clamped - 1; i >= 0; i--) {
    if (game.prizes[i].stock > 0) return game.prizes[i];
  }
  return null;
}

export function normalizeProbabilitiesTo100(prizes: PrizeItem[]): PrizeItem[] {
  if (prizes.length === 0) return prizes;
  if (prizes.length === 1) return [{ ...prizes[0], probability: 100 }];

  const total = prizes.reduce((s, p) => s + Math.max(0, p.probability), 0);
  if (total <= 0) {
    const base = Math.floor(100 / prizes.length);
    const rem = 100 - base * prizes.length;
    return prizes.map((p, idx) => ({ ...p, probability: base + (idx === prizes.length - 1 ? rem : 0) }));
  }

  let running = 0;
  return prizes.map((p, idx) => {
    if (idx === prizes.length - 1) {
      return { ...p, probability: Math.max(0, 100 - running) };
    }
    const val = Math.round((Math.max(0, p.probability) / total) * 100);
    running += val;
    return { ...p, probability: val };
  });
}

export function exportLogsToCSV(logs: PlayLogEntry[]): void {
  const header = ['일시', '게임', '브랜드', '등급', '경품명', '지급상태', '기록메모'];
  const brandNames: Record<string, string> = {
    saero: '새로',
    lemonjin: '레몬진',
    kloud: '클라우드',
    all: '전 브랜드',
  };
  const rows = logs.map((l) => [
    new Date(l.timestamp).toLocaleString('ko-KR'),
    l.gameTitle,
    brandNames[l.brand] || l.brand,
    l.prizeTier || '-',
    l.prizeName,
    l.isMiss ? '미당첨(꽝)' : l.delivered ? '지급완료' : '미지급',
    l.detailNote || '-',
  ]);

  const csvContent =
    '\uFEFF' +
    [header, ...rows]
      .map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
      .join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  const dateStr = new Date().toISOString().slice(0, 10);
  a.download = `lotte-promo-stats-${dateStr}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function makePrizeId(gameId: GameId): string {
  return `${gameId}-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
}

export function formatShortTime(iso: string): string {
  const d = new Date(iso);
  return `${String(d.getMonth() + 1).padStart(2, '0')}/${String(d.getDate()).padStart(2, '0')} ${String(
    d.getHours()
  ).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}
