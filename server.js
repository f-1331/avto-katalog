const express = require('express');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const path = require('path');
const { PGlite } = require('@electric-sql/pglite');

const { JWT_SECRET, ADMIN_EMAIL, ADMIN_PASSWORD_HASH, PORT = 3000, DB_DIR = './data' } = process.env;
if (!JWT_SECRET || !ADMIN_EMAIL || !ADMIN_PASSWORD_HASH) throw new Error('.env to\'ldirilmagan');

const db = new PGlite(DB_DIR);

async function init() {
  await db.exec(`CREATE TABLE IF NOT EXISTS cars (
    id SERIAL PRIMARY KEY, name TEXT NOT NULL, price INTEGER NOT NULL CHECK (price > 0))`);
  const { rows } = await db.query('SELECT COUNT(*)::int AS n FROM cars');
  if (rows[0].n === 0) {
    await db.exec(`INSERT INTO cars (name, price) VALUES ('Cobalt', 12000), ('Gentra', 14000), ('Onix', 16000)`);
  }
}

const passwordOk = (password) => {
  const [salt, hash] = ADMIN_PASSWORD_HASH.split(':');
  const given = crypto.scryptSync(String(password), salt, 32);
  return crypto.timingSafeEqual(given, Buffer.from(hash, 'hex'));
};

const app = express();
app.use(express.json({ limit: '10kb' }));
app.use(express.static(path.join(__dirname, 'public')));

// shortcut: xotiradagi hisoblagich, bitta server uchun yetadi
const tries = new Map();
app.post('/api/login', (req, res) => {
  const now = Date.now();
  const t = tries.get(req.ip);
  const item = t && now - t.start < 60000 ? t : { start: now, n: 0 };
  tries.set(req.ip, item);
  if (++item.n > 10) return res.status(429).json({ error: 'Juda ko\'p urinish' });

  const { email, password } = req.body || {};
  if (email !== ADMIN_EMAIL || !password || !passwordOk(password)) {
    console.warn('login rad etildi', req.ip);
    return res.status(401).json({ error: 'Email yoki parol noto\'g\'ri' });
  }
  const token = jwt.sign({ email }, process.env.JWT_SECRET, { expiresIn: '1h' });
  res.json({ token });
});

// Guard: tokensiz yoki yaroqsiz token bilan 401
function guard(req, res, next) {
  const token = (req.headers.authorization || '').replace('Bearer ', '');
  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] });
    next();
  } catch {
    res.status(401).json({ error: 'Token kerak' });
  }
}

app.get('/api/cars', async (req, res) => {
  const { rows } = await db.query('SELECT id, name, price FROM cars ORDER BY id');
  res.json(rows);
});

const validPrice = (p) => Number.isInteger(p) && p > 0 && p <= 1000000000;

app.put('/api/cars/:id', guard, async (req, res) => {
  const id = Number(req.params.id);
  const { price } = req.body || {};
  if (!Number.isInteger(id) || id < 1 || !validPrice(price)) return res.status(400).json({ error: 'Noto\'g\'ri qiymat' });
  const { rows } = await db.query('UPDATE cars SET price = $1 WHERE id = $2 RETURNING id, name, price', [price, id]);
  if (!rows[0]) return res.status(404).json({ error: 'Topilmadi' });
  res.json(rows[0]);
});

app.delete('/api/cars/:id', guard, async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) return res.status(400).json({ error: 'Noto\'g\'ri id' });
  const { rows } = await db.query('DELETE FROM cars WHERE id = $1 RETURNING id', [id]);
  if (!rows[0]) return res.status(404).json({ error: 'Topilmadi' });
  res.status(204).end();
});

init().then(() => app.listen(PORT, '127.0.0.1', () => console.log('http://localhost:' + PORT)));
