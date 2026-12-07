import React, { useMemo, useState } from 'react';
import {
  Anchor,
  CheckCircle2,
  Compass,
  Droplets,
  FlaskConical,
  Navigation,
  Package,
  Plane,
  Plus,
  Radio,
  Shield,
  Sparkles,
  Wrench,
  X,
} from 'lucide-react';
import { SHIP_BLUEPRINTS, SHIP_CLASS_LABEL } from '../../data/ships';
import { TECH_TREE } from '../../data/tech';
import { estimateRouteDays, findSeaRoute } from '../../engine/pathfinding';
import { getFleetSpeed } from '../../engine/simulation';
import { useGameStore } from '../../store/gameStore';
import { FACTION_META, FleetMission, isHostile } from '../../types/game';

export const DossierDrawer: React.FC = () => {
  const activePanel = useGameStore((s) => s.activePanel);
  const setActivePanel = useGameStore((s) => s.setActivePanel);

  if (activePanel === 'NONE') return null;

  return (
    <aside className="dossier-panel z-20 flex h-full w-[420px] max-w-[92vw] shrink-0 flex-col overflow-hidden border-l-2 border-[#8c6d3f]">
      <div className="dossier-header flex items-center justify-between px-4 py-2.5">
        <span className="text-sm font-bold tracking-wider">
          {activePanel === 'BASE' && '要塞與軍港檔案'}
          {activePanel === 'FLEET' && '艦隊編組與出擊指令'}
          {activePanel === 'SHIPYARD' && '海軍造船廠與船塢'}
          {activePanel === 'LOGISTICS' && '太平洋軍需後勤網'}
          {activePanel === 'TECH' && '技術本部 — 史實與架空研發'}
          {activePanel === 'INTEL' && '軍令部電報與名將錄'}
        </span>
        <button
          onClick={() => setActivePanel('NONE')}
          className="rounded p-1 text-[#d9bc7a] hover:bg-white/10"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4 text-xs">
        {activePanel === 'BASE' && <BasePanel />}
        {activePanel === 'FLEET' && <FleetPanel />}
        {activePanel === 'SHIPYARD' && <ShipyardPanel />}
        {activePanel === 'LOGISTICS' && <LogisticsPanel />}
        {activePanel === 'TECH' && <TechPanel />}
        {activePanel === 'INTEL' && <IntelPanel />}
      </div>
    </aside>
  );
};

/* ==================== BASE PANEL ==================== */
const BasePanel: React.FC = () => {
  const selectedBaseId = useGameStore((s) => s.selectedBaseId);
  const bases = useGameStore((s) => s.bases);
  const fleets = useGameStore((s) => s.fleets);
  const playerFaction = useGameStore((s) => s.playerFaction);
  const selectFleet = useGameStore((s) => s.selectFleet);
  const upgradeBaseFacility = useGameStore((s) => s.upgradeBaseFacility);
  const recruitBaseAircraft = useGameStore((s) => s.recruitBaseAircraft);
  const createFleet = useGameStore((s) => s.createFleet);

  const base = selectedBaseId ? bases[selectedBaseId] : null;
  if (!base) return <div className="text-[#5e4d36]">請點擊海圖上的任意基地。</div>;

  const isFriendly = base.faction === playerFaction;
  const dockedFleets = Object.values(fleets).filter((f) => f.baseId === base.id);

  return (
    <div className="space-y-4">
      <div className="rounded border border-[#8c6d3f]/50 bg-[#fffaf0] p-3">
        <div className="flex items-start justify-between">
          <div>
            <h3 className="text-lg font-bold text-[#102136]" style={{ fontFamily: 'var(--font-serif)' }}>
              {base.name}{' '}
              <span className="text-xs font-normal text-[#6b532e]">
                {base.englishName}
              </span>
            </h3>
            <div className="text-[11px] text-[#5e4d36]">
              海域：{base.region}・戰略價值：{base.strategicValue} VP
            </div>
          </div>
          <span
            className="rounded px-2 py-0.5 font-mono text-xs font-bold text-white"
            style={{ backgroundColor: FACTION_META[base.faction].badgeBg }}
          >
            {base.faction} {base.isHQ ? '★總部' : ''}
          </span>
        </div>

        {/* Fuel / Ammo / Garrison Bars */}
        <div className="mt-3 space-y-2 font-mono">
          <div>
            <div className="flex justify-between text-[11px]">
              <span>基地燃料存量</span>
              <span>
                {base.fuel} / {base.maxFuel}
              </span>
            </div>
            <div className="mt-0.5 h-2 overflow-hidden rounded bg-[#d9ccb2]">
              <div
                className="h-full bg-[#d48b28]"
                style={{ width: `${Math.min(100, (base.fuel / base.maxFuel) * 100)}%` }}
              />
            </div>
          </div>

          <div>
            <div className="flex justify-between text-[11px]">
              <span>基地彈藥存量</span>
              <span>
                {base.ammo} / {base.maxAmmo}
              </span>
            </div>
            <div className="mt-0.5 h-2 overflow-hidden rounded bg-[#d9ccb2]">
              <div
                className="h-full bg-[#3a6b4c]"
                style={{ width: `${Math.min(100, (base.ammo / base.maxAmmo) * 100)}%` }}
              />
            </div>
          </div>

          <div>
            <div className="flex justify-between text-[11px]">
              <span>陸上守備部隊</span>
              <span>
                {base.garrison} / {base.maxGarrison}
              </span>
            </div>
            <div className="mt-0.5 h-2 overflow-hidden rounded bg-[#d9ccb2]">
              <div
                className="h-full bg-[#8c2d38]"
                style={{ width: `${Math.min(100, (base.garrison / base.maxGarrison) * 100)}%` }}
              />
            </div>
          </div>
        </div>

        <div className="mt-3 grid grid-cols-4 gap-1.5 rounded bg-[#efe4cc] p-2 text-center font-mono text-[10px]">
          <div>資金 +{base.dailyOutput.funds}/日</div>
          <div>鋼鐵 +{base.dailyOutput.steel}/日</div>
          <div>石油 +{base.dailyOutput.oil}/日</div>
          <div>鋁材 +{base.dailyOutput.aluminum}/日</div>
        </div>
      </div>

      {/* Facilities & Airbase */}
      <div className="rounded border border-[#8c6d3f]/40 bg-[#faf3e3] p-3">
        <div className="mb-2 font-bold text-[#102136]">要塞設施與基地航空隊</div>
        <div className="space-y-2">
          {(
            [
              { key: 'portLevel', label: '軍港規模', val: base.portLevel },
              { key: 'airfieldLevel', label: '機場規模', val: base.airfieldLevel },
              { key: 'fortLevel', label: '要塞岸砲', val: base.fortLevel },
            ] as const
          ).map((f) => (
            <div key={f.key} className="flex items-center justify-between">
              <span>
                {f.label}：<strong className="font-mono">Lv.{f.val}</strong> / 5
              </span>
              {isFriendly && f.val < 5 && (
                <button
                  onClick={() => upgradeBaseFacility(base.id, f.key)}
                  className="navy-btn rounded px-2 py-0.5 text-[11px]"
                >
                  擴建 (資金{900 * f.val} / 鋼{650 * f.val})
                </button>
              )}
            </div>
          ))}
        </div>

        <div className="mt-3 flex items-center justify-between border-t border-[#8c6d3f]/30 pt-2.5">
          <div className="flex items-center gap-1.5">
            <Plane className="h-4 w-4 text-[#102136]" />
            <span>
              陸基戰機 <strong>{base.landFighters}</strong> / 爆擊機{' '}
              <strong>{base.landBombers}</strong>
            </span>
          </div>
          {isFriendly && (
            <div className="flex gap-1">
              <button
                onClick={() => recruitBaseAircraft(base.id, 'fighters', 10)}
                className="brass-btn rounded px-2 py-0.5 text-[10px]"
              >
                +10戰機
              </button>
              <button
                onClick={() => recruitBaseAircraft(base.id, 'bombers', 10)}
                className="brass-btn rounded px-2 py-0.5 text-[10px]"
              >
                +10爆擊
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Docked Fleets */}
      <div className="rounded border border-[#8c6d3f]/40 bg-[#faf3e3] p-3">
        <div className="mb-2 flex items-center justify-between">
          <span className="font-bold text-[#102136]">
            駐泊艦隊 ({dockedFleets.length})
          </span>
          {isFriendly && (
            <button
              onClick={() => createFleet(`${base.name}新編艦隊`, base.id)}
              className="navy-btn flex items-center gap-1 rounded px-2 py-0.5 text-[11px]"
            >
              <Plus className="h-3 w-3" /> 新編艦隊
            </button>
          )}
        </div>
        {dockedFleets.length === 0 ? (
          <div className="text-[11px] text-[#6b5a42]">目前無駐泊艦隊。</div>
        ) : (
          <div className="space-y-1.5">
            {dockedFleets.map((fl) => (
              <button
                key={fl.id}
                onClick={() => selectFleet(fl.id)}
                className="flex w-full items-center justify-between rounded border border-[#8c6d3f]/40 bg-[#fffaf0] px-2.5 py-1.5 hover:border-[#102136]"
              >
                <span className="font-bold text-[#102136]">{fl.name}</span>
                <span className="font-mono text-[11px] text-[#5e4d36]">
                  {fl.shipIds.length} 艦 →
                </span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

/* ==================== FLEET PANEL ==================== */
const FleetPanel: React.FC = () => {
  const selectedFleetId = useGameStore((s) => s.selectedFleetId);
  const fleets = useGameStore((s) => s.fleets);
  const ships = useGameStore((s) => s.ships);
  const bases = useGameStore((s) => s.bases);
  const admirals = useGameStore((s) => s.admirals);
  const playerFaction = useGameStore((s) => s.playerFaction);
  const dispatchFleet = useGameStore((s) => s.dispatchFleet);
  const assignAdmiral = useGameStore((s) => s.assignAdmiral);
  const repairShip = useGameStore((s) => s.repairShip);
  const transferShipToFleet = useGameStore((s) => s.transferShipToFleet);

  const fleet = selectedFleetId ? fleets[selectedFleetId] : null;
  const [targetBaseId, setTargetBaseId] = useState<string>('');
  const [mission, setMission] = useState<FleetMission>('MOVE');
  const [autoLoop, setAutoLoop] = useState(false);

  const factionBases = Object.values(bases);
  const effectiveTarget = targetBaseId || factionBases.find((b) => b.id !== fleet?.baseId)?.id || '';

  const estDays = useMemo(() => {
    if (!fleet || !effectiveTarget) return 0;
    const origin = fleet.baseId ?? fleet.originBaseId;
    if (!origin) return 0;
    const route = findSeaRoute(bases, origin, effectiveTarget);
    return estimateRouteDays(bases, origin, route, getFleetSpeed(fleet, ships));
  }, [fleet, effectiveTarget, bases, ships]);

  if (!fleet) return <div className="text-[#5e4d36]">請從左側或海圖選擇一支艦隊。</div>;

  const isFriendly = fleet.faction === playerFaction;
  const fleetShips = fleet.shipIds.map((id) => ships[id]).filter(Boolean);
  const unassignedShipsAtBase = fleet.baseId
    ? Object.values(ships).filter(
        (s) =>
          s.faction === playerFaction &&
          s.status === 'ACTIVE' &&
          !s.fleetId &&
          s.baseId === fleet.baseId
      )
    : [];
  const factionAdmirals = Object.values(admirals).filter((a) => a.faction === fleet.faction);
  const currentAdm = fleet.admiralId ? admirals[fleet.admiralId] : null;

  return (
    <div className="space-y-4">
      {/* Fleet Header & Admiral */}
      <div className="rounded border border-[#8c6d3f]/50 bg-[#fffaf0] p-3">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold text-[#102136]" style={{ fontFamily: 'var(--font-serif)' }}>
            {fleet.name}
          </h3>
          <span className="font-mono text-[11px] font-bold text-[#6b532e]">
            航速 {getFleetSpeed(fleet, ships)} 節
          </span>
        </div>

        <div className="mt-2 flex items-center justify-between gap-2 border-t border-[#8c6d3f]/30 pt-2">
          <span className="text-[11px] font-semibold">司令官：</span>
          {isFriendly ? (
            <select
              value={fleet.admiralId ?? ''}
              onChange={(e) => assignAdmiral(fleet.id, e.target.value || null)}
              className="rounded border border-[#8c6d3f] bg-[#faf3e3] px-2 py-1 text-xs font-semibold text-[#102136]"
            >
              <option value="">（無指揮官）</option>
              {factionAdmirals.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}（統{a.command}/砲{a.surface}/空{a.air}）
                </option>
              ))}
            </select>
          ) : (
            <span className="font-bold">{currentAdm?.name ?? '不明'}</span>
          )}
        </div>
      </div>

      {/* Dispatch Order Form */}
      {isFriendly && (
        <div className="rounded border border-[#8c6d3f]/50 bg-[#faf3e3] p-3">
          <div className="mb-2 flex items-center gap-1.5 font-bold text-[#102136]">
            <Navigation className="h-4 w-4 text-[#8c6d3f]" />
            下達出擊 / 運補命令
          </div>

          <div className="space-y-2">
            <div>
              <label className="block text-[11px] text-[#5e4d36]">目標據點</label>
              <select
                value={effectiveTarget}
                onChange={(e) => setTargetBaseId(e.target.value)}
                className="mt-0.5 w-full rounded border border-[#8c6d3f] bg-white px-2 py-1.5 text-xs font-semibold"
              >
                {factionBases
                  .filter((b) => b.id !== fleet.baseId)
                  .map((b) => (
                    <option key={b.id} value={b.id}>
                      [{b.faction === playerFaction ? '我方' : !isHostile(b.faction, playerFaction) ? '盟軍' : '敵方'}] {b.name}（{b.region}）
                    </option>
                  ))}
              </select>
            </div>

            <div className="grid grid-cols-4 gap-1">
              {(
                [
                  { id: 'MOVE', label: '移動' },
                  { id: 'SUPPLY', label: '運補' },
                  { id: 'BOMBARD', label: '岸轟' },
                  { id: 'INVADE', label: '登陸' },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  onClick={() => setMission(m.id)}
                  className={`rounded border py-1 text-xs font-bold ${
                    mission === m.id
                      ? 'border-[#102136] bg-[#102136] text-[#f5d57a]'
                      : 'border-[#8c6d3f]/50 bg-white text-[#3b3022]'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            {mission === 'SUPPLY' && (
              <label className="flex items-center gap-2 text-[11px] text-[#3b3022]">
                <input
                  type="checkbox"
                  checked={autoLoop}
                  onChange={(e) => setAutoLoop(e.target.checked)}
                />
                啟用定期往復補給航線（自動來回載運油彈）
              </label>
            )}

            <button
              disabled={!effectiveTarget || fleet.shipIds.length === 0}
              onClick={() => dispatchFleet(fleet.id, effectiveTarget, mission, autoLoop)}
              className="brass-btn flex w-full items-center justify-center gap-1.5 rounded py-2 text-xs"
            >
              <Compass className="h-4 w-4" />
              全艦出航（預估航程約 {estDays} 日）
            </button>
          </div>
        </div>
      )}

      {/* Ship Roster */}
      <div className="space-y-2">
        <div className="font-bold text-[#102136]">
          所屬艦艇明細 ({fleetShips.length})
        </div>
        {fleetShips.map((sh) => {
          const hpPct = Math.round((sh.hp / sh.maxHp) * 100);
          const planes =
            sh.airWing.fighters + sh.airWing.diveBombers + sh.airWing.torpedoBombers;
          return (
            <div
              key={sh.id}
              className="rounded border border-[#8c6d3f]/40 bg-[#fffaf0] p-2.5"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <span className="rounded bg-[#102136] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#f3d286]">
                    {sh.shipClass}
                  </span>
                  <span className="font-bold text-[#102136]">{sh.name}</span>
                  <span className="text-[10px] text-[#6b5a42]">{sh.className}</span>
                </div>
                {isFriendly && fleet.baseId && sh.hp < sh.maxHp && sh.status === 'ACTIVE' && (
                  <button
                    onClick={() => repairShip(sh.id)}
                    className="navy-btn rounded px-2 py-0.5 text-[10px]"
                  >
                    入塢修理
                  </button>
                )}
              </div>

              <div className="mt-1.5 grid grid-cols-3 gap-2 font-mono text-[10px] text-[#453a2c]">
                <div>
                  耐久 {sh.hp}/{sh.maxHp} ({hpPct}%)
                </div>
                <div>
                  燃料 {sh.fuel}/{sh.maxFuel}
                </div>
                <div>
                  彈藥 {sh.ammo}/{sh.maxAmmo}
                </div>
              </div>

              <div className="mt-1 h-1.5 w-full overflow-hidden rounded bg-[#ddd0b6]">
                <div
                  className={`h-full ${
                    hpPct > 60 ? 'bg-[#3a6b4c]' : hpPct > 30 ? 'bg-[#d48b28]' : 'bg-[#b82936]'
                  }`}
                  style={{ width: `${hpPct}%` }}
                />
              </div>

              {sh.airWing.maxCapacity > 0 && (
                <div className="mt-1 font-mono text-[10px] text-[#2c4f73]">
                  艦載機：{planes}/{sh.airWing.maxCapacity}（戰{sh.airWing.fighters}/爆
                  {sh.airWing.diveBombers}/攻{sh.airWing.torpedoBombers}）
                </div>
              )}
              {sh.status === 'REPAIRING' && (
                <div className="mt-1 text-[10px] font-bold text-[#b82936]">
                  船塢大修中（剩餘 {sh.daysRemaining} 日）
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Add unassigned ships at same base */}
      {isFriendly && unassignedShipsAtBase.length > 0 && (
        <div className="rounded border border-[#8c6d3f]/40 bg-[#faf3e3] p-3">
          <div className="mb-1.5 font-bold text-[#102136]">港內預備艦（點擊編入本艦隊）</div>
          <div className="space-y-1">
            {unassignedShipsAtBase.map((sh) => (
              <button
                key={sh.id}
                onClick={() => transferShipToFleet(sh.id, fleet.id)}
                className="flex w-full items-center justify-between rounded border border-[#8c6d3f]/40 bg-white px-2.5 py-1.5 hover:bg-[#f5ebd6]"
              >
                <span className="font-semibold">
                  [{sh.shipClass}] {sh.name}
                </span>
                <span className="text-[11px] font-bold text-[#1f6aa5]">+ 編入</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

/* ==================== SHIPYARD PANEL ==================== */
const ShipyardPanel: React.FC = () => {
  const playerFaction = useGameStore((s) => s.playerFaction);
  const factions = useGameStore((s) => s.factions);
  const ships = useGameStore((s) => s.ships);
  const bases = useGameStore((s) => s.bases);
  const buildShip = useGameStore((s) => s.buildShip);

  const fState = factions[playerFaction];
  const hqId = FACTION_META[playerFaction].hqBaseId;
  const [customName, setCustomName] = useState('');

  const blueprints = SHIP_BLUEPRINTS.filter(
    (bp) =>
      bp.faction === playerFaction &&
      (!bp.requiredTechId || fState.completedTechIds.includes(bp.requiredTechId))
  );

  const buildingShips = Object.values(ships).filter(
    (s) => s.faction === playerFaction && (s.status === 'BUILDING' || s.status === 'REPAIRING')
  );

  return (
    <div className="space-y-4">
      {buildingShips.length > 0 && (
        <div className="rounded border border-[#8c6d3f]/50 bg-[#fffaf0] p-3">
          <div className="mb-2 flex items-center gap-1.5 font-bold text-[#102136]">
            <Wrench className="h-4 w-4 text-[#8c6d3f]" />
            建造與大修船台 ({buildingShips.length})
          </div>
          <div className="space-y-1.5">
            {buildingShips.map((sh) => (
              <div
                key={sh.id}
                className="flex items-center justify-between rounded bg-[#efe4cc] px-2.5 py-1.5 font-mono text-[11px]"
              >
                <span className="font-bold">
                  [{sh.shipClass}] {sh.name}
                </span>
                <span className="text-[#8c1925]">
                  {sh.status === 'BUILDING' ? '建造中' : '修理中'}・剩 {sh.daysRemaining} 日
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      <div>
        <label className="block text-[11px] font-bold text-[#102136]">
          新艦命名（選填，留空將自動命名）
        </label>
        <input
          type="text"
          value={customName}
          onChange={(e) => setCustomName(e.target.value)}
          placeholder={playerFaction === 'IJN' ? '例如：信濃、紀伊、大鳳' : '例如：中途島號、提康德羅加'}
          className="mt-1 w-full rounded border border-[#8c6d3f] bg-white px-2.5 py-1.5 text-xs"
        />
      </div>

      <div className="space-y-2.5">
        {blueprints.map((bp) => {
          const r = fState.resources;
          const canAfford =
            r.funds >= bp.buildCost.funds &&
            r.steel >= bp.buildCost.steel &&
            r.oil >= bp.buildCost.oil &&
            r.aluminum >= bp.buildCost.aluminum;

          return (
            <div
              key={bp.id}
              className={`rounded border p-3 ${
                bp.isAltHistory
                  ? 'border-[#8c1925] bg-[#fff5f2]'
                  : 'border-[#8c6d3f]/40 bg-[#fffaf0]'
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <span className="rounded bg-[#102136] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#f3d286]">
                    {SHIP_CLASS_LABEL[bp.shipClass]}
                  </span>
                  <span className="font-bold text-[#102136]">{bp.name}</span>
                </div>
                {bp.isAltHistory && (
                  <span className="flex items-center gap-0.5 rounded bg-[#8c1925] px-1.5 py-0.5 text-[10px] font-bold text-white">
                    <Sparkles className="h-3 w-3" /> 架空超兵器
                  </span>
                )}
              </div>

              <div className="mt-1.5 grid grid-cols-4 gap-1 font-mono text-[10px] text-[#453a2c]">
                <div>耐久 {bp.maxHp}</div>
                <div>砲擊 {bp.firepower}</div>
                <div>雷擊 {bp.torpedo}</div>
                <div>載機 {bp.airCapacity}</div>
              </div>

              <div className="mt-2 flex items-center justify-between border-t border-[#8c6d3f]/25 pt-2">
                <span className="font-mono text-[10px] text-[#5e4d36]">
                  資金{bp.buildCost.funds} 鋼{bp.buildCost.steel} 油{bp.buildCost.oil} 鋁
                  {bp.buildCost.aluminum}・{bp.buildDays}日
                </span>
                <button
                  disabled={!canAfford}
                  onClick={() => {
                    buildShip(bp.id, customName, bases[hqId]?.faction === playerFaction ? hqId : Object.values(bases).find((b) => b.faction === playerFaction)?.id ?? hqId);
                    setCustomName('');
                  }}
                  className="brass-btn rounded px-2.5 py-1 text-[11px]"
                >
                  開工建造
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

/* ==================== LOGISTICS PANEL ==================== */
const LogisticsPanel: React.FC = () => {
  const bases = useGameStore((s) => s.bases);
  const fleets = useGameStore((s) => s.fleets);
  const playerFaction = useGameStore((s) => s.playerFaction);
  const selectBase = useGameStore((s) => s.selectBase);
  const selectFleet = useGameStore((s) => s.selectFleet);

  const friendlyBases = Object.values(bases)
    .filter((b) => b.faction === playerFaction)
    .sort((a, b) => a.fuel / a.maxFuel - b.fuel / b.maxFuel);

  const supplyFleets = Object.values(fleets).filter(
    (f) => f.faction === playerFaction && (f.mission === 'SUPPLY' || f.name.includes('補給'))
  );

  return (
    <div className="space-y-4">
      <div className="rounded border border-[#8c6d3f]/50 bg-[#fffaf0] p-3 text-[11px] leading-relaxed text-[#453a2c]">
        <div className="mb-1 flex items-center gap-1.5 font-bold text-[#102136]">
          <Package className="h-4 w-4 text-[#8c6d3f]" />
          軍需補給說明
        </div>
        前線基地的燃料與彈藥不會自動無中生有！請至<strong>艦隊司令</strong>選取「補給船團」或編入補給艦（AO），下達<strong>運補</strong>指令並勾選「定期往復」，從本國或南洋油田源源不絕輸送物資。
      </div>

      {supplyFleets.length > 0 && (
        <div className="rounded border border-[#8c6d3f]/40 bg-[#faf3e3] p-3">
          <div className="mb-2 font-bold text-[#102136]">輸送補給艦隊</div>
          <div className="space-y-1.5">
            {supplyFleets.map((fl) => (
              <button
                key={fl.id}
                onClick={() => selectFleet(fl.id)}
                className="flex w-full items-center justify-between rounded border border-[#8c6d3f]/40 bg-white px-2.5 py-1.5 text-left hover:border-[#102136]"
              >
                <span className="font-bold text-[#102136]">{fl.name}</span>
                <span className="font-mono text-[10px] text-[#6b532e]">
                  載油 {fl.cargoFuel} / 彈 {fl.cargoAmmo}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="space-y-2">
        <div className="font-bold text-[#102136]">我方各據點油彈存量（由低至高）</div>
        {friendlyBases.map((b) => {
          const fuelPct = Math.round((b.fuel / b.maxFuel) * 100);
          const ammoPct = Math.round((b.ammo / b.maxAmmo) * 100);
          return (
            <button
              key={b.id}
              onClick={() => selectBase(b.id)}
              className="w-full rounded border border-[#8c6d3f]/40 bg-[#fffaf0] p-2.5 text-left hover:border-[#102136]"
            >
              <div className="flex items-center justify-between">
                <span className="font-bold text-[#102136]">{b.name}</span>
                <span
                  className={`flex items-center gap-1 font-mono text-[11px] font-bold ${
                    fuelPct < 30 ? 'text-[#b82936]' : 'text-[#3a6b4c]'
                  }`}
                >
                  <Droplets className="h-3.5 w-3.5" />
                  油 {fuelPct}%・彈 {ammoPct}%
                </span>
              </div>
              <div className="mt-1 flex gap-2">
                <div className="h-1.5 flex-1 overflow-hidden rounded bg-[#ddd0b6]">
                  <div className="h-full bg-[#d48b28]" style={{ width: `${fuelPct}%` }} />
                </div>
                <div className="h-1.5 flex-1 overflow-hidden rounded bg-[#ddd0b6]">
                  <div className="h-full bg-[#3a6b4c]" style={{ width: `${ammoPct}%` }} />
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};

/* ==================== TECH PANEL ==================== */
const TechPanel: React.FC = () => {
  const playerFaction = useGameStore((s) => s.playerFaction);
  const factions = useGameStore((s) => s.factions);
  const startResearch = useGameStore((s) => s.startResearch);

  const fState = factions[playerFaction];
  const categories = [
    { key: 'RADAR', title: '雷達與電子戰' },
    { key: 'AVIATION', title: '海軍航空與噴射機' },
    { key: 'ORDNANCE', title: '兵器與超巨砲戰艦' },
  ] as const;

  return (
    <div className="space-y-4">
      {fState.activeResearch && (
        <div className="rounded border-2 border-[#102136] bg-[#fffaf0] p-3">
          <div className="flex items-center gap-1.5 font-bold text-[#102136]">
            <FlaskConical className="h-4 w-4 text-[#8c6d3f]" />
            研發中：
            {TECH_TREE.find((t) => t.id === fState.activeResearch?.techId)?.name}
          </div>
          {(() => {
            const node = TECH_TREE.find((t) => t.id === fState.activeResearch?.techId);
            const pct = node
              ? Math.round((fState.activeResearch!.progressDays / node.researchDays) * 100)
              : 0;
            return (
              <div className="mt-2">
                <div className="flex justify-between font-mono text-[10px]">
                  <span>進度 {pct}%</span>
                  <span>
                    {fState.activeResearch!.progressDays} / {node?.researchDays} 日
                  </span>
                </div>
                <div className="mt-1 h-2 overflow-hidden rounded bg-[#d9ccb2]">
                  <div className="h-full bg-[#1f6aa5]" style={{ width: `${pct}%` }} />
                </div>
              </div>
            );
          })()}
        </div>
      )}

      {categories.map((cat) => (
        <div key={cat.key} className="space-y-2">
          <div className="border-b border-[#8c6d3f]/40 pb-1 font-bold text-[#102136]">
            {cat.title}
          </div>
          {TECH_TREE.filter((t) => t.category === cat.key).map((node) => {
            const done = fState.completedTechIds.includes(node.id);
            const inProg = fState.activeResearch?.techId === node.id;
            const prereqMet =
              !node.prereqId || fState.completedTechIds.includes(node.prereqId);
            const canStart =
              !done &&
              !inProg &&
              !fState.activeResearch &&
              prereqMet &&
              fState.resources.funds >= node.costFunds;

            return (
              <div
                key={node.id}
                className={`rounded border p-2.5 ${
                  done
                    ? 'border-[#3a6b4c] bg-[#edf6ef]'
                    : node.isAltHistory
                    ? 'border-[#8c1925]/60 bg-[#fff5f2]'
                    : 'border-[#8c6d3f]/40 bg-[#fffaf0]'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-[#102136]">{node.name}</span>
                  {done ? (
                    <span className="flex items-center gap-1 text-[11px] font-bold text-[#2d6a4f]">
                      <CheckCircle2 className="h-3.5 w-3.5" /> 已完成
                    </span>
                  ) : inProg ? (
                    <span className="font-mono text-[11px] font-bold text-[#1f6aa5]">
                      研發中
                    </span>
                  ) : (
                    <button
                      disabled={!canStart}
                      onClick={() => startResearch(node.id)}
                      className="brass-btn rounded px-2 py-0.5 text-[11px]"
                    >
                      啟動 ({node.costFunds}金 / {node.researchDays}日)
                    </button>
                  )}
                </div>
                <p className="mt-1 text-[11px] text-[#4a3e2e]">{node.description}</p>
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
};

/* ==================== INTEL / TELEGRAM PANEL ==================== */
const IntelPanel: React.FC = () => {
  const telegrams = useGameStore((s) => s.telegrams);
  const admirals = useGameStore((s) => s.admirals);
  const playerFaction = useGameStore((s) => s.playerFaction);

  const myAdmirals = Object.values(admirals).filter((a) => a.faction === playerFaction);

  return (
    <div className="space-y-4">
      <div>
        <div className="mb-2 flex items-center gap-1.5 font-bold text-[#102136]">
          <Radio className="h-4 w-4 text-[#8c6d3f]" />
          最新軍令部電報 ({telegrams.length})
        </div>
        <div className="space-y-2">
          {telegrams.slice(0, 15).map((tg) => (
            <div
              key={tg.id}
              className="rounded border border-[#8c6d3f]/40 bg-[#fffaf0] p-2.5"
            >
              <div className="flex items-center justify-between">
                <span className="font-bold text-[#102136]">{tg.title}</span>
                <span className="font-mono text-[10px] text-[#6b5a42]">{tg.dateStr}</span>
              </div>
              <p className="mt-1 text-[11px] leading-relaxed text-[#453a2c]">{tg.body}</p>
            </div>
          ))}
        </div>
      </div>

      <div>
        <div className="mb-2 flex items-center gap-1.5 font-bold text-[#102136]">
          <Shield className="h-4 w-4 text-[#8c6d3f]" />
          我方將領檔案
        </div>
        <div className="space-y-2">
          {myAdmirals.map((a) => (
            <div
              key={a.id}
              className="rounded border border-[#8c6d3f]/40 bg-[#faf3e3] p-2.5"
            >
              <div className="flex items-center justify-between">
                <span className="font-bold text-[#102136]">
                  {a.name} <span className="font-normal text-[#6b532e]">({a.rank})</span>
                </span>
                <span className="font-mono text-[10px] text-[#5e4d36]">
                  統{a.command} 砲{a.surface} 空{a.air} 政{a.politics}
                </span>
              </div>
              <p className="mt-1 text-[10px] text-[#4a3e2e]">{a.bio}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
