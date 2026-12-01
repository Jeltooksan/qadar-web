import express from 'express';
import cors from 'cors';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PRODUCTS, PROMOS } from './products.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = process.env.PORT || 4000;
const SECRET = process.env.JWT_SECRET || 'dev-secret-change-me'; // set JWT_SECRET in production
const FREE_SHIPPING_FROM = 1_000_000;
const SHIPPING = 8000;

class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

/* ---------- tiny JSON "database" (swap for Postgres/Mongo later) ---------- */
const FILE = path.join(__dirname, 'data', 'db.json');
const db = fs.existsSync(FILE)
  ? JSON.parse(fs.readFileSync(FILE, 'utf8'))
  : { users: [], orders: [], subscribers: [], stock: {} };
for (const p of PRODUCTS) db.stock[p.id] ||= { ...p.stock };
const save = () => {
  fs.mkdirSync(path.dirname(FILE), { recursive: true });
  fs.writeFileSync(FILE, JSON.stringify(db, null, 2));
};
save();

const publicProduct = (p) => ({ ...p, stock: db.stock[p.id] });
const publicUser = (u) => ({ id: u.id, name: u.name, email: u.email });
const validEmail = (e) => typeof e === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);
const clean = (s, max = 120) => String(s ?? '').trim().slice(0, max);

/* ---------- auth helpers ---------- */
const sign = (u) => jwt.sign({ uid: u.id }, SECRET, { expiresIn: '30d' });
const readToken = (req) => {
  try { return jwt.verify((req.headers.authorization || '').slice(7), SECRET).uid; } catch { return null; }
};
const optAuth = (req, _res, next) => { req.uid = readToken(req); next(); };
const auth = (req, _res, next) => {
  req.uid = readToken(req);
  if (!req.uid || !db.users.some((u) => u.id === req.uid)) return next(new HttpError(401, 'Please sign in.'));
  next();
};

// very small in-memory rate limit for auth endpoints
const hits = new Map();
const limit = (req, _res, next) => {
  const now = Date.now();
  const arr = (hits.get(req.ip) || []).filter((t) => now - t < 60_000);
  arr.push(now);
  hits.set(req.ip, arr);
  next(arr.length > 20 ? new HttpError(429, 'Too many attempts. Try again in a minute.') : undefined);
};

/* ---------- pricing: the server is the source of truth ---------- */
function quote(items, promo) {
  const merged = new Map();
  for (const it of Array.isArray(items) ? items : []) {
    const key = `${it.id}|${it.size}`;
    merged.set(key, { id: it.id, size: it.size, q: (merged.get(key)?.q || 0) + Math.floor(Number(it.q)) });
  }
  const lines = [];
  for (const it of merged.values()) {
    const p = PRODUCTS.find((x) => x.id === it.id);
    if (!p || !p.sizes.includes(it.size) || !(it.q >= 1)) throw new HttpError(400, 'Invalid item in your bag.');
    const left = db.stock[p.id][it.size];
    if (it.q > left) throw new HttpError(409, left ? `${p.name} (${it.size}): only ${left} left.` : `${p.name} (${it.size}) is sold out.`);
    lines.push({ id: p.id, name: p.name, size: it.size, q: it.q, price: p.price });
  }
  if (!lines.length) throw new HttpError(400, 'Your bag is empty.');
  const subtotal = lines.reduce((a, l) => a + l.price * l.q, 0);
  const pct = promo ? PROMOS[String(promo).trim().toUpperCase()] : 0;
  if (promo && !pct) throw new HttpError(400, 'This promo code is not valid.');
  const discount = Math.round((subtotal * (pct || 0)) / 100);
  const shipping = subtotal - discount >= FREE_SHIPPING_FROM ? 0 : SHIPPING;
  return { lines, subtotal, discount, shipping, total: subtotal - discount + shipping };
}

const sanitizeCart = (cart) =>
  (Array.isArray(cart) ? cart : [])
    .filter((l) => { const p = PRODUCTS.find((x) => x.id === l.id); return p && p.sizes.includes(l.size); })
    .map((l) => ({ id: l.id, size: l.size, q: Math.min(10, Math.max(1, Math.floor(Number(l.q)) || 1)) }));

/* ---------- app ---------- */
const app = express();
app.use(cors());
app.use(express.json({ limit: '100kb' }));

app.get('/api/health', (_req, res) => res.json({ ok: true }));

// catalogue
app.get('/api/products', (req, res) => {
  const { cat, q, sort } = req.query;
  let list = PRODUCTS.filter((p) => (!cat || cat === 'All' || p.cat === cat) &&
    (!q || `${p.name} ${p.material} ${p.cat}`.toLowerCase().includes(String(q).toLowerCase())));
  if (sort === 'price-asc') list = [...list].sort((a, b) => a.price - b.price);
  if (sort === 'price-desc') list = [...list].sort((a, b) => b.price - a.price);
  res.json(list.map(publicProduct));
});
app.get('/api/products/:id', (req, res, next) => {
  const p = PRODUCTS.find((x) => x.id === req.params.id);
  p ? res.json(publicProduct(p)) : next(new HttpError(404, 'Product not found.'));
});

// auth
app.post('/api/auth/register', limit, (req, res) => {
  const name = clean(req.body.name, 60);
  const email = clean(req.body.email).toLowerCase();
  const pass = String(req.body.pass || '');
  if (!name) throw new HttpError(400, 'Please enter your name.');
  if (!validEmail(email)) throw new HttpError(400, 'Please enter a valid email.');
  if (pass.length < 6) throw new HttpError(400, 'Password must be at least 6 characters.');
  if (db.users.some((u) => u.email === email)) throw new HttpError(409, 'An account with this email already exists.');
  const user = { id: crypto.randomUUID(), name, email, hash: bcrypt.hashSync(pass, 10), cart: [], wish: [] };
  db.users.push(user);
  save();
  res.status(201).json({ token: sign(user), user: publicUser(user) });
});
app.post('/api/auth/login', limit, (req, res) => {
  const user = db.users.find((u) => u.email === clean(req.body.email).toLowerCase());
  if (!user || !bcrypt.compareSync(String(req.body.pass || ''), user.hash)) throw new HttpError(401, 'Wrong email or password.');
  res.json({ token: sign(user), user: publicUser(user) });
});

// profile: cart + wishlist synced across devices
app.get('/api/me', auth, (req, res) => {
  const u = db.users.find((x) => x.id === req.uid);
  res.json({ user: publicUser(u), cart: u.cart, wish: u.wish });
});
app.put('/api/me/cart', auth, (req, res) => {
  db.users.find((x) => x.id === req.uid).cart = sanitizeCart(req.body.cart);
  save();
  res.json({ ok: true });
});
app.put('/api/me/wish', auth, (req, res) => {
  const ids = (Array.isArray(req.body.wish) ? req.body.wish : []).filter((id) => PRODUCTS.some((p) => p.id === id));
  db.users.find((x) => x.id === req.uid).wish = [...new Set(ids)];
  save();
  res.json({ ok: true });
});

// checkout
app.post('/api/quote', (req, res) => {
  const { lines, ...totals } = quote(req.body.items, req.body.promo);
  res.json(totals);
});
app.post('/api/orders', optAuth, (req, res) => {
  const i = req.body.info || {};
  const user = req.uid && db.users.find((u) => u.id === req.uid);
  const info = { name: clean(i.name, 80), phone: clean(i.phone, 30), city: clean(i.city, 60), address: clean(i.address, 200) };
  const email = (user ? user.email : clean(i.email)).toLowerCase();
  if (!info.name || !info.phone || !info.city || !info.address) throw new HttpError(400, 'Please fill in all delivery details.');
  if (!validEmail(email)) throw new HttpError(400, 'Please enter a valid email.');

  const q = quote(req.body.items, req.body.promo);
  for (const l of q.lines) db.stock[l.id][l.size] -= l.q;
  const order = {
    id: 'QD-' + crypto.randomBytes(3).toString('hex').toUpperCase(),
    uid: user ? user.id : null, email, info, items: q.lines,
    subtotal: q.subtotal, discount: q.discount, shipping: q.shipping, total: q.total,
    status: 'Confirmed', date: new Date().toISOString(),
  };
  db.orders.unshift(order);
  if (user) user.cart = [];
  save();
  res.status(201).json(order);
});
app.get('/api/orders', auth, (req, res) => res.json(db.orders.filter((o) => o.uid === req.uid)));

app.post('/api/newsletter', (req, res) => {
  const email = clean(req.body.email).toLowerCase();
  if (!validEmail(email)) throw new HttpError(400, 'Please enter a valid email.');
  if (!db.subscribers.includes(email)) { db.subscribers.push(email); save(); }
  res.json({ ok: true });
});

app.use('/api', (_req, _res, next) => next(new HttpError(404, 'Not found.')));

// production: serve the built React app from the same server
const DIST = path.join(__dirname, '..', 'dist');
if (fs.existsSync(DIST)) {
  app.use(express.static(DIST));
  app.get('*', (_req, res) => res.sendFile(path.join(DIST, 'index.html')));
}

app.use((err, _req, res, _next) => {
  if (!err.status) console.error(err);
  res.status(err.status || 500).json({ error: err.status ? err.message : 'Server error.' });
});

app.listen(PORT, () => console.log(`Qadar API running on http://localhost:${PORT}`));
