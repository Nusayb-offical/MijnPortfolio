// The central service checks the Access signature and the specific application for this origin.
export const site = 'https://nusayb-presskit.serenemagpie3.chatgpt.site';
export const origin = 'https://nusayb.com';
export const legacyOrigin = 'https://mijnportfolio.nusaybkamil.workers.dev';
// The two names share one Access application. Do not trust sibling subdomains.
export const acceptsOrigin = value => value === origin || value === legacyOrigin;
export const durations = Object.freeze({
  'lets-fly': 27, 'here-for-you': 16, 'lock-the-door': 20, 'stralen-in-de-ruimte': 19
});
export function isPreviewBody(route,x) {
  if (!x || Array.isArray(x) || !Object.hasOwn(durations,x.slug) ||
      typeof x.slug !== 'string' || typeof x.client !== 'string' ||
      !/^04[0-9a-f]{128}$/.test(x.client)) return false;
  if (route === '/api/listen') return Object.keys(x).length === 2;
  return route === '/api/part' && Object.keys(x).length === 6 &&
    Number.isSafeInteger(x.expires) &&
    typeof x.mac === 'string' && /^[a-f0-9]{64}$/.test(x.mac) &&
    typeof x.nonce === 'string' && /^[a-f0-9]{32}$/.test(x.nonce) &&
    Number.isInteger(x.part) && x.part >= 0 && x.part < Math.ceil(durations[x.slug]/4);
}
