import type { Persona } from '../data/errors';

export interface AchievementsState {
  unlocked: string[];
  personas: Persona[];
  sessionCount: number;
  dramaCount: number;
  totalCount: number;
}

const VALID_PERSONAS: ReadonlySet<Persona> = new Set([
  'therapist',
  'drama',
  'genz',
  'shakespeare',
  'corporate',
]);

export const ACHIEVEMENTS_STORAGE_KEY = 'et_achievements';
export const GLOBAL_COUNT_STORAGE_KEY = 'et_globalCount';

const EMPTY_ACHIEVEMENTS: AchievementsState = {
  unlocked: [],
  personas: [],
  sessionCount: 0,
  dramaCount: 0,
  totalCount: 0,
};

function sanitizeNonNegativeInt(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0
    ? Math.floor(value)
    : 0;
}

export function parseAchievementsState(raw: string | null): AchievementsState {
  if (!raw) return { ...EMPTY_ACHIEVEMENTS, unlocked: [], personas: [] };
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { ...EMPTY_ACHIEVEMENTS, unlocked: [], personas: [] };
    }
    const record = parsed as Record<string, unknown>;
    const unlocked = Array.isArray(record.unlocked)
      ? record.unlocked.filter((item): item is string => typeof item === 'string' && item.length > 0 && item.length <= 64)
      : [];
    const personas = Array.isArray(record.personas)
      ? record.personas.filter((item): item is Persona => typeof item === 'string' && VALID_PERSONAS.has(item as Persona))
      : [];
    return {
      unlocked: Array.from(new Set(unlocked)),
      personas: Array.from(new Set(personas)),
      sessionCount: sanitizeNonNegativeInt(record.sessionCount),
      dramaCount: sanitizeNonNegativeInt(record.dramaCount),
      totalCount: sanitizeNonNegativeInt(record.totalCount),
    };
  } catch {
    return { ...EMPTY_ACHIEVEMENTS, unlocked: [], personas: [] };
  }
}

export function loadAchievementsState(): AchievementsState {
  try {
    return parseAchievementsState(localStorage.getItem(ACHIEVEMENTS_STORAGE_KEY));
  } catch {
    return { ...EMPTY_ACHIEVEMENTS, unlocked: [], personas: [] };
  }
}

export function saveAchievementsState(state: AchievementsState): void {
  try {
    localStorage.setItem(ACHIEVEMENTS_STORAGE_KEY, JSON.stringify(state));
  } catch {
    /* noop */
  }
}

export function parseGlobalCount(raw: string | null): number {
  if (!raw) return 0;
  const parsed = Number.parseInt(raw.trim(), 10);
  if (!Number.isFinite(parsed) || parsed < 0) return 0;
  return parsed;
}

export function loadGlobalCount(): number {
  try {
    return parseGlobalCount(localStorage.getItem(GLOBAL_COUNT_STORAGE_KEY));
  } catch {
    return 0;
  }
}

export function saveGlobalCount(n: number): void {
  try {
    localStorage.setItem(GLOBAL_COUNT_STORAGE_KEY, String(Math.max(0, Math.floor(n))));
  } catch {
    /* noop */
  }
}
