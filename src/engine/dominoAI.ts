import {
  DominoTile,
  OpponentKnowledge,
  PlayedDomino,
  Player,
  PlaySide,
} from '../types/game';
import {
  applyTileToChain,
  createFullDeck,
  getAllLegalMoves,
  getChainEnds,
  LegalMove,
  sumTilePips,
} from './dominoRules';

const ALL_TILES = createFullDeck();

export function createFreshKnowledge(): OpponentKnowledge {
  return {
    missingSuits: {
      0: new Set<number>(),
      1: new Set<number>(),
      2: new Set<number>(),
      3: new Set<number>(),
    },
    playedTileIds: new Set<string>(),
  };
}

export function recordPlayedTileInKnowledge(
  knowledge: OpponentKnowledge,
  tile: DominoTile
): OpponentKnowledge {
  const nextPlayed = new Set(knowledge.playedTileIds);
  nextPlayed.add(tile.id);
  return {
    missingSuits: {
      0: new Set(knowledge.missingSuits[0]),
      1: new Set(knowledge.missingSuits[1]),
      2: new Set(knowledge.missingSuits[2]),
      3: new Set(knowledge.missingSuits[3]),
    },
    playedTileIds: nextPlayed,
  };
}

export function recordPassInKnowledge(
  knowledge: OpponentKnowledge,
  playerId: number,
  chain: PlayedDomino[]
): OpponentKnowledge {
  const ends = getChainEnds(chain);
  const nextMissing: Record<number, Set<number>> = {
    0: new Set(knowledge.missingSuits[0]),
    1: new Set(knowledge.missingSuits[1]),
    2: new Set(knowledge.missingSuits[2]),
    3: new Set(knowledge.missingSuits[3]),
  };
  if (ends) {
    nextMissing[playerId].add(ends.leftEnd);
    nextMissing[playerId].add(ends.rightEnd);
  }
  return {
    missingSuits: nextMissing,
    playedTileIds: new Set(knowledge.playedTileIds),
  };
}

function getUnseenTiles(botHand: DominoTile[], playedIds: Set<string>): DominoTile[] {
  const handIds = new Set(botHand.map((t) => t.id));
  return ALL_TILES.filter((t) => !playedIds.has(t.id) && !handIds.has(t.id));
}

function countSuitInTiles(tiles: DominoTile[], suit: number): number {
  let count = 0;
  for (const t of tiles) {
    if (t.a === suit || t.b === suit) count++;
  }
  return count;
}

function canSpecificOpponentPlayTile(
  tile: DominoTile,
  missing: Set<number>,
  leftEnd: number,
  rightEnd: number
): boolean {
  // Opponent cannot hold this tile if they already passed on either of its numbers
  if (missing.has(tile.a) || missing.has(tile.b)) return false;
  return (
    tile.a === leftEnd ||
    tile.b === leftEnd ||
    tile.a === rightEnd ||
    tile.b === rightEnd
  );
}

function getPlayableUnseenByOpponents(
  unseen: DominoTile[],
  opponents: Player[],
  missingSuits: Record<number, Set<number>>,
  leftEnd: number,
  rightEnd: number
): {
  playableUnseen: DominoTile[];
  opponentsWhoCanPlay: number;
} {
  const playableSet = new Set<string>();
  let opponentsWhoCanPlay = 0;

  for (const opp of opponents) {
    if (opp.hand.length === 0) continue;
    const miss = missingSuits[opp.id];
    let oppHasCandidate = false;

    for (const tile of unseen) {
      if (canSpecificOpponentPlayTile(tile, miss, leftEnd, rightEnd)) {
        playableSet.add(tile.id);
        oppHasCandidate = true;
      }
    }
    if (oppHasCandidate) {
      opponentsWhoCanPlay++;
    }
  }

  return {
    playableUnseen: unseen.filter((t) => playableSet.has(t.id)),
    opponentsWhoCanPlay,
  };
}

function evaluateBoardPosition(
  bot: Player,
  remainingHand: DominoTile[],
  newChain: PlayedDomino[],
  players: Player[],
  knowledge: OpponentKnowledge,
  playedTile: DominoTile
): number {
  const nextPlayedIds = new Set(knowledge.playedTileIds);
  nextPlayedIds.add(playedTile.id);

  // 1. Immediate Victory: Bot empties its hand!
  if (remainingHand.length === 0) {
    return 1_000_000;
  }

  const ends = getChainEnds(newChain)!;
  const { leftEnd, rightEnd } = ends;
  const unseen = getUnseenTiles(remainingHand, nextPlayedIds);

  const next1 = players[(bot.id + 1) % 4];
  const next2 = players[(bot.id + 2) % 4];
  const next3 = players[(bot.id + 3) % 4];
  const opponents = [next1, next2, next3];

  const { playableUnseen, opponentsWhoCanPlay } = getPlayableUnseenByOpponents(
    unseen,
    opponents,
    knowledge.missingSuits,
    leftEnd,
    rightEnd
  );

  const followUpMoves = getAllLegalMoves(remainingHand, newChain);

  // 2. Guaranteed Triệt Quân Detection!
  // Zero unseen tiles can be played by ANY opponent on (leftEnd, rightEnd)!
  if (playableUnseen.length === 0 || opponentsWhoCanPlay === 0) {
    if (followUpMoves.length === 0) {
      // All 3 opponents pass + bot also passes -> Instant BLOCKED Triệt quân win (+30 gold)!
      return 950_000;
    } else {
      // All 3 opponents are GUARANTEED to pass -> bot gets 3-pass Triệt quân status and plays again!
      return 650_000 + followUpMoves.length * 100;
    }
  }

  let score = 0;

  // 3. Double-ended Squeeze / "Ép Triệt" (e.g. making both ends the same number when unseen count is tiny)
  const unseenLeft = countSuitInTiles(unseen, leftEnd);
  const unseenRight = leftEnd === rightEnd ? unseenLeft : countSuitInTiles(unseen, rightEnd);
  const myLeftCount = countSuitInTiles(remainingHand, leftEnd);
  const myRightCount = leftEnd === rightEnd ? myLeftCount : countSuitInTiles(remainingHand, rightEnd);

  if (leftEnd === rightEnd) {
    // Both ends have the same number (like 5 and 5): super strong Triệt setup if few unseen 5s exist!
    if (unseenLeft <= 1) {
      score += 420;
    } else if (unseenLeft <= 2) {
      score += 190;
    }
    if (myLeftCount >= 2) {
      score += 75;
    }
  } else {
    // Control over scarce suits
    if (myLeftCount >= 2 && unseenLeft <= 2) score += 65;
    if (myRightCount >= 2 && unseenRight <= 2) score += 65;
  }

  // 4. Memory-driven Opponent Disruption (clockwise order)
  const miss1 = knowledge.missingSuits[next1.id];
  if (miss1.has(leftEnd) && miss1.has(rightEnd)) {
    score += 220; // Next player is guaranteed to pass!
  } else if (miss1.has(leftEnd) || miss1.has(rightEnd)) {
    score += 75;
  }

  for (const opp of opponents) {
    const miss = knowledge.missingSuits[opp.id];
    const dangerWeight = opp.hand.length <= 2 ? 2.6 : opp.hand.length <= 3 ? 1.6 : 1.0;

    if (miss.has(leftEnd) && miss.has(rightEnd)) {
      score += 110 * dangerWeight;
    } else if (miss.has(leftEnd) || miss.has(rightEnd)) {
      score += 32 * dangerWeight;
    }

    // If an opponent is close to winning (1-2 tiles), steer away from suits with many unseen tiles
    if (opp.hand.length <= 2) {
      score -= playableUnseen.length * (opp.hand.length === 1 ? 14 : 6);
    }
  }

  // 5. Hand Continuity, Flexibility & Double/Pip Management
  const pipWeight = playedTile.a + playedTile.b;
  score += pipWeight * 4.5;

  if (playedTile.a === playedTile.b) {
    // Shed doubles early while playable, especially heavy doubles or isolated doubles
    score += 58 + playedTile.a * 5;
  }

  if (followUpMoves.length === 0) {
    // Avoid stranding ourselves unless opponents are heavily starved
    score -= opponentsWhoCanPlay >= 2 ? 125 : 40;
  } else {
    score += Math.min(followUpMoves.length, 4) * 22;
  }

  // Suit diversity in remaining hand
  const coveredSuits = new Set<number>();
  for (const t of remainingHand) {
    coveredSuits.add(t.a);
    coveredSuits.add(t.b);
  }
  score += coveredSuits.size * 18;

  // Penalize holding dead doubles with <= 1 unseen supporter
  for (const t of remainingHand) {
    if (t.a === t.b) {
      const unseenMatches = countSuitInTiles(unseen, t.a);
      if (unseenMatches <= 1 && t.a !== leftEnd && t.a !== rightEnd) {
        score -= 42;
      }
    }
  }

  // 6. 2-Ply Adversarial Lookahead using exact known opponent constraints
  if (playableUnseen.length > 0) {
    let worstPenalty = 0;
    const sampleReplies = playableUnseen.slice(0, 10);

    for (const oppTile of sampleReplies) {
      const oppSides: PlaySide[] = [];
      if (oppTile.a === leftEnd || oppTile.b === leftEnd) oppSides.push('left');
      if (oppTile.a === rightEnd || oppTile.b === rightEnd) oppSides.push('right');

      for (const oppSide of oppSides) {
        const afterOppChain = applyTileToChain(newChain, oppTile, oppSide, next1.id);
        const botReplyMoves = getAllLegalMoves(remainingHand, afterOppChain);
        if (botReplyMoves.length === 0) {
          worstPenalty = Math.max(worstPenalty, 60);
        } else if (botReplyMoves.length === 1) {
          worstPenalty = Math.max(worstPenalty, 15);
        }
      }
    }

    const threatRatio = Math.min(playableUnseen.length, 6) / 6;
    score -= worstPenalty * threatRatio;
  }

  // Bonus for keeping low remaining pip total late in the round
  const myPips = sumTilePips(remainingHand);
  if (remainingHand.length <= 3) {
    score -= myPips * 1.4;
  }

  return score;
}

export function chooseBestBotMove(
  bot: Player,
  players: Player[],
  chain: PlayedDomino[],
  knowledge: OpponentKnowledge
): LegalMove | null {
  const legalMoves = getAllLegalMoves(bot.hand, chain);
  if (legalMoves.length === 0) return null;
  if (legalMoves.length === 1) return legalMoves[0];

  let bestMove = legalMoves[0];
  let bestScore = -Infinity;

  for (const move of legalMoves) {
    const remainingHand = bot.hand.filter((t) => t.id !== move.tile.id);
    const simulatedChain = applyTileToChain(chain, move.tile, move.side, bot.id);

    const score = evaluateBoardPosition(
      bot,
      remainingHand,
      simulatedChain,
      players,
      knowledge,
      move.tile
    );

    if (score > bestScore) {
      bestScore = score;
      bestMove = move;
    }
  }

  return bestMove;
}
