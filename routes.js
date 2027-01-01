// All the API routes. createApp(db, config) returns an Express app (easy to test).
const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { rateLimit } = require('express-rate-limit');
const { validateWeek, validateCredentials } = require('./validate');

function createApp(db, config) {
  const app = express();
  app.disable('x-powered-by');
  app.use(cors({ origin: config.corsOrigin === '*' ? true : config.corsOrigin.split(',') }));
  app.use(express.json({ limit: '100kb' }));
  app.use(rateLimit({ windowMs: 60_000, limit: 300, standardHeaders: true, legacyHeaders: false }));
  const authLimiter = rateLimit({ windowMs: 15 * 60_000, limit: config.authLimit ?? 30, standardHeaders: true, legacyHeaders: false,
    message: { error: 'Too many attempts. Please try again later.' } });

  // --- Prepared statements ---
  const findUser = db.prepare('SELECT * FROM users WHERE email = ?');
  const addUser = db.prepare('INSERT INTO users (email, password_hash) VALUES (?, ?)');
  const getTasks = db.prepare('SELECT day, start, end, title, cat, done_on FROM tasks WHERE user_id = ? ORDER BY day, start');
  const clearTasks = db.prepare('DELETE FROM tasks WHERE user_id = ?');
  const addTask = db.prepare('INSERT INTO tasks (user_id, day, start, end, title, cat, done_on) VALUES (?, ?, ?, ?, ?, ?, ?)');
  const dummyHash = bcrypt.hashSync('not-a-real-password', 10); // keeps login timing similar for unknown emails

  const sign = user => jwt.sign({ sub: user.id }, config.jwtSecret, { expiresIn: '7d' });

  // --- Auth middleware: reads "Authorization: Bearer <token>" ---
  function requireAuth(req, res, next) {
    const header = req.get('authorization') || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : '';
    try {
      req.userId = Number(jwt.verify(token, config.jwtSecret).sub);
      next();
    } catch (error) {
      res.status(401).json({ error: 'Please sign in.' });
    }
  }

  // --- Health check ---
  app.get('/api/health', (req, res) => res.json({ ok: true }));

  // --- Sign up ---
  app.post('/api/auth/register', authLimiter, async (req, res) => {
    const { email, password, error } = validateCredentials(req.body);
    if (error) return res.status(400).json({ error });
    if (findUser.get(email)) return res.status(409).json({ error: 'That email is already registered.' });
    const hash = await bcrypt.hash(password, 10);
    const id = addUser.run(email, hash).lastInsertRowid;
    res.status(201).json({ token: sign({ id: Number(id) }), email });
  });

  // --- Sign in ---
  app.post('/api/auth/login', authLimiter, async (req, res) => {
    const { email, password, error } = validateCredentials(req.body);
    if (error) return res.status(400).json({ error });
    const user = findUser.get(email);
    const ok = await bcrypt.compare(password, user ? user.password_hash : dummyHash);
    if (!user || !ok) return res.status(401).json({ error: 'Wrong email or password.' });
    res.json({ token: sign(user), email: user.email });
  });

  // --- Read the whole week (same shape the frontend already uses) ---
  app.get('/api/week', requireAuth, (req, res) => {
    const week = Array.from({ length: 7 }, () => []);
    for (const row of getTasks.all(req.userId)) {
      week[row.day].push({ start: row.start, end: row.end, task: row.title, cat: row.cat, doneOn: row.done_on });
    }
    res.json({ week });
  });

  // --- Save the whole week (all or nothing) ---
  app.put('/api/week', requireAuth, (req, res) => {
    const { week, error } = validateWeek(req.body?.week);
    if (error) return res.status(400).json({ error });
    db.transaction(() => {
      clearTasks.run(req.userId);
      week.forEach((list, day) => list.forEach(t => addTask.run(req.userId, day, t.start, t.end, t.task, t.cat, t.doneOn)));
    })();
    res.json({ week });
  });

  // --- Unknown routes and errors ---
  app.use((req, res) => res.status(404).json({ error: 'Not found.' }));
  app.use((err, req, res, next) => {
    if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'Invalid JSON.' });
    console.error(err);
    res.status(500).json({ error: 'Something went wrong.' });
  });
  return app;
}

module.exports = { createApp };
