import {
  Admiral,
  Base,
  Faction,
  Fleet,
  GameState,
  ScenarioDefinition,
  Ship,
} from '../types/game';
import { ADMIRAL_TEMPLATES } from './admirals';
import { BASE_TEMPLATES } from './bases';
import { createShipFromBlueprint } from './ships';

export const SCENARIOS: ScenarioDefinition[] = [
  {
    id: 'tora_1941',
    title: '1941.12 虎！虎！虎！',
    subtitle: '太平洋戰爭開戰前夕',
    startDate: { year: 1941, month: 12, day: 1 },
    description:
      '日軍機動部隊完成集結，正欲奪取東南亞石油命脈並重創美軍太平洋艦隊；美軍則須在兵力劣勢下死守珍珠港、中途島與澳洲航線，撐過初期風暴並展開反攻。',
    isAltHistory: false,
    difficultyLabel: '經典開局',
  },
  {
    id: 'midway_1942',
    title: '1942.06 命運五分鐘',
    subtitle: '中途島大海戰前夕',
    startDate: { year: 1942, month: 6, day: 1 },
    description:
      '聯合艦隊已拿下新加坡、巴厘巴板與馬尼拉，正揮師東進中途島與瓜達康納爾；美軍企業號、約克鎮號整裝待發，太平洋制海權的關鍵一戰一觸即發。',
    isAltHistory: false,
    difficultyLabel: '進階戰役',
  },
  {
    id: 'iron_ocean_1943',
    title: '1943.09 鐵血太平洋',
    subtitle: '架空：超巨砲與噴射航母決戰',
    startDate: { year: 1943, month: 9, day: 1 },
    description:
      '架空歷史線！雙方皆突破軍工極限——超大和型 51cm 巨砲艦、伊400 潛水空母對決蒙大拿級超戰艦與艾塞克斯噴射特遣艦隊，全面決戰一觸即發。',
    isAltHistory: true,
    difficultyLabel: '架空史詩',
  },
];

export function formatGameDate(
  startDate: { year: number; month: number; day: number },
  dayCount: number
): string {
  const d = new Date(Date.UTC(startDate.year, startDate.month - 1, startDate.day));
  d.setUTCDate(d.getUTCDate() + (dayCount - 1));
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${y}年${m}月${day}日`;
}

export function getDateParts(
  startDate: { year: number; month: number; day: number },
  dayCount: number
): { year: number; month: number; day: number } {
  const d = new Date(Date.UTC(startDate.year, startDate.month - 1, startDate.day));
  d.setUTCDate(d.getUTCDate() + (dayCount - 1));
  return {
    year: d.getUTCFullYear(),
    month: d.getUTCMonth() + 1,
    day: d.getUTCDate(),
  };
}

export function createInitialGameState(
  scenarioId: string,
  playerFaction: Faction
): GameState {
  const scenario = SCENARIOS.find((s) => s.id === scenarioId) ?? SCENARIOS[0];

  // Clone bases
  const bases: Record<string, Base> = {};
  for (const tpl of BASE_TEMPLATES) {
    bases[tpl.id] = {
      ...tpl,
      dailyOutput: { ...tpl.dailyOutput },
      neighbors: [...tpl.neighbors],
    };
  }

  // Adjust base ownership by scenario
  if (scenarioId === 'midway_1942' || scenarioId === 'iron_ocean_1943') {
    bases['manila'].faction = 'IJN';
    bases['singapore'].faction = 'IJN';
    bases['balikpapan'].faction = 'IJN';
    bases['wake'].faction = 'IJN';
  }
  if (scenarioId === 'tora_1941') {
    bases['guadalcanal'].faction = 'USN';
    bases['rabaul'].faction = 'USN';
  }

  // Clone admirals
  const admirals: Record<string, Admiral> = {};
  for (const adm of ADMIRAL_TEMPLATES) {
    admirals[adm.id] = { ...adm, assignedFleetId: null };
  }

  const ships: Record<string, Ship> = {};
  const fleets: Record<string, Fleet> = {};

  const addFleet = (
    id: string,
    name: string,
    faction: Faction,
    baseId: string,
    admiralId: string | null,
    shipSpecs: Array<[string, string]>,
    autoSupplyLoop?: { fromBaseId: string; toBaseId: string } | null
  ) => {
    const base = bases[baseId];
    const shipIds: string[] = [];
    for (const [bpId, shipName] of shipSpecs) {
      const ship = createShipFromBlueprint(bpId, shipName, {
        fleetId: id,
        baseId,
        exp: scenarioId === 'iron_ocean_1943' ? 55 : 30,
      });
      ships[ship.id] = ship;
      shipIds.push(ship.id);
    }
    fleets[id] = {
      id,
      name,
      faction,
      admiralId,
      shipIds,
      mission: 'IDLE',
      baseId,
      originBaseId: baseId,
      targetBaseId: null,
      x: base.x,
      y: base.y,
      progress: 0,
      route: [],
      cargoFuel: 0,
      cargoAmmo: 0,
      autoSupplyLoop: autoSupplyLoop ?? null,
      detected: faction === playerFaction,
    };
    if (admiralId && admirals[admiralId]) {
      admirals[admiralId].assignedFleetId = id;
    }
  };

  // ================= BUILD FLEETS BY SCENARIO =================
  const isAlt = scenarioId === 'iron_ocean_1943';
  const isMidway = scenarioId === 'midway_1942';

  // IJN Fleets
  addFleet(
    'ijn_f1',
    '第一機動艦隊',
    'IJN',
    isMidway ? 'saipan' : 'kure',
    'nagumo',
    isAlt
      ? [
          ['ijn_shokaku', '翔鶴'],
          ['ijn_shokaku', '瑞鶴'],
          ['ijn_shokaku', '大鳳'],
          ['ijn_takao', '高雄'],
          ['ijn_kagero', '雪風'],
          ['ijn_kagero', '陽炎'],
        ]
      : [
          ['ijn_shokaku', '赤城'],
          ['ijn_shokaku', '加賀'],
          ['ijn_shokaku', '翔鶴'],
          ['ijn_takao', '利根'],
          ['ijn_kagero', '陽炎'],
          ['ijn_kagero', '雪風'],
        ]
  );

  addFleet(
    'ijn_f2',
    '聯合艦隊主力',
    'IJN',
    isMidway ? 'truk' : 'yokosuka',
    'yamamoto',
    isAlt
      ? [
          ['ijn_super_yamato', '超大和'],
          ['ijn_yamato', '武藏'],
          ['ijn_ryujo', '瑞鳳'],
          ['ijn_takao', '愛宕'],
          ['ijn_agano', '矢矧'],
          ['ijn_kagero', '時雨'],
        ]
      : [
          ['ijn_yamato', '大和'],
          ['ijn_nagato', '長門'],
          ['ijn_ryujo', '龍驤'],
          ['ijn_takao', '愛宕'],
          ['ijn_agano', '阿賀野'],
          ['ijn_kagero', '不知火'],
        ]
  );

  addFleet(
    'ijn_f3',
    '南遣攻略艦隊',
    'IJN',
    isMidway || isAlt ? 'rabaul' : 'takao',
    'kurita',
    [
      ['ijn_nagato', '陸奧'],
      ['ijn_takao', '高雄'],
      ['ijn_takao', '摩耶'],
      ['ijn_agano', '能代'],
      ['ijn_kagero', '夕立'],
      ['ijn_kagero', '島風'],
    ]
  );

  addFleet(
    'ijn_f4',
    '第六潛水戰隊',
    'IJN',
    'truk',
    'tanaka',
    isAlt
      ? [
          ['ijn_i400', '伊400'],
          ['ijn_i400', '伊401'],
          ['ijn_i19', '伊19'],
        ]
      : [
          ['ijn_i19', '伊19'],
          ['ijn_i19', '伊26'],
          ['ijn_i19', '伊168'],
        ]
  );

  addFleet(
    'ijn_f5',
    '南方輸送補給船團',
    'IJN',
    isMidway || isAlt ? 'singapore' : 'kure',
    null,
    [
      ['ijn_ao', '知床'],
      ['ijn_ao', '神威'],
      ['ijn_kagero', '響'],
    ]
  );

  // USN Fleets
  addFleet(
    'usn_f1',
    '第16特遣艦隊 (TF-16)',
    'USN',
    'pearl_harbor',
    'spruance',
    isAlt
      ? [
          ['usn_essex', '企業號 (CV-6)'],
          ['usn_essex', '艾塞克斯 (CV-9)'],
          ['usn_essex', '列星頓 (CV-16)'],
          ['usn_baltimore', '巴爾的摩'],
          ['usn_fletcher', '佛萊契爾'],
          ['usn_fletcher', '強斯頓'],
        ]
      : [
          ['usn_essex', '企業號'],
          ['usn_essex', '大黃蜂號'],
          ['usn_baltimore', '北安普頓'],
          ['usn_cleveland', '亞特蘭大'],
          ['usn_fletcher', '佛萊契爾'],
          ['usn_fletcher', '莫里'],
        ]
  );

  addFleet(
    'usn_f2',
    '太平洋主力戰列艦隊',
    'USN',
    isMidway ? 'pearl_harbor' : 'san_francisco',
    'lee',
    isAlt
      ? [
          ['usn_montana', '蒙大拿號'],
          ['usn_iowa', '密蘇里號'],
          ['usn_independence', '獨立號'],
          ['usn_baltimore', '昆西號'],
          ['usn_cleveland', '克里夫蘭'],
          ['usn_fletcher', '尼古拉斯'],
        ]
      : [
          ['usn_south_dakota', '南達科他'],
          ['usn_south_dakota', '華盛頓'],
          ['usn_independence', '約克鎮號'],
          ['usn_baltimore', '彭薩科拉'],
          ['usn_cleveland', '海倫娜'],
          ['usn_fletcher', '拉菲'],
        ]
  );

  addFleet(
    'usn_f3',
    '南太平洋反擊艦隊',
    'USN',
    'noumea',
    'halsey',
    [
      ['usn_independence', '薩拉托加'],
      ['usn_baltimore', '芝加哥'],
      ['usn_cleveland', '聖地牙哥'],
      ['usn_fletcher', '歐班農'],
      ['usn_fletcher', '拉德福'],
    ]
  );

  addFleet(
    'usn_f4',
    '太平洋潛艦游擊隊',
    'USN',
    isMidway || isAlt ? 'midway' : 'manila',
    null,
    isAlt
      ? [
          ['usn_balao_heavy', '白魚號'],
          ['usn_balao_heavy', '射水魚號'],
          ['usn_gato', '貓鯊號'],
        ]
      : [
          ['usn_gato', '貓鯊號'],
          ['usn_gato', '鸚鵡螺號'],
          ['usn_gato', '刺尾魚號'],
        ]
  );

  addFleet(
    'usn_f5',
    '太平洋補給船團',
    'USN',
    'san_francisco',
    null,
    [
      ['usn_ao', '西馬龍'],
      ['usn_ao', '尼奧紹'],
      ['usn_fletcher', '西姆斯'],
    ]
  );

  const ijnStartTech = isAlt
    ? ['radar_1', 'air_1', 'air_2', 'ord_1', 'ord_2', 'ord_3']
    : isMidway
    ? ['air_1', 'ord_1']
    : [];

  const usnStartTech = isAlt
    ? ['radar_1', 'radar_2', 'air_1', 'air_2', 'ord_1', 'ord_2', 'ord_3']
    : isMidway
    ? ['radar_1', 'air_1']
    : ['radar_1'];

  const ijnOpTarget =
    scenarioId === 'tora_1941'
      ? 'singapore'
      : scenarioId === 'midway_1942'
      ? 'midway'
      : 'pearl_harbor';

  const usnOpTarget =
    scenarioId === 'tora_1941'
      ? 'truk'
      : scenarioId === 'midway_1942'
      ? 'guadalcanal'
      : 'saipan';

  const dateStr = formatGameDate(scenario.startDate, 1);

  return {
    screen: 'PLAYING',
    scenarioId: scenario.id,
    playerFaction,
    dayCount: 1,
    startDate: { ...scenario.startDate },
    speed: 0,
    weatherGlobal: 'CALM',
    factions: {
      IJN: {
        faction: 'IJN',
        resources: isAlt
          ? { funds: 12000, steel: 9500, oil: 11000, aluminum: 4500 }
          : { funds: 7500, steel: 6200, oil: 6800, aluminum: 2600 },
        politicalCapital: 65,
        navyBudgetShare: 52,
        completedTechIds: ijnStartTech,
        activeResearch: null,
        currentOperation: {
          id: 'op_ijn_1',
          title: `奪取 ${bases[ijnOpTarget].name}`,
          targetBaseId: ijnOpTarget,
          type: 'CAPTURE',
          deadlineDay: 90,
          rewardFunds: 5000,
          rewardPoliticalCapital: 20,
          status: 'ACTIVE',
        },
        victoryPoints: Object.values(bases)
          .filter((b) => b.faction === 'IJN')
          .reduce((acc, b) => acc + b.strategicValue, 0),
      },
      USN: {
        faction: 'USN',
        resources: isAlt
          ? { funds: 14000, steel: 11500, oil: 13000, aluminum: 5200 }
          : { funds: 9200, steel: 8000, oil: 9500, aluminum: 3400 },
        politicalCapital: 70,
        navyBudgetShare: 55,
        completedTechIds: usnStartTech,
        activeResearch: null,
        currentOperation: {
          id: 'op_usn_1',
          title: `攻佔 ${bases[usnOpTarget].name}`,
          targetBaseId: usnOpTarget,
          type: 'CAPTURE',
          deadlineDay: 90,
          rewardFunds: 5500,
          rewardPoliticalCapital: 20,
          status: 'ACTIVE',
        },
        victoryPoints: Object.values(bases)
          .filter((b) => b.faction === 'USN')
          .reduce((acc, b) => acc + b.strategicValue, 0),
      },
    },
    bases,
    ships,
    fleets,
    admirals,
    telegrams: [
      {
        id: 'tg_init_1',
        day: 1,
        dateStr,
        title: `${scenario.title} — 作戰開始`,
        body:
          playerFaction === 'IJN'
            ? `聯合艦隊司令長官就任！本季大本營作戰目標為「奪取 ${bases[ijnOpTarget].name}」。請留意各基地燃料與彈藥存量，適時派遣補給船團支援前線！`
            : `太平洋艦隊總司令就任！本季聯席會議作戰目標為「攻佔 ${bases[usnOpTarget].name}」。善用美國工業產能、雷達科技與補給船團壓制敵軍！`,
        category: 'COUNCIL',
        read: false,
      },
    ],
    council: null,
    activeBattle: null,
    selectedBaseId: playerFaction === 'IJN' ? 'kure' : 'pearl_harbor',
    selectedFleetId: playerFaction === 'IJN' ? 'ijn_f1' : 'usn_f1',
    activePanel: 'NONE',
    winner: null,
  };
}
