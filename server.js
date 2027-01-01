// Starts the server. Run with: npm start
require('dotenv').config();
const fs = require('fs');
const path = require('path');
const { openDb } = require('./db');
const { createApp } = require('./routes');

const secret = process.env.JWT_SECRET;
if (!secret || secret.length < 32) {
  console.error('Set JWT_SECRET in the .env file (at least 32 random characters).');
  process.exit(1);
}

const file = process.env.DB_FILE || path.join(__dirname, 'data', 'qumsays.db');
fs.mkdirSync(path.dirname(file), { recursive: true });

const app = createApp(openDb(file), {
  jwtSecret: secret,
  corsOrigin: process.env.CORS_ORIGIN || '*'
});

const port = Number(process.env.PORT) || 3000;
app.listen(port, () => console.log(`QUMSAY:S API running on http://localhost:${port}`));
