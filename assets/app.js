// UDYAM – shared client helpers (needs config.js loaded first for API)
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const safeUrl = u => /^https?:\/\//i.test(u || '') ? u : '';

/** Public site data: event, projects, voting window (+ clockOffset to correct the device clock). */
async function apiGet() {
  const res = await fetch(API, { cache: 'no-store' });
  const d = await res.json();
  if (!d.ok) throw new Error(d.error || 'Server error');
  d.clockOffset = Date.parse(d.voting.now) - Date.now();
  return d;
}

/** POST to the backend; never throws – network failures come back as { ok: false, network: true }. */
async function apiPost(body) {
  try {
    const res = await fetch(API, { method: 'POST', body: JSON.stringify(body) }); // text/plain: no CORS preflight
    return await res.json();
  } catch (_) {
    return { ok: false, network: true, error: 'Could not reach the server. Check your connection and try again.' };
  }
}

/** Server-corrected "now" in ms. */
const serverNow = site => Date.now() + (site.clockOffset || 0);

/** 3725000 -> "1h 02m 05s", 65000 -> "1m 05s" */
function fmtLeft(ms) {
  const s = Math.max(0, Math.floor(ms / 1000)), h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), sec = s % 60;
  const p = n => String(n).padStart(2, '0');
  return h ? `${h}h ${p(m)}m ${p(sec)}s` : `${m}m ${p(sec)}s`;
}

const fmtWhen = iso => new Date(iso).toLocaleString([], { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

/** Voting state recomputed on the client every tick (the server re-checks on submit). */
function liveState(site) {
  const o = Date.parse(site.voting.opensAt), c = Date.parse(site.voting.closesAt), now = serverNow(site);
  if (isNaN(o) || isNaN(c)) return 'unscheduled';
  return now < o ? 'upcoming' : now >= c ? 'closed' : 'open';
}

function loadError(el, err) {
  el.innerHTML = `<section class="panel"><b>Couldn't load the event data.</b><p class="hint">${esc(err.message || err)} – please refresh in a moment.</p></section>`;
}

/** Keep a page in sync with the admin's changes: re-fetch every `ms` while visible, and at once when the tab comes back. */
function keepFresh(onUpdate, ms = 15000) {
  const pull = () => { if (!document.hidden) apiGet().then(onUpdate, () => {}); }; // ignore blips; next pull retries
  setInterval(pull, ms);
  document.addEventListener('visibilitychange', pull);
}
const sameJSON = (a, b) => JSON.stringify(a) === JSON.stringify(b);
