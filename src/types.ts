export type BrandId = 'saero' | 'lemonjin' | 'kloud' | 'all';
export type GameId =
  | 'rps'
  | 'lemon'
  | 'foam'
  | 'cap'
  | 'roulette'
  | 'capDuel'
  | 'bombCap'
  | 'zeroTimer'
  | 'cupShuffle'
  | 'whackLemon'
  | 'reactionDuel'
  | 'memoryPair';
export type GameMode = 'draw' | 'skill';

export type PrizeIconKey =
  | 'doll'
  | 'keyring'
  | 'glass'
  | 'icebag'
  | 'opener'
  | 'coaster'
  | 'sticker'
  | 'none';

export interface PrizeItem {
  id: string;
  name: string;
  brand: BrandId;
  stock: number;
  initialStock: number;
  probability: number; // Used for draw games (0-100, normalized to 100%)
  iconKey: PrizeIconKey;
  imageUrl?: string; // Optional custom uploaded photo (base64 dataURL)
  tierLabel?: string; // e.g., '1등', '황금 레몬', '승리'
  isMiss?: boolean; // Optional "꽝" tier
}

export interface FoamSkillConfig {
  tier1MaxError: number; // default 3 (%)
  tier2MaxError: number; // default 10 (%)
  tier3MaxError: number; // default 20 (%)
  tier4MaxError: number; // default 35 (%)
  maxAttempts: number; // default 3
  targetLinePercent: number; // default 78 (%)
  pourSpeed: number; // default 38 (% per second)
}

export interface CapSkillConfig {
  sensitivity: number; // 0.5 ~ 2.0 (touch sensitivity multiplier)
  tier1MinScore: number; // default 240 (out of 300)
  tier2MinScore: number; // default 170
  tier3MinScore: number; // default 90
  tier4MinScore: number; // default 30
  maxThrows: number; // default 3
}

export interface GameConfig {
  id: GameId;
  title: string;
  shortTitle: string;
  subtitle: string;
  brand: BrandId;
  mode: GameMode;
  durationText: string;
  roundsText: string;
  description: string;
  enabled: boolean;
  prizes: PrizeItem[];
}

export interface PlayLogEntry {
  id: string;
  timestamp: string;
  gameId: GameId;
  gameTitle: string;
  prizeId: string;
  prizeName: string;
  prizeTier?: string;
  brand: BrandId;
  delivered: boolean;
  detailNote?: string; // e.g., "오차 2.1%", "합산 255점", "첫 판 승리"
  isMiss?: boolean;
}

export interface AppSettings {
  pin: string;
  muted: boolean;
  warningText: string;
  requireAgeGate: boolean;
  foamConfig: FoamSkillConfig;
  capConfig: CapSkillConfig;
}

export interface AppStoreState {
  games: Record<GameId, GameConfig>;
  logs: PlayLogEntry[];
  settings: AppSettings;
}

export interface RewardOutcome {
  gameId: GameId;
  prize: PrizeItem | null; // null if all prizes are out of stock
  detailNote?: string;
  headline?: string;
  subline?: string;
  isOutOfStock?: boolean;
}
