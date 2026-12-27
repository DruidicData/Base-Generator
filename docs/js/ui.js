// The page's shell around the settings: the icon rail and its one open panel, the setting finder, the info
// buttons that open a setting's longer explanation, collapsible groups, the non-modal windows (castle options,
// per-floor plans), the export dialog, the one-time window about the in-game mod, the Randomize menu and its
// toast, and on phones the bottom bar with panels opening as a sheet over the view. It moves and shows controls;
// app.js still owns what they do.

const $ = id => document.getElementById(id);
const PHONE = '(max-width: 980px)';
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* storage blocked */ } },
};

export const MOD_SEEN = 'gtnh-mod-seen';
let current = 'plan';
let onPanel = () => {}, rooms = null, menus = [];     // app.js's: redraws the view for the open panel; { names, pick } of the rooms; the picture menus (detailmenu.js, choicemenu.js)
const menuOf = el => menus.find(m => m.has(el));
const phone = () => matchMedia(PHONE).matches;
const panels = () => [...document.querySelectorAll('.pnl[data-pnl]')];
const railBtn = key => document.querySelector(`#rail [data-go="${key}"]`);
const panelTitle = key => document.querySelector(`.pnl[data-pnl="${key}"] .ph h2`)?.textContent || key;

// ---------------------------------------------------------------- panels
export function showPanel(key, { open = true } = {}) {
  if (!document.querySelector(`.pnl[data-pnl="${key}"]`)) key = 'plan';
  current = key;
  for (const p of panels()) p.hidden = p.dataset.pnl !== key;
  $('findRes').hidden = true;
  document.querySelectorAll('#rail [data-go]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.go === key)));
  if (open) setSheet(true);
  $('pbody').scrollTop = 0;
  onPanel();
  store.set('gtnh-panel', key);
}
function setSheet(open) {
  $('ctl').classList.toggle('closed', phone() && !open);
  if (phone()) document.querySelectorAll('#rail [data-go]').forEach(b => b.setAttribute('aria-pressed', String(open && b.dataset.go === current)));
}

// bring a setting into view, in its panel or window, and make it flash
function reveal(el) {
  const win = el.closest('.win'), menu = menuOf(el);
  if (menu) { showPanel(menu.panel(el)); el = menu.open(el); }
  else if (win) { showPanel(win.dataset.pnl); openWin(win.id); }
  else showPanel(el.closest('.pnl').dataset.pnl);
  const sg = el.closest('.sg'); if (sg) setShut(sg, false);
  el.closest('.pcat')?.classList.remove('shut');
  if (el.matches('.ptile')) { const k = el.dataset.part; el.click(); el = document.querySelector(`.ptile[data-part="${k}"]`) || el; }
  requestAnimationFrame(() => {
    el.scrollIntoView({ block: 'center' });
    el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash');
    const f = el.matches('input,select,button') ? el : el.querySelector('select,input:not([type=range]),input,button:not(.lk):not(.info)');
    f?.focus({ preventScroll: true });
  });
}
// the Rooms section's editor, for a room just picked
export function showRoom() { const e = document.querySelector('#roomList .red'); if (e) reveal(e); }

// ---------------------------------------------------------------- rail badges and section padlocks
export function setBadge(key, text) {
  const b = railBtn(key); if (!b) return;
  let s = b.querySelector('.badge');
  if (!text) { s?.remove(); return; }
  if (!s) { s = document.createElement('span'); s.className = 'badge'; b.append(s); }
  s.textContent = text;
}
function markLocks() {
  for (const p of panels()) {
    const b = railBtn(p.dataset.pnl), lk = p.querySelector('.ph .lk.sect');
    if (!b) continue;
    const on = lk?.getAttribute('aria-pressed') === 'true';
    let m = b.querySelector('.lockmark');
    if (on && !m) b.insertAdjacentHTML('beforeend', '<svg class="lockmark" viewBox="0 0 16 16" aria-hidden="true"><rect x="3" y="7" width="10" height="7.5" fill="currentColor"/><path d="M5 7V5a3 3 0 0 1 6 0v2" fill="none" stroke="currentColor" stroke-width="2"/></svg>');
    else if (!on && m) m.remove();
    b.title = panelTitle(p.dataset.pnl) + (on ? ' (every setting locked)' : '');
  }
}

// ---------------------------------------------------------------- groups
function setShut(sg, shut) {
  sg.classList.toggle('shut', shut);
  sg.querySelector('.sgh button')?.setAttribute('aria-expanded', String(!shut));
}
const groupKey = sg => `${sg.closest('[data-pnl]')?.dataset.pnl}:${sg.querySelector('.sgh button')?.textContent}`;
// a group with nothing to show for this plan (say, Round rooms on a plan of rectangular rooms) is left out
function tidy() {
  for (const sg of document.querySelectorAll('.sgb')) {
    const shown = [...sg.children].some(c => !c.hidden && !c.classList.contains('hint') && !c.classList.contains('morebtn') && !(c.children.length && [...c.querySelectorAll(':scope > *')].every(x => x.hidden)));
    if (sg.parentElement.classList.contains('empty') === shown) sg.parentElement.classList.toggle('empty', !shown);
  }
  // a window closes with the group that opens it; an info button goes with its explanation
  for (const b of document.querySelectorAll('[data-win]')) { const w = $(b.dataset.win); if (w && !w.hidden && !applicable(b)) w.hidden = true; }
  for (const i of document.querySelectorAll('.info')) { const h = !!$(i.getAttribute('aria-controls'))?.hidden; if (i.hidden !== h) i.hidden = h; }
}

// ---------------------------------------------------------------- info buttons
function addInfo() {
  for (const tip of document.querySelectorAll('.hint.fold')) {
    if (!tip.id) tip.id = `tip-${Math.random().toString(36).slice(2, 8)}`;
    const el = $(tip.dataset.for); if (!el) continue;
    const host = el.type === 'checkbox' ? el.closest('label') : (el.closest('.fld')?.querySelector(':scope>span') || el.closest('label') || el);
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'info'; b.textContent = 'i';
    b.setAttribute('aria-expanded', 'false'); b.setAttribute('aria-controls', tip.id);
    b.setAttribute('aria-label', 'More about this setting'); b.title = 'More about this setting';
    b.addEventListener('click', e => {
      e.preventDefault(); e.stopPropagation();
      const open = !tip.classList.contains('open');
      tip.classList.toggle('open', open); b.setAttribute('aria-expanded', String(open));
    });
    const lk = host.querySelector(':scope > .lk');
    lk ? host.insertBefore(b, lk) : host.append(b);
  }
}

// ---------------------------------------------------------------- finder
function labelOf(el) {
  const c = (el.matches('.fld') ? el.querySelector(':scope > span, :scope > label') : el.matches('.row') ? el.querySelector('label') : el.matches('.sbtn,.morebtn') ? el.querySelector('b') : el)?.cloneNode(true);
  if (!c) return '';
  c.querySelectorAll('button,select,input').forEach(x => x.remove());
  return c.textContent.replace(/\s+/g, ' ').trim();
}
// shown for this plan: not hidden in its panel, and for a setting in a window, the button that opens the window too
function applicable(el) {
  let p = el;
  for (; p && !p.matches('.pnl,.win'); p = p.parentElement) if (p.hidden || p.classList.contains('empty')) return false;
  const opener = p?.matches('.win') && document.querySelector(`[data-win="${p.id}"]`);
  return opener ? applicable(opener) : true;
}
function find(q) {
  const box = $('findRes');
  q = q.trim().toLowerCase();
  if (!q) { box.hidden = true; showPanel(current, { open: true }); return; }
  for (const p of panels()) p.hidden = true;
  box.hidden = false;
  const hits = [], unused = [];
  for (const el of document.querySelectorAll('.pnl[data-pnl] :is(.fld,.chk,.row,.sbtn,.morebtn), .win[data-pnl] :is(.fld,.chk,.row)')) {
    if (el.closest('.dirs') || el.parentElement.closest('.fld,.chk,.row,.sbtn')) continue;
    const label = labelOf(el); if (!label) continue;
    const words = `${label} ${el.title || ''} ${el.querySelector('[title]')?.title || ''}`.toLowerCase();
    const menu = menuOf(el);
    if (!words.includes(q) && !(menu && menu.words(el).toLowerCase().includes(q))) continue;
    const w = el.closest('.win');
    const where = menu ? menu.where(el) : w ? `${panelTitle(w.dataset.pnl)} › ${w.querySelector('h2').textContent}` : panelTitle(el.closest('.pnl').dataset.pnl);
    ((menu ? menu.usable(el) : applicable(el)) ? hits : unused).push({ el, label, where, score: label.toLowerCase().startsWith(q) ? 0 : label.toLowerCase().includes(q) ? 1 : 2 });
  }
  // the rooms by name
  for (const r of rooms?.names() || []) if (r.name.toLowerCase().includes(q)) hits.push({ room: r, label: r.name, where: `Rooms${r.floor ? ` › ${r.floor}` : ''}`, score: r.name.toLowerCase().startsWith(q) ? 0 : 1 });
  hits.sort((a, b) => a.score - b.score); unused.sort((a, b) => a.score - b.score);
  box.innerHTML = `<header class="ph"><h2>Find</h2><p class="sums">${hits.length ? `${hits.length} setting${hits.length > 1 ? 's' : ''} match` : 'No setting in use matches'} “${q.replace(/[<&]/g, '')}”</p></header><div class="findres"></div>`;
  const list = box.querySelector('.findres');
  const item = (h, off) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.innerHTML = '<span></span><small></small>';
    b.firstChild.textContent = h.label; b.lastChild.textContent = h.where;
    if (off) { b.disabled = true; b.title = 'Not used with the current settings: it appears with another style, more floors, or the option it belongs to turned on'; }
    else b.addEventListener('click', () => { $('find').value = ''; if (h.room) { rooms.pick(h.room.name, h.room.f); showRoom(); } else reveal(h.el); });
    list.append(b);
  };
  hits.slice(0, 40).forEach(h => item(h));
  if (unused.length) {
    list.insertAdjacentHTML('beforeend', '<p class="hint findoff">Not used with the current settings (another style, more floors, or an option turned off):</p>');
    unused.slice(0, 20).forEach(h => item(h, true));
  }
  setSheet(true);
}

// ---------------------------------------------------------------- windows
let wins = 0;
// a window the Randomize message would cover moves down below it (on phones, until the message goes)
function clearToast(w) {
  const t = $('toast');
  if (t.hidden || w.hidden) return;
  const a = t.getBoundingClientRect(), b = w.getBoundingClientRect(), y = Math.ceil(a.bottom + 10);
  if (b.top >= y || b.right <= a.left || b.left >= a.right) return;
  if (phone()) w.style.setProperty('--win-top', `${y}px`);
  else w.style.top = `${y}px`;
}
// the message sits in the top left corner of the view, inside it, so it never covers a button
function placeToast() {
  const t = $('toast'); if (t.hidden) return;
  const v = $('view').getBoundingClientRect();
  t.style.left = `${Math.round(v.left + 10)}px`; t.style.top = `${Math.round(v.top + 10)}px`; t.style.transform = 'none';
  t.style.maxWidth = `${Math.max(160, Math.min(560, v.width - 20))}px`;
}
function hideToast() {
  $('toast').hidden = true;
  document.querySelectorAll('.win').forEach(w => w.style.removeProperty('--win-top'));
}
export function openWin(id) {
  const w = $(id); if (!w) return;
  if (w.hidden) {
    const at = store.get(`gtnh-win-${id}`, null);
    const ctl = $('ctl').getBoundingClientRect();
    const x = at ? at[0] : Math.round(ctl.right + 16 + (wins % 3) * 28), y = at ? at[1] : Math.round(ctl.top + 12 + (wins % 3) * 28);
    w.style.left = `${Math.max(0, Math.min(innerWidth - 120, x))}px`; w.style.top = `${Math.max(0, Math.min(innerHeight - 60, y))}px`;
    w.hidden = false; wins++;
  }
  clearToast(w);
  front(w);
  w.querySelector('select,input,button:not(.x)')?.focus({ preventScroll: true });
}
const front = w => document.querySelectorAll('.win').forEach(x => x.classList.toggle('front', x === w));
function dragWin(w) {
  const h = w.querySelector('.wh');
  w.addEventListener('pointerdown', () => front(w));
  h.addEventListener('pointerdown', e => {
    if (e.target.closest('button') || phone()) return;
    const sx = e.clientX - w.offsetLeft, sy = e.clientY - w.offsetTop;
    h.setPointerCapture(e.pointerId);
    h.onpointermove = m => {
      w.style.left = `${Math.max(0, Math.min(innerWidth - 120, m.clientX - sx))}px`;
      w.style.top = `${Math.max(0, Math.min(innerHeight - 40, m.clientY - sy))}px`;
    };
    h.onpointerup = () => { h.onpointermove = null; store.set(`gtnh-win-${w.id}`, [w.offsetLeft, w.offsetTop]); };
  });
}

// ---------------------------------------------------------------- start
export function initShell({ onResize, onPanel: op, rooms: rs, menus: ms } = {}) {
  if (op) onPanel = op;
  rooms = rs || null; menus = ms || [];
  // rail
  $('rail').addEventListener('click', e => {
    const b = e.target.closest('[data-go]'); if (!b) return;
    $('find').value = '';
    if (phone() && b.dataset.go === current && !$('ctl').classList.contains('closed')) { setSheet(false); return; }
    showPanel(b.dataset.go);
  });
  $('sheetClose').addEventListener('click', () => setSheet(false));
  // groups, remembered closed (or, for one closed to start with, open)
  const shut = new Set(store.get('gtnh-shut', []));
  for (const sg of document.querySelectorAll('.sg')) {
    const first = sg.hasAttribute('data-shut');
    if (shut.has(groupKey(sg))) setShut(sg, !first);
    sg.querySelector('.sgh button')?.addEventListener('click', () => {
      setShut(sg, !sg.classList.contains('shut'));
      const k = groupKey(sg); sg.classList.contains('shut') !== first ? shut.add(k) : shut.delete(k); store.set('gtnh-shut', [...shut]);
    });
  }
  addInfo();
  // windows
  document.querySelectorAll('.win').forEach(dragWin);
  document.addEventListener('click', e => {
    const o = e.target.closest('[data-win]'); if (o) { openWin(o.dataset.win); return; }
    const c = e.target.closest('.win [data-close]'); if (c) { c.closest('.win').hidden = true; return; }
    if (e.target.closest('[data-open-export]')) { $('randPop').hidden = true; $('exportDlg').showModal(); return; }
    if (e.target.closest('#exportDlg [data-close]') || e.target === $('exportDlg')) { $('exportDlg').close(); return; }
    if (e.target.closest('#modDlg [data-close]') || e.target === $('modDlg')) { $('modDlg').close(); return; }
    if (!e.target.closest('#randPop,#bRandOpt') && !$('randPop').hidden) { $('randPop').hidden = true; $('bRandOpt').setAttribute('aria-expanded', 'false'); }
  });
  // the in-game mod: a window on the first visit, never again once it is closed (Close, Esc or outside it)
  const md = $('modDlg');
  md.addEventListener('close', () => store.set(MOD_SEEN, true));
  if (!store.get(MOD_SEEN, false)) md.showModal();
  // Randomize menu, and a toast with what Randomize did
  $('bRandOpt').addEventListener('click', () => {
    const p = $('randPop'); p.hidden = !p.hidden; $('bRandOpt').setAttribute('aria-expanded', String(!p.hidden));
  });
  let tt = 0;
  new MutationObserver(() => {
    const t = $('toast'), msg = $('randNote').textContent;
    t.textContent = msg; t.classList.toggle('bad', /^No usable/.test(msg)); t.hidden = false;
    placeToast();
    document.querySelectorAll('.win:not([hidden])').forEach(clearToast);
    clearTimeout(tt); tt = setTimeout(hideToast, 7000);
  }).observe($('randNote'), { childList: true, characterData: true, subtree: true });
  $('toast').addEventListener('click', hideToast);
  // keys: / finds a setting, Escape closes the top window or menu
  document.addEventListener('keydown', e => {
    if (e.key === '/' && !e.target.closest('input,select,textarea') && !document.querySelector('dialog[open]')) { e.preventDefault(); setSheet(true); $('find').focus(); }
    if (e.key === 'Escape') {
      if (!$('randPop').hidden) { $('randPop').hidden = true; $('bRandOpt').focus(); return; }
      if (e.target === $('find') && $('find').value) { $('find').value = ''; find(''); return; }
      const w = document.querySelector('.win.front:not([hidden])') || [...document.querySelectorAll('.win:not([hidden])')].pop();
      if (w && !document.querySelector('dialog[open]')) { w.hidden = true; return; }
      if (phone() && !$('ctl').classList.contains('closed') && !document.querySelector('dialog[open]')) setSheet(false);
    }
  });
  $('find').addEventListener('input', () => find($('find').value));
  $('find').addEventListener('keydown', e => { if (e.key === 'Enter') $('findRes').querySelector('.findres button')?.click(); });
  // keep groups, windows and info buttons in step with what app.js shows or hides
  let q = 0;
  const later = () => { if (!q) q = requestAnimationFrame(() => { q = 0; tidy(); }); };
  new MutationObserver(later).observe(document.body, { attributes: true, attributeFilter: ['hidden'], subtree: true, childList: true });
  new MutationObserver(markLocks).observe($('pbody'), { attributes: true, attributeFilter: ['aria-pressed'], subtree: true });
  // phones: the sheet sits on the bottom bar
  const railH = () => document.documentElement.style.setProperty('--rail-h', `${$('rail').offsetHeight}px`);
  new ResizeObserver(railH).observe($('rail'));
  const mq = matchMedia(PHONE);
  mq.addEventListener('change', () => setSheet(!mq.matches));
  let rz = 0;
  new ResizeObserver(placeToast).observe($('view'));
  if (onResize) new ResizeObserver(() => { clearTimeout(rz); rz = setTimeout(onResize, 120); }).observe($('view'));
  showPanel(store.get('gtnh-panel', 'plan'), { open: !phone() });
  setSheet(!phone());
  tidy(); markLocks(); railH();
}
