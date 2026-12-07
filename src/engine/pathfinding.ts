import { Base } from '../types/game';

/**
 * Finds shortest sea-lane route from originBaseId to targetBaseId using BFS.
 * Returns array of base IDs excluding originBaseId, ending at targetBaseId.
 */
export function findSeaRoute(
  bases: Record<string, Base>,
  originBaseId: string,
  targetBaseId: string
): string[] {
  if (originBaseId === targetBaseId) return [];
  const visited = new Set<string>([originBaseId]);
  const queue: Array<{ id: string; path: string[] }> = [
    { id: originBaseId, path: [] },
  ];

  while (queue.length > 0) {
    const current = queue.shift()!;
    const base = bases[current.id];
    if (!base) continue;

    for (const neighborId of base.neighbors) {
      if (visited.has(neighborId)) continue;
      const nextPath = [...current.path, neighborId];
      if (neighborId === targetBaseId) {
        return nextPath;
      }
      visited.add(neighborId);
      queue.push({ id: neighborId, path: nextPath });
    }
  }

  // Fallback direct leg if disconnected
  return [targetBaseId];
}

export function getDistance(x1: number, y1: number, x2: number, y2: number): number {
  const dx = x2 - x1;
  const dy = y2 - y1;
  return Math.hypot(dx, dy);
}

export function estimateRouteDays(
  bases: Record<string, Base>,
  originBaseId: string,
  route: string[],
  fleetSpeedKnots: number
): number {
  if (route.length === 0) return 0;
  let totalDist = 0;
  let prev = bases[originBaseId];
  for (const id of route) {
    const next = bases[id];
    if (prev && next) {
      totalDist += getDistance(prev.x, prev.y, next.x, next.y);
    }
    prev = next;
  }
  const pixelsPerDay = Math.max(20, fleetSpeedKnots * 1.45);
  return Math.max(1, Math.ceil(totalDist / pixelsPerDay));
}
