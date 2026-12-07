import React, { useState } from 'react';
import { Anchor, Compass, Flame, Play, RotateCcw, Shield } from 'lucide-react';
import { SCENARIOS } from '../../data/scenarios';
import { useGameStore } from '../../store/gameStore';
import { Faction } from '../../types/game';

export const TitleScreen: React.FC = () => {
  const [selectedScenario, setSelectedScenario] = useState(SCENARIOS[0].id);
  const [selectedFaction, setSelectedFaction] = useState<Faction>('IJN');
  const startScenario = useGameStore((s) => s.startScenario);
  const loadGame = useGameStore((s) => s.loadGame);
  const hasSavedGame = useGameStore((s) => s.hasSavedGame);

  const canContinue = hasSavedGame();

  return (
    <div className="relative h-full w-full overflow-y-auto bg-[#0b1929] text-[#f3e6c8]">
      {/* Vintage Nautical Grid Background */}
      <div
        className="pointer-events-none fixed inset-0 opacity-20"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(197,160,89,0.28) 1px, transparent 1px), linear-gradient(to bottom, rgba(197,160,89,0.28) 1px, transparent 1px)',
          backgroundSize: '64px 64px',
        }}
      />
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(circle_at_50%_20%,rgba(41,92,140,0.35),rgba(7,15,25,0.92))]" />

      <div className="relative z-10 mx-auto flex min-h-full max-w-6xl flex-col justify-center px-6 py-10">
        {/* Header Crest */}
        <div className="mb-8 text-center">
          <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-[#c5a059]/60 bg-[#102136]/80 px-4 py-1 text-xs tracking-[0.25em] text-[#d9bc7a] uppercase">
            <Compass className="h-4 w-4" />
            PACIFIC THEATER NAVAL GRAND STRATEGY
          </div>
          <h1
            className="text-5xl font-black tracking-[0.12em] text-[#f6ebd4] drop-shadow-[0_4px_12px_rgba(0,0,0,0.8)] md:text-6xl"
            style={{ fontFamily: 'var(--font-serif)' }}
          >
            鐵海決斷 <span className="text-[#c5a059]">IRON OCEAN</span>
          </h1>
          <p className="mt-3 text-sm tracking-widest text-[#b8c7d9] md:text-base">
            太平洋海空制權・基地後勤補給・大本營軍政角力・架空超兵器戰役
          </p>
        </div>

        {/* Main Selection Dossier */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Scenario Selection */}
          <div className="dossier-panel rounded-lg p-5 lg:col-span-7">
            <div className="mb-4 flex items-center justify-between border-b-2 border-[#8c6d3f]/40 pb-2">
              <h2
                className="flex items-center gap-2 text-lg font-bold text-[#102136]"
                style={{ fontFamily: 'var(--font-serif)' }}
              >
                <Anchor className="h-5 w-5 text-[#8c6d3f]" />
                選擇作戰劇本
              </h2>
              <span className="font-mono text-xs font-semibold text-[#6b532e]">
                3 SCENARIOS
              </span>
            </div>

            <div className="space-y-3">
              {SCENARIOS.map((sc) => {
                const active = selectedScenario === sc.id;
                return (
                  <button
                    key={sc.id}
                    onClick={() => setSelectedScenario(sc.id)}
                    className={`w-full rounded border-2 p-4 text-left transition-all ${
                      active
                        ? 'border-[#102136] bg-[#fffaf0] shadow-md'
                        : 'border-[#8c6d3f]/40 bg-[#f2e8d2]/70 hover:border-[#8c6d3f]'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span
                          className="text-base font-bold text-[#102136]"
                          style={{ fontFamily: 'var(--font-serif)' }}
                        >
                          {sc.title}
                        </span>
                        <span className="text-xs font-medium text-[#5a4a35]">
                          — {sc.subtitle}
                        </span>
                      </div>
                      <span
                        className={`rounded px-2 py-0.5 text-xs font-bold ${
                          sc.isAltHistory
                            ? 'bg-[#7f1c29] text-[#fdf5e6]'
                            : 'bg-[#102136] text-[#e6cf9b]'
                        }`}
                      >
                        {sc.difficultyLabel}
                      </span>
                    </div>
                    <p className="mt-2 text-xs leading-relaxed text-[#3d3428]">
                      {sc.description}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Faction Selection & Launch */}
          <div className="dossier-panel flex flex-col justify-between rounded-lg p-5 lg:col-span-5">
            <div>
              <div className="mb-4 flex items-center justify-between border-b-2 border-[#8c6d3f]/40 pb-2">
                <h2
                  className="flex items-center gap-2 text-lg font-bold text-[#102136]"
                  style={{ fontFamily: 'var(--font-serif)' }}
                >
                  <Shield className="h-5 w-5 text-[#8c6d3f]" />
                  選擇指揮陣營
                </h2>
              </div>

              <div className="space-y-3">
                <button
                  onClick={() => setSelectedFaction('IJN')}
                  className={`w-full rounded border-2 p-4 text-left transition-all ${
                    selectedFaction === 'IJN'
                      ? 'border-[#9e1f2d] bg-[#fff6f4] shadow-md'
                      : 'border-[#8c6d3f]/40 bg-[#f2e8d2]/70 hover:border-[#9e1f2d]/60'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span
                      className="text-base font-bold text-[#8c1925]"
                      style={{ fontFamily: 'var(--font-serif)' }}
                    >
                      日本帝國聯合艦隊 (IJN)
                    </span>
                    <span className="rounded bg-[#9e1f2d] px-2 py-0.5 font-mono text-xs font-bold text-white">
                      旭日旗
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#42352c]">
                    擁有精銳初期航母機動部隊、大和型巨砲與酸素魚雷夜戰優勢；須迅速確保東南亞石油命脈並在大本營與陸軍爭奪預算。
                  </p>
                </button>

                <button
                  onClick={() => setSelectedFaction('USN')}
                  className={`w-full rounded border-2 p-4 text-left transition-all ${
                    selectedFaction === 'USN'
                      ? 'border-[#184e77] bg-[#f2f8fc] shadow-md'
                      : 'border-[#8c6d3f]/40 bg-[#f2e8d2]/70 hover:border-[#184e77]/60'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span
                      className="text-base font-bold text-[#123d60]"
                      style={{ fontFamily: 'var(--font-serif)' }}
                    >
                      美國太平洋艦隊 (USN)
                    </span>
                    <span className="rounded bg-[#184e77] px-2 py-0.5 font-mono text-xs font-bold text-white">
                      星條旗
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#42352c]">
                    背靠無與倫比的美國本土鋼鐵石油產能、領先雷達火控與強大防空火力；穩住珍珠港與中途島後展開跳島大反攻。
                  </p>
                </button>
              </div>
            </div>

            <div className="mt-6 space-y-2.5 border-t border-[#8c6d3f]/40 pt-4">
              <button
                onClick={() => startScenario(selectedScenario, selectedFaction)}
                className="brass-btn flex w-full items-center justify-center gap-2 rounded py-3 text-base shadow-md"
              >
                <Play className="h-5 w-5 fill-current" />
                出擊 — 開始太平洋戰役
              </button>

              {canContinue && (
                <button
                  onClick={() => loadGame()}
                  className="navy-btn flex w-full items-center justify-center gap-2 rounded py-2.5 text-sm"
                >
                  <RotateCcw className="h-4 w-4" />
                  讀取上次戰局存檔
                </button>
              )}

              <div className="flex items-center justify-center gap-1.5 pt-1 text-[11px] text-[#5e4d36]">
                <Flame className="h-3.5 w-3.5 text-[#9e1f2d]" />
                <span>支援按日推進、補給船團、大本營會議、架空超兵器與階段海戰</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
