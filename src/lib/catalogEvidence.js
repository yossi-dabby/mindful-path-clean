/* global __S2_V8_BUILD_SHA__, __S2_V8_BUILD_TIMESTAMP__ */
// DOM-only evidence for QA. No progress, filters, account data or telemetry.
// Keep the full ordered pairs so equal counts or renamed items can't mask drift.
export function catalogEvidence(source, locale, pairs) {
  const build = typeof __S2_V8_BUILD_SHA__ === 'string' ? __S2_V8_BUILD_SHA__ : 'test';
  const stamp = typeof __S2_V8_BUILD_TIMESTAMP__ === 'string' ? __S2_V8_BUILD_TIMESTAMP__ : '';
  return {
    'data-catalog-version': [build, stamp].join('/'),
    'data-catalog-source': source,
    'data-catalog-locale': locale,
    'data-catalog-items': JSON.stringify(pairs),
  };
}