/**
 * UDYAM – backend for the showcase, Day 1 voting, Day 2 panel feedback and the admin page.
 * Google Apps Script bound to one Google Sheet, deployed as a Web app.
 *
 * Tabs (created by setup()):
 *   Config         – site configuration (event, projects, voting window, panel PIN) as JSON in A2. Edited from the admin page.
 *   Votes          – one row per voter: Timestamp, 6-digit employee ID, Rank 1 … Rank 5 (project ids).
 *   Panel Feedback – one row per panelist per project; re-submitting updates the row.
 *
 * Script properties (Project Settings -> Script properties):
 *   ADMIN_USER, ADMIN_PASSWORD – the admin account for /admin/.
 *
 * Results are computed here and returned only to the admin.
 */

const RANKS = 5;
const props = () => PropertiesService.getScriptProperties();

const DEFAULT_CONFIG = {
  event: { title: 'UDYAM', subtitle: 'Project Showcase', edition: '' },
  voting: { opensAt: '', closesAt: '' }, // ISO date-times; empty = not scheduled
  feedbackPin: '',
  projects: [],
};

const FEEDBACK_COLUMNS = [
  ['Timestamp', null],
  ['Panelist Name', 'panelist'],
  ['Project Title', 'project'],
  ['What impressed you most', 'impressed'],
  ['What should the students improve', 'improve'],
  ['Recommendation / opportunity / direction', 'direction'],
  ['Engagement interest', 'engagement'],
  ['Engagement – other', 'engagementOther'],
  ['Level of Interest', 'interest'],
  ['Contact / next step', 'contact'],
  ['Overall Recommendation', 'recommendation'],
  ['Other comments', 'comments'],
];
const FEEDBACK_REQUIRED = ['panelist', 'project', 'impressed', 'improve', 'recommendation'];
const VOTE_HEADERS = ['Timestamp', 'Employee ID', ...Array.from({ length: RANKS }, (_, i) => 'Rank ' + (i + 1))];

/** Run once from the editor after pasting this code: creates all tabs and an empty configuration. */
function setup() {
  votesTab();
  feedbackTab();
  if (!configCell().getValue()) writeConfig(DEFAULT_CONFIG);
}

// ---------- HTTP ----------
function doGet() {
  return json({ ok: true, ...publicView(readConfig()) });
}

function doPost(e) {
  let d;
  try { d = JSON.parse(e.postData.contents); } catch (_) { return json({ ok: false, error: 'Bad request' }); }
  if (d.type === 'admin') return json(admin(d));
  if (d.type === 'checkId') return json(checkId(d)); // read-only, no lock needed
  return json(withLock(() => d.type === 'vote' ? vote(d) : feedback(d)));
}

function withLock(fn) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try { return fn(); } finally { lock.releaseLock(); }
}

// ---------- public view (no results, no PIN) ----------
function publicView(c) {
  return {
    event: c.event,
    projects: c.projects,
    voting: { ...c.voting, state: votingState(c.voting), now: new Date().toISOString() },
  };
}

function votingState(v, now = Date.now()) {
  const o = Date.parse(v.opensAt), cl = Date.parse(v.closesAt);
  if (isNaN(o) || isNaN(cl)) return 'unscheduled';
  if (now < o) return 'upcoming';
  if (now >= cl) return 'closed';
  return 'open';
}

// ---------- Day 1 voting ----------
function vote(d) {
  const c = readConfig();
  const state = votingState(c.voting);
  if (state !== 'open') return { ok: false, error: { upcoming: 'Voting has not opened yet.', closed: 'Voting has closed.', unscheduled: 'Voting has not been scheduled yet.' }[state] };

  const id = String(d.employeeId || '').trim();
  if (!/^\d{6}$/.test(id)) return { ok: false, error: 'Employee ID must be exactly 6 digits.' };

  const valid = new Set(c.projects.map(p => p.id));
  const choices = (Array.isArray(d.choices) ? d.choices : []).map(String);
  if (choices.length !== RANKS || new Set(choices).size !== RANKS || !choices.every(x => valid.has(x)))
    return { ok: false, error: `Please rank exactly ${RANKS} different projects.` };

  if (readVotes().some(v => v.id === id)) return { ok: false, error: 'This employee ID has already voted.' };
  votesTab().appendRow([new Date(), "'" + id, ...choices]);
  return { ok: true };
}

/** Lets the ballot warn as soon as an ID is typed; vote() still re-checks on submit. */
function checkId(d) {
  const id = String(d.employeeId || '').trim();
  if (!/^\d{6}$/.test(id)) return { ok: false, error: 'Employee ID must be exactly 6 digits.' };
  return { ok: true, voted: readVotes().some(v => v.id === id) };
}

function readVotes() {
  const sh = votesTab();
  if (sh.getLastRow() < 2) return [];
  return sh.getRange(2, 1, sh.getLastRow() - 1, 2 + RANKS).getValues().map((r, i) => ({
    row: i + 2,
    time: r[0] instanceof Date ? r[0].toISOString() : String(r[0]),
    id: String(r[1]).padStart(6, '0'),
    ranks: r.slice(2).map(String),
  }));
}

/** Rank counts per project, ordered by most 1st-place votes, then 2nd, and so on. */
function computeResults(c, votes) {
  const rows = c.projects.map(p => ({ id: p.id, title: p.title, course: p.course, counts: Array(RANKS).fill(0), total: 0 }));
  const byId = new Map(rows.map(r => [r.id, r]));
  votes.forEach(v => v.ranks.forEach((pid, r) => { const row = byId.get(pid); if (row) { row.counts[r]++; row.total++; } }));
  const cmp = (a, b) => { for (let i = 0; i < RANKS; i++) if (b.counts[i] !== a.counts[i]) return b.counts[i] - a.counts[i]; return 0; };
  rows.sort(cmp);
  rows.forEach((r, i) => {
    r.position = i && cmp(rows[i - 1], r) === 0 ? rows[i - 1].position : i + 1;
    r.tied = r.total > 0 && rows.some(o => o !== r && cmp(o, r) === 0);
  });
  return rows;
}

// ---------- Day 2 panel feedback ----------
function feedback(d) {
  const c = readConfig();
  const pin = String(c.feedbackPin || '').trim();
  if (!pin) return { ok: false, error: 'Panel feedback is not open yet (no PIN set by the admin).' };
  if (String(d.pin || '').trim() !== pin) return { ok: false, error: 'Incorrect event PIN' };
  const missing = FEEDBACK_REQUIRED.filter(k => !String(d[k] || '').trim());
  if (missing.length) return { ok: false, error: 'Missing: ' + missing.join(', ') };
  if (!c.projects.some(p => p.title === d.project)) return { ok: false, error: 'Unknown project' };

  const row = FEEDBACK_COLUMNS.map(([, k]) => k ? clean(d[k]) : new Date());
  const sh = feedbackTab();
  const key = r => String(r[1]).trim().toLowerCase() + '|' + String(r[2]);
  const i = sh.getDataRange().getValues().findIndex((r, j) => j > 0 && key(r) === key(row));
  if (i > 0) sh.getRange(i + 1, 1, 1, row.length).setValues([row]);
  else sh.appendRow(row);
  return { ok: true, updated: i > 0 };
}

function readFeedback() {
  const v = feedbackTab().getDataRange().getValues();
  return v.slice(1).filter(r => r[1] !== '').map(r => Object.fromEntries(FEEDBACK_COLUMNS.map(([, k], i) =>
    [k || 'time', r[i] instanceof Date ? r[i].toISOString() : String(r[i])])));
}

// ---------- admin ----------
function admin(d) {
  const user = props().getProperty('ADMIN_USER'), pass = props().getProperty('ADMIN_PASSWORD');
  if (!user || !pass) return { ok: false, auth: false, error: 'Admin account not set up: add ADMIN_USER and ADMIN_PASSWORD in Script properties.' };
  if (String(d.user || '') !== user || String(d.password || '') !== pass) {
    Utilities.sleep(1500); // slow down password guessing
    return { ok: false, auth: false, error: 'Wrong username or password.' };
  }
  if (d.op === 'saveConfig') {
    const next = sanitizeConfig(d.config);
    if (next.error) return { ok: false, error: next.error };
    if (JSON.stringify(next).length > 45000) return { ok: false, error: 'Too much text in total – shorten some project descriptions.' }; // one Sheet cell holds 50k chars
    withLock(() => writeConfig(next));
  } else if (d.op === 'deleteVote') {
    const err = withLock(() => {
      const v = readVotes().find(x => x.id === String(d.employeeId));
      if (!v) return 'Vote not found';
      votesTab().deleteRow(v.row);
    });
    if (err) return { ok: false, error: err };
  } else if (d.op !== 'state') {
    return { ok: false, error: 'Unknown action' };
  }
  const c = readConfig(), votes = readVotes();
  return {
    ok: true,
    config: c,
    voting: { ...c.voting, state: votingState(c.voting), now: new Date().toISOString() },
    results: computeResults(c, votes),
    votes: votes.map(({ time, id, ranks }) => ({ time, id, ranks })),
    feedback: readFeedback(),
  };
}

function sanitizeConfig(x) {
  if (!x || typeof x !== 'object') return { error: 'Bad configuration' };
  const str = (v, n) => String(v == null ? '' : v).trim().slice(0, n);
  const url = v => /^https?:\/\//i.test(str(v, 500)) ? str(v, 500) : '';
  const list = (v, n) => (Array.isArray(v) ? v : String(v || '').split(',')).map(s => str(s, 80)).filter(Boolean).slice(0, n);
  const iso = v => { const t = Date.parse(v); return v && !isNaN(t) ? new Date(t).toISOString() : ''; };

  const voting = { opensAt: iso(x.voting && x.voting.opensAt), closesAt: iso(x.voting && x.voting.closesAt) };
  if (voting.opensAt && voting.closesAt && Date.parse(voting.closesAt) <= Date.parse(voting.opensAt))
    return { error: 'Voting must close after it opens.' };

  const projects = (Array.isArray(x.projects) ? x.projects : []).slice(0, 50).map(p => ({
    id: str(p.id, 40).toLowerCase(),
    title: str(p.title, 120),
    course: str(p.course, 12),
    members: list(p.members, 12),
    problem: str(p.problem, 800),
    solution: str(p.solution, 800),
    tech: list(p.tech, 15),
    video: url(p.video),
    code: url(p.code),
    finalist: !!p.finalist,
  }));
  const ids = new Set(), titles = new Set();
  for (const p of projects) {
    if (!p.title) return { error: 'Every project needs a title.' };
    // must start with a letter so the Sheet never reads it as a number or formula
    if (!/^[a-z][a-z0-9-]*$/.test(p.id)) return { error: `Project "${p.title}" has an invalid id.` };
    if (ids.has(p.id)) return { error: `Duplicate project id "${p.id}".` };
    if (titles.has(p.title)) return { error: `Duplicate project title "${p.title}".` };
    ids.add(p.id); titles.add(p.title);
  }
  return {
    event: { title: str(x.event && x.event.title, 60) || 'UDYAM', subtitle: str(x.event && x.event.subtitle, 120), edition: str(x.event && x.event.edition, 160) },
    voting,
    feedbackPin: str(x.feedbackPin, 32),
    projects,
  };
}

// ---------- storage helpers ----------
function configCell() { return tab('Config', ['Site configuration – managed from the admin page, do not edit by hand']).getRange('A2'); }
function readConfig() {
  const v = configCell().getValue();
  return { ...JSON.parse(JSON.stringify(DEFAULT_CONFIG)), ...(v ? JSON.parse(v) : {}) };
}
function writeConfig(c) { configCell().setValue(JSON.stringify(c)); }
function votesTab() { return tab('Votes', VOTE_HEADERS); }
function feedbackTab() { return tab('Panel Feedback', FEEDBACK_COLUMNS.map(([h]) => h)); }

function tab(name, headers) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sh = ss.getSheetByName(name) || ss.insertSheet(name);
  if (sh.getLastRow() === 0) {
    sh.appendRow(headers);
    sh.setFrozenRows(1);
    sh.getRange(1, 1, 1, headers.length).setFontWeight('bold');
  }
  return sh;
}

// Arrays -> comma list; cap length; neutralise spreadsheet formulas (=, +, -, @)
function clean(v) {
  const s = (Array.isArray(v) ? v.join(', ') : String(v == null ? '' : v)).trim().slice(0, 5000);
  return /^[=+\-@]/.test(s) ? "'" + s : s;
}

function json(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
