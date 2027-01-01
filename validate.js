// Checks everything that comes from the browser. Never trust the client.
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
const CATEGORIES = ['work', 'life', 'routine', 'health', 'other', '',
  'study', 'tuition', 'chores', 'personal']; // older names still accepted so saved data keeps working
const MAX_PER_DAY = 50;

const minutes = t => Number(t.slice(0, 2)) * 60 + Number(t.slice(3));

// Returns { week } with clean data, or { error } with a message.
function validateWeek(input) {
  if (!Array.isArray(input) || input.length !== 7) return { error: 'The week must be a list of 7 days.' };
  const week = [];
  for (let d = 0; d < 7; d++) {
    const list = input[d];
    if (!Array.isArray(list)) return { error: `Day ${d} must be a list of tasks.` };
    if (list.length > MAX_PER_DAY) return { error: `Day ${d} has more than ${MAX_PER_DAY} tasks.` };
    const clean = [];
    for (const task of list) {
      if (!task || typeof task !== 'object') return { error: `Day ${d} has an invalid task.` };
      const title = typeof task.task === 'string' ? task.task.trim() : '';
      const cat = task.cat === undefined ? '' : task.cat;
      const doneOn = task.doneOn === undefined ? '' : task.doneOn;
      if (!title || title.length > 60) return { error: 'Each task needs a name of 1 to 60 characters.' };
      if (!TIME.test(task.start) || !TIME.test(task.end)) return { error: `"${title}" needs times like 09:30.` };
      if (minutes(task.end) <= minutes(task.start)) return { error: `"${title}" must end after it starts.` };
      if (!CATEGORIES.includes(cat)) return { error: `"${title}" has an unknown category.` };
      if (typeof doneOn !== 'string' || doneOn.length > 40) return { error: `"${title}" has an invalid done date.` };
      clean.push({ start: task.start, end: task.end, task: title, cat, doneOn });
    }
    week.push(clean);
  }
  return { week };
}

function validateCredentials(body) {
  const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
  const password = typeof body?.password === 'string' ? body.password : '';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 120) return { error: 'Please enter a valid email.' };
  if (password.length < 8 || password.length > 72) return { error: 'Password must be 8 to 72 characters.' };
  return { email, password };
}

module.exports = { validateWeek, validateCredentials };
