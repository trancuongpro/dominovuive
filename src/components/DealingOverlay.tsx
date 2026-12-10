import React, { useEffect, useState } from 'react';
import { DominoTile } from './DominoTile';
import { soundEngine } from '../utils/soundEngine';

interface DealingOverlayProps {
  onComplete: () => void;
  starterName: string;
}

// Seat flight offsets (approximate relative target vectors from center)
const SEAT_VECTORS: Array<{ x: number; y: number; rot: number }> = [
  { x: 0, y: 175, rot: 0 }, // 0: Bottom (Human)
  { x: -240, y: 0, rot: 90 }, // 1: Left (Bot 1)
  { x: 0, y: -165, rot: 180 }, // 2: Top (Bot 2)
  { x: 240, y: 0, rot: -90 }, // 3: Right (Bot 3)
];

export const DealingOverlay: React.FC<DealingOverlayProps> = ({ onComplete, starterName }) => {
  const [dealtCount, setDealtCount] = useState(0);
  const [activeFlight, setActiveFlight] = useState<{
    step: number;
    seatIdx: number;
    launched: boolean;
  } | null>(null);

  useEffect(() => {
    const TOTAL_TILES = 28;
    const STEP_MS = 195; // 28 * 195ms = 5460ms + 540ms settle = 6000ms (6s total)
    let cancelled = false;
    const timers: number[] = [];

    for (let i = 0; i < TOTAL_TILES; i++) {
      const t = window.setTimeout(() => {
        if (cancelled) return;
        const seatIdx = i % 4;
        setActiveFlight({ step: i, seatIdx, launched: false });
        soundEngine.playDealTick(i);

        const launchTimer = window.setTimeout(() => {
          if (!cancelled) {
            setActiveFlight({ step: i, seatIdx, launched: true });
            setDealtCount(i + 1);
          }
        }, 25);
        timers.push(launchTimer);
      }, i * STEP_MS);
      timers.push(t);
    }

    const doneTimer = window.setTimeout(() => {
      if (!cancelled) {
        onComplete();
      }
    }, 6000);
    timers.push(doneTimer);

    return () => {
      cancelled = true;
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, [onComplete]);

  const remainingInCenter = Math.max(0, 28 - dealtCount);
  const targetVec = activeFlight ? SEAT_VECTORS[activeFlight.seatIdx] : null;

  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center pointer-events-none">
      <div className="relative flex flex-col items-center justify-center">
        {/* Center Stack */}
        <div className="relative w-24 h-24 flex items-center justify-center">
          {remainingInCenter > 0 && (
            <>
              <div className="absolute translate-x-1 translate-y-1 opacity-55">
                <DominoTile faceDown size="sm" orientation="vertical" />
              </div>
              <div className="relative">
                <DominoTile faceDown size="sm" orientation="vertical" />
              </div>
            </>
          )}

          {/* Flying Tile */}
          {activeFlight && targetVec && (
            <div
              key={activeFlight.step}
              className="absolute transition-all duration-150 ease-out"
              style={{
                transform: activeFlight.launched
                  ? `translate3d(${targetVec.x}px, ${targetVec.y}px, 0) rotate(${targetVec.rot}deg) scale(0.75)`
                  : 'translate3d(0px, 0px, 0) rotate(0deg) scale(1)',
                opacity: activeFlight.launched ? 0.15 : 1,
              }}
            >
              <DominoTile faceDown size="sm" orientation="vertical" />
            </div>
          )}
        </div>

        {/* Clean status text (no pill) */}
        <div className="mt-4 px-4 py-1.5 rounded-xl bg-slate-950/80 border border-amber-500/25 backdrop-blur-md text-center shadow-lg">
          <div className="text-xs sm:text-sm font-semibold text-amber-200 font-display tracking-wide">
            Đang chia quân cờ ({dealtCount}/28)
          </div>
          {dealtCount >= 24 && (
            <div className="text-[11px] text-emerald-300 mt-0.5">
              {starterName} giữ quân 6:6 đi trước!
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
