import React, { useMemo } from 'react';
import { DominoTile } from './DominoTile';

interface FallingDominoesProps {
  count?: number;
}

export const FallingDominoes: React.FC<FallingDominoesProps> = ({ count = 20 }) => {
  const pieces = useMemo(() => {
    return Array.from({ length: count }, (_, i) => {
      const a = (i * 3) % 7;
      const b = (i * 5 + 2) % 7;
      const leftPct = ((i * 19 + 7) % 94) + 3;
      const delaySec = ((i * 0.43) % 3.6).toFixed(2);
      const durSec = (4.2 + ((i * 0.67) % 2.8)).toFixed(2);
      const startRot = ((i * 47) % 180) - 90;
      const endRot = startRot + (i % 2 === 0 ? 320 : -320);
      const driftX = ((i % 5) - 2) * 24;
      const faceDown = i % 3 === 0;
      return { id: i, a, b, leftPct, delaySec, durSec, startRot, endRot, driftX, faceDown };
    });
  }, [count]);

  return (
    <div className="fixed inset-0 pointer-events-none overflow-hidden z-40" aria-hidden="true">
      {pieces.map((p) => (
        <div
          key={p.id}
          className="absolute -top-24 animate-domino-rain"
          style={
            {
              left: `${p.leftPct}%`,
              animationDelay: `${p.delaySec}s`,
              '--fall-dur': `${p.durSec}s`,
              '--start-rot': `${p.startRot}deg`,
              '--end-rot': `${p.endRot}deg`,
              '--drift-x': `${p.driftX}px`,
            } as React.CSSProperties
          }
        >
          <DominoTile
            a={p.a}
            b={p.b}
            faceDown={p.faceDown}
            size="xs"
            orientation="vertical"
            className="opacity-75 shadow-xl"
          />
        </div>
      ))}
    </div>
  );
};
