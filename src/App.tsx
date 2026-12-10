import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Volume2,
  VolumeX,
  Music,
  Maximize2,
  Minimize2,
  ZoomIn,
  ZoomOut,
  Lightbulb,
  SkipForward,
  ArrowLeft,
  ArrowRight,
  LogOut,
  Smartphone,
} from 'lucide-react';
import {
  DominoTile as DominoTileType,
  GamePhase,
  OpponentKnowledge,
  PlayedDomino,
  Player,
  PlaySide,
  RoundEndReason,
  RoundSummaryData,
  SavedGameState,
} from './types/game';
import {
  pickBotIdentities,
  pickRandomQuip,
  QuipCategory,
  SUGGESTED_VIETNAMESE_NAMES,
} from './data/namesAndQuips';
import {
  applyTileToChain,
  dealHands,
  findDoubleSixHolder,
  getAllLegalMoves,
  getChainEnds,
  getValidSidesForTile,
  resolveRoundSummary,
  STARTING_GOLD,
} from './engine/dominoRules';
import {
  chooseBestBotMove,
  createFreshKnowledge,
  recordPassInKnowledge,
  recordPlayedTileInKnowledge,
} from './engine/dominoAI';
import { soundEngine } from './utils/soundEngine';
import { SetupScreen } from './components/SetupScreen';
import { PlayerSeat } from './components/PlayerSeat';
import { DominoBoardChain } from './components/DominoBoardChain';
import { DominoTile } from './components/DominoTile';
import { DealingOverlay } from './components/DealingOverlay';
import { SummaryModal } from './components/SummaryModal';

const STORAGE_KEY = 'domino_vn_casino_save_v1';

function loadSavedState(): SavedGameState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<SavedGameState>;
      const defaultBots = pickBotIdentities(3);
      return {
        playerName:
          typeof parsed.playerName === 'string' && parsed.playerName.trim()
            ? parsed.playerName
            : SUGGESTED_VIETNAMESE_NAMES[0],
        playerAvatarId:
          typeof parsed.playerAvatarId === 'number' ? parsed.playerAvatarId : 0,
        playerGold:
          typeof parsed.playerGold === 'number' && parsed.playerGold > 0
            ? parsed.playerGold
            : STARTING_GOLD,
        bots:
          Array.isArray(parsed.bots) && parsed.bots.length === 3
            ? parsed.bots.map((b, i) => ({
                name: b.name || defaultBots[i].name,
                avatarId: typeof b.avatarId === 'number' ? b.avatarId : defaultBots[i].avatarId,
                gold: typeof b.gold === 'number' && b.gold > 0 ? b.gold : STARTING_GOLD,
              }))
            : defaultBots.map((b) => ({ ...b, gold: STARTING_GOLD })),
        roundNumber:
          typeof parsed.roundNumber === 'number' && parsed.roundNumber >= 1
            ? parsed.roundNumber
            : 1,
        soundEnabled: parsed.soundEnabled !== false,
        musicEnabled: parsed.musicEnabled !== false,
        hasEnteredBefore: Boolean(parsed.hasEnteredBefore),
      };
    }
  } catch {
    // Ignore storage read errors
  }

  const initialBots = pickBotIdentities(3, [SUGGESTED_VIETNAMESE_NAMES[0]], [0]);
  return {
    playerName: SUGGESTED_VIETNAMESE_NAMES[0],
    playerAvatarId: Math.floor(Math.random() * 50),
    playerGold: STARTING_GOLD,
    bots: initialBots.map((b) => ({ ...b, gold: STARTING_GOLD })),
    roundNumber: 1,
    soundEnabled: true,
    musicEnabled: true,
    hasEnteredBefore: false,
  };
}

function buildPlayersFromSave(save: SavedGameState): Player[] {
  return [
    {
      id: 0,
      name: save.playerName,
      avatarId: save.playerAvatarId,
      isHuman: true,
      seat: 'bottom',
      gold: save.playerGold,
      hand: [],
      lastReaction: null,
      reactionTimestamp: 0,
      quip: null,
      quipTimestamp: 0,
    },
    {
      id: 1,
      name: save.bots[0].name,
      avatarId: save.bots[0].avatarId,
      isHuman: false,
      seat: 'left',
      gold: save.bots[0].gold,
      hand: [],
      lastReaction: null,
      reactionTimestamp: 0,
      quip: null,
      quipTimestamp: 0,
    },
    {
      id: 2,
      name: save.bots[1].name,
      avatarId: save.bots[1].avatarId,
      isHuman: false,
      seat: 'top',
      gold: save.bots[1].gold,
      hand: [],
      lastReaction: null,
      reactionTimestamp: 0,
      quip: null,
      quipTimestamp: 0,
    },
    {
      id: 3,
      name: save.bots[2].name,
      avatarId: save.bots[2].avatarId,
      isHuman: false,
      seat: 'right',
      gold: save.bots[2].gold,
      hand: [],
      lastReaction: null,
      reactionTimestamp: 0,
      quip: null,
      quipTimestamp: 0,
    },
  ];
}

export default function App() {
  const initialSave = useMemo(() => loadSavedState(), []);

  const [phase, setPhase] = useState<GamePhase>('SETUP');
  const [players, setPlayers] = useState<Player[]>(() => buildPlayersFromSave(initialSave));
  const [roundNumber, setRoundNumber] = useState<number>(initialSave.roundNumber);
  const [chain, setChain] = useState<PlayedDomino[]>([]);
  const [currentTurn, setCurrentTurn] = useState<number>(0);
  const [consecutivePasses, setConsecutivePasses] = useState<number>(0);
  const [lastActorId, setLastActorId] = useState<number>(0);
  const [trietChallengerId, setTrietChallengerId] = useState<number | null>(null);
  const [knowledge, setKnowledge] = useState<OpponentKnowledge>(() => createFreshKnowledge());
  const [selectedTileId, setSelectedTileId] = useState<string | null>(null);
  const [hintTileId, setHintTileId] = useState<string | null>(null);
  const [summary, setSummary] = useState<RoundSummaryData | null>(null);

  const [soundEnabled, setSoundEnabled] = useState<boolean>(initialSave.soundEnabled);
  const [musicEnabled, setMusicEnabled] = useState<boolean>(initialSave.musicEnabled);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [zoomMultiplier, setZoomMultiplier] = useState<number>(1);
  const [isPortraitMobile, setIsPortraitMobile] = useState<boolean>(false);
  const [isCompactHeight, setIsCompactHeight] = useState<boolean>(false);
  const [dismissPortraitTip, setDismissPortraitTip] = useState<boolean>(false);

  const roundSessionRef = useRef<number>(0);
  const quipTimersRef = useRef<Record<number, number>>({});
  const botTimerRef = useRef<number | null>(null);
  const appRootRef = useRef<HTMLDivElement | null>(null);

  // Sync sound engine settings & unlock on first user interaction anywhere
  useEffect(() => {
    soundEngine.setSoundEnabled(soundEnabled);
    soundEngine.setMusicEnabled(musicEnabled);
  }, [soundEnabled, musicEnabled]);

  useEffect(() => {
    const handleFirstGesture = () => {
      soundEngine.unlock();
    };
    window.addEventListener('pointerdown', handleFirstGesture, { passive: true });
    window.addEventListener('keydown', handleFirstGesture, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', handleFirstGesture);
      window.removeEventListener('keydown', handleFirstGesture);
    };
  }, []);

  // Track device portrait orientation & compact landscape height on mobile
  useEffect(() => {
    const checkOrientation = () => {
      const portrait = window.innerHeight > window.innerWidth && window.innerWidth < 768;
      setIsPortraitMobile(portrait);
      setIsCompactHeight(window.innerHeight < 520);
    };
    checkOrientation();
    window.addEventListener('resize', checkOrientation);
    return () => window.removeEventListener('resize', checkOrientation);
  }, []);

  // Track Fullscreen API state
  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  // Persist profile, bots, gold, round, and audio preferences to localStorage
  const persistState = useCallback(
    (nextPlayers: Player[], nextRound: number, nextSound: boolean, nextMusic: boolean) => {
      try {
        const human = nextPlayers[0];
        const bots = nextPlayers.slice(1).map((b) => ({
          name: b.name,
          avatarId: b.avatarId,
          gold: b.gold,
        }));
        const payload: SavedGameState = {
          playerName: human.name,
          playerAvatarId: human.avatarId,
          playerGold: human.gold,
          bots,
          roundNumber: nextRound,
          soundEnabled: nextSound,
          musicEnabled: nextMusic,
          hasEnteredBefore: true,
        };
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
      } catch {
        // Ignore storage write errors
      }
    },
    []
  );

  useEffect(() => {
    persistState(players, roundNumber, soundEnabled, musicEnabled);
  }, [players, roundNumber, soundEnabled, musicEnabled, persistState]);

  // Clear timers helper
  const clearAllGameplayTimers = useCallback(() => {
    if (botTimerRef.current !== null) {
      window.clearTimeout(botTimerRef.current);
      botTimerRef.current = null;
    }
    Object.values(quipTimersRef.current).forEach((id) => window.clearTimeout(id));
    quipTimersRef.current = {};
  }, []);

  useEffect(() => {
    return () => clearAllGameplayTimers();
  }, [clearAllGameplayTimers]);

  // Trigger a 3-second quip & mood reaction for any player
  const triggerPlayerQuip = useCallback(
    (playerId: number, category: QuipCategory, reaction: 'laugh' | 'cry') => {
      const now = Date.now();
      if (quipTimersRef.current[playerId]) {
        window.clearTimeout(quipTimersRef.current[playerId]);
      }

      setPlayers((prev) =>
        prev.map((p) => {
          if (p.id !== playerId) return p;
          return {
            ...p,
            quip: pickRandomQuip(category, p.quip),
            quipTimestamp: now,
            lastReaction: reaction,
            reactionTimestamp: now,
          };
        })
      );

      quipTimersRef.current[playerId] = window.setTimeout(() => {
        setPlayers((prev) =>
          prev.map((p) => {
            if (p.id !== playerId || p.quipTimestamp !== now) return p;
            return {
              ...p,
              quip: null,
              lastReaction: null,
            };
          })
        );
      }, 3000);
    },
    []
  );

  // Start a fresh round (with 6-second dealing animation)
  const startNewRound = useCallback(
    (basePlayers: Player[], targetRound: number) => {
      clearAllGameplayTimers();
      roundSessionRef.current += 1;

      const hands = dealHands();
      const dealtPlayers: Player[] = basePlayers.map((p, idx) => ({
        ...p,
        hand: [...hands[idx]].sort((t1, t2) => t1.a + t1.b - (t2.a + t2.b)),
        lastReaction: null,
        quip: null,
      }));

      const starterId = findDoubleSixHolder(dealtPlayers);

      setPlayers(dealtPlayers);
      setRoundNumber(targetRound);
      setChain([]);
      setCurrentTurn(starterId);
      setConsecutivePasses(0);
      setLastActorId(starterId);
      setTrietChallengerId(null);
      setKnowledge(createFreshKnowledge());
      setSelectedTileId(null);
      setHintTileId(null);
      setSummary(null);
      setPhase('DEALING');
    },
    [clearAllGameplayTimers]
  );

  // Enter table from Setup Screen
  const handleEnterGame = useCallback(
    (chosenName: string, chosenAvatarId: number) => {
      soundEngine.unlock();

      // Ensure bots never share name or avatar with the human player
      const usedNames = [chosenName];
      const usedAvatars = [chosenAvatarId];
      const updatedBots = players.slice(1).map((b) => {
        let bName = b.name;
        let bAvatar = b.avatarId;
        if (usedNames.includes(bName) || usedAvatars.includes(bAvatar)) {
          const [replacement] = pickBotIdentities(1, usedNames, usedAvatars);
          bName = replacement.name;
          bAvatar = replacement.avatarId;
        }
        usedNames.push(bName);
        usedAvatars.push(bAvatar);
        return { ...b, name: bName, avatarId: bAvatar };
      });

      const nextPlayers: Player[] = [
        { ...players[0], name: chosenName, avatarId: chosenAvatarId },
        ...updatedBots,
      ];

      // Attempt landscape lock gently on mobile devices
      try {
        const orientation = screen.orientation as ScreenOrientation & {
          lock?: (type: string) => Promise<void>;
        };
        if (orientation?.lock) {
          orientation.lock('landscape').catch(() => {});
        }
      } catch {
        // Ignore unsupported orientation lock
      }

      startNewRound(nextPlayers, roundNumber);
    },
    [players, roundNumber, startNewRound]
  );

  const handleDealingComplete = useCallback(() => {
    setPhase('PLAYING');
    setPlayers((curr) => {
      const starterId = findDoubleSixHolder(curr);
      setCurrentTurn(starterId);
      if (starterId === 0) {
        soundEngine.playTurnAlert();
      }
      return curr;
    });
  }, []);

  // End round helper
  const finishRound = useCallback(
    (
      reason: RoundEndReason,
      finalPlayers: Player[],
      actorId: number,
      challengerId: number | null = trietChallengerId
    ) => {
      if (botTimerRef.current !== null) {
        window.clearTimeout(botTimerRef.current);
        botTimerRef.current = null;
      }

      const { summary: roundSummary, updatedPlayers } = resolveRoundSummary(
        roundNumber,
        reason,
        finalPlayers,
        actorId,
        challengerId
      );

      // Winner celebration quip & cheerful laugh SFX
      const winQuipCat: QuipCategory = reason === 'BLOCKED' ? 'blockWin' : 'win';
      triggerPlayerQuip(roundSummary.winnerId, winQuipCat, 'laugh');

      soundEngine.playCheerfulLaugh();
      if (roundSummary.winnerId === 0 || roundSummary.trietOutcome === 'SOLO_TRIET') {
        soundEngine.playVictoryFanfare();
      } else {
        soundEngine.playGoldClink();
      }

      setPlayers(updatedPlayers);
      setSummary(roundSummary);
      setPhase('ROUND_SUMMARY');
    },
    [roundNumber, trietChallengerId, triggerPlayerQuip]
  );

  // Execute a tile placement for either Human or Bot
  const executePlayTile = useCallback(
    (playerId: number, tile: DominoTileType, side: PlaySide) => {
      const isDouble = tile.a === tile.b;
      soundEngine.playTileClack(isDouble);

      const newChain = applyTileToChain(chain, tile, side, playerId);
      const nextKnowledge = recordPlayedTileInKnowledge(knowledge, tile);

      let remainingCount = 0;
      const nextPlayers = players.map((p) => {
        if (p.id !== playerId) return p;
        const nextHand = p.hand.filter((t) => t.id !== tile.id);
        remainingCount = nextHand.length;
        return { ...p, hand: nextHand };
      });

      setChain(newChain);
      setKnowledge(nextKnowledge);
      setPlayers(nextPlayers);
      setConsecutivePasses(0);
      setLastActorId(playerId);
      setSelectedTileId(null);
      setHintTileId(null);

      if (remainingCount === 0) {
        finishRound('EMPTY_HAND', nextPlayers, playerId);
        return;
      }

      // Funny Vietnamese quip + laughing icon
      const quipCat: QuipCategory =
        remainingCount <= 2 ? 'lowTiles' : isDouble ? 'doublePlay' : 'normalPlay';
      triggerPlayerQuip(playerId, quipCat, 'laugh');

      // Clockwise next player: 0 -> 1 -> 2 -> 3 -> 0
      const nextTurn = (playerId + 1) % 4;
      setCurrentTurn(nextTurn);
      if (nextTurn === 0) {
        soundEngine.playTurnAlert();
      }
    },
    [chain, knowledge, players, finishRound, triggerPlayerQuip]
  );

  // Execute a Pass ("Bỏ lượt") for either Human or Bot
  const executePass = useCallback(
    (playerId: number) => {
      soundEngine.playPassSound();
      const nextKnowledge = recordPassInKnowledge(knowledge, playerId, chain);
      const nextPasses = consecutivePasses + 1;

      setKnowledge(nextKnowledge);
      setConsecutivePasses(nextPasses);
      setSelectedTileId(null);
      setHintTileId(null);

      // If all 3 other players passed consecutively, lastActorId achieved a Triệt quân!
      const updatedChallenger = nextPasses === 3 ? lastActorId : trietChallengerId;
      if (nextPasses === 3) {
        setTrietChallengerId(lastActorId);
      }

      triggerPlayerQuip(playerId, 'pass', 'cry');

      if (nextPasses >= 4) {
        finishRound('BLOCKED', players, lastActorId, updatedChallenger);
        return;
      }

      const nextTurn = (playerId + 1) % 4;
      setCurrentTurn(nextTurn);
      if (nextTurn === 0) {
        soundEngine.playTurnAlert();
      }
    },
    [chain, consecutivePasses, knowledge, players, lastActorId, trietChallengerId, finishRound, triggerPlayerQuip]
  );

  // Bot automated turn loop
  useEffect(() => {
    if (phase !== 'PLAYING') return;
    const activePlayer = players[currentTurn];
    if (!activePlayer || activePlayer.isHuman) return;

    const sessionAtSchedule = roundSessionRef.current;
    const delay = 2000;

    botTimerRef.current = window.setTimeout(() => {
      if (roundSessionRef.current !== sessionAtSchedule) return;

      const move = chooseBestBotMove(activePlayer, players, chain, knowledge);
      if (move) {
        executePlayTile(activePlayer.id, move.tile, move.side);
      } else {
        executePass(activePlayer.id);
      }
    }, delay);

    return () => {
      if (botTimerRef.current !== null) {
        window.clearTimeout(botTimerRef.current);
        botTimerRef.current = null;
      }
    };
  }, [phase, currentTurn, players, chain, knowledge, executePlayTile, executePass]);

  // Human interaction helpers
  const humanPlayer = players[0];
  const isHumanTurn = phase === 'PLAYING' && currentTurn === 0;
  const humanLegalMoves = useMemo(
    () => (isHumanTurn ? getAllLegalMoves(humanPlayer.hand, chain) : []),
    [isHumanTurn, humanPlayer.hand, chain]
  );
  const playableTileIds = useMemo(
    () => new Set(humanLegalMoves.map((m) => m.tile.id)),
    [humanLegalMoves]
  );

  const selectedTile = useMemo(
    () => humanPlayer.hand.find((t) => t.id === selectedTileId) || null,
    [humanPlayer.hand, selectedTileId]
  );

  const validSidesForSelected = useMemo(
    () => (isHumanTurn && selectedTile ? getValidSidesForTile(selectedTile, chain) : []),
    [isHumanTurn, selectedTile, chain]
  );

  const handleHumanTileClick = (tile: DominoTileType) => {
    if (!isHumanTurn) return;
    soundEngine.unlock();
    const sides = getValidSidesForTile(tile, chain);
    if (sides.length === 0) return;

    // Only auto-place when tile has strictly 1 valid end (or opening [6|6] on empty table)
    if (sides.length === 1) {
      executePlayTile(0, tile, sides[0]);
      return;
    }

    // Both left and right ends match (including right after 6:6 is played): let player choose Left or Right!
    soundEngine.playButtonClick();
    setSelectedTileId((prev) => (prev === tile.id ? null : tile.id));
  };

  const handlePlaceSelectedOnSide = (side: PlaySide) => {
    if (!isHumanTurn || !selectedTile) return;
    if (!validSidesForSelected.includes(side)) return;
    executePlayTile(0, selectedTile, side);
  };

  const handleHumanHint = () => {
    if (!isHumanTurn || humanLegalMoves.length === 0) return;
    soundEngine.unlock();
    soundEngine.playButtonClick();
    const best = chooseBestBotMove(humanPlayer, players, chain, knowledge);
    if (best) {
      setHintTileId(best.tile.id);
      setSelectedTileId(best.tile.id);
    }
  };

  const handleToggleFullscreen = async () => {
    soundEngine.unlock();
    soundEngine.playButtonClick();
    try {
      if (!document.fullscreenElement) {
        const el = appRootRef.current || document.documentElement;
        if (el.requestFullscreen) {
          await el.requestFullscreen();
        }
      } else if (document.exitFullscreen) {
        await document.exitFullscreen();
      }
    } catch {
      // Fallback on iOS Safari where Fullscreen API is unavailable: toggle zoom fit cleanly
      setZoomMultiplier((prev) => (prev === 1 ? 1.15 : 1));
    }
  };

  const handleToggleSound = () => {
    soundEngine.unlock();
    const next = !soundEnabled;
    setSoundEnabled(next);
    if (next) soundEngine.playButtonClick();
  };

  const handleToggleMusic = () => {
    soundEngine.unlock();
    soundEngine.playButtonClick();
    setMusicEnabled((prev) => !prev);
  };

  const chainEnds = getChainEnds(chain);
  const starterId = findDoubleSixHolder(players);

  if (phase === 'SETUP') {
    return (
      <div ref={appRootRef} className="min-h-screen w-full">
        <SetupScreen
          initialName={players[0].name}
          initialAvatarId={players[0].avatarId}
          savedGold={players[0].gold}
          soundEnabled={soundEnabled}
          musicEnabled={musicEnabled}
          isFullscreen={isFullscreen}
          onToggleSound={handleToggleSound}
          onToggleMusic={handleToggleMusic}
          onToggleFullscreen={handleToggleFullscreen}
          onEnterGame={handleEnterGame}
        />
      </div>
    );
  }

  return (
    <div
      ref={appRootRef}
      className="relative h-[100dvh] w-screen overflow-hidden bg-[#06090f] text-slate-100 select-none flex flex-col justify-between"
      onPointerDown={() => soundEngine.unlock()}
    >
      {/* Dual Subtle Neon Casino Light Cones from Top-Left & Top-Right Corners */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden" aria-hidden="true">
        {/* Top-Left Soft Emerald-Teal Neon Beam */}
        <div
          className="absolute -top-24 -left-24 w-[62vw] h-[65vh] opacity-30 blur-[95px]"
          style={{
            background:
              'radial-gradient(ellipse at top left, rgba(16,185,129,0.52) 0%, rgba(6,182,212,0.18) 45%, transparent 75%)',
          }}
        />
        {/* Top-Right Soft Amber-Gold Neon Beam */}
        <div
          className="absolute -top-24 -right-24 w-[62vw] h-[65vh] opacity-30 blur-[95px]"
          style={{
            background:
              'radial-gradient(ellipse at top right, rgba(245,158,11,0.5) 0%, rgba(234,88,12,0.16) 45%, transparent 75%)',
          }}
        />
        {/* Ambient Casino Table Felt Surface */}
        <div
          className="absolute inset-x-[6%] inset-y-[9%] rounded-[48px] border border-amber-400/15 shadow-[inset_0_0_90px_rgba(0,0,0,0.85)]"
          style={{
            background:
              'radial-gradient(ellipse at center, #11241e 0%, #0b1614 55%, #070c12 100%)',
          }}
        />
        {/* Subtle Gold Inner Casino Rail */}
        <div className="absolute inset-x-[7%] inset-y-[10.5%] rounded-[42px] border border-amber-300/10" />
      </div>

      {/* Top HUD Bar */}
      <header className="relative z-20 px-3 sm:px-5 pt-2 flex items-center justify-between gap-2 shrink-0">
        {/* Top-Left: Round & Open Ends & Back */}
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <button
            type="button"
            onClick={() => {
              soundEngine.playButtonClick();
              clearAllGameplayTimers();
              setPhase('SETUP');
            }}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-900/80 border border-white/10 text-xs text-slate-300 hover:text-white hover:border-white/25 transition-colors cursor-pointer shrink-0"
            title="Quay lại màn hình chọn tên & ảnh"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Sảnh</span>
          </button>

          <div className="flex items-center gap-2 text-xs sm:text-sm text-slate-300 truncate">
            <span className="font-display font-bold text-amber-200 whitespace-nowrap">
              Ván {roundNumber}
            </span>
            {chainEnds && (
              <>
                <span className="text-slate-600" aria-hidden="true">
                  ·
                </span>
                <span className="font-mono-num text-xs text-emerald-300 whitespace-nowrap">
                  Đầu: {chainEnds.leftEnd} | {chainEnds.rightEnd}
                </span>
              </>
            )}
          </div>
        </div>

        {/* Top-Center: Top Opponent (Bot 2) */}
        <div className="hidden sm:block">
          <PlayerSeat
            player={players[2]}
            isCurrentTurn={phase === 'PLAYING' && currentTurn === 2}
          />
        </div>

        {/* Top-Right: Audio & Zoom / Fullscreen Controls */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={handleToggleMusic}
            className={`p-1.5 sm:px-2.5 sm:py-1.5 rounded-lg text-xs border transition-colors cursor-pointer inline-flex items-center gap-1 ${
              musicEnabled && soundEnabled
                ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-200'
                : 'bg-slate-900/80 border-white/10 text-slate-400'
            }`}
            title="Bật/Tắt nhạc nền"
          >
            <Music className="w-3.5 h-3.5" />
            <span className="hidden lg:inline">Nhạc</span>
          </button>

          <button
            type="button"
            onClick={handleToggleSound}
            className={`p-1.5 sm:px-2.5 sm:py-1.5 rounded-lg text-xs border transition-colors cursor-pointer inline-flex items-center gap-1 ${
              soundEnabled
                ? 'bg-amber-500/15 border-amber-400/40 text-amber-200'
                : 'bg-slate-900/80 border-white/10 text-slate-400'
            }`}
            title="Bật/Tắt âm thanh"
          >
            {soundEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
            <span className="hidden lg:inline">Âm</span>
          </button>

          <div className="flex items-center bg-slate-900/80 border border-white/10 rounded-lg p-0.5">
            <button
              type="button"
              onClick={() => {
                soundEngine.playButtonClick();
                setZoomMultiplier((z) => Math.max(0.7, +(z - 0.12).toFixed(2)));
              }}
              className="p-1 text-slate-300 hover:text-white cursor-pointer"
              title="Thu nhỏ bàn cờ"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => {
                soundEngine.playButtonClick();
                setZoomMultiplier(1);
              }}
              className="px-1.5 text-[11px] font-mono-num text-slate-300 hover:text-amber-300 cursor-pointer"
              title="Đặt lại tỉ lệ mặc định"
            >
              {Math.round(zoomMultiplier * 100)}%
            </button>
            <button
              type="button"
              onClick={() => {
                soundEngine.playButtonClick();
                setZoomMultiplier((z) => Math.min(1.45, +(z + 0.12).toFixed(2)));
              }}
              className="p-1 text-slate-300 hover:text-white cursor-pointer"
              title="Phóng to bàn cờ"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={handleToggleFullscreen}
            className="p-1.5 sm:px-2.5 sm:py-1.5 rounded-lg bg-slate-900/80 border border-white/10 text-slate-200 hover:text-white hover:border-white/25 transition-colors cursor-pointer inline-flex items-center gap-1 text-xs"
            title={isFullscreen ? 'Thoát toàn màn hình' : 'Toàn màn hình'}
          >
            {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          </button>
        </div>
      </header>

      {/* Top Seat for very narrow portrait screens */}
      <div className="relative z-20 flex justify-center sm:hidden pt-1 shrink-0">
        <PlayerSeat
          player={players[2]}
          isCurrentTurn={phase === 'PLAYING' && currentTurn === 2}
        />
      </div>

      {/* Middle Arena: Left Bot | Central Domino Chain | Right Bot */}
      <div className="relative z-10 flex-1 min-h-0 flex items-center justify-between px-2 sm:px-4 gap-1 sm:gap-2">
        {/* Left Seat (Bot 1) */}
        <div className="shrink-0 flex items-center justify-center">
          <PlayerSeat
            player={players[1]}
            isCurrentTurn={phase === 'PLAYING' && currentTurn === 1}
          />
        </div>

        {/* Center Domino Table Arena */}
        <main className="relative flex-1 h-full min-w-0 flex items-center justify-center">
          {phase === 'DEALING' && (
            <DealingOverlay
              starterName={players[starterId]?.name ?? 'Người chơi'}
              onComplete={handleDealingComplete}
            />
          )}

          {phase !== 'DEALING' && (
            <DominoBoardChain
              chain={chain}
              validSidesForSelected={validSidesForSelected}
              isHumanTurn={isHumanTurn}
              selectedTileId={selectedTileId}
              zoomMultiplier={zoomMultiplier}
              onPlaceOnSide={handlePlaceSelectedOnSide}
            />
          )}
        </main>

        {/* Right Seat (Bot 3) */}
        <div className="shrink-0 flex items-center justify-center">
          <PlayerSeat
            player={players[3]}
            isCurrentTurn={phase === 'PLAYING' && currentTurn === 3}
          />
        </div>
      </div>

      {/* Bottom Zone: Human Seat + Human Hand + Compact Bottom-Right Controls */}
      <footer className="relative z-20 px-2 sm:px-5 pb-2.5 pt-1 flex items-end justify-between gap-2 shrink-0">
        {/* Bottom-Left: Human Seat Badge */}
        <div className="shrink-0">
          <PlayerSeat
            player={players[0]}
            isCurrentTurn={phase === 'PLAYING' && currentTurn === 0}
          />
        </div>

        {/* Bottom-Center: Human Player's 7-Tile Hand */}
        <div className="flex-1 flex flex-col items-center justify-end min-w-0">
          {isHumanTurn && (
            <div className="mb-1 text-[11px] sm:text-xs font-medium text-amber-200 text-center truncate max-w-full">
              {chain.length === 0
                ? 'Lượt bạn mở màn — Chọn quân 6:6 để đánh!'
                : humanLegalMoves.length === 0
                ? 'Bạn không có quân phù hợp — Hãy bấm Bỏ Lượt!'
                : selectedTile && validSidesForSelected.length === 2
                ? 'Quân này đặt được cả 2 đầu — Chọn Đặt Trái hoặc Đặt Phải!'
                : 'Tới lượt bạn — Chạm quân phát sáng để đánh!'}
            </div>
          )}

          <div className="flex items-center justify-center gap-1 sm:gap-2 overflow-x-auto max-w-full py-1 px-2">
            {phase === 'DEALING' ? (
              <div className="h-[74px] flex items-center text-xs text-slate-400">
                Đang nhận bài...
              </div>
            ) : (
              humanPlayer.hand.map((tile) => {
                const isPlayable = isHumanTurn && playableTileIds.has(tile.id);
                const isSelected = selectedTileId === tile.id || hintTileId === tile.id;
                return (
                  <DominoTile
                    key={tile.id}
                    a={tile.a}
                    b={tile.b}
                    size={isCompactHeight ? 'md' : 'lg'}
                    orientation="vertical"
                    playable={isPlayable}
                    selected={isSelected}
                    disabled={!isHumanTurn || !isPlayable}
                    onClick={() => handleHumanTileClick(tile)}
                  />
                );
              })
            )}
          </div>
        </div>

        {/* Bottom-Right: Compact Action Controls */}
        <div className="shrink-0 flex flex-col items-end gap-1.5">
          {/* Left / Right placement buttons when selected tile fits both ends */}
          {isHumanTurn && selectedTile && validSidesForSelected.length === 2 && (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => handlePlaceSelectedOnSide('left')}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs shadow-lg cursor-pointer whitespace-nowrap"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Đặt Trái
              </button>
              <button
                type="button"
                onClick={() => handlePlaceSelectedOnSide('right')}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs shadow-lg cursor-pointer whitespace-nowrap"
              >
                Đặt Phải
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          <div className="flex items-center gap-1.5">
            <span className="text-[10px] text-slate-400/45 font-medium select-none whitespace-nowrap">
              Trần Cường DEV
            </span>

            {/* Hint button */}
            <button
              type="button"
              disabled={!isHumanTurn || humanLegalMoves.length === 0}
              onClick={handleHumanHint}
              className="inline-flex items-center gap-1 px-2.5 py-2 rounded-lg bg-slate-900/90 border border-white/15 text-xs font-semibold text-amber-200 hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap"
              title="Gợi ý nước đi thông minh"
            >
              <Lightbulb className="w-3.5 h-3.5 text-amber-400" />
              <span className="hidden sm:inline">Gợi ý</span>
            </button>

            {/* Pass ("Bỏ Lượt") button */}
            <button
              type="button"
              disabled={!isHumanTurn || humanLegalMoves.length > 0}
              onClick={() => executePass(0)}
              className={`inline-flex items-center gap-1 px-3 py-2 rounded-lg text-xs font-bold transition-all whitespace-nowrap ${
                isHumanTurn && humanLegalMoves.length === 0
                  ? 'bg-rose-500 hover:bg-rose-400 text-white shadow-[0_0_18px_rgba(244,63,94,0.5)] cursor-pointer animate-pulse'
                  : 'bg-slate-900/80 border border-white/10 text-slate-400 opacity-45 cursor-not-allowed'
              }`}
              title="Bỏ lượt khi không có quân đánh"
            >
              <SkipForward className="w-3.5 h-3.5" />
              <span>Bỏ Lượt</span>
            </button>
          </div>
        </div>
      </footer>

      {/* Mobile Portrait Landscape Suggestion Overlay */}
      {isPortraitMobile && !dismissPortraitTip && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-6">
          <div className="max-w-xs w-full rounded-2xl bg-[#0e1420] border border-amber-400/35 p-5 text-center space-y-3 shadow-2xl">
            <div className="w-12 h-12 mx-auto rounded-xl bg-amber-500/20 flex items-center justify-center text-amber-300">
              <Smartphone className="w-6 h-6 rotate-90" />
            </div>
            <h3 className="font-display font-bold text-base text-white">
              Xoay ngang màn hình
            </h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              Bàn cờ Domino 4 góc được tối ưu cho màn hình ngang toàn khung trên điện thoại và máy tính bảng.
            </p>
            <button
              type="button"
              onClick={() => setDismissPortraitTip(true)}
              className="w-full py-2.5 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs cursor-pointer"
            >
              Vẫn tiếp tục chơi
            </button>
          </div>
        </div>
      )}

      {/* Round Summary Modal with Falling Dominoes */}
      {phase === 'ROUND_SUMMARY' && summary && (
        <SummaryModal
          summary={summary}
          onNewRound={() => startNewRound(players, roundNumber + 1)}
        />
      )}
    </div>
  );
}
