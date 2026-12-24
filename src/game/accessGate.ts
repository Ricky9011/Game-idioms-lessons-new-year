export const ACCESS_UNLOCK_STORAGE_KEY = 'fluff_digital_kit_unlocked_v1';
export const DEFAULT_ACCESS_CODES: readonly string[] = ['FLUFF2026', 'NAVIDAD2026'];

export function normalizeAccessCode(raw: string): string {
  return raw
    .trim()
    .toUpperCase()
    .replace(/[\s_-]+/g, '');
}

export function parseAcceptedAccessCodes(rawEnv?: string): string[] {
  if (!rawEnv || !rawEnv.trim()) {
    return [...DEFAULT_ACCESS_CODES];
  }
  const parsed = rawEnv
    .split(',')
    .map((part) => normalizeAccessCode(part))
    .filter((code) => code.length >= 3);
  return parsed.length > 0 ? Array.from(new Set(parsed)) : [...DEFAULT_ACCESS_CODES];
}

export function isValidAccessCode(
  input: string,
  acceptedCodes: readonly string[] = DEFAULT_ACCESS_CODES
): boolean {
  const normalized = normalizeAccessCode(input);
  if (!normalized) return false;
  return acceptedCodes.some((code) => normalizeAccessCode(code) === normalized);
}

export function extractAccessCodeFromSearch(search: string = ''): string | null {
  const params = new URLSearchParams(search.startsWith('?') ? search : `?${search}`);
  const raw = params.get('code') ?? params.get('key') ?? params.get('clave');
  if (!raw || !raw.trim()) return null;
  return raw.trim();
}

export function stripAccessCodeFromUrl(href: string): string {
  try {
    const url = new URL(href);
    url.searchParams.delete('code');
    url.searchParams.delete('key');
    url.searchParams.delete('clave');
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return href;
  }
}

export function shouldRequireAccessGate(options: {
  isSingleLanguageEdition: boolean;
  envRequire?: string;
}): boolean {
  // Wife's English-only classroom edition (?mode=english) bypasses the PDF buyer gate
  if (options.isSingleLanguageEdition) {
    return false;
  }
  const normalized = (options.envRequire ?? 'true').trim().toLowerCase();
  if (normalized === 'false' || normalized === '0' || normalized === 'off' || normalized === 'no') {
    return false;
  }
  return true;
}

export function readUnlockedFlag(storage: Pick<Storage, 'getItem'> | null | undefined): boolean {
  if (!storage) return false;
  try {
    return storage.getItem(ACCESS_UNLOCK_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

export function writeUnlockedFlag(storage: Pick<Storage, 'setItem'> | null | undefined): void {
  if (!storage) return;
  try {
    storage.setItem(ACCESS_UNLOCK_STORAGE_KEY, '1');
  } catch {
    // Ignore storage quota / iframe restrictions
  }
}

export function isCreatorKitMode(search: string = ''): boolean {
  const params = new URLSearchParams(search.startsWith('?') ? search : `?${search}`);
  return params.get('creator') === 'kit';
}
