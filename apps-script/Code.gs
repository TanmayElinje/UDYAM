/**
 * UDYAM – backend for the Day 1 voting app and the Day 2 panel feedback form.
 * Google Apps Script bound to one Google Sheet. One deployment serves both pages.
 *
 * Tabs (created by setup()):
 *   Employees      – allowed employee IDs (col A) and names (col B). Empty = any ID accepted.
 *   Votes          – one row per employee: Rank 1 … Rank 5; each ID can vote once.
 *   Results        – live ranking: count of 1st, 2nd … 5th-place votes per project, ordered by most 1sts, then 2nds, etc.
 *   Panel Feedback – one row per panelist per project; re-submitting updates the row.
 *
 * Script properties (Project Settings -> Script properties), kept out of code because the repo is public:
 *   PIN            – event PIN for the panel feedback form (required for feedback).
 *   VOTING_CLOSED  – set to true to stop accepting votes (e.g. at 4 PM on Day 1).
 */

const VOTES_PER_EMPLOYEE = 5;
const props = () => PropertiesService.getScriptProperties();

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
const VOTE_HEADERS = ['Timestamp', 'Employee ID', 'Name', ...Array.from({ length: VOTES_PER_EMPLOYEE }, (_, i) => 'Rank ' + (i + 1))];

/** Run once from the editor after pasting this code: creates all tabs. */
function setup() {
  tab('Employees', ['Employee ID', 'Name']);
  votesTab();
  tab('Panel Feedback', FEEDBACK_COLUMNS.map(([h]) => h));
}

function doPost(e) {
  let d;
  try { d = JSON.parse(e.postData.contents); } catch (_) { return json({ ok: false, error: 'Bad request' }); }
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    return json(d.type === 'vote' ? vote(d) : feedback(d));
  } finally {
    lock.releaseLock();
  }
}

function doGet() {
  return json({ ok: true, service: 'UDYAM', votingOpen: props().getProperty('VOTING_CLOSED') !== 'true' });
}

// ---------- Day 1 voting ----------
function vote(d) {
  if (props().getProperty('VOTING_CLOSED') === 'true') return { ok: false, error: 'Voting is closed.' };
  const id = String(d.employeeId || '').trim().toUpperCase();
  if (!/^[A-Z0-9\-\/]{2,20}$/.test(id)) return { ok: false, error: 'Please enter a valid employee ID.' };

  const choices = (Array.isArray(d.choices) ? d.choices : []).map(c => String(c).trim().slice(0, 200)).filter(Boolean);
  if (choices.length !== VOTES_PER_EMPLOYEE || new Set(choices).size !== VOTES_PER_EMPLOYEE)
    return { ok: false, error: `Please rank exactly ${VOTES_PER_EMPLOYEE} different projects.` };

  // Allowlist: if the Employees tab has IDs, only those may vote
  const emp = tab('Employees', ['Employee ID', 'Name']).getDataRange().getValues().slice(1)
    .filter(r => String(r[0]).trim());
  let name = '';
  if (emp.length) {
    const hit = emp.find(r => String(r[0]).trim().toUpperCase() === id);
    if (!hit) return { ok: false, error: 'This employee ID is not on the voter list. Please contact the organisers.' };
    name = String(hit[1] || '');
  }

  const sh = votesTab();
  const already = sh.getRange(1, 2, sh.getLastRow(), 1).getValues().some(([v]) => String(v).toUpperCase() === id);
  if (already) return { ok: false, error: 'This employee ID has already voted.' };

  sh.appendRow([new Date(), "'" + id, name, ...choices.map(clean)]);
  return { ok: true, name };
}

function votesTab() {
  const sh = tab('Votes', VOTE_HEADERS);
  const ss = sh.getParent();
  if (!ss.getSheetByName('Results')) {
    const r = ss.insertSheet('Results');
    const n = VOTES_PER_EMPLOYEE;
    const col = i => String.fromCharCode(68 + i); // rank columns start at D in Votes
    const ranks = Array.from({ length: n }, (_, i) => i);
    // per project: how many voters put it 1st, 2nd … nth; order by most 1sts, then most 2nds, and so on
    const counts = ranks.map(i => `MAP(p, LAMBDA(x, COUNTIF(Votes!${col(i)}2:${col(i)}, x)))`).join(', ');
    const sortBy = ranks.map(i => `${i + 2}, FALSE`).join(', ');
    r.getRange('A1').setValue('Live ranking – ordered by number of 1st-place votes, then 2nd-place, and so on. Top 5 advance to Pitch Day.').setFontWeight('bold');
    r.getRange(3, 1, 1, n + 3).setValues([['Position', 'Project', ...ranks.map(i => ORD(i + 1)), 'Times ranked']]).setFontWeight('bold');
    r.getRange('B4').setFormula(
      `=IFERROR(LET(all, FLATTEN(Votes!D2:${col(n - 1)}), p, UNIQUE(FILTER(all, all<>"")), ` +
      `SORT(HSTACK(p, ${counts}, MAP(p, LAMBDA(x, COUNTIF(Votes!D2:${col(n - 1)}, x)))), ${sortBy})), "No votes yet")`);
    r.getRange('A4').setFormula('=IF(B4="No votes yet", "", SEQUENCE(COUNTA(B4:B)))');
    r.getRange(3, n + 5).setValue('Total voters').setFontWeight('bold');
    r.getRange(3, n + 6).setFormula('=COUNTA(Votes!B2:B)');
  }
  return sh;
}

// ---------- Day 2 panel feedback ----------
function feedback(d) {
  const pin = (props().getProperty('PIN') || '').trim();
  if (!pin) return { ok: false, error: 'Server not configured: PIN script property missing' };
  if (String(d.pin || '').trim() !== pin) return { ok: false, error: 'Incorrect event PIN' };
  const missing = FEEDBACK_REQUIRED.filter(k => !String(d[k] || '').trim());
  if (missing.length) return { ok: false, error: 'Missing: ' + missing.join(', ') };

  const row = FEEDBACK_COLUMNS.map(([, k]) => k ? clean(d[k]) : new Date());
  const sh = tab('Panel Feedback', FEEDBACK_COLUMNS.map(([h]) => h));
  const key = r => String(r[1]).trim().toLowerCase() + '|' + String(r[2]);
  const i = sh.getDataRange().getValues().findIndex((r, j) => j > 0 && key(r) === key(row));
  if (i > 0) sh.getRange(i + 1, 1, 1, row.length).setValues([row]);
  else sh.appendRow(row);
  return { ok: true, updated: i > 0 };
}

// ---------- helpers ----------
function ORD(k) { return k + (['th', 'st', 'nd', 'rd'][k % 100 > 10 && k % 100 < 14 ? 0 : k % 10] || 'th'); }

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
