import React from 'react';
import {
  Anchor,
  FlaskConical,
  Landmark,
  Package,
  Radio,
  Ship,
  Wrench,
} from 'lucide-react';
import { useGameStore } from '../../store/gameStore';
import { GameState } from '../../types/game';

export const LeftSidebar: React.FC = () => {
  const activePanel = useGameStore((s) => s.activePanel);
  const setActivePanel = useGameStore((s) => s.setActivePanel);
  const playerFaction = useGameStore((s) => s.playerFaction);
  const fleets = useGameStore((s) => s.fleets);
  const bases = useGameStore((s) => s.bases);
  const selectedFleetId = useGameStore((s) => s.selectedFleetId);
  const selectFleet = useGameStore((s) => s.selectFleet);
  const openEmergencyCouncil = useGameStore((s) => s.openEmergencyCouncil);
  const telegrams = useGameStore((s) => s.telegrams);

  const playerFleets = Object.values(fleets).filter((f) => f.faction === playerFaction);
  const unreadCount = telegrams.filter((t) => !t.read).length;

  const navItems: Array<{
    id: GameState['activePanel'];
    label: string;
    icon: React.FC<{ className?: string }>;
    badge?: number;
  }> = [
    { id: 'FLEET', label: '艦隊司令', icon: Anchor },
    { id: 'SHIPYARD', label: '造艦船塢', icon: Wrench },
    { id: 'LOGISTICS', label: '軍需補給', icon: Package },
    { id: 'TECH', label: '科技研發', icon: FlaskConical },
    { id: 'INTEL', label: '電報情報', icon: Radio, badge: unreadCount },
  ];

  return (
    <aside className="z-20 flex w-56 shrink-0 flex-col border-r-2 border-[#8c6d3f] bg-[#102136]/95 text-[#f3e6c8] shadow-xl">
      {/* Command Navigation */}
      <div className="border-b border-[#c5a059]/30 p-2.5">
        <div className="mb-2 px-1 text-[10px] font-bold tracking-[0.2em] text-[#c5a059] uppercase">
          海軍軍令部
        </div>
        <div className="space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activePanel === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActivePanel(active ? 'NONE' : item.id)}
                className={`flex w-full items-center justify-between rounded px-3 py-2 text-xs font-semibold transition-colors ${
                  active
                    ? 'bg-[#c5a059] text-[#102136]'
                    : 'text-[#dce6f0] hover:bg-white/10'
                }`}
              >
                <span className="flex items-center gap-2">
                  <Icon className="h-4 w-4" />
                  {item.label}
                </span>
                {item.badge ? (
                  <span className="rounded-full bg-[#b82936] px-1.5 py-0.5 font-mono text-[10px] text-white">
                    {item.badge}
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>

        <button
          onClick={openEmergencyCouncil}
          className="brass-btn mt-2.5 flex w-full items-center justify-center gap-1.5 rounded py-2 text-xs"
        >
          <Landmark className="h-4 w-4" />
          {playerFaction === 'IJN'
            ? '召開大本營會議'
            : playerFaction === 'KMS'
            ? '召開最高統帥會議'
            : playerFaction === 'RN'
            ? '召開帝國國防會議'
            : '召開聯席會議'}
        </button>
      </div>

      {/* Quick Fleet Roster */}
      <div className="flex flex-1 flex-col overflow-hidden p-2.5">
        <div className="mb-2 flex items-center justify-between px-1">
          <span className="text-[10px] font-bold tracking-[0.18em] text-[#c5a059] uppercase">
            現役艦隊 ({playerFleets.length})
          </span>
        </div>
        <div className="flex-1 space-y-1.5 overflow-y-auto pr-1">
          {playerFleets.map((fl) => {
            const isSel = fl.id === selectedFleetId && activePanel === 'FLEET';
            const locName = fl.baseId
              ? bases[fl.baseId]?.name ?? '港內'
              : fl.targetBaseId
              ? `航向 ${bases[fl.targetBaseId]?.name ?? '海面'}`
              : fl.targetX != null && fl.targetY != null
              ? `航向公海 (${Math.round(fl.targetX)},${Math.round(fl.targetY)})`
              : fl.mission === 'PATROL'
              ? '公海哨戒中'
              : '公海';

            return (
              <button
                key={fl.id}
                onClick={() => selectFleet(fl.id)}
                className={`w-full rounded border px-2.5 py-2 text-left transition-all ${
                  isSel
                    ? 'border-[#f5d57a] bg-[#1e3c5e]'
                    : 'border-[#c5a059]/25 bg-[#0c1929]/80 hover:border-[#c5a059]/60'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 truncate text-xs font-bold text-[#f7ecd5]">
                    <Ship className="h-3.5 w-3.5 shrink-0 text-[#c5a059]" />
                    <span className="truncate">{fl.name}</span>
                  </span>
                  <span className="font-mono text-[10px] text-[#9eb5cc]">
                    {fl.shipIds.length}艦
                  </span>
                </div>
                <div className="mt-1 flex items-center justify-between text-[10px] text-[#a5bbd0]">
                  <span className="truncate">{locName}</span>
                  <span
                    className={`rounded px-1 font-mono ${
                      fl.mission === 'IDLE'
                        ? 'bg-white/10 text-[#b8c7d9]'
                        : fl.mission === 'SUPPLY'
                        ? 'bg-[#b58900]/40 text-[#ffe07d]'
                        : 'bg-[#b82936]/50 text-[#ffb3ba]'
                    }`}
                  >
                    {fl.mission === 'IDLE'
                      ? '待機'
                      : fl.mission === 'PATROL'
                      ? '哨戒'
                      : fl.mission === 'SUPPLY'
                      ? '運補'
                      : fl.mission === 'INVADE'
                      ? '登陸'
                      : fl.mission === 'BOMBARD'
                      ? '岸轟'
                      : '航行'}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </aside>
  );
};
