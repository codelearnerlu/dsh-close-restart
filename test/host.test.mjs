import assert from 'node:assert/strict';
import test from 'node:test';

import { apply, inject } from '../index.js';

const TOKEN_PATH = '/dsh-close-restart/token';
const ACTION_PATH = '/dsh-close-restart/action';
const TOKEN_HEADER = 'x-dsh-close-restart-token';

function response() {
  return {
    statusCode: undefined,
    headers: undefined,
    body: undefined,
    writeHead(status, headers) {
      this.statusCode = status;
      this.headers = headers;
    },
    end(body = '') {
      this.body = String(body);
    },
  };
}

function request({ method = 'GET', address = '127.0.0.1', headers = {}, body } = {}) {
  return {
    method,
    headers,
    socket: { remoteAddress: address },
    async *[Symbol.asyncIterator]() {
      if (body !== undefined) yield Buffer.from(body);
    },
  };
}

function mount() {
  const routes = new Map();
  const cleanups = [];
  const webServer = {
    register(route) {
      assert.equal(routes.has(route.path), false, `duplicate route ${route.path}`);
      routes.set(route.path, route);
      return () => { routes.delete(route.path); };
    },
  };
  const ctx = {
    get(name) {
      return name === 'webServer' ? webServer : undefined;
    },
    effect(setup) {
      const cleanup = setup();
      cleanups.push(cleanup);
      return cleanup;
    },
  };
  apply(ctx);
  return {
    routes,
    dispose() {
      for (const cleanup of cleanups) cleanup?.();
    },
  };
}

async function dispatch(route, req) {
  const res = response();
  await route.handler(req, res);
  return res;
}

test('declares its webServer dependency and registers two exact, admission-gated routes', (t) => {
  assert.deepEqual(inject, ['webServer']);
  const mounted = mount();
  t.after(mounted.dispose);
  assert.deepEqual([...mounted.routes.keys()].sort(), [ACTION_PATH, TOKEN_PATH].sort());
  for (const route of mounted.routes.values()) {
    assert.equal(route.kind, 'exact');
    assert.equal(route.auth, 'required');
    assert.equal(typeof route.handler, 'function');
  }
});

test('missing webServer is a no-op', () => {
  let touched = false;
  apply({
    get() { return undefined; },
    effect() { touched = true; },
  });
  assert.equal(touched, false);
});

test('disposing the effect removes both routes', () => {
  const mounted = mount();
  assert.equal(mounted.routes.size, 2);
  mounted.dispose();
  assert.equal(mounted.routes.size, 0);
});

test('token route returns its activation token to loopback clients only', async (t) => {
  const mounted = mount();
  t.after(mounted.dispose);
  const route = mounted.routes.get(TOKEN_PATH);

  for (const address of ['127.0.0.1', '::1', '::ffff:127.0.0.1']) {
    const res = await dispatch(route, request({ address }));
    assert.equal(res.statusCode, 200);
    assert.equal(res.headers['cache-control'], 'no-store');
    assert.equal(String(res.headers['content-length']), String(Buffer.byteLength(res.body)));
    const value = JSON.parse(res.body);
    assert.match(value.token, /^[0-9a-f]{64}$/);
  }

  const first = JSON.parse((await dispatch(route, request())).body).token;
  const second = JSON.parse((await dispatch(route, request())).body).token;
  assert.equal(first, second);
  const other = mount();
  t.after(other.dispose);
  const otherToken = JSON.parse((await dispatch(other.routes.get(TOKEN_PATH), request())).body).token;
  assert.match(otherToken, /^[0-9a-f]{64}$/);
  assert.notEqual(first, otherToken);

  const remote = await dispatch(route, request({ address: '192.168.1.20' }));
  assert.equal(remote.statusCode, 403);
  assert.deepEqual(JSON.parse(remote.body), { error: 'loopback access only' });
});

test('token route rejects methods other than GET', async (t) => {
  const mounted = mount();
  t.after(mounted.dispose);
  const res = await dispatch(mounted.routes.get(TOKEN_PATH), request({ method: 'POST' }));
  assert.equal(res.statusCode, 405);
  assert.equal(res.headers.allow, 'GET');
});

test('action route validates loopback, method, token, and body before scheduling', async (t) => {
  // None of these requests carries a valid action, so no helper process is ever spawned.
  const mounted = mount();
  t.after(mounted.dispose);
  const route = mounted.routes.get(ACTION_PATH);
  const token = JSON.parse((await dispatch(mounted.routes.get(TOKEN_PATH), request())).body).token;
  const authorized = { [TOKEN_HEADER]: token, 'content-type': 'application/json' };

  let res = await dispatch(route, request({ method: 'POST', address: '192.168.1.20', headers: authorized }));
  assert.equal(res.statusCode, 403);
  assert.deepEqual(JSON.parse(res.body), { error: 'loopback access only' });

  res = await dispatch(route, request({ method: 'GET', headers: authorized }));
  assert.equal(res.statusCode, 405);
  assert.equal(res.headers.allow, 'POST');

  for (const headers of [{}, { [TOKEN_HEADER]: token.slice(1) }, { [TOKEN_HEADER]: 'x'.repeat(64) }]) {
    res = await dispatch(route, request({ method: 'POST', headers, body: '{"action":"restart"}' }));
    assert.equal(res.statusCode, 403);
    assert.deepEqual(JSON.parse(res.body), { error: 'invalid action token' });
  }

  for (const body of ['', 'null', '{', '[]']) {
    res = await dispatch(route, request({ method: 'POST', headers: authorized, body }));
    assert.equal(res.statusCode, 400);
  }

  for (const action of ['', 'RESTART', 'force', 1, null, undefined]) {
    res = await dispatch(route, request({ method: 'POST', headers: authorized, body: JSON.stringify({ action }) }));
    assert.equal(res.statusCode, 400);
    assert.deepEqual(JSON.parse(res.body), { error: 'action must be "restart" or "quit"' });
  }

  res = await dispatch(route, request({
    method: 'POST',
    headers: authorized,
    body: JSON.stringify({ action: 'quit', padding: 'x'.repeat(2048) }),
  }));
  assert.equal(res.statusCode, 400);
  assert.deepEqual(JSON.parse(res.body), { error: 'request body is too large' });
});
