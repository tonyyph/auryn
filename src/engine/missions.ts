import { seededRng } from './rng';
import type { MoveResult } from './types';

/**
 * Daily missions: three small goals a day, the same three for every player, refreshed at
 * local midnight. Progress counts in any mode (classic or daily challenge).
 */
export type MissionKind = 'tile' | 'combo' | 'score' | 'merges' | 'daily' | 'aurora';

export interface Mission {
  id: string;
  kind: MissionKind;
  target: number;
}

export const MISSION_POOL: readonly Mission[] = [
  { id: 'tile256', kind: 'tile', target: 256 },
  { id: 'tile512', kind: 'tile', target: 512 },
  { id: 'tile1024', kind: 'tile', target: 1024 },
  { id: 'combo3', kind: 'combo', target: 3 },
  { id: 'score5k', kind: 'score', target: 5000 },
  { id: 'score10k', kind: 'score', target: 10000 },
  { id: 'merges100', kind: 'merges', target: 100 },
  { id: 'merges250', kind: 'merges', target: 250 },
  { id: 'daily', kind: 'daily', target: 1 },
  { id: 'aurora', kind: 'aurora', target: 1 },
];

export const MISSIONS_PER_DAY = 3;

export interface MissionsState {
  /** The day these missions belong to (YYYY-MM-DD). */
  key: string;
  ids: string[];
  progress: Record<string, number>;
}

const byId = new Map(MISSION_POOL.map((m) => [m.id, m]));
export const missionById = (id: string) => byId.get(id);

function seedOf(key: string): number {
  let h = 0x811c9dc5;
  for (const ch of `auryn-missions:${key}`) {
    h ^= ch.charCodeAt(0);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** Three missions of three different kinds, picked from the day alone. */
export function missionsFor(key: string): MissionsState {
  const rng = seededRng(seedOf(key));
  const pool = [...MISSION_POOL];
  const ids: string[] = [];
  const kinds = new Set<MissionKind>();
  while (ids.length < MISSIONS_PER_DAY && pool.length > 0) {
    const m = pool.splice(Math.floor(rng() * pool.length), 1)[0];
    if (kinds.has(m.kind)) continue;
    kinds.add(m.kind);
    ids.push(m.id);
  }
  return { key, ids, progress: {} };
}

/** Today's missions, keeping progress if `state` is already today's. */
export const missionsToday = (state: MissionsState | null, key: string): MissionsState => (state && state.key === key ? state : missionsFor(key));

export const isDone = (state: MissionsState, id: string) => (state.progress[id] ?? 0) >= (missionById(id)?.target ?? Infinity);

export type MissionEvent = { type: 'move'; result: MoveResult } | { type: 'daily' } | { type: 'aurora' };

function measure(kind: MissionKind, current: number, e: MissionEvent): number {
  if (e.type === 'daily') return kind === 'daily' ? 1 : current;
  if (e.type === 'aurora') return kind === 'aurora' ? 1 : current;
  const { merges, after } = e.result;
  switch (kind) {
    case 'tile':
      return Math.max(current, ...merges.map((m) => m.value));
    case 'combo':
      return Math.max(current, merges.length);
    case 'score':
      return Math.max(current, after.score);
    case 'merges':
      return current + merges.length;
    default:
      return current;
  }
}

/** Applies one event. Returns the new state and the ids that this event completed. */
export function trackMissions(state: MissionsState, e: MissionEvent): { state: MissionsState; completed: string[] } {
  const completed: string[] = [];
  let progress = state.progress;
  for (const id of state.ids) {
    const m = missionById(id);
    if (!m || isDone(state, id)) continue;
    const before = state.progress[id] ?? 0;
    const after = measure(m.kind, before, e);
    if (after === before) continue;
    if (progress === state.progress) progress = { ...state.progress };
    progress[id] = Math.min(after, m.target);
    if (after >= m.target) completed.push(id);
  }
  return { state: progress === state.progress ? state : { ...state, progress }, completed };
}
