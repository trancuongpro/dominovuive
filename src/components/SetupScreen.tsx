import React, { useMemo, useState } from 'react';
import { Volume2, VolumeX, Music, Shuffle, Play, Sparkles, Maximize2, Minimize2 } from 'lucide-react';
import { SUGGESTED_VIETNAMESE_NAMES } from '../data/namesAndQuips';
import { AVATAR_METADATA, AvatarPortrait } from './Avatars';
import { GoldIcon } from './GoldIcon';
import { DominoTile } from './DominoTile';
import { soundEngine } from '../utils/soundEngine';

interface SetupScreenProps {
  initialName: string;
  initialAvatarId: number;
  savedGold: number;
  soundEnabled: boolean;
  musicEnabled: boolean;
  isFullscreen: boolean;
  onToggleSound: () => void;
  onToggleMusic: () => void;
  onToggleFullscreen: () => void;
  onEnterGame: (name: string, avatarId: number) => void;
}

type AvatarFilter = 'Tất cả' | 'Nam' | 'Nữ' | 'Trẻ' | 'Trung niên' | 'Cao tuổi';

export const SetupScreen: React.FC<SetupScreenProps> = ({
  initialName,
  initialAvatarId,
  savedGold,
  soundEnabled,
  musicEnabled,
  isFullscreen,
  onToggleSound,
  onToggleMusic,
  onToggleFullscreen,
  onEnterGame,
}) => {
  const [name, setName] = useState(initialName);
  const [avatarId, setAvatarId] = useState(initialAvatarId);
  const [avatarFilter, setAvatarFilter] = useState<AvatarFilter>('Tất cả');

  const filteredAvatars = useMemo(() => {
    return AVATAR_METADATA.filter((meta) => {
      if (avatarFilter === 'Tất cả') return true;
      if (avatarFilter === 'Nam' || avatarFilter === 'Nữ') return meta.gender === avatarFilter;
      return meta.ageGroup === avatarFilter;
    });
  }, [avatarFilter]);

  const handleRandomName = () => {
    soundEngine.unlock();
    soundEngine.playButtonClick();
    const pool = SUGGESTED_VIETNAMESE_NAMES.filter((n) => n !== name.trim());
    const source = pool.length > 0 ? pool : SUGGESTED_VIETNAMESE_NAMES;
    const random = source[Math.floor(Math.random() * source.length)];
    setName(random);
  };

  const handleRandomAvatar = () => {
    soundEngine.unlock();
    soundEngine.playButtonClick();
    const pool = filteredAvatars.length > 0 ? filteredAvatars : AVATAR_METADATA;
    const picked = pool[Math.floor(Math.random() * pool.length)];
    setAvatarId(picked.id);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    soundEngine.unlock();
    soundEngine.playGoldClink();
    const trimmed = name.trim() || SUGGESTED_VIETNAMESE_NAMES[0];
    onEnterGame(trimmed, avatarId);
  };

  const selectedAvatarMeta = AVATAR_METADATA[((avatarId % 50) + 50) % 50];

  return (
    <div
      className="relative min-h-screen w-full overflow-y-auto bg-[#070a10] text-slate-100 flex flex-col justify-between"
      onPointerDown={() => soundEngine.unlock()}
    >
      {/* Subtle dual top-corner casino spotlight beams */}
      <div
        className="pointer-events-none fixed inset-0 overflow-hidden"
        aria-hidden="true"
      >
        <div
          className="absolute -top-32 -left-24 w-[520px] h-[520px] rounded-full opacity-25 blur-[110px]"
          style={{ background: 'radial-gradient(circle, rgba(16,185,129,0.55) 0%, transparent 70%)' }}
        />
        <div
          className="absolute -top-32 -right-24 w-[520px] h-[520px] rounded-full opacity-25 blur-[110px]"
          style={{ background: 'radial-gradient(circle, rgba(245,158,11,0.5) 0%, transparent 70%)' }}
        />
      </div>

      {/* Top Utility Bar */}
      <header className="relative z-10 w-full max-w-6xl mx-auto px-4 sm:px-6 pt-4 pb-2 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex items-center -space-x-2 shrink-0">
            <DominoTile a={6} b={6} size="xs" orientation="vertical" className="-rotate-6" />
            <DominoTile faceDown size="xs" orientation="vertical" className="rotate-6" />
          </div>
          <div className="min-w-0">
            <h1 className="font-display font-extrabold text-lg sm:text-2xl tracking-tight text-amber-100 truncate">
              Domino Vui Vẻ
            </h1>
            <p className="text-xs text-slate-400 truncate">
              Đấu Bot AI
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              soundEngine.unlock();
              soundEngine.playButtonClick();
              onToggleMusic();
            }}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
              musicEnabled && soundEnabled
                ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-200 hover:bg-emerald-500/25'
                : 'bg-slate-900/80 border-white/10 text-slate-400 hover:text-slate-200'
            }`}
            title="Bật/Tắt nhạc nền"
          >
            <Music className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{musicEnabled && soundEnabled ? 'Nhạc: Bật' : 'Nhạc: Tắt'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              soundEngine.unlock();
              onToggleSound();
            }}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
              soundEnabled
                ? 'bg-amber-500/15 border-amber-400/40 text-amber-200 hover:bg-amber-500/25'
                : 'bg-slate-900/80 border-white/10 text-slate-400 hover:text-slate-200'
            }`}
            title="Bật/Tắt toàn bộ âm thanh"
          >
            {soundEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
            <span className="hidden sm:inline">{soundEnabled ? 'Âm thanh: Bật' : 'Âm thanh: Tắt'}</span>
          </button>

          <button
            type="button"
            onClick={onToggleFullscreen}
            className="inline-flex items-center justify-center p-2 rounded-lg bg-slate-900/80 border border-white/10 text-slate-300 hover:text-white hover:border-white/25 transition-colors cursor-pointer"
            title={isFullscreen ? 'Thu nhỏ màn hình' : 'Phóng to toàn màn hình'}
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
        </div>
      </header>

      {/* Main Setup Content */}
      <main className="relative z-10 w-full max-w-6xl mx-auto px-4 sm:px-6 py-4 flex-1 flex items-center">
        <form
          onSubmit={handleSubmit}
          className="w-full grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch"
        >
          {/* Left Column: Player Identity & Random Name Button */}
          <section className="lg:col-span-5 rounded-2xl bg-[#0e1420]/90 border border-white/10 p-5 flex flex-col justify-between shadow-2xl">
            <div className="space-y-5">
              {/* Current Profile Preview */}
              <div className="flex items-center justify-between gap-3 pb-4 border-b border-white/10">
                <div className="flex items-center gap-3 min-w-0">
                  <AvatarPortrait
                    avatarId={avatarId}
                    size={58}
                    className="ring-2 ring-amber-400 shadow-[0_0_20px_rgba(245,158,11,0.3)]"
                  />
                  <div className="min-w-0">
                    <div className="text-xs text-slate-400">{selectedAvatarMeta.label}</div>
                    <div className="font-display font-bold text-lg text-white truncate">
                      {name.trim() || 'Chưa nhập tên'}
                    </div>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className="text-[11px] text-slate-400">Số dư vàng</div>
                  <div className="inline-flex items-center gap-1.5 text-amber-300 font-mono-num font-bold text-base">
                    <GoldIcon size={18} />
                    {savedGold.toLocaleString('vi-VN')}
                  </div>
                </div>
              </div>

              {/* Name Input + Inline Random Button */}
              <div>
                <label htmlFor="player-name-input" className="block text-xs font-semibold text-slate-300 mb-2">
                  Tên người chơi của bạn
                </label>
                <div className="flex items-center gap-2">
                  <input
                    id="player-name-input"
                    type="text"
                    maxLength={24}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Nhập tên của bạn..."
                    className="flex-1 min-w-0 px-3.5 py-2.5 rounded-xl bg-slate-950/80 border border-white/15 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400 transition-colors"
                  />
                  <button
                    type="button"
                    onClick={handleRandomName}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-amber-500/15 border border-amber-400/40 text-amber-200 hover:bg-amber-500/25 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
                    title="Tự động điền tên ngẫu nhiên phong cách Việt"
                  >
                    <Shuffle className="w-3.5 h-3.5" />
                    Tên ngẫu nhiên
                  </button>
                </div>
              </div>

              {/* Concise Rules Card */}
              <div className="rounded-xl bg-slate-950/60 border border-white/10 p-4 space-y-2 text-xs text-slate-300 leading-relaxed">
                <div className="font-display font-bold text-amber-200 text-sm">
                  Luật chơi Domino Vui Vẻ
                </div>
                <p>
                  Người giữ quân <span className="text-amber-300 font-semibold">6:6</span> luôn đánh trước ở giữa bàn, lần lượt theo chiều kim đồng hồ.
                </p>
                <p>
                  Về thường: Nhất <span className="text-emerald-300 font-semibold">+10</span> · Nhì <span className="text-emerald-300 font-semibold">+5</span> · Ba <span className="text-rose-300 font-semibold">-5</span> · Tư <span className="text-rose-300 font-semibold">-10</span> vàng.
                </p>
                <p>
                  Luật triệt quân: Người triệt về Nhất <span className="text-amber-300 font-semibold">+30</span> (3 nhà thua mỗi nhà <span className="text-rose-300 font-semibold">-10</span>). Nếu có người về Nhất và người về Nhì triệt quân thì Nhất &amp; Nhì mỗi người <span className="text-emerald-300 font-semibold">+10</span>, 2 nhà thua mỗi người <span className="text-rose-300 font-semibold">-10</span> vàng.
                </p>
              </div>
            </div>

            {/* Primary CTA */}
            <div className="mt-5 pt-4 border-t border-white/10">
              <button
                type="submit"
                className="w-full py-3.5 px-6 rounded-xl bg-gradient-to-r from-amber-500 via-amber-400 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 text-slate-950 font-display font-extrabold text-base tracking-wide shadow-[0_8px_28px_rgba(245,158,11,0.35)] hover:shadow-[0_10px_32px_rgba(245,158,11,0.5)] active:scale-[0.99] transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <Play className="w-5 h-5 fill-slate-950" />
                Vào Chơi
              </button>
            </div>
          </section>

          {/* Right Column: 50 Randomizable Diverse Avatars */}
          <section className="lg:col-span-7 rounded-2xl bg-[#0e1420]/90 border border-white/10 p-5 flex flex-col shadow-2xl">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div>
                <h2 className="font-display font-bold text-base text-white flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-amber-400" />
                  Chọn Ảnh Đại Diện (50 nhân vật)
                </h2>
                <p className="text-xs text-slate-400">
                  Đầy đủ nam nữ mọi lứa tuổi: trẻ, trung niên và cao tuổi
                </p>
              </div>

              <button
                type="button"
                onClick={handleRandomAvatar}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-500/15 border border-emerald-400/40 text-emerald-200 hover:bg-emerald-500/25 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
              >
                <Shuffle className="w-3.5 h-3.5" />
                Chọn ngẫu nhiên
              </button>
            </div>

            {/* Category Filters */}
            <div className="flex flex-wrap items-center gap-1.5 mb-3">
              {(['Tất cả', 'Nam', 'Nữ', 'Trẻ', 'Trung niên', 'Cao tuổi'] as AvatarFilter[]).map(
                (tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => {
                      soundEngine.unlock();
                      soundEngine.playButtonClick();
                      setAvatarFilter(tab);
                    }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                      avatarFilter === tab
                        ? 'bg-amber-500 text-slate-950 font-semibold'
                        : 'bg-slate-900/80 text-slate-300 hover:text-white border border-white/10'
                    }`}
                  >
                    {tab}
                  </button>
                )
              )}
            </div>

            {/* 50 Avatars Grid */}
            <div className="grid grid-cols-5 sm:grid-cols-7 md:grid-cols-8 lg:grid-cols-7 xl:grid-cols-8 gap-2.5 max-h-[340px] sm:max-h-[370px] overflow-y-auto pr-1 casino-scroll">
              {filteredAvatars.map((meta) => {
                const isSelected = meta.id === avatarId;
                return (
                  <button
                    key={meta.id}
                    type="button"
                    onClick={() => {
                      soundEngine.unlock();
                      soundEngine.playButtonClick();
                      setAvatarId(meta.id);
                    }}
                    title={meta.label}
                    className={`group flex flex-col items-center p-1.5 rounded-xl border transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-amber-500/20 border-amber-400 shadow-[0_0_16px_rgba(245,158,11,0.35)] scale-[1.03]'
                        : 'bg-slate-900/60 border-white/5 hover:border-white/25 hover:bg-slate-800/70'
                    }`}
                  >
                    <AvatarPortrait avatarId={meta.id} size={46} />
                    <span className="mt-1 text-[10px] text-slate-400 group-hover:text-slate-200 truncate w-full text-center">
                      {meta.ageGroup === 'Cao tuổi' ? 'Lớn' : meta.ageGroup} · {meta.gender}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        </form>
      </main>
    </div>
  );
};
