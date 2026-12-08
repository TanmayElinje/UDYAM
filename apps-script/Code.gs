/**
 * UDYAM Panel Feedback – backend (Google Apps Script bound to a Google Sheet).
 * Receives submissions from the GitHub Pages app and stores one row per panelist per project.
 * Re-submitting for the same panelist + project overwrites the earlier row.
 */

// Event PIN lives in Project Settings -> Script properties (key: PIN), not in code, because this repo is public.
const PIN = PropertiesService.getScriptProperties().getProperty('PIN');

const COLUMNS = [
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
const REQUIRED = ['panelist', 'project', 'impressed', 'improve', 'recommendation'];

function doPost(e) {
  let d;
  try { d = JSON.parse(e.postData.contents); } catch (_) { return json({ ok: false, error: 'Bad request' }); }
  if (!PIN) return json({ ok: false, error: 'Server not configured: PIN script property missing' });
  if (String(d.pin || '').trim() !== PIN) return json({ ok: false, error: 'Incorrect event PIN' });
  const missing = REQUIRED.filter(k => !String(d[k] || '').trim());
  if (missing.length) return json({ ok: false, error: 'Missing: ' + missing.join(', ') });

  const row = COLUMNS.map(([, k]) => k ? clean(d[k]) : new Date());
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const sh = sheet();
    const values = sh.getDataRange().getValues();
    const key = r => String(r[1]).trim().toLowerCase() + '|' + String(r[2]);
    const i = values.findIndex((r, j) => j > 0 && key(r) === key(row));
    if (i > 0) sh.getRange(i + 1, 1, 1, row.length).setValues([row]);
    else sh.appendRow(row);
    return json({ ok: true, updated: i > 0 });
  } finally {
    lock.releaseLock();
  }
}

function doGet() {
  return json({ ok: true, service: 'UDYAM panel feedback' });
}

function sheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sh = ss.getSheetByName('Responses') || ss.insertSheet('Responses');
  if (sh.getLastRow() === 0) {
    sh.appendRow(COLUMNS.map(([h]) => h));
    sh.setFrozenRows(1);
    sh.getRange(1, 1, 1, COLUMNS.length).setFontWeight('bold');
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
