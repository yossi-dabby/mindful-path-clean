export type Env = (name: string) => string | undefined;
const futureNames = ['Starter', 'Pro', 'Advanced'] as const;
export type Tier = 'Premium' | typeof futureNames[number];
export type Plan = { name: Tier; productId: string; priceId: { month: string; year?: string } };
export type Mode = 'live' | 'sandbox';

export function required(read: Env, key: string) {
  const value = read(key)?.trim();
  if (!value) throw new Error('Missing ' + key);
  return value;
}
export function credentials(read: Env) {
  const environment = required(read, 'PADDLE_ENVIRONMENT');
  if (environment !== 'live' && environment !== 'sandbox') throw new Error('Invalid PADDLE_ENVIRONMENT');
  const apiKey = required(read, 'PADDLE_API_KEY');
  if (!apiKey.startsWith(environment === 'live' ? 'pdl_live_apikey_' : 'pdl_sdbx_apikey_')) {
    throw new Error('Wrong Paddle API key environment');
  }
  return { environment: environment as Mode, apiKey };
}
export function settings(read: Env) {
  const { environment } = credentials(read);
  const token = required(read, 'PADDLE_CLIENT_TOKEN');
  if (!token.startsWith(environment === 'live' ? 'live_' : 'test_')) throw new Error('Wrong Paddle token environment');
  // The multi-tier prototype is never a valid live catalog. Ignore all
  // legacy tier identifiers when resolving the monthly launch offer.
  const mode = read('PADDLE_CATALOG')?.trim() || 'premium';
  const prototype = mode === 'sandbox-tiers' && environment === 'sandbox';
  if (!prototype && mode !== 'premium') throw new Error('Invalid Paddle catalog for environment');
  const names: readonly Tier[] = prototype ? futureNames : ['Premium'];
  const ids = new Set<string>();
  const catalog: Plan[] = names.map(name => {
    const field = (suffix: string) => {
      const id = required(read, 'PADDLE_' + name.toUpperCase() + '_' + suffix);
      const format = suffix === 'PRODUCT' ? /^pro_[a-z0-9]{26}$/ : /^pri_[a-z0-9]{26}$/;
      if (ids.has(id) || !format.test(id)) throw new Error('Invalid or duplicate Paddle catalog id');
      ids.add(id);
      return id;
    };
    return { name, productId: field('PRODUCT'),
      priceId: { month: field('MONTH'), ...(prototype && { year: field('YEAR') }) } };
  });
  const tiers = prototype ? required(read, 'PADDLE_ANALYTICS_TIERS') : 'Premium';
  const analytics = tiers === 'none' ? [] : tiers.split(',').map(n => n.trim());
  if (analytics.some(name => !names.some(n => n === name))) throw new Error('Invalid Paddle entitlement mapping');
  return { environment, token, catalog, analytics, mode };
}
export type Settings = ReturnType<typeof settings>;

export function countryCode(headers: Headers, read: Env) {
  const header = read('PADDLE_COUNTRY_HEADER')?.toLowerCase();
  if (!header || !['x-vercel-ip-country', 'cf-ipcountry', 'cloudfront-viewer-country'].includes(header)) return undefined;
  return validCountry(headers.get(header));
}
export function validCountry(input: unknown) {
  const code = typeof input === 'string' ? input.trim().toUpperCase() : '';
  // A missing or unknown location belongs to Paddle's IP detection.
  const iso = 'AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS YE YT ZA ZM ZW';
  return code && iso.split(' ').includes(code) ? code : undefined;
}
