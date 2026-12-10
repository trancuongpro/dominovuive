export type SeatPosition = 'bottom' | 'left' | 'top' | 'right';

export type PlaySide = 'left' | 'right';

export type MoodReaction = 'laugh' | 'cry' | null;

export interface DominoTile {
  id: string;
  a: number; // 0..6
  b: number; // 0..6
}

export interface PlayedDomino {
  tile: DominoTile;
  leftVal: number; // value facing the left-end connection
  rightVal: number; // value facing the right-end connection
  isDouble: boolean;
  playedBy: number; // player index 0..3
  isAnchor?: boolean; // true for initial [6|6]
}

export interface Player {
  id: number; // 0 = human (bottom), 1 = left bot, 2 = top bot, 3 = right bot
  name: string;
  avatarId: number; // 0..49
  isHuman: boolean;
  seat: SeatPosition;
  gold: number;
  hand: DominoTile[];
  lastReaction: MoodReaction;
  reactionTimestamp: number;
  quip: string | null;
  quipTimestamp: number;
}

export interface OpponentKnowledge {
  // For each player id (0..3), track suit numbers (0..6) they are known NOT to have
  missingSuits: Record<number, Set<number>>;
  playedTileIds: Set<string>;
}

export type GamePhase = 'SETUP' | 'DEALING' | 'PLAYING' | 'ROUND_SUMMARY';

export type RoundEndReason = 'EMPTY_HAND' | 'BLOCKED';

export interface PlayerRoundStanding {
  playerId: number;
  name: string;
  avatarId: number;
  isHuman: boolean;
  rank: 1 | 2 | 3 | 4;
  remainingPips: number;
  remainingTiles: DominoTile[];
  goldDelta: number;
  newGold: number;
  isTrietPerson?: boolean;
  wasRefunded?: boolean;
  wasReplaced?: boolean;
  replacedWithName?: string;
  replacedWithAvatarId?: number;
}

export type TrietOutcome = 'SOLO_TRIET' | 'SECOND_TRIET' | 'FAILED_TRIET' | null;

export interface RoundSummaryData {
  roundNumber: number;
  reason: RoundEndReason;
  winnerId: number;
  trietPlayerId: number | null;
  trietOutcome: TrietOutcome;
  standings: PlayerRoundStanding[];
  notifications: string[];
}

export interface SavedGameState {
  playerName: string;
  playerAvatarId: number;
  playerGold: number;
  bots: Array<{
    name: string;
    avatarId: number;
    gold: number;
  }>;
  roundNumber: number;
  soundEnabled: boolean;
  musicEnabled: boolean;
  hasEnteredBefore: boolean;
}
