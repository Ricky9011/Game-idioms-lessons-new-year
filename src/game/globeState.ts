import {
  DEFAULT_STUDENTS,
  ITEM_IDS,
  type ClassroomRoster,
  type FixedMap,
  type FluffMood,
  type ItemId,
  type ParticipantCount,
} from '../types/snowGlobe';

export function createInitialFixedMap(): FixedMap {
  return {
    1: false,
    2: false,
    3: false,
    4: false,
    5: false,
    6: false,
  };
}

export function createAllFixedMap(): FixedMap {
  return {
    1: true,
    2: true,
    3: true,
    4: true,
    5: true,
    6: true,
  };
}

export function toggleItemInMap(map: FixedMap, id: ItemId): FixedMap {
  return {
    ...map,
    [id]: !map[id],
  };
}

export function setItemInMap(map: FixedMap, id: ItemId, value: boolean): FixedMap {
  return {
    ...map,
    [id]: value,
  };
}

export function countFixedItems(map: FixedMap): number {
  return ITEM_IDS.reduce((count, id) => count + (map[id] ? 1 : 0), 0);
}

export function areAllItemsFixed(map: FixedMap): boolean {
  return ITEM_IDS.every((id) => map[id]);
}

export function computeFluffMood(
  fixed: FixedMap,
  isTalking: boolean,
  partyOn: boolean
): FluffMood {
  if (isTalking) return 'talking';
  if (partyOn) return 'party';
  const fixedCount = countFixedItems(fixed);
  if (fixed[2] && fixedCount >= 1) return 'happy';
  return 'confused';
}

export function clampParticipantCount(raw: unknown): ParticipantCount {
  const n = typeof raw === 'number' ? Math.round(raw) : Number(raw);
  if (n <= 1) return 1;
  if (n === 2) return 2;
  if (n === 3) return 3;
  return 4;
}

export function normalizeStudentsList(
  input: unknown,
  defaultNames: readonly string[] = DEFAULT_STUDENTS
): string[] {
  if (!Array.isArray(input)) {
    return [...defaultNames].slice(0, 4);
  }
  const result: string[] = [];
  for (let i = 0; i < 4; i++) {
    const raw = input[i];
    if (typeof raw === 'string' && raw.trim().length > 0) {
      result.push(raw.slice(0, 32));
    } else {
      result.push(defaultNames[i] ?? DEFAULT_STUDENTS[i]);
    }
  }
  return result;
}

export function normalizeClassroomRoster(
  input: unknown,
  defaultNames: readonly string[] = DEFAULT_STUDENTS
): ClassroomRoster {
  if (input && typeof input === 'object' && !Array.isArray(input)) {
    const rec = input as { count?: unknown; names?: unknown };
    const count = clampParticipantCount(rec.count ?? 4);
    const all4 = normalizeStudentsList(rec.names, defaultNames);
    return {
      count,
      names: all4.slice(0, count),
    };
  }
  if (Array.isArray(input)) {
    const count = clampParticipantCount(input.length || 4);
    const all4 = normalizeStudentsList(input, defaultNames);
    return {
      count,
      names: all4.slice(0, count),
    };
  }
  return {
    count: 4,
    names: [...defaultNames].slice(0, 4),
  };
}

export function formatWinnerDisplayName(rawName: string): string {
  const trimmed = rawName.trim();
  return trimmed.length > 0 ? trimmed : 'Super Star';
}

export function shouldAutostartFromSearch(search: string): boolean {
  const params = new URLSearchParams(search);
  return params.get('autostart') === '1';
}

export function parseItemKey(key: string): ItemId | null {
  if (key === '1') return 1;
  if (key === '2') return 2;
  if (key === '3') return 3;
  if (key === '4') return 4;
  if (key === '5') return 5;
  if (key === '6') return 6;
  return null;
}

export type FluffSpeechMood = 'playful' | 'oops' | 'celebrate';

export function classifyFluffSpeechMood(text: string): FluffSpeechMood {
  const lower = text.toLowerCase();
  if (
    /\b(hooray|yay|brilliant|fantastic|happy new year|congratulations|well done|lovely|hero|high five|hurra|excelente|genial|fantástico|felicidades|feliz año nuevo|muy bien|oba|parabéns|incrível|maravilhoso|feliz ano novo|muito bem)\b/.test(
      lower
    )
  ) {
    return 'celebrate';
  }
  if (
    /\b(uh-oh|oh dear|oh no|oh my goodness|oops|mixed up|upside down|silly|broken|where is the snow|ay no|uy|al revés|mezclado|equivocado|error|ai não|ops|cabeça para baixo|misturado|quebradas|errado)\b/.test(
      lower
    )
  ) {
    return 'oops';
  }
  return 'playful';
}
