import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { auth, callback, cmsOrigin } from '../lib/cms-oauth.mjs';

const origin = 'https://jtgroupbenin-git-migration-vercel-jetour-benin.vercel.app';
const env = { CMS_ORIGIN: origin, CMS_GIT_BRANCH: 'migration/vercel',
  VERCEL_ENV: 'preview', CMS_GITHUB_CLIENT_ID: 'fixture-id', CMS_GITHUB_CLIENT_SECRET: 'fixture-secret' };
const start = () => {
  const response = auth(new Request(origin + '/api/auth?provider=github&site_id=' + new URL(origin).hostname), env);
  return { response, redirect: new URL(response.headers.get('location')),
    cookie: response.headers.get('set-cookie').split(';')[0] };
};
const finish = (state, cookie) => new Request(origin + '/api/callback?code=fixture-code&state=' + state, { headers: { cookie } });
const neverFetch = () => { assert.fail('Unexpected network request'); };
test('preview branch cannot target main', () => assert.throws(() => cmsOrigin({ ...env, CMS_ORIGIN: 'https://jtgroupbenin.com', CMS_GIT_BRANCH: 'main' })));
test('missing credentials fail closed', () => assert.equal(auth(new Request(origin + '/api/auth'), { ...env, CMS_GITHUB_CLIENT_SECRET: '' }).status, 503));
test('wrong origin, provider and method rejected', () => {
  assert.equal(auth(new Request('https://example.com/api/auth'), env).status, 403);
  assert.equal(auth(new Request(origin + '/api/auth?provider=other'), env).status, 400);
  assert.equal(auth(new Request(origin + '/api/auth', { method: 'POST' }), env).status, 405);
});
test('redirect uses random state, PKCE and secure cookie', () => {
  const { response, redirect } = start();
  assert.equal(response.status, 302);
  assert.equal(redirect.origin, 'https://github.com');
  assert.equal(redirect.searchParams.get('scope'), 'public_repo');
  assert.equal(redirect.searchParams.get('redirect_uri'), origin + '/api/callback');
  assert.equal(redirect.searchParams.get('code_challenge_method'), 'S256');
  assert.notEqual(redirect.searchParams.get('state'), start().redirect.searchParams.get('state'));
  assert.match(response.headers.get('set-cookie'), /HttpOnly; Secure; SameSite=Lax/);
});
test('invalid state and tampered cookie rejected before token exchange', async () => {
  const { redirect, cookie } = start();
  for (const request of [finish('wrong-state', cookie), finish(redirect.searchParams.get('state'), cookie + 'x'), finish(redirect.searchParams.get('state'), '')]) {
    const result = await callback(request, env, neverFetch);
    assert.match(await result.text(), /authorization:github:error:/);
    assert.match(result.headers.get('set-cookie'), /Max-Age=0/);
  }
});
test('valid callback exchanges PKCE, checks write access and sends to exact opener only', async () => {
  const { redirect, cookie } = start();
  let n = 0;
  const result = await callback(finish(redirect.searchParams.get('state'), cookie), env, async (url, init) => {
    n++;
    if (n === 1) {
      assert.equal(url, 'https://github.com/login/oauth/access_token');
      assert.equal(createHash('sha256').update(init.body.get('code_verifier')).digest('base64url'), redirect.searchParams.get('code_challenge'));
      return Response.json({ access_token: 'fixture-token', token_type: 'bearer', scope: 'public_repo' });
    }
    assert.equal(url, 'https://api.github.com/repos/JtGroupBenin/jtgroupbenin');
    assert.equal(init.headers.Authorization, 'Bearer fixture-token');
    return Response.json({ full_name: 'JtGroupBenin/jtgroupbenin', permissions: { push: true } });
  });
  assert.equal(n, 2);
  const html = await result.text();
  assert.match(html, /authorization:github:success:/);
  assert.match(html, /fixture-token/);
  assert.match(html, /e.source!==opener\|\|e.origin!==origin/);
  assert.ok(html.includes(origin));
  assert.match(result.headers.get('content-security-policy'), /script-src 'nonce-/);
  assert.equal(result.headers.get('cache-control'), 'no-store');
});
test('account without repo write access never receives access token', async () => {
  const { redirect, cookie } = start();
  const result = await callback(finish(redirect.searchParams.get('state'), cookie), env, async url =>
    url.includes('access_token') ? Response.json({ access_token: 'fixture-token', token_type: 'bearer', scope: 'public_repo' })
      : Response.json({ full_name: 'JtGroupBenin/jtgroupbenin', permissions: { push: false } }));
  const html = await result.text();
  assert.match(html, /authorization:github:error:/);
  assert.doesNotMatch(html, /fixture-token/);
});
