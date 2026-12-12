export const EMERGENCY_REGION_STORAGE_KEY = 'mindful_path_emergency_region_v1';

export const SUPPORTED_EMERGENCY_REGIONS = Object.freeze([
  'US',
  'IL',
  'ES',
  'FR',
  'DE',
  'IT',
  'PT',
]);

const SUPPORTED_EMERGENCY_REGION_SET = new Set(SUPPORTED_EMERGENCY_REGIONS);

// Explicit country selection only. These are contact channels, not
// interchangeable telephone and text numbers. See docs/p5-crisis-visibility-2026-12-12.md.
const phone = (name, number, href) => Object.freeze({ name, number, href: 'tel:' + href });
const text = (name, number, href) => Object.freeze({ name, number, href });
const region = (code, emergency, hotline, textSupport = null) => Object.freeze({
  region: code, emergency: Object.freeze(emergency), hotline, textSupport,
});
const euEmergency = () => [phone('112', '112', '112')];

export const EMERGENCY_RESOURCES_BY_REGION = Object.freeze({
  US: region('US', [phone('911', '911', '911')],
    phone('988 Suicide & Crisis Lifeline', '988', '988'),
    text('988 Suicide & Crisis Lifeline', '988', 'sms:988')),
  IL: region('IL', [
    phone('מגן דוד אדום / Magen David Adom', '101', '101'),
    phone('משטרת ישראל / Israel Police', '100', '100'),
  ], phone('ער״ן / ERAN', '1201', '1201'),
    text('ער״ן / ERAN · WhatsApp', '052-8451201', 'https://wa.me/972528451201')),
  ES: region('ES', euEmergency(), phone('Línea 024', '024', '024')),
  FR: region('FR', euEmergency(), phone('Prévention du suicide', '3114', '3114')),
  DE: region('DE', euEmergency(), phone('TelefonSeelsorge', '116 123', '116123')),
  IT: region('IT', euEmergency(), phone('Telefono Amico Italia', '02 2327 2327', '0223272327')),
  PT: region('PT', euEmergency(), phone('SNS 24 · Aconselhamento psicológico (opção 4)', '808 24 24 24', '808242424')),
});

function getDefaultStorage() {
  if (typeof window === 'undefined') {
    return null;
  }

  try {
    return window.localStorage ?? null;
  } catch {
    return null;
  }
}

export function normalizeEmergencyRegion(value) {
  if (typeof value !== 'string') {
    return null;
  }

  const normalized = value.trim().toUpperCase();
  if (!/^[A-Z]{2}$/.test(normalized)) {
    return null;
  }

  return SUPPORTED_EMERGENCY_REGION_SET.has(normalized) ? normalized : null;
}

export function readStoredEmergencyRegion(storage = getDefaultStorage()) {
  if (!storage || typeof storage.getItem !== 'function') {
    return null;
  }

  try {
    return normalizeEmergencyRegion(storage.getItem(EMERGENCY_REGION_STORAGE_KEY));
  } catch {
    return null;
  }
}

export function writeStoredEmergencyRegion(storageOrRegion = getDefaultStorage(), region) {
  const usesInjectedStorage = arguments.length > 1;
  const storage = usesInjectedStorage ? storageOrRegion : getDefaultStorage();
  const normalized = normalizeEmergencyRegion(usesInjectedStorage ? region : storageOrRegion);
  if (!normalized || !storage || typeof storage.setItem !== 'function') {
    return null;
  }

  try {
    storage.setItem(EMERGENCY_REGION_STORAGE_KEY, normalized);
    return normalized;
  } catch {
    return null;
  }
}

export function clearStoredEmergencyRegion(storage = getDefaultStorage()) {
  if (!storage || typeof storage.removeItem !== 'function') {
    return null;
  }

  try {
    storage.removeItem(EMERGENCY_REGION_STORAGE_KEY);
  } catch {
    return null;
  }

  return null;
}

export function getEmergencyResources(region) {
  const normalized = normalizeEmergencyRegion(region);
  return normalized ? EMERGENCY_RESOURCES_BY_REGION[normalized] ?? null : null;
}
