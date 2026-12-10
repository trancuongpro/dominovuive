import React, { useEffect, useMemo, useRef, useState } from 'react';
import { PlayedDomino, PlaySide } from '../types/game';
import { DominoTile } from './DominoTile';

interface DominoBoardChainProps {
  chain: PlayedDomino[];
  validSidesForSelected: PlaySide[];
  isHumanTurn: boolean;
  selectedTileId: string | null;
  zoomMultiplier: number;
  onPlaceOnSide: (side: PlaySide) => void;
}

type TravelDir = 'R' | 'D' | 'L' | 'U';

interface TileBox {
  left: number;
  right: number;
  top: number;
  bottom: number;
  cx: number;
  cy: number;
}

interface PositionedTile {
  item: PlayedDomino;
  x: number;
  y: number;
  orientation: 'horizontal' | 'vertical';
  displayA: number;
  displayB: number;
}

// Virtual dimensions matching 'md' DominoTile (38 x 74) for clear visibility on Android, iOS, and PC
const TILE_SHORT = 38;
const TILE_LONG = 74;
const GAP = 4;
const VIRTUAL_HEIGHT = 330;

function getOrientationForMove(dir: TravelDir, isDouble: boolean): 'horizontal' | 'vertical' {
  // All double tiles (6:6, 5:5, 4:4, ...) stand upright vertically ("thẳng dọc")
  if (isDouble) return 'vertical';
  // Non-double tiles lie horizontally ("nằm ngang") along horizontal sides, and turn vertically along vertical sides
  return dir === 'L' || dir === 'R' ? 'horizontal' : 'vertical';
}

function getFootprint(orientation: 'horizontal' | 'vertical'): { w: number; h: number } {
  return orientation === 'horizontal'
    ? { w: TILE_LONG, h: TILE_SHORT }
    : { w: TILE_SHORT, h: TILE_LONG };
}

function getDisplayVals(
  item: PlayedDomino,
  branch: 'left' | 'right',
  dir: TravelDir
): { displayA: number; displayB: number } {
  if (branch === 'right') {
    if (dir === 'R' || dir === 'D') {
      return { displayA: item.leftVal, displayB: item.rightVal };
    }
    return { displayA: item.rightVal, displayB: item.leftVal };
  } else {
    if (dir === 'L' || dir === 'U') {
      return { displayA: item.leftVal, displayB: item.rightVal };
    }
    return { displayA: item.rightVal, displayB: item.leftVal };
  }
}

interface RectLimits {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
}

function placeNextTile(
  prev: TileBox,
  dir: TravelDir,
  w: number,
  h: number,
  limits: RectLimits,
  branch: 'left' | 'right'
): { box: TileBox; nextDir: TravelDir } {
  let activeDir = dir;

  // Bend 90 degrees clockwise/counter-clockwise along the rectangular frame when approaching player UI boundaries
  if (activeDir === 'R') {
    if (prev.right + GAP + w > limits.maxX) {
      activeDir = 'D';
    }
  } else if (activeDir === 'D') {
    // Left branch descending on the right edge stops above center row (y = -48) and turns inward Left
    const downLimit = branch === 'left' ? -46 : limits.maxY;
    if (prev.bottom + GAP + h > downLimit) {
      activeDir = 'L';
    }
  } else if (activeDir === 'L') {
    if (prev.left - GAP - w < limits.minX) {
      activeDir = 'U';
    }
  } else if (activeDir === 'U') {
    // Right branch ascending on the left edge stops below center row (y = +48) and turns inward Right
    const upLimit = branch === 'right' ? 46 : limits.minY;
    if (prev.top - GAP - h < upLimit) {
      activeDir = 'R';
    }
  }

  let left = 0;
  let right = 0;
  let top = 0;
  let bottom = 0;

  if (activeDir === dir) {
    if (activeDir === 'R') {
      left = prev.right + GAP;
      right = left + w;
      top = prev.cy - h / 2;
      bottom = prev.cy + h / 2;
    } else if (activeDir === 'L') {
      right = prev.left - GAP;
      left = right - w;
      top = prev.cy - h / 2;
      bottom = prev.cy + h / 2;
    } else if (activeDir === 'D') {
      top = prev.bottom + GAP;
      bottom = top + h;
      left = prev.cx - w / 2;
      right = prev.cx + w / 2;
    } else {
      bottom = prev.top - GAP;
      top = bottom - h;
      left = prev.cx - w / 2;
      right = prev.cx + w / 2;
    }
  } else {
    // Clean 90-degree rectangular corner bend with zero overlap
    if (dir === 'R' && activeDir === 'D') {
      right = prev.right;
      left = right - w;
      top = prev.bottom + GAP;
      bottom = top + h;
    } else if (dir === 'D' && activeDir === 'L') {
      bottom = prev.bottom;
      top = bottom - h;
      right = prev.left - GAP;
      left = right - w;
    } else if (dir === 'L' && activeDir === 'U') {
      left = prev.left;
      right = left + w;
      bottom = prev.top - GAP;
      top = bottom - h;
    } else if (dir === 'U' && activeDir === 'R') {
      top = prev.top;
      bottom = top + h;
      left = prev.right + GAP;
      right = left + w;
    }
  }

  return {
    box: {
      left,
      right,
      top,
      bottom,
      cx: (left + right) / 2,
      cy: (top + bottom) / 2,
    },
    nextDir: activeDir,
  };
}

function getSlotCoord(tip: TileBox, dir: TravelDir): { x: number; y: number } {
  if (dir === 'R') return { x: tip.right + 32, y: tip.cy };
  if (dir === 'L') return { x: tip.left - 32, y: tip.cy };
  if (dir === 'D') return { x: tip.cx, y: tip.bottom + 28 };
  return { x: tip.cx, y: tip.top - 28 };
}

export const DominoBoardChain: React.FC<DominoBoardChainProps> = ({
  chain,
  validSidesForSelected,
  isHumanTurn,
  selectedTileId,
  zoomMultiplier,
  onPlaceOnSide,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [boxSize, setBoxSize] = useState({ width: 760, height: 360 });

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const update = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setBoxSize({ width: rect.width, height: rect.height });
      }
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Compute rectangular table bounds dynamically from the actual arena aspect ratio between the 4 seats
  const rectArena = useMemo(() => {
    const aspect = boxSize.width / Math.max(180, boxSize.height);
    const virtualW = Math.max(540, Math.round(VIRTUAL_HEIGHT * aspect));
    const virtualH = VIRTUAL_HEIGHT;
    return {
      virtualW,
      virtualH,
      limits: {
        minX: -(virtualW / 2 - 34),
        maxX: virtualW / 2 - 34,
        minY: -(virtualH / 2 - 22),
        maxY: virtualH / 2 - 22,
      } as RectLimits,
    };
  }, [boxSize.width, boxSize.height]);

  // Anchor [6|6] stays FIXED upright at (0, 0); branches travel along the rectangular perimeter & bend at edges
  const layout = useMemo(() => {
    if (chain.length === 0) {
      return {
        tiles: [] as PositionedTile[],
        halfSpanX: rectArena.virtualW / 2,
        halfSpanY: rectArena.virtualH / 2,
        leftSlot: null as { x: number; y: number } | null,
        rightSlot: null as { x: number; y: number } | null,
      };
    }

    const anchorIdx = chain.findIndex((c) => c.isAnchor || c.tile.id === '6-6');
    const resolvedAnchorIdx = anchorIdx !== -1 ? anchorIdx : 0;
    const anchorItem = chain[resolvedAnchorIdx];

    const anchorBox: TileBox = {
      left: -TILE_SHORT / 2,
      right: TILE_SHORT / 2,
      top: -TILE_LONG / 2,
      bottom: TILE_LONG / 2,
      cx: 0,
      cy: 0,
    };

    const placed: PositionedTile[] = [
      {
        item: anchorItem,
        x: 0,
        y: 0,
        orientation: 'vertical',
        displayA: anchorItem.leftVal,
        displayB: anchorItem.rightVal,
      },
    ];

    // Left branch: goes Left -> bends Up near Left seat -> bends Right along Top edge -> bends Down if needed
    const leftBranch = chain.slice(0, resolvedAnchorIdx).reverse();
    let leftTipBox: TileBox = anchorBox;
    let leftDir: TravelDir = 'L';

    for (let i = 0; i < leftBranch.length; i++) {
      const item = leftBranch[i];
      let orient = getOrientationForMove(leftDir, item.isDouble);
      let fp = getFootprint(orient);
      const attempt = placeNextTile(leftTipBox, leftDir, fp.w, fp.h, rectArena.limits, 'left');

      if (attempt.nextDir !== leftDir) {
        leftDir = attempt.nextDir;
        orient = getOrientationForMove(leftDir, item.isDouble);
        fp = getFootprint(orient);
        const aligned = placeNextTile(leftTipBox, leftDir, fp.w, fp.h, rectArena.limits, 'left');
        leftTipBox = aligned.box;
      } else {
        leftTipBox = attempt.box;
      }

      const { displayA, displayB } = getDisplayVals(item, 'left', leftDir);
      placed.push({
        item,
        x: leftTipBox.cx,
        y: leftTipBox.cy,
        orientation: orient,
        displayA,
        displayB,
      });
    }

    // Right branch: goes Right -> bends Down near Right seat -> bends Left along Bottom edge -> bends Up if needed
    const rightBranch = chain.slice(resolvedAnchorIdx + 1);
    let rightTipBox: TileBox = anchorBox;
    let rightDir: TravelDir = 'R';

    for (let i = 0; i < rightBranch.length; i++) {
      const item = rightBranch[i];
      let orient = getOrientationForMove(rightDir, item.isDouble);
      let fp = getFootprint(orient);
      const attempt = placeNextTile(rightTipBox, rightDir, fp.w, fp.h, rectArena.limits, 'right');

      if (attempt.nextDir !== rightDir) {
        rightDir = attempt.nextDir;
        orient = getOrientationForMove(rightDir, item.isDouble);
        fp = getFootprint(orient);
        const aligned = placeNextTile(rightTipBox, rightDir, fp.w, fp.h, rectArena.limits, 'right');
        rightTipBox = aligned.box;
      } else {
        rightTipBox = attempt.box;
      }

      const { displayA, displayB } = getDisplayVals(item, 'right', rightDir);
      placed.push({
        item,
        x: rightTipBox.cx,
        y: rightTipBox.cy,
        orientation: orient,
        displayA,
        displayB,
      });
    }

    const leftSlot = getSlotCoord(leftTipBox, leftDir);
    const rightSlot = getSlotCoord(rightTipBox, rightDir);

    let maxAbsX = rectArena.virtualW / 2;
    let maxAbsY = rectArena.virtualH / 2;

    for (const p of placed) {
      const fp = getFootprint(p.orientation);
      maxAbsX = Math.max(maxAbsX, Math.abs(p.x) + fp.w / 2 + 12);
      maxAbsY = Math.max(maxAbsY, Math.abs(p.y) + fp.h / 2 + 12);
    }

    maxAbsX = Math.max(maxAbsX, Math.abs(leftSlot.x) + 34, Math.abs(rightSlot.x) + 34);
    maxAbsY = Math.max(maxAbsY, Math.abs(leftSlot.y) + 28, Math.abs(rightSlot.y) + 28);

    return {
      tiles: placed,
      halfSpanX: maxAbsX,
      halfSpanY: maxAbsY,
      leftSlot,
      rightSlot,
    };
  }, [chain, rectArena]);

  const contentW = layout.halfSpanX * 2;
  const contentH = layout.halfSpanY * 2;

  const fitScale = Math.min(
    (boxSize.width * 0.96) / contentW,
    (boxSize.height * 0.94) / contentH,
    1.12
  );
  const finalScale = Math.max(0.42, fitScale * zoomMultiplier);

  const showLeftSlot = isHumanTurn && selectedTileId && validSidesForSelected.includes('left');
  const showRightSlot = isHumanTurn && selectedTileId && validSidesForSelected.includes('right');

  return (
    <div
      ref={containerRef}
      className="relative w-full h-full flex items-center justify-center overflow-hidden"
    >
      {chain.length === 0 ? (
        <div className="flex flex-col items-center justify-center text-center px-4">
          <div className="w-14 h-24 rounded-xl border-2 border-dashed border-amber-400/35 bg-amber-500/5 flex items-center justify-center mb-2">
            <span className="text-xs font-mono-num font-bold text-amber-300/80">6 : 6</span>
          </div>
          <p className="text-xs sm:text-sm text-slate-300/80 font-medium">
            {isHumanTurn
              ? 'Bạn giữ quân 6:6 — Hãy chọn quân 6:6 để mở màn giữa bàn!'
              : 'Đang chờ người giữ quân 6:6 ra quân đầu tiên...'}
          </p>
        </div>
      ) : (
        <div
          className="relative transition-transform duration-200 ease-out"
          style={{
            width: `${contentW}px`,
            height: `${contentH}px`,
            transform: `scale(${finalScale})`,
            transformOrigin: 'center center',
          }}
        >
          {layout.tiles.map((pt) => {
            const fp = getFootprint(pt.orientation);
            const posLeft = pt.x + layout.halfSpanX - fp.w / 2;
            const posTop = pt.y + layout.halfSpanY - fp.h / 2;

            return (
              <div
                key={pt.item.tile.id}
                className="absolute transition-all duration-200"
                style={{ left: `${posLeft}px`, top: `${posTop}px` }}
              >
                <DominoTile
                  a={pt.displayA}
                  b={pt.displayB}
                  orientation={pt.orientation}
                  size="md"
                  isAnchor={pt.item.isAnchor}
                />
              </div>
            );
          })}

          {/* Left Placement Target */}
          {showLeftSlot && layout.leftSlot && (
            <button
              type="button"
              onClick={() => onPlaceOnSide('left')}
              style={{
                left: `${layout.leftSlot.x + layout.halfSpanX - 28}px`,
                top: `${layout.leftSlot.y + layout.halfSpanY - 22}px`,
              }}
              className="absolute w-[56px] h-[44px] rounded-lg border-2 border-dashed border-emerald-400 bg-emerald-500/25 hover:bg-emerald-500/40 text-emerald-100 text-[11px] font-bold flex flex-col items-center justify-center shadow-[0_0_20px_rgba(16,185,129,0.55)] cursor-pointer animate-slot-breathe z-20"
              title="Đặt vào bên trái"
            >
              <span>Trái</span>
              <span className="text-[10px] font-mono-num">({chain[0].leftVal})</span>
            </button>
          )}

          {/* Right Placement Target */}
          {showRightSlot && layout.rightSlot && (
            <button
              type="button"
              onClick={() => onPlaceOnSide('right')}
              style={{
                left: `${layout.rightSlot.x + layout.halfSpanX - 28}px`,
                top: `${layout.rightSlot.y + layout.halfSpanY - 22}px`,
              }}
              className="absolute w-[56px] h-[44px] rounded-lg border-2 border-dashed border-amber-400 bg-amber-500/25 hover:bg-amber-500/40 text-amber-100 text-[11px] font-bold flex flex-col items-center justify-center shadow-[0_0_20px_rgba(245,158,11,0.55)] cursor-pointer animate-slot-breathe z-20"
              title="Đặt vào bên phải"
            >
              <span>Phải</span>
              <span className="text-[10px] font-mono-num">({chain[chain.length - 1].rightVal})</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
};
