import {
  DominoTile,
  PlayedDomino,
  Player,
  PlayerRoundStanding,
  PlaySide,
  RoundEndReason,
  RoundSummaryData,
  TrietOutcome,
} from '../types/game';
import { pickBotIdentities } from '../data/namesAndQuips';

export const STARTING_GOLD = 1000;
export const GOLD_PAYOUTS: Record<1 | 2 | 3 | 4, number> = {
  1: 10,
  2: 5,
  3: -5,
  4: -10,
};

export function createFullDeck(): DominoTile[] {
  const deck: DominoTile[] = [];
  for (let a = 0; a <= 6; a++) {
    for (let b = a; b <= 6; b++) {
      deck.push({
        id: `${a}-${b}`,
        a,
        b,
      });
    }
  }
  return deck;
}

export function shuffleDeck(deck: DominoTile[]): DominoTile[] {
  const arr = [...deck];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function dealHands(): DominoTile[][] {
  const shuffled = shuffleDeck(createFullDeck());
  return [
    shuffled.slice(0, 7),
    shuffled.slice(7, 14),
    shuffled.slice(14, 21),
    shuffled.slice(21, 28),
  ];
}

export function findDoubleSixHolder(players: Player[]): number {
  for (let i = 0; i < players.length; i++) {
    if (players[i].hand.some((t) => t.id === '6-6')) {
      return i;
    }
  }
  return 0;
}

export function getChainEnds(chain: PlayedDomino[]): { leftEnd: number; rightEnd: number } | null {
  if (chain.length === 0) return null;
  return {
    leftEnd: chain[0].leftVal,
    rightEnd: chain[chain.length - 1].rightVal,
  };
}

export function getValidSidesForTile(tile: DominoTile, chain: PlayedDomino[]): PlaySide[] {
  if (chain.length === 0) {
    // Vietnamese Domino rule: whoever holds [6|6] starts every round with [6|6]
    return tile.id === '6-6' ? ['right'] : [];
  }
  const ends = getChainEnds(chain)!;
  const sides: PlaySide[] = [];
  if (tile.a === ends.leftEnd || tile.b === ends.leftEnd) {
    sides.push('left');
  }
  if (tile.a === ends.rightEnd || tile.b === ends.rightEnd) {
    sides.push('right');
  }
  return sides;
}

export interface LegalMove {
  tile: DominoTile;
  side: PlaySide;
}

export function getAllLegalMoves(hand: DominoTile[], chain: PlayedDomino[]): LegalMove[] {
  const moves: LegalMove[] = [];
  for (const tile of hand) {
    const sides = getValidSidesForTile(tile, chain);
    for (const side of sides) {
      moves.push({ tile, side });
    }
  }
  return moves;
}

export function applyTileToChain(
  chain: PlayedDomino[],
  tile: DominoTile,
  side: PlaySide,
  playerId: number
): PlayedDomino[] {
  const isDouble = tile.a === tile.b;

  if (chain.length === 0) {
    return [
      {
        tile,
        leftVal: tile.a,
        rightVal: tile.b,
        isDouble,
        playedBy: playerId,
        isAnchor: true,
      },
    ];
  }

  const ends = getChainEnds(chain)!;

  if (side === 'left') {
    const matchVal = ends.leftEnd;
    const leftVal = tile.b === matchVal ? tile.a : tile.b;
    const rightVal = matchVal;
    const placed: PlayedDomino = {
      tile,
      leftVal,
      rightVal,
      isDouble,
      playedBy: playerId,
    };
    return [placed, ...chain];
  } else {
    const matchVal = ends.rightEnd;
    const leftVal = matchVal;
    const rightVal = tile.a === matchVal ? tile.b : tile.a;
    const placed: PlayedDomino = {
      tile,
      leftVal,
      rightVal,
      isDouble,
      playedBy: playerId,
    };
    return [...chain, placed];
  }
}

export function sumTilePips(hand: DominoTile[]): number {
  return hand.reduce((sum, t) => sum + t.a + t.b, 0);
}

export function getHighestTilePip(hand: DominoTile[]): number {
  if (hand.length === 0) return -1;
  return Math.max(...hand.map((t) => t.a + t.b));
}

export function resolveRoundSummary(
  roundNumber: number,
  reason: RoundEndReason,
  players: Player[],
  lastActivePlayerId: number,
  trietChallengerId: number | null = null
): {
  summary: RoundSummaryData;
  updatedPlayers: Player[];
} {
  // Rank players: lowest remaining pips wins; tiebreakers: fewer tiles, lower max tile, closer clockwise
  const sortedByPips = [...players].sort((p1, p2) => {
    const pips1 = sumTilePips(p1.hand);
    const pips2 = sumTilePips(p2.hand);
    if (pips1 !== pips2) return pips1 - pips2;

    if (p1.hand.length !== p2.hand.length) return p1.hand.length - p2.hand.length;

    const max1 = getHighestTilePip(p1.hand);
    const max2 = getHighestTilePip(p2.hand);
    if (max1 !== max2) return max1 - max2;

    const dist1 = (p1.id - lastActivePlayerId + 4) % 4;
    const dist2 = (p2.id - lastActivePlayerId + 4) % 4;
    return dist1 - dist2;
  });

  let sorted = sortedByPips;
  let trietPlayerId: number | null = null;
  let trietOutcome: TrietOutcome = null;

  if (reason === 'BLOCKED') {
    // Everyone passed ("tất cả bỏ lượt hết vì không ai có"): the player who played the locking tile wins Triệt quân!
    trietPlayerId = lastActivePlayerId;
    trietOutcome = 'SOLO_TRIET';
    const locker = sortedByPips.find((p) => p.id === trietPlayerId);
    const others = sortedByPips.filter((p) => p.id !== trietPlayerId);
    if (locker) {
      sorted = [locker, ...others];
    }
  } else if (trietChallengerId !== null) {
    // Someone forced all 3 opponents to pass in a row earlier in the round before going to EMPTY_HAND
    trietPlayerId = trietChallengerId;
    const trietRank = sorted.findIndex((p) => p.id === trietPlayerId) + 1;
    if (trietRank === 1) {
      trietOutcome = 'SOLO_TRIET';
    } else if (trietRank === 2) {
      trietOutcome = 'SECOND_TRIET';
    } else {
      trietOutcome = 'FAILED_TRIET';
    }
  }

  const getRankPayout = (rank: 1 | 2 | 3 | 4): number => {
    if (trietOutcome === 'SOLO_TRIET') {
      return rank === 1 ? 30 : -10;
    }
    if (trietOutcome === 'SECOND_TRIET') {
      return rank <= 2 ? 10 : -10;
    }
    return GOLD_PAYOUTS[rank];
  };

  const existingBotNames = players.filter((p) => !p.isHuman).map((p) => p.name);
  const existingAvatars = players.map((p) => p.avatarId);
  const notifications: string[] = [];

  const standingsMap = new Map<number, PlayerRoundStanding>();
  const updatedPlayers: Player[] = players.map((p) => ({ ...p }));

  sorted.forEach((p, idx) => {
    const rank = (idx + 1) as 1 | 2 | 3 | 4;
    const goldDelta = getRankPayout(rank);
    const remainingPips = sumTilePips(p.hand);
    let newGold = p.gold + goldDelta;

    let wasRefunded = false;
    let wasReplaced = false;
    let replacedWithName: string | undefined;
    let replacedWithAvatarId: number | undefined;

    if (newGold <= 0) {
      if (p.isHuman) {
        newGold = STARTING_GOLD;
        wasRefunded = true;
        notifications.push(
          `Bạn đã hết vàng! Hệ thống đã hoàn lại ${STARTING_GOLD} vàng để bạn tiếp tục tranh tài.`
        );
      } else {
        const [newBot] = pickBotIdentities(1, existingBotNames, existingAvatars);
        existingBotNames.push(newBot.name);
        existingAvatars.push(newBot.avatarId);
        wasReplaced = true;
        replacedWithName = newBot.name;
        replacedWithAvatarId = newBot.avatarId;
        newGold = STARTING_GOLD;
        notifications.push(
          `${p.name} đã hết vàng rời bàn! Cao thủ mới "${newBot.name}" mang ${STARTING_GOLD} vàng đã vào thay thế.`
        );
      }
    }

    const standing: PlayerRoundStanding = {
      playerId: p.id,
      name: p.name,
      avatarId: p.avatarId,
      isHuman: p.isHuman,
      rank,
      remainingPips,
      remainingTiles: [...p.hand],
      goldDelta,
      newGold,
      isTrietPerson: trietPlayerId === p.id,
      wasRefunded,
      wasReplaced,
      replacedWithName,
      replacedWithAvatarId,
    };

    standingsMap.set(p.id, standing);

    const targetIdx = updatedPlayers.findIndex((u) => u.id === p.id);
    if (targetIdx !== -1) {
      updatedPlayers[targetIdx].gold = newGold;
      if (wasReplaced && replacedWithName && replacedWithAvatarId !== undefined) {
        updatedPlayers[targetIdx].name = replacedWithName;
        updatedPlayers[targetIdx].avatarId = replacedWithAvatarId;
      }
    }
  });

  const standings = sorted.map((p) => standingsMap.get(p.id)!);

  return {
    summary: {
      roundNumber,
      reason,
      winnerId: standings[0].playerId,
      trietPlayerId,
      trietOutcome,
      standings,
      notifications,
    },
    updatedPlayers,
  };
}
