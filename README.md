# QUMSAY:S backend

A small API (Node.js + Express + SQLite) that stores each person's weekly timetable.

## Run it on your laptop

1. Install Node.js 18 or newer (check with `node -v`).
2. Open a terminal in this folder and run `npm install`.
3. Copy `.env.example` to `.env`.
4. Make a secret and paste it after `JWT_SECRET=` in `.env`:
   `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`
5. Start it: `npm start` (or `npm run dev` to restart on every change).
6. Open http://localhost:3000/api/health. You should see `{"ok":true}`.
7. Run the tests any time with `npm test`.

## Endpoints

| Method | Path | Needs login | What it does |
|---|---|---|---|
| GET | /api/health | no | Checks the server is up |
| POST | /api/auth/register | no | `{email, password}` creates an account, returns a token |
| POST | /api/auth/login | no | `{email, password}` returns a token |
| GET | /api/week | yes | Returns `{week}`: 7 lists of tasks, Monday first |
| PUT | /api/week | yes | Saves `{week}` (replaces the whole week) |

Send the token as the header `Authorization: Bearer <token>`.

A task looks like `{ "start": "09:00", "end": "10:30", "task": "Java coding", "cat": "study", "doneOn": "" }`.

## Files

| File | Job |
|---|---|
| `server.js` | Reads settings, opens the database, starts listening |
| `routes.js` | All the routes and the login check |
| `validate.js` | Checks every request body before it is saved |
| `db.js` | Creates the database tables |
| `api.test.js` | Automatic tests |
