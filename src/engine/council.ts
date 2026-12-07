import { CouncilState, FACTION_META, GameState, isHostile, Resources } from '../types/game';

export function createCouncilSession(state: GameState): CouncilState {
  const faction = state.playerFaction;
  const fState = state.factions[faction];
  const quarter = Math.floor((state.dayCount - 1) / 90) + 1;

  // Compute quarterly national pool based on controlled bases
  const ownedBases = Object.values(state.bases).filter((b) => b.faction === faction);
  const quarterlyPool: Resources = {
    funds: ownedBases.reduce((a, b) => a + b.dailyOutput.funds * 45, 2500),
    steel: ownedBases.reduce((a, b) => a + b.dailyOutput.steel * 40, 2000),
    oil: ownedBases.reduce((a, b) => a + b.dailyOutput.oil * 40, 2200),
    aluminum: ownedBases.reduce((a, b) => a + b.dailyOutput.aluminum * 35, 1000),
  };

  const navyShare = fState.navyBudgetShare;
  const armyShare = 100 - navyShare;

  const enemyBases = Object.values(state.bases)
    .filter((b) => isHostile(b.faction, faction))
    .sort((a, b) => b.strategicValue - a.strategicValue);

  const councilTitle: Record<typeof faction, string> = {
    IJN: `【第 ${quarter} 季大本營御前會議】陸軍參謀本部要求優先撥款大陸戰線，請為帝國海軍爭取造艦與石油配額！`,
    KMS: `【第 ${quarter} 季最高統帥部會議 (OKW)】陸軍與空軍正爭奪鋼鐵與合成油配額，請為德國海軍爭取 Z 計畫與 U-Boat 預算！`,
    USN: `【第 ${quarter} 季美軍參謀長聯席會議】歐洲戰區與陸軍航空隊正角逐工業配額，請為美國海軍爭取最大預算！`,
    RN: `【第 ${quarter} 季帝國國防委員會】本土防空與北非陸戰開銷龐大，請為皇家海軍爭取大西洋與遠東艦隊預算！`,
  };

  return {
    isOpen: true,
    quarter,
    armyShare,
    navyShare,
    negotiationAttemptsLeft: 3,
    negotiationLog: [councilTitle[faction]],
    proposedOperationTargetId: enemyBases[0]?.id ?? null,
    budgetAllocated: false,
    quarterlyPool,
  };
}

export type NegotiationTactic = 'PERSUADE' | 'POLITICAL_PRESSURE' | 'COMPROMISE';

export function negotiateCouncil(
  state: GameState,
  tactic: NegotiationTactic
): GameState {
  if (!state.council || state.council.negotiationAttemptsLeft <= 0) return state;

  const faction = state.playerFaction;
  const fState = state.factions[faction];
  const council = { ...state.council, negotiationLog: [...state.council.negotiationLog] };

  // Highest politics admiral of player faction
  const topPolitics = Object.values(state.admirals)
    .filter((a) => a.faction === faction)
    .reduce((max, a) => Math.max(max, a.politics), 60);

  let politicalCapital = fState.politicalCapital;
  let delta = 0;

  if (tactic === 'PERSUADE') {
    const roll = ((state.dayCount * 31 + council.negotiationAttemptsLeft * 17) % 100);
    const successThreshold = Math.min(90, topPolitics - 8);
    if (roll < successThreshold) {
      delta = 7;
      council.negotiationLog.push(
        `我方以太平洋制海權戰略分析折服陸軍代表！海軍預算配額 +${delta}%。`
      );
    } else {
      delta = -2;
      council.negotiationLog.push(
        `陸軍代表強硬反駁，強調陸上兵力優先！海軍預算配額 ${delta}%。`
      );
    }
  } else if (tactic === 'POLITICAL_PRESSURE') {
    if (politicalCapital < 15) {
      council.negotiationLog.push('政治威望不足（需要 15 點），無法動用高層施壓！');
      return { ...state, council };
    }
    politicalCapital -= 15;
    delta = 10;
    council.negotiationLog.push(
      `動用 15 點政治威望由最高統帥部裁決，強勢奪回 +${delta}% 海軍預算配額！`
    );
  } else if (tactic === 'COMPROMISE') {
    politicalCapital = Math.min(100, politicalCapital + 12);
    delta = -3;
    council.negotiationLog.push(
      `適度讓步 3% 配額予陸軍，換取政治威望 +12 與額外石油儲備支持。`
    );
    council.quarterlyPool = {
      ...council.quarterlyPool,
      oil: council.quarterlyPool.oil + 1500,
    };
  }

  council.navyShare = Math.max(30, Math.min(72, council.navyShare + delta));
  council.armyShare = 100 - council.navyShare;
  council.negotiationAttemptsLeft -= 1;

  return {
    ...state,
    council,
    factions: {
      ...state.factions,
      [faction]: {
        ...fState,
        politicalCapital,
        navyBudgetShare: council.navyShare,
      },
    },
  };
}

export function finalizeCouncil(
  state: GameState,
  targetBaseId: string | null
): GameState {
  if (!state.council) return state;

  const faction = state.playerFaction;
  const fState = state.factions[faction];
  const shareRatio = state.council.navyShare / 100;
  const pool = state.council.quarterlyPool;

  const granted: Resources = {
    funds: Math.round(pool.funds * shareRatio),
    steel: Math.round(pool.steel * shareRatio),
    oil: Math.round(pool.oil * shareRatio),
    aluminum: Math.round(pool.aluminum * shareRatio),
  };

  const targetBase = targetBaseId ? state.bases[targetBaseId] : null;
  const newOp = targetBase
    ? {
        id: `op_${faction}_${state.dayCount}`,
        title: `奪取 ${targetBase.name}`,
        targetBaseId: targetBase.id,
        type: 'CAPTURE' as const,
        deadlineDay: state.dayCount + 90,
        rewardFunds: 5500,
        rewardPoliticalCapital: 20,
        status: 'ACTIVE' as const,
      }
    : fState.currentOperation;

  // Also replenish HQ fuel & ammo slightly from quarterly allocation
  const hqId = FACTION_META[faction].hqBaseId;
  const bases = { ...state.bases };
  if (bases[hqId]) {
    bases[hqId] = {
      ...bases[hqId],
      fuel: Math.min(bases[hqId].maxFuel, bases[hqId].fuel + Math.round(granted.oil * 0.6)),
      ammo: Math.min(bases[hqId].maxAmmo, bases[hqId].ammo + Math.round(granted.steel * 0.45)),
    };
  }

  return {
    ...state,
    bases,
    factions: {
      ...state.factions,
      [faction]: {
        ...fState,
        navyBudgetShare: state.council.navyShare,
        resources: {
          funds: fState.resources.funds + granted.funds,
          steel: fState.resources.steel + granted.steel,
          oil: fState.resources.oil + granted.oil,
          aluminum: fState.resources.aluminum + granted.aluminum,
        },
        currentOperation: newOp,
      },
    },
    council: null,
  };
}
