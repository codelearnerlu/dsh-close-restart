import { spawn } from 'node:child_process';
import { randomBytes, timingSafeEqual } from 'node:crypto';

const TOKEN_PATH = '/dsh-close-restart/token';
const ACTION_PATH = '/dsh-close-restart/action';
const TOKEN_HEADER = 'x-dsh-close-restart-token';
const MAX_BODY_BYTES = 2048;

export const inject = ['webServer'];

const HELPER = `
const { spawn } = require('node:child_process');
const [action, parentRaw, hostRaw, executable] = process.argv.slice(-4);
const parent = Number(parentRaw);
const host = Number(hostRaw);
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const alive = (pid) => {
  try { process.kill(pid, 0); return true; } catch { return false; }
};
(async () => {
  await sleep(1200);
  let killed = false;
  try { process.kill(parent); killed = true; } catch {}
  if (!killed) return;
  const deadline = Date.now() + 10000;
  while (alive(host) && Date.now() < deadline) await sleep(250);
  if (alive(host)) { try { process.kill(host); } catch {} }
  if (action !== 'restart') return;
  await sleep(600);
  const env = { ...process.env };
  delete env.ELECTRON_RUN_AS_NODE;
  const child = spawn(executable, [], { detached: true, stdio: 'ignore', env, windowsHide: false });
  child.unref();
})();
`;

function json(res, status, value) {
  const body = JSON.stringify(value);
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
    'content-length': Buffer.byteLength(body),
    'x-content-type-options': 'nosniff',
  });
  res.end(body);
}

function methodNotAllowed(res, allowed) {
  res.writeHead(405, {
    allow: allowed,
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
  });
  res.end(JSON.stringify({ error: 'method not allowed' }));
}

function isLoopback(req) {
  const address = req.socket.remoteAddress;
  return address === '127.0.0.1'
    || address === '::1'
    || address === '::ffff:127.0.0.1';
}

async function readJson(req) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > MAX_BODY_BYTES) throw new Error('request body is too large');
    chunks.push(chunk);
  }
  if (size === 0) throw new Error('request body is required');
  return JSON.parse(Buffer.concat(chunks).toString('utf8'));
}

function scheduleAction(action) {
  const desktop = process.versions.electron !== undefined
    || typeof process.env.DSH_DESKTOP_NODE_EXECUTABLE === 'string';
  if (!desktop) throw new Error('restart and quit are only available in the desktop application');
  if (!Number.isSafeInteger(process.ppid) || process.ppid <= 0) {
    throw new Error('the desktop parent process is unavailable');
  }
  const executable = process.env.DSH_DESKTOP_NODE_EXECUTABLE || process.execPath;
  const child = spawn(process.execPath, [
    '-e',
    HELPER,
    action,
    String(process.ppid),
    String(process.pid),
    executable,
  ], {
    detached: true,
    stdio: 'ignore',
    windowsHide: true,
    env: { ...process.env, ELECTRON_RUN_AS_NODE: '1' },
  });
  child.unref();
}

export function apply(ctx) {
  const webServer = ctx.get('webServer');
  if (webServer === undefined) return;

  const token = randomBytes(32).toString('hex');
  const expected = Buffer.from(token, 'utf8');
  let actionScheduled = false;
  const authorized = (req) => {
    const value = req.headers[TOKEN_HEADER];
    if (typeof value !== 'string') return false;
    const given = Buffer.from(value, 'utf8');
    return given.length === expected.length && timingSafeEqual(given, expected);
  };

  ctx.effect(() => {
    const offToken = webServer.register({
      kind: 'exact',
      path: TOKEN_PATH,
      auth: 'required',
      handler(req, res) {
        if (!isLoopback(req)) return json(res, 403, { error: 'loopback access only' });
        if (req.method !== 'GET') return methodNotAllowed(res, 'GET');
        return json(res, 200, { token });
      },
    });

    const offAction = webServer.register({
      kind: 'exact',
      path: ACTION_PATH,
      auth: 'required',
      async handler(req, res) {
        if (!isLoopback(req)) return json(res, 403, { error: 'loopback access only' });
        if (req.method !== 'POST') return methodNotAllowed(res, 'POST');
        if (!authorized(req)) return json(res, 403, { error: 'invalid action token' });

        let action;
        try {
          const body = await readJson(req);
          action = body === null || typeof body !== 'object' ? undefined : body.action;
        } catch (error) {
          return json(res, 400, { error: error instanceof Error ? error.message : 'invalid request' });
        }
        if (action !== 'restart' && action !== 'quit') {
          return json(res, 400, { error: 'action must be "restart" or "quit"' });
        }
        if (actionScheduled) {
          return json(res, 409, { error: 'an action is already scheduled' });
        }

        try {
          scheduleAction(action);
          actionScheduled = true;
        } catch (error) {
          return json(res, 500, { error: error instanceof Error ? error.message : 'action failed' });
        }
        return json(res, 202, { ok: true, action });
      },
    });

    return () => {
      offAction();
      offToken();
    };
  }, 'close-restart: action routes');
}
