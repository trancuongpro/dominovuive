import React from 'react';
import { Trophy, RotateCcw, AlertCircle, UserPlus } from 'lucide-react';
import { RoundSummaryData } from '../types/game';
import { AvatarPortrait } from './Avatars';
import { GoldIcon } from './GoldIcon';
import { DominoTile } from './DominoTile';
import { FallingDominoes } from './FallingDominoes';
import { soundEngine } from '../utils/soundEngine';

interface SummaryModalProps {
  summary: RoundSummaryData;
  onNewRound: () => void;
}

const RANK_LABELS: Record<1 | 2 | 3 | 4, { title: string; color: string }> = {
  1: { title: 'Hạng 1 · Nhất', color: 'text-amber-300' },
  2: { title: 'Hạng 2 · Nhì', color: 'text-emerald-300' },
  3: { title: 'Hạng 3 · Ba', color: 'text-slate-300' },
  4: { title: 'Hạng 4 · Chót', color: 'text-rose-400' },
};

export const SummaryModal: React.FC<SummaryModalProps> = ({ summary, onNewRound }) => {
  const winner = summary.standings[0];
  const trietPerson = summary.standings.find((s) => s.isTrietPerson);

  const subtitleText = (() => {
    if (summary.trietOutcome === 'SOLO_TRIET' && trietPerson) {
      return `Triệt quân thành công! ${trietPerson.name} thắng +30 vàng, 3 nhà kia mỗi nhà -10 vàng.`;
    }
    if (summary.trietOutcome === 'SECOND_TRIET' && trietPerson) {
      return `Triệt quân! ${winner.name} về Nhất (+10 vàng), ${trietPerson.name} về Nhì triệt quân (+10 vàng), 2 nhà thua -10 vàng.`;
    }
    if (summary.reason === 'EMPTY_HAND') {
      return `${winner.name} đã đánh hết bài và giành hạng Nhất!`;
    }
    return `Khóa bàn đếm nút — ${winner.name} ít nút nhất (${winner.remainingPips} nút) giành hạng Nhất!`;
  })();

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/75 backdrop-blur-sm">
      {/* Decorative Falling Dominoes Rain */}
      <FallingDominoes count={22} />

      <div className="relative z-50 w-full max-w-3xl max-h-[94dvh] overflow-y-auto casino-scroll rounded-2xl bg-[#0d131f] border border-amber-400/35 shadow-[0_24px_80px_rgba(0,0,0,0.85)] p-4 sm:p-6">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-white/10">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-400/40 flex items-center justify-center text-amber-300 shrink-0">
              <Trophy className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display font-extrabold text-lg sm:text-xl text-white">
                Tổng Kết Ván {summary.roundNumber}
              </h2>
              <p className="text-xs sm:text-sm text-slate-300">{subtitleText}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              soundEngine.playButtonClick();
              onNewRound();
            }}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 text-slate-950 font-display font-extrabold text-sm shadow-[0_6px_22px_rgba(245,158,11,0.4)] active:scale-95 transition-all cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="w-4 h-4" />
            Ván Mới
          </button>
        </div>

        {/* Notifications: Human 1000 Gold Refund & Bot Replacements */}
        {summary.notifications.length > 0 && (
          <div className="mt-3 space-y-2">
            {summary.notifications.map((note, idx) => {
              const isHumanRefund = note.includes('hoàn lại');
              return (
                <div
                  key={idx}
                  className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl border text-xs sm:text-sm font-medium ${
                    isHumanRefund
                      ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-200'
                      : 'bg-amber-500/15 border-amber-400/40 text-amber-200'
                  }`}
                >
                  {isHumanRefund ? (
                    <AlertCircle className="w-4 h-4 shrink-0 text-emerald-300" />
                  ) : (
                    <UserPlus className="w-4 h-4 shrink-0 text-amber-300" />
                  )}
                  <span>{note}</span>
                </div>
              );
            })}
          </div>
        )}

        {/* Standings Table */}
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-white/10 text-[11px] sm:text-xs text-slate-400">
                <th className="py-2 pr-3 font-medium">Thứ tự</th>
                <th className="py-2 pr-3 font-medium">Người chơi</th>
                <th className="py-2 pr-3 font-medium">Quân còn lại</th>
                <th className="py-2 pr-3 font-medium text-right">Thưởng / Phạt</th>
                <th className="py-2 font-medium text-right">Tổng vàng</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5 text-xs sm:text-sm">
              {summary.standings.map((row) => {
                const rankInfo = RANK_LABELS[row.rank];
                const isPositive = row.goldDelta > 0;
                return (
                  <tr
                    key={row.playerId}
                    className={row.isHuman ? 'bg-amber-500/5' : ''}
                  >
                    <td className={`py-2.5 pr-3 font-display font-bold whitespace-nowrap ${rankInfo.color}`}>
                      {rankInfo.title}
                    </td>

                    <td className="py-2.5 pr-3">
                      <div className="flex items-center gap-2 min-w-0">
                        <AvatarPortrait avatarId={row.avatarId} size={32} />
                        <div className="min-w-0">
                          <div className="font-semibold text-white truncate flex items-center gap-1.5">
                            <span>{row.name}</span>
                            {row.isHuman && (
                              <span className="text-[11px] text-emerald-300 font-normal">(Bạn)</span>
                            )}
                            {row.isTrietPerson && (
                              <span className="text-[11px] text-amber-300 font-medium">· Triệt quân</span>
                            )}
                          </div>
                          {row.wasReplaced && row.replacedWithName && (
                            <div className="text-[11px] text-amber-300">
                              Đã rời bàn → {row.replacedWithName} vào thay
                            </div>
                          )}
                          {row.wasRefunded && (
                            <div className="text-[11px] text-emerald-300">
                              Hoàn lại 1.000 vàng
                            </div>
                          )}
                        </div>
                      </div>
                    </td>

                    <td className="py-2.5 pr-3">
                      {row.remainingTiles.length === 0 ? (
                        <span className="text-emerald-300 font-semibold">Hết bài (0 nút)</span>
                      ) : (
                        <div className="flex flex-wrap items-center gap-1">
                          <span className="font-mono-num text-slate-300 mr-1 whitespace-nowrap">
                            {row.remainingPips} nút:
                          </span>
                          {row.remainingTiles.map((t) => (
                            <DominoTile
                              key={t.id}
                              a={t.a}
                              b={t.b}
                              size="xs"
                              orientation="vertical"
                              className="scale-[0.8]"
                            />
                          ))}
                        </div>
                      )}
                    </td>

                    <td
                      className={`py-2.5 pr-3 text-right font-mono-num font-bold whitespace-nowrap ${
                        isPositive ? 'text-emerald-400' : 'text-rose-400'
                      }`}
                    >
                      <span className="inline-flex items-center justify-end gap-1">
                        {isPositive ? `+${row.goldDelta}` : row.goldDelta}
                        <GoldIcon size={14} />
                      </span>
                    </td>

                    <td className="py-2.5 text-right font-mono-num font-bold text-amber-300 whitespace-nowrap">
                      <span className="inline-flex items-center justify-end gap-1">
                        {row.newGold.toLocaleString('vi-VN')}
                        <GoldIcon size={15} />
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
