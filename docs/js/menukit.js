// What the picture menus share (detailmenu.js for Tiles, choicemenu.js for Details and Plan).
export const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

// new contents for a box, only when they differ, with the keyboard's place kept (data-f names each control)
export function fill(el, html) {
  if (el._html === html) return;
  const a = document.activeElement, f = el.contains(a) && a.dataset.f;
  el._html = html; el.innerHTML = html;
  if (f) el.querySelector(`[data-f="${CSS.escape(f)}"]`)?.focus({ preventScroll: true });
}

// a padlock for one setting, or for several together
export const lockButton = (plan, padlock) => (keys, what) => {
  const n = keys.filter(k => (plan().locks || []).includes(k)).length;
  return `<button type="button" class="lk" ${keys.length > 1 ? `data-keys="${keys.join(' ')}"` : `data-lock="${keys[0]}"`} data-f="lk-${keys[0]}" aria-pressed="${n === keys.length ? 'true' : n ? 'mixed' : 'false'}" aria-label="Lock &quot;${esc(what)}&quot; when randomizing" title="Lock: Randomize keeps this setting">${padlock(!n)}</button>`;
};

// the head of a gallery window: its title, Previous and Next, and the close button
export const GALLERY_HEAD = '<div class="wh"><h2></h2><button type="button" class="step" data-step="-1">‹ Previous</button><button type="button" class="step" data-step="1">Next ›</button><button type="button" class="x" data-close aria-label="Close">×</button></div>';

// a gallery window ends above the foot of the page, wherever it was moved to (on phones the page sets its size)
export function keepInside(win) {
  const fit = () => { win.style.maxHeight = innerWidth > 980 ? `${Math.max(300, innerHeight - win.offsetTop - 10)}px` : ''; };
  const head = win.querySelector('.wh');
  addEventListener('resize', fit); head.addEventListener('pointerup', fit); head.addEventListener('pointerdown', () => { win.style.maxHeight = `${win.offsetHeight}px`; });
  return fit;
}

// a part of a picture is picked with Enter or the space bar too
export const zoneKeys = (menu, pick) => menu.addEventListener('keydown', e => { const z = e.target.closest('g[data-zone]'); if (z && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); pick(z); } });
