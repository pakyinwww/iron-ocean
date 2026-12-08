import i18n from './index';
import type {
  Admiral,
  Base,
  Faction,
  Fleet,
  FleetMission,
  ScenarioDefinition,
  Ship,
  ShipBlueprint,
  ShipClass,
  StrategicOperation,
  TechNode,
} from '../types/game';

export function getFactionName(faction: Faction): string {
  return i18n.t(`factions.${faction}.name`, { defaultValue: faction });
}

export function getFactionShortName(faction: Faction): string {
  return i18n.t(`factions.${faction}.shortName`, { defaultValue: faction });
}

export function getShipClassLabel(shipClass: ShipClass): string {
  return i18n.t(`shipClasses.${shipClass}`, { defaultValue: shipClass });
}

export function getMissionLabel(mission: FleetMission, long = false): string {
  const ns = long ? 'missionsLong' : 'missions';
  return i18n.t(`${ns}.${mission}`, { defaultValue: mission });
}

export function getWeatherLabel(weather: 'CLEAR' | 'CLOUDY' | 'SQUALL'): string {
  return i18n.t(`weather.${weather}`, { defaultValue: weather });
}

export function getBaseName(base: Pick<Base, 'id' | 'name'>): string {
  return i18n.t(`bases.${base.id}.name`, { defaultValue: base.name });
}

export function getBaseRegion(base: Pick<Base, 'id' | 'region'>): string {
  return i18n.t(`bases.${base.id}.region`, { defaultValue: base.region });
}

export function getFleetName(fleet: Pick<Fleet, 'id' | 'name'>): string {
  return i18n.t(`fleets.${fleet.id}`, { defaultValue: fleet.name });
}

export function getShipName(ship: Pick<Ship, 'name'>): string {
  return getShipNameByString(ship.name);
}

export function getShipNameByString(name: string): string {
  if (i18n.language === 'zh-Hant') return name;
  return i18n.t(`ships.${name}`, {
    defaultValue: name,
  });
}

export function getBlueprintName(bp: Pick<ShipBlueprint, 'id' | 'name'>): string {
  return i18n.t(`blueprints.${bp.id}.name`, { defaultValue: bp.name });
}

export function getBlueprintClassName(bp: Pick<ShipBlueprint, 'id' | 'className'>): string {
  return i18n.t(`blueprints.${bp.id}.className`, { defaultValue: bp.className });
}

export function getShipClassName(ship: Pick<Ship, 'blueprintId' | 'className'>): string {
  return i18n.t(`blueprints.${ship.blueprintId}.className`, { defaultValue: ship.className });
}

export function getAdmiralName(admiral: Pick<Admiral, 'id' | 'name'>): string {
  return i18n.t(`admirals.${admiral.id}.name`, { defaultValue: admiral.name });
}

export function getAdmiralRank(admiral: Pick<Admiral, 'id' | 'rank'>): string {
  return i18n.t(`admirals.${admiral.id}.rank`, { defaultValue: admiral.rank });
}

export function getAdmiralBio(admiral: Pick<Admiral, 'id' | 'bio'>): string {
  return i18n.t(`admirals.${admiral.id}.bio`, { defaultValue: admiral.bio });
}

export function getTechName(node: Pick<TechNode, 'id' | 'name'>): string {
  return i18n.t(`tech.${node.id}.name`, { defaultValue: node.name });
}

export function getTechDescription(node: Pick<TechNode, 'id' | 'description'>): string {
  return i18n.t(`tech.${node.id}.description`, { defaultValue: node.description });
}

export function getScenarioTitle(sc: Pick<ScenarioDefinition, 'id' | 'title'>): string {
  return i18n.t(`scenarios.${sc.id}.title`, { defaultValue: sc.title });
}

export function getScenarioSubtitle(sc: Pick<ScenarioDefinition, 'id' | 'subtitle'>): string {
  return i18n.t(`scenarios.${sc.id}.subtitle`, { defaultValue: sc.subtitle });
}

export function getScenarioDescription(sc: Pick<ScenarioDefinition, 'id' | 'description'>): string {
  return i18n.t(`scenarios.${sc.id}.description`, { defaultValue: sc.description });
}

export function getScenarioDifficulty(
  sc: Pick<ScenarioDefinition, 'id' | 'difficultyLabel'>
): string {
  return i18n.t(`scenarios.${sc.id}.difficultyLabel`, { defaultValue: sc.difficultyLabel });
}

export function getOperationTitle(
  op: StrategicOperation,
  bases: Record<string, Base>
): string {
  const target = bases[op.targetBaseId];
  if (op.type === 'CAPTURE' && target) {
    return i18n.t('hud.opCapture', { base: getBaseName(target) });
  }
  return op.title;
}
