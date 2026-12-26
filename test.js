// node test.js — serverni vaqtinchalik baza bilan ishga tushirib, asosiy yo'llarni tekshiradi
const assert = require('assert');
const crypto = require('crypto');
const { spawn } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cars-'));
const password = crypto.randomBytes(8).toString('hex');
const salt = crypto.randomBytes(8).toString('hex');
const env = {
  ...process.env, PORT: '3999', DB_DIR: dir, JWT_SECRET: crypto.randomBytes(32).toString('hex'),
  ADMIN_EMAIL: 'admin@test.local',
  ADMIN_PASSWORD_HASH: salt + ':' + crypto.scryptSync(password, salt, 32).toString('hex'),
};
const base = 'http://127.0.0.1:3999';
const start = () => new Promise((resolve, reject) => {
  const p = spawn(process.execPath, ['server.js'], { cwd: __dirname, env });
  p.stdout.on('data', () => resolve(p));
  p.on('exit', (c) => reject(new Error('server ' + c)));
});
const stop = (p) => new Promise((r) => { p.removeAllListeners('exit'); p.on('exit', r); p.kill(); });
const call = (method, url, body, token) => fetch(base + url, {
  method,
  headers: { 'Content-Type': 'application/json', ...(token && { Authorization: 'Bearer ' + token }) },
  body: body && JSON.stringify(body),
});

(async () => {
  let server = await start();
  try {
    assert.equal((await call('PUT', '/api/cars/1', { price: 5 })).status, 401);
    assert.equal((await call('DELETE', '/api/cars/1', null, 'yaroqsiz')).status, 401);
    assert.equal((await call('POST', '/api/login', { email: env.ADMIN_EMAIL, password: 'x' })).status, 401);
    const login = await call('POST', '/api/login', { email: env.ADMIN_EMAIL, password });
    assert.equal(login.status, 200);
    const { token } = await login.json();
    assert.equal((await call('PUT', '/api/cars/1', { price: -5 }, token)).status, 400);
    assert.equal((await call('PUT', '/api/cars/1', { price: 13500 }, token)).status, 200);
    assert.equal((await call('DELETE', '/api/cars/2', null, token)).status, 204);
    assert.equal((await call('DELETE', '/api/cars/2', null, token)).status, 404);
    await stop(server);
    server = await start(); // qayta ishga tushgandan keyin ham saqlangan
    const cars = await (await call('GET', '/api/cars')).json();
    assert.deepEqual(cars.map((c) => [c.id, c.price]), [[1, 13500], [3, 16000]]);
    console.log('OK: tokensiz 401, token bilan 200, o\'zgarish bazada saqlandi');
  } finally {
    await stop(server);
  }
})().catch((e) => { console.error(e); process.exit(1); });
