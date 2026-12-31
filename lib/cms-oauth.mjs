import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';

const REPO = 'JtGroupBenin/jtgroupbenin';
const ORIGINS = {
  'https://jtgroupbenin-git-migration-vercel-jetour-benin.vercel.app': 'migration/vercel',
  'https://jtgroupbenin.com': 'main',
};
const COOKIE = '__Host-jtgroup-cms-oauth';
const TTL = 600;
const random = () => randomBytes(32).toString('base64url');
const equal = (a, b) => typeof a === 'string' && typeof b === 'string' &&
  Buffer.byteLength(a) === Buffer.byteLength(b) && timingSafeEqual(Buffer.from(a), Buffer.from(b));

export function cmsOrigin(env = process.env) {
  const origin = env.CMS_ORIGIN, branch = env.CMS_GIT_BRANCH;
  if (!Object.hasOwn(ORIGINS, origin) || ORIGINS[origin] !== branch ||
      (env.VERCEL_ENV === 'preview' && branch !== 'migration/vercel') ||
      (env.VERCEL_ENV === 'production' && branch !== 'main') ||
      (env.VERCEL_GIT_COMMIT_REF && env.VERCEL_GIT_COMMIT_REF !== branch)) {
    throw new Error('Invalid CMS origin/branch configuration');
  }
  return { origin, branch };
}

function config(env) {
  try {
    const { origin } = cmsOrigin(env);
    const clientId = env.CMS_GITHUB_CLIENT_ID, secret = env.CMS_GITHUB_CLIENT_SECRET;
    if (!clientId || !secret) return null;
    return { origin, clientId, secret, redirect: origin + '/api/callback' };
  } catch { return null; }
}
const headers = { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow',
  'Referrer-Policy': 'no-referrer', 'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'DENY' };
const cookie = (value, age = TTL) => COOKIE + '=' + value + '; Max-Age=' + age + '; Path=/; HttpOnly; Secure; SameSite=Lax';
const sign = (payload, key) => createHmac('sha256', key).update(payload).digest('base64url');
function pack(value, key) {
  const data = Buffer.from(JSON.stringify(value)).toString('base64url');
  return data + '.' + sign(data, key);
}
function unpack(request, key) {
  const value = (request.headers.get('cookie') || '').split(/;\s*/).find(s => s.startsWith(COOKIE + '='))?.slice(COOKIE.length + 1);
  if (!value || value.length > 1024) return null;
  const [data, sig, ...rest] = value.split('.');
  if (rest.length || !data || !equal(sig, sign(data, key))) return null;
  try {
    const result = JSON.parse(Buffer.from(data, 'base64url').toString('utf8'));
    const age = Date.now() - result.time;
    return Number.isFinite(age) && age >= 0 && age <= TTL * 1000 &&
      typeof result.state === 'string' && typeof result.verifier === 'string' ? result : null;
  } catch { return null; }
}
const plain = (text, status, extra = {}) => new Response(text, { status, headers: {
  ...headers, 'Content-Type': 'text/plain; charset=utf-8', ...extra } });
const jsString = value => JSON.stringify(value).replace(/[<>&\u2028\u2029]/g, char => '\\u' + char.charCodeAt(0).toString(16).padStart(4, '0'));
function popup(c, data, failed = false) {
  const nonce = random();
  const message = 'authorization:github:' + (failed ? 'error:' : 'success:') + JSON.stringify(data);
  const html = '<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>Connexion | JT GROUP</title></head><body><p>' +
    (failed ? 'Connexion refusée. Fermez cette fenêtre et réessayez.' : 'Connexion autorisée. Vous pouvez fermer cette fenêtre.') +
    '</p><script nonce="' + nonce + '">(() => {const origin=' + jsString(c.origin) + ', message=' + jsString(message) +
    ';const opener=window.opener;if(!opener)return;window.addEventListener("message",function receive(e){if(e.source!==opener||e.origin!==origin||e.data!=="authorizing:github")return;window.removeEventListener("message",receive);opener.postMessage(message,origin);});opener.postMessage("authorizing:github",origin);})();</script></body></html>';
  return new Response(html, { headers: { ...headers, 'Content-Type': 'text/html; charset=utf-8',
    'Set-Cookie': cookie('', 0), 'Content-Security-Policy': "default-src 'none'; script-src 'nonce-" + nonce + "'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'" } });
}
const denied = c => popup(c, { message: 'Connexion GitHub refusée ou expirée. Réessayez avec un compte autorisé.' }, true);
function requestConfig(request, env) {
  const c = config(env);
  if (!c) return { failure: plain('Connexion CMS non configurée.', 503) };
  if (request.method !== 'GET') return { failure: plain('Méthode non autorisée.', 405, { Allow: 'GET' }) };
  const url = new URL(request.url);
  if (url.origin !== c.origin) return { failure: plain('Utilisez l’adresse officielle du portail.', 403) };
  return { c, url };
}
export function auth(request, env = process.env) {
  const { c, url, failure } = requestConfig(request, env);
  if (failure) return failure;
  if (url.searchParams.get('provider') !== 'github' || url.searchParams.get('site_id') !== new URL(c.origin).hostname)
    return plain('Requête de connexion invalide.', 400);
  const state = random(), verifier = random();
  const github = new URL('https://github.com/login/oauth/authorize');
  github.search = new URLSearchParams({ client_id: c.clientId, redirect_uri: c.redirect, state,
    code_challenge: createHash('sha256').update(verifier).digest('base64url'), code_challenge_method: 'S256',
    scope: 'public_repo', allow_signup: 'false' });
  return new Response(null, { status: 302, headers: { ...headers, Location: github.href,
    'Set-Cookie': cookie(pack({ state, verifier, time: Date.now() }, c.secret)) } });
}
export async function callback(request, env = process.env, fetcher = fetch) {
  const { c, url, failure } = requestConfig(request, env);
  if (failure) return failure;
  const state = unpack(request, c.secret);
  const code = url.searchParams.get('code');
  if (!state || !equal(state.state, url.searchParams.get('state')) || !code || url.searchParams.has('error'))
    return denied(c);
  try {
    const response = await fetcher('https://github.com/login/oauth/access_token', {
      method: 'POST', headers: { Accept: 'application/json', 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ client_id: c.clientId, client_secret: c.secret, code,
        redirect_uri: c.redirect, code_verifier: state.verifier }), signal: AbortSignal.timeout(10000), redirect: 'error',
    });
    if (!response.ok) return denied(c);
    const token = await response.json();
    if (typeof token.access_token !== 'string' || !token.access_token ||
        token.token_type?.toLowerCase() !== 'bearer' ||
        !String(token.scope || '').split(/[ ,]+/).includes('public_repo')) return denied(c);
    const repoResponse = await fetcher('https://api.github.com/repos/' + REPO, {
      headers: { Accept: 'application/vnd.github+json', Authorization: 'Bearer ' + token.access_token,
        'User-Agent': 'JT-GROUP-CMS', 'X-GitHub-Api-Version': '2022-11-28' },
      signal: AbortSignal.timeout(10000), redirect: 'error',
    });
    if (!repoResponse.ok) return denied(c);
    const repo = await repoResponse.json();
    if (repo.full_name?.toLowerCase() !== REPO.toLowerCase() || repo.permissions?.push !== true) return denied(c);
    return popup(c, { token: token.access_token, provider: 'github' });
  } catch { return denied(c); }
}
