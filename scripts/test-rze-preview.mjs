import fs from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { createRequire } from 'node:module';
const load = createRequire(import.meta.url);

const objects = new Map();
let cookie;
let now = 1700000000000;
const RealDate = Date;
class Clock extends RealDate { static now() { return now; } }
const blob = {
  get: async key => objects.has(key) ? { statusCode: 200, stream: new Response(objects.get(key)).body } : null,
  put: async (key, value, options) => {
    if (objects.has(key) && !options.allowOverwrite) throw Error('Already exists');
    objects.set(key, value);
  },
  del: async key => objects.delete(key),
};
const env = { RZE_PREVIEW_SESSION_SECRET: 'unit-test-secret-only' };
const out = {};
vm.runInNewContext(ts.transpileModule(fs.readFileSync('lib/rze-preview.ts', 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText, {
  exports: out, Buffer, Response, Date: Clock, process: { env }, require(name) {
    if (name === '@vercel/blob') return blob;
    if (name === 'next/headers') return { cookies: async () => ({ get: () => cookie ? { value: cookie } : undefined }) };
    return load(name);
  },
});
(async () => {
  const salt = 'local-test-salt';
  const hash = salt + ':' + crypto.scryptSync('local-test-password', salt, 64).toString('hex');
  assert(out.passwordMatches('local-test-password', hash));
  assert(!out.passwordMatches('wrong', hash));
  assert(!out.passwordMatches('local-test-password', undefined));
  assert.equal(await out.canView(null), false);
  assert.equal(await out.getSession(), null);
  const owner = { role: 'owner', expiresAt: now + 10000 };
  cookie = out.signSession(owner);
  assert.equal((await out.getSession()).role, 'owner');
  assert.equal(await out.canView(await out.getSession()), true);
  assert.equal(objects.size, 0, 'owner access must not start the client timer');
  assert.equal(out.verifySession(cookie + 'tampered'), null);
  const first = await out.startViewingWindow();
  now += 500;
  const concurrent = await Promise.all([out.startViewingWindow(), out.startViewingWindow()]);
  assert(concurrent.every(item => item.startedAt === first.startedAt));
  assert.equal(first.expiresAt - first.startedAt, 72 * 60 * 60 * 1000);
  cookie = out.signSession({ role: 'viewer', expiresAt: first.expiresAt });
  assert.equal(await out.canView(await out.getSession()), true);
  now = first.expiresAt;
  assert.equal(await out.getSession(), null, 'expired cookie must be rejected');
  assert.equal(await out.canView({ role: 'viewer', expiresAt: now + 1000 }), false, 'new cookie cannot reset an expired window');
  assert.equal((await out.startViewingWindow()).expiresAt, first.expiresAt);
  objects.set(out.videoPath, 'test video');
  assert.equal(await out.deleteExpiredVideo(), true);
  assert(!objects.has(out.videoPath));
  assert.equal(objects.size, 1, 'retain expiry record so client cannot restart access');
  objects.clear(); cookie = undefined;
  let issued;
  class ApiResponse extends Response {
    cookies = { set: (name, token, options) => { issued = { name, token, options }; } };
    static json(value, init) { return new ApiResponse(JSON.stringify(value), init); }
    static redirect(url, status) { return new ApiResponse(null, { status: typeof status === 'number' ? status : status.status, headers: { Location: String(url) } }); }
  }
  const access = {};
  vm.runInNewContext(ts.transpileModule(fs.readFileSync('app/api/sampleadscreative/rze-travel-tours/access/route.ts', 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText, {
    exports: access, Buffer, Response, Date: Clock, URL, URLSearchParams, process: { env }, require(name) {
      if (name === '@/lib/rze-preview') return out;
      if (name === 'next/server') return { NextResponse: ApiResponse };
      return load(name);
    },
  });
  const request = origin => new Request('https://example.test/api/access', { method: 'POST', headers: { Origin: origin, Accept: 'application/json' } });
  const granted = await access.POST(request('https://example.test'));
  assert.equal(granted.status, 200, 'public playback needs no password');
  assert.equal(out.verifySession(issued.token).role, 'viewer');
  assert(issued.options.httpOnly);
  const window = await out.readViewingWindow();
  now += 1000;
  assert.equal((await access.POST(request('https://example.test'))).status, 200);
  assert.equal((await out.readViewingWindow()).expiresAt, window.expiresAt);
  assert.equal((await access.POST(request('https://elsewhere.test'))).status, 403);
  now = window.expiresAt;
  assert.equal((await access.POST(request('https://example.test'))).status, 410);
  console.log('PASS: signed sessions, owner access, no-password playback grant, cross-origin rejection, fixed 72-hour window, repeated/concurrent access, expiry enforcement and cleanup. No live data or email used.');
})().catch(error => { console.error(error); process.exitCode = 1; });
