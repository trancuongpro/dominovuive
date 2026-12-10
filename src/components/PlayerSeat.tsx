import React from 'react';
import { Player } from '../types/game';
import { AvatarPortrait } from './Avatars';
import { GoldIcon } from './GoldIcon';
import { DominoTile } from './DominoTile';

interface PlayerSeatProps {
  player: Player;
  isCurrentTurn: boolean;
  isStarter?: boolean;
  dealtTileVisualCount?: number;
}

const LaughBadge: React.FC = () => (
  <span
    className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-emerald-500/20 border border-emerald-400/50 text-base shadow-md animate-quip-pop"
    title="Đánh được quân!"
    aria-label="Cười vui"
  >
    😄
  </span>
);

const CryBadge: React.FC = () => (
  <span
    className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-rose-500/20 border border-rose-400/50 text-base shadow-md animate-quip-pop"
    title="Bỏ lượt - Không đánh được"
    aria-label="Khóc mếu"
  >
    😭
  </span>
);

export const PlayerSeat: React.FC<PlayerSeatProps> = ({
  player,
  isCurrentTurn,
  dealtTileVisualCount,
}) => {
  const tileCount = dealtTileVisualCount !== undefined ? dealtTileVisualCount : player.hand.length;

  const bubblePlacement =
    player.seat === 'top'
      ? 'top-full mt-2 left-1/2 -translate-x-1/2'
      : player.seat === 'bottom'
      ? 'bottom-full mb-2 left-1/2 -translate-x-1/2'
      : player.seat === 'left'
      ? 'left-full ml-2 top-1/2 -translate-y-1/2'
      : 'right-full mr-2 top-1/2 -translate-y-1/2';

  const isSideSeat = player.seat === 'left' || player.seat === 'right';

  const isPassingSad = player.lastReaction === 'cry';

  const cardInner = (
    <div
      className={`relative flex items-center gap-2 sm:gap-2.5 px-2.5 py-1.5 sm:px-3 sm:py-2 rounded-[12px] backdrop-blur-md transition-colors ${
        isPassingSad
          ? 'bg-[#1a1019]/95 border border-rose-400/45 shadow-[0_0_20px_rgba(244,63,94,0.28)] animate-sad-wobble'
          : isCurrentTurn
          ? 'bg-[#0e1420]/95 shadow-[0_0_24px_rgba(245,158,11,0.28)]'
          : 'bg-[#0e1420]/95 border border-white/10 shadow-lg'
      } ${isSideSeat ? 'max-w-[168px] sm:max-w-[192px]' : 'max-w-[230px] sm:max-w-[260px]'}`}
    >
      {/* Avatar */}
      <div className="relative shrink-0">
        <AvatarPortrait
          avatarId={player.avatarId}
          size={isSideSeat ? 36 : 40}
          className={isCurrentTurn ? 'ring-2 ring-amber-400' : 'ring-1 ring-white/20'}
        />
        {player.lastReaction === 'laugh' && (
          <div className="absolute -top-1.5 -right-1.5 z-10">
            <LaughBadge />
          </div>
        )}
        {player.lastReaction === 'cry' && (
          <div className="absolute -top-1.5 -right-1.5 z-10">
            <CryBadge />
          </div>
        )}
      </div>

      {/* Name & Gold & Tile Count */}
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5">
          <span
            className={`text-xs sm:text-sm font-semibold truncate font-display ${
              isCurrentTurn ? 'text-amber-300' : 'text-slate-100'
            }`}
          >
            {player.name}
          </span>
          {player.isHuman && (
            <span className="text-[10px] font-medium text-emerald-300/90 shrink-0">(Bạn)</span>
          )}
        </div>

        <div className="flex items-center gap-2 mt-0.5 text-[11px] sm:text-xs">
          <span className="inline-flex items-center gap-1 text-amber-300 font-mono-num font-semibold">
            <GoldIcon size={14} />
            {player.gold.toLocaleString('vi-VN')}
          </span>
          <span className="text-slate-500" aria-hidden="true">
            ·
          </span>
          <span className="text-slate-300 font-mono-num whitespace-nowrap">
            {tileCount} quân
          </span>
        </div>
      </div>
    </div>
  );

  return (
    <div className="relative flex flex-col items-center gap-1.5 z-20">
      {/* Speech Bubble (3 seconds) */}
      {player.quip && (
        <div
          key={player.quipTimestamp}
          className={`absolute ${bubblePlacement} z-30 pointer-events-none animate-quip-pop`}
        >
          <div className="relative px-3 py-1.5 rounded-xl bg-amber-50 text-slate-900 text-xs sm:text-[13px] font-semibold shadow-[0_10px_25px_rgba(0,0,0,0.55)] border border-amber-300 whitespace-nowrap max-w-[230px] truncate">
            {player.lastReaction === 'cry' ? '😢 ' : '😄 '}
            {player.quip}
          </div>
        </div>
      )}

      {/* Racing Light Border when Active Turn */}
      {isCurrentTurn ? (
        <div className="turn-border-runner">{cardInner}</div>
      ) : (
        cardInner
      )}

      {/* Bot's Hidden Hand Miniature Tiles */}
      {!player.isHuman && tileCount > 0 && (
        <div
          className={`flex items-center justify-center ${
            player.seat === 'left' || player.seat === 'right'
              ? 'flex-row flex-wrap max-w-[130px] gap-0.5'
              : 'flex-row gap-1'
          }`}
          aria-hidden="true"
        >
          {Array.from({ length: tileCount }).map((_, idx) => (
            <DominoTile
              key={idx}
              faceDown
              size="xs"
              orientation="vertical"
              className="scale-[0.72] sm:scale-[0.82] -mx-1"
            />
          ))}
        </div>
      )}
    </div>
  );
};
