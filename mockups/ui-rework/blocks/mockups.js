// Blocks panel mockups. Injected into the running planner by capture.cjs, which passes in the
// themes, parts and gradients it read from the real panel. Nothing here is wired to the planner.
window.blockMockups = (D) => {
  const CATS = [
    ['Walls', ['wall', 'base', 'pillar', 'skirting', 'accent', 'frame']],
    ['Floors and ceilings', ['floor', 'aisle', 'ceiling', 'spire']],
    ['Lights and glass', ['light', 'bar', 'trim', 'window', 'glass']],
    ['Stairs and basement', ['stairs', 'rail', 'subFloor', 'subWall']],
    ['Slopes and supports', ['slope', 'support', 'supportCap']],
    ['Outdoors', ['road', 'roadLine', 'sidewalk', 'yard', 'green', 'path', 'plaza', 'lampPost', 'streetLight']],
    ['Castle', ['portcullis', 'bridgeDeck', 'bridgeFrame', 'chain']],
  ];
  const GRAD_OF = { wall: ['wall', 'towerWall'], floor: ['floor'], ceiling: ['ceiling', 'dome'], spire: ['spire'] };
  const P = Object.fromEntries(D.parts.map(p => [p.key, p]));
  const G = Object.fromEntries(D.grads.map(g => [g.key, g]));
  const cur = D.themes.find(t => t.name === D.current) || D.themes[0];
  const css = document.createElement('style');
  css.textContent = `
  .mk-strip{display:flex;gap:2px}.mk-strip .sw{width:16px;height:16px;border-radius:0}
  .mk-strip.big .sw{width:22px;height:22px}
  .mk-theme{display:grid;grid-template-columns:1fr auto;gap:6px 8px;align-items:center;border:2px solid var(--rule);background:var(--plate);padding:8px}
  .mk-theme b{font:600 14px "Chakra Petch",sans-serif}
  .mk-theme .mk-strip{grid-column:1/-1}
  .mk-row{display:flex;gap:6px;flex-wrap:wrap}
  .mk-cat{border-top:1px solid var(--rule);padding:8px 0 2px}
  .mk-cath{display:flex;align-items:center;gap:8px;width:100%;background:none;border:0;color:var(--ink);padding:2px 0 6px;font:600 13px "Chakra Petch",sans-serif;text-align:left}
  .mk-cath .n{color:var(--mute);font:400 11px "IBM Plex Mono",monospace}
  .mk-cath .mk-strip{margin-left:auto}
  .mk-cath::before{content:"▾";color:var(--mute);width:10px}
  .mk-cat.shut .mk-cath::before{content:"▸"}
  .mk-cat.shut .mk-tiles{display:none}
  .mk-tiles{display:grid;grid-template-columns:1fr 1fr;gap:5px}
  .mk-tile{position:relative;display:grid;grid-template-columns:30px minmax(0,1fr);gap:7px;align-items:center;border:2px solid var(--rule);background:var(--plate);padding:4px 6px;text-align:left;color:var(--ink);min-height:42px}
  .mk-tile .sw,.mk-tile .gsw{width:30px;height:30px}
  .mk-tile b{display:block;font:600 12px/1.2 "Chakra Petch",sans-serif}
  .mk-tile small{display:block;font-size:11px;color:var(--mute);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .mk-tile.hasg{padding-right:22px}
  .mk-tile .gb{position:absolute;right:4px;top:50%;transform:translateY(-50%);width:13px;height:22px;border:1px solid var(--steel);background:linear-gradient(#5d6470,#2a2e37)}
  .mk-tile .gb::after{content:"";position:absolute;left:2px;right:2px;bottom:-6px;height:2px}
  .mk-tile .gb.on{border-color:var(--hz);background:linear-gradient(var(--hz),#6e5200)}
  .mk-tabs{display:grid;grid-template-columns:repeat(3,1fr);border:2px solid var(--lo);margin:10px 0 4px}
  .mk-tabs button{background:var(--well);border:0;color:var(--mute);padding:8px 2px;font:400 10px "Silkscreen",monospace;letter-spacing:.04em}
  .mk-tabs button+button{border-left:2px solid var(--lo)}
  .mk-tabs button.on{background:var(--hz);color:#111}
  .mk-tabs i{font:400 10px "IBM Plex Mono",monospace;font-style:normal;opacity:.75}
  .mk-cards{display:grid;grid-template-columns:1fr 1fr;gap:6px}
  .mk-card{display:grid;gap:5px;border:2px solid var(--rule);background:var(--plate);padding:6px;text-align:left;color:var(--ink)}
  .mk-card .mk-top{display:flex;justify-content:space-between;align-items:center;gap:4px}
  .mk-card b{font:600 12.5px "Chakra Petch",sans-serif;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .mk-card .mk-strip .sw{width:100%;height:18px;flex:1}
  .mk-card.on{border-color:var(--hz);box-shadow:0 0 0 1px var(--hz)}
  .mk-card.gen{border-style:dashed;align-content:center;justify-items:center;color:var(--cy);font:400 10px "Silkscreen",monospace;min-height:64px}
  .mk-tierh{font:400 10px "Silkscreen",monospace;color:var(--mute);letter-spacing:.06em;margin:10px 0 5px}
  .mk-list{display:grid;gap:4px}
  .mk-list .sbtn{min-height:36px}
  .mk-lh{font:400 10px "Silkscreen",monospace;color:var(--mute);letter-spacing:.06em;margin:10px 0 2px}
  .mk-search{width:100%;margin:4px 0 2px}
  .mk-cut{position:relative;display:grid;grid-template-columns:repeat(20,1fr);border:2px solid var(--lo);background:#0c0e12;margin-top:6px}
  .mk-cut i{display:block;aspect-ratio:1;background-size:100% 100%!important;image-rendering:pixelated}
  .mk-cut i.hl{outline:2px solid var(--hz);outline-offset:-2px;position:relative;z-index:1}
  .mk-cut .pin{position:absolute;transform:translate(-50%,-50%);width:17px;height:17px;border-radius:50%;background:#111;color:var(--hz);border:2px solid var(--hz);font:700 9px "IBM Plex Mono",monospace;display:grid;place-items:center;z-index:2}
  .mk-cut .pin.on{background:var(--hz);color:#111}
  .mk-sel{display:grid;grid-template-columns:44px 1fr;gap:4px 10px;align-items:center;border:2px solid var(--hz);background:var(--plate);padding:8px;margin-top:8px}
  .mk-sel .sw{width:44px;height:44px;grid-row:1/4}
  .mk-sel b{font:600 14px "Chakra Petch",sans-serif}
  .mk-sel small{color:var(--mute);font-size:12px}
.mk-tile.on{border-color:var(--hz);box-shadow:0 0 0 1px var(--hz)}
  .mk-swb{position:relative;display:block;width:30px;height:30px}.mk-swb .sw{display:block;width:30px;height:30px}
  .mk-pn{position:absolute;left:-5px;top:-5px;min-width:14px;height:14px;border-radius:7px;background:#111;color:var(--hz);border:1px solid var(--hz);font:700 8px/12px "IBM Plex Mono",monospace;text-align:center;padding:0 2px}
  .mk-tile.on .mk-pn{background:var(--hz);color:#111}
  .mk-selnum{display:inline-grid;place-items:center;width:18px;height:18px;border-radius:50%;background:var(--hz);color:#111;font:700 10px "IBM Plex Mono",monospace;margin-right:6px;vertical-align:2px}
  .mk-caprow{display:flex;justify-content:space-between;align-items:baseline;font-size:12px;color:var(--mute)}
  .mk-caprow .linkb{font-size:12px}
  .mk-sel+.mk-cat{margin-top:10px}
  .mk-icons{display:grid;grid-template-columns:repeat(5,1fr);gap:6px 4px}
  .mk-ic{display:grid;justify-items:center;gap:3px;background:none;border:0;color:var(--ink);padding:3px 0;font:500 10px/1.15 "Chakra Petch",sans-serif;text-align:center}
  .mk-ic .sw{width:34px;height:34px;border:2px solid var(--rule)}
  .mk-ic.on .sw{border-color:var(--hz)}
  .mk-ic .mk-n{font:400 9px "IBM Plex Mono",monospace;color:var(--mute)}
  `;
  document.head.append(css);
  const h = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstChild; };
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const strip = (keys, src = P, cls = '') => `<span class="mk-strip ${cls}">${keys.filter(k => src[k]).map(k => src[k].sw).join('')}</span>`;
  const tier = t => `<small class="tier" style="font:500 10px 'IBM Plex Mono',monospace;padding:1px 4px;background:#111;color:#ddd">${esc(t)}</small>`;
  const themeStrip = (t, cls = '') => `<span class="mk-strip ${cls}">${t.sw.join('')}</span>`;
  const gradBadge = k => { const gs = (GRAD_OF[k] || []).filter(g => G[g]); if (!gs.length) return ''; const on = gs.some(g => G[g].on); return `<span class="gb${on ? ' on' : ''}" title="${on ? 'Has a gradient' : 'Can take a gradient'}"></span>`; };
  const progress = `<label class="fld"><span>My progress</span><select><option>${esc(D.progress)}</option></select></label>`;
  const body = (pnl) => { const box = document.querySelector('.pnl[data-pnl="blocks"]'); [...box.children].forEach(c => { if (!c.matches('.ph')) c.remove(); }); box.append(pnl); return box; };
  const cats = () => CATS.map(([name, keys]) => [name, keys.filter(k => P[k])]).filter(([, ks]) => ks.length);

  // A: grouped parts in a two-column grid, with the theme as one card and gradients on the parts themselves
  const A = (open = ['Walls', 'Floors and ceilings']) => {
    const w = document.createElement('div');
    w.append(h(`<section class="sg"><h3 class="sgh"><button type="button" aria-expanded="true">Theme</button></h3><div class="sgb">
      ${progress}
      <div class="mk-theme"><b>${esc(cur.name)} ${tier(cur.tier)}</b><span></span>${themeStrip(cur, 'big')}
      <div class="mk-row" style="grid-column:1/-1"><button class="chip" type="button">Change theme…</button><button class="chip mk" type="button">Palette generator…</button></div></div>
    </div></section>`));
    const sg = h(`<section class="sg"><h3 class="sgh"><button type="button" aria-expanded="true">Parts</button></h3><div class="sgb"></div></section>`);
    for (const [name, ks] of cats()) {
      const c = h(`<div class="mk-cat${open.includes(name) ? '' : ' shut'}"><button class="mk-cath" type="button">${esc(name)} <span class="n">${ks.length}</span>${strip(ks)}</button><div class="mk-tiles"></div></div>`);
      for (const k of ks) c.querySelector('.mk-tiles').append(h(`<button class="mk-tile${gradBadge(k) ? ' hasg' : ''}" type="button" title="${esc(P[k].title)}">${P[k].sw}<span><b>${esc(P[k].label.replace(' (default)', ''))}</b><small>${esc(P[k].block)}</small></span>${gradBadge(k)}</button>`));
      sg.querySelector('.sgb').append(c);
    }
    sg.querySelector('.sgb').append(h(`<p class="hint">Click a part to pick its block. The bar at the right of walls, floors and ceilings opens their gradient.</p>`));
    w.append(sg);
    return body(w);
  };

  // B: tabs for Theme, Parts and Gradients; themes as cards with their colours
  const B = (tab = 'theme') => {
    const w = document.createElement('div');
    w.append(h(`<div class="mk-tabs"><button class="${tab === 'theme' ? 'on' : ''}">Theme</button><button class="${tab === 'parts' ? 'on' : ''}">Parts <i>${D.parts.length}</i></button><button class="${tab === 'grads' ? 'on' : ''}">Gradients <i>${D.grads.length}</i></button></div>`));
    const pad = h(`<div style="padding:4px 14px 14px"></div>`);
    if (tab === 'theme') {
      pad.append(h(progress));
      const tiers = [...new Set(D.themes.map(t => t.tier))];
      for (const tr of tiers) {
        pad.append(h(`<div class="mk-tierh">${esc(tr === 'LV' ? 'LV and below' : tr)}</div>`));
        const g = h(`<div class="mk-cards"></div>`);
        for (const t of D.themes.filter(x => x.tier === tr)) g.append(h(`<button class="mk-card${t.name === cur.name ? ' on' : ''}" type="button"><span class="mk-top"><b>${esc(t.name)}</b>${tier(t.tier)}</span>${themeStrip(t)}</button>`));
        pad.append(g);
      }
      pad.lastChild.append(h(`<button class="mk-card gen" type="button">+ Palette<br>generator</button>`));
    } else {
      pad.append(h(`<input class="mk-search" type="search" placeholder="Find a part…">`));
      for (const [name, ks] of cats()) {
        pad.append(h(`<div class="mk-lh">${esc(name)}</div>`));
        const l = h(`<div class="mk-list"></div>`);
        for (const k of ks) l.append(h(`<button class="sbtn" type="button">${P[k].sw}<span><b>${esc(P[k].label)}</b><small>${esc(P[k].block)}</small></span></button>`));
        pad.append(l);
      }
    }
    w.append(pad);
    return body(w);
  };

  // C: a cutaway of the build; click a part of the picture (or its icon) to pick its block
  const C = (sel = 'wall', hybrid = false) => {
    const W = 20, cells = [];
    const has = k => !!P[k];
    const pick = (...ks) => ks.find(has) || null;
    const put = (r, c, k) => { cells[r] = cells[r] || []; cells[r][c] = k; };
    const storey = (top, h, door) => {
      for (let r = top; r < top + h; r++) for (let c = 0; c < W; c++) {
        const y = r - top;
        let k = 'wall';
        if (c < 2 || c > W - 3) k = 'pillar';
        else if (y === 0 && (c === 2 || c === W - 3) && has('slope')) k = 'slope';
        else if (y === 1) k = pick('accent', 'wall');
        else if (y === h - 1) k = pick('skirting', 'wall');
        else if (door && c >= 8 && c <= 11 && y >= 2) k = (c === 8 || c === 11 || y === 2) ? pick('frame', 'wall') : 'void';
        else if (!door && (c === 5 || c === 14) && y >= 2 && y <= h - 3) k = pick('window', 'wall');
        else if ((c === 9 || c === 10) && !door && y >= 2) k = pick('bar', 'wall');
        put(r, c, k);
      }
    };
    const floorRow = (r, lights) => { for (let c = 0; c < W; c++) put(r, c, c >= 8 && c <= 11 ? pick('aisle', 'floor') : lights && c % 5 === 2 ? pick('light', 'floor') : 'floor'); };
    for (let c = 0; c < W; c++) put(0, c, c < 2 || c > W - 3 || c % 3 === 0 ? 'base' : 'void');
    for (let c = 0; c < W; c++) put(1, c, c % 6 === 3 ? pick('light', 'ceiling') : 'ceiling');
    storey(2, 7, false); floorRow(9, true); storey(10, 7, true); floorRow(17, false);
    for (let c = 0; c < W; c++) put(18, c, pick(c >= 8 && c <= 11 ? 'path' : 'green', 'base'));
    const style = k => (P[k] && (P[k].sw.match(/style="([^"]*)"/) || [])[1]) || 'background:#0c0e12';
    const order = [], pinAt = {};
    cells.forEach((row, r) => row.forEach((k, c) => { if (k && k !== 'void' && !order.includes(k)) { order.push(k); } if (k && k !== 'void' && !pinAt[k]) pinAt[k] = [r, c]; }));
    // pins at a typical cell of each part
    const PIN = { wall: [5, 3], base: [0, 0], pillar: [13, 0], skirting: [8, 4], accent: [3, 6], frame: [12, 8], floor: [9, 5], aisle: [17, 9], ceiling: [1, 6], light: [9, 2], bar: [5, 9], window: [5, 5], slope: [2, 2], path: [18, 9], green: [18, 3] };
    const num = Object.fromEntries(order.map((k, i) => [k, i + 1]));
    const cut = h(`<div class="mk-cut"></div>`);
    cells.forEach(row => row.forEach(k => cut.append(h(`<i class="${k === sel ? 'hl' : ''}" style="${k === 'void' ? 'background:#0c0e12' : style(k)}"></i>`))));
    for (const k of order) { const [r, c] = PIN[k] || pinAt[k]; cut.append(h(`<span class="pin${k === sel ? ' on' : ''}" style="left:${(c + .5) / W * 100}%;top:${(r + .5) / 19 * 100}%">${num[k]}</span>`)); }
    if (hybrid) {
      // D: the cutaway on top of A's theme card and grouped parts; picture, card and tiles share one selection
      const w = document.createElement('div');
      w.append(h(`<section class="sg"><h3 class="sgh"><button type="button" aria-expanded="true">Theme</button></h3><div class="sgb">
        ${progress}
        <div class="mk-theme"><b>${esc(cur.name)} ${tier(cur.tier)}</b><span></span>${themeStrip(cur, 'big')}
        <div class="mk-row" style="grid-column:1/-1"><button class="chip" type="button">Change theme…</button><button class="chip mk" type="button">Palette generator…</button></div></div>
      </div></section>`));
      const sg = h(`<section class="sg"><h3 class="sgh"><button type="button" aria-expanded="true">Parts</button></h3><div class="sgb"></div></section>`);
      const b = sg.querySelector('.sgb');
      b.append(h(`<div class="mk-caprow"><span>Click the picture or a part below</span><button type="button" class="linkb">Hide picture</button></div>`), cut);
      const s = P[sel], gs = (GRAD_OF[sel] || []).filter(g => G[g]);
      b.append(h(`<div class="mk-sel">${s.sw}<b>${num[sel] ? `<span class="mk-selnum">${num[sel]}</span>` : ''}${esc(s.label)}</b><small>${esc(s.block)}</small><div class="mk-row"><button class="chip" type="button">Change block…</button>${gs.length ? `<button class="chip" type="button">${gs.some(g => G[g].on) ? 'Edit gradient…' : 'Add gradient…'}</button>` : ''}</div></div>`));
      const open = cats().filter(([, ks]) => ks.includes(sel)).map(([n]) => n);
      for (const [name, ks] of cats()) {
        const c = h(`<div class="mk-cat${open.includes(name) ? '' : ' shut'}"><button class="mk-cath" type="button">${esc(name)} <span class="n">${ks.length}</span>${strip(ks)}</button><div class="mk-tiles"></div></div>`);
        for (const k of ks) c.querySelector('.mk-tiles').append(h(`<button class="mk-tile${gradBadge(k) ? ' hasg' : ''}${k === sel ? ' on' : ''}" type="button" title="${esc(P[k].title)}"><span class="mk-swb">${P[k].sw}${num[k] ? `<span class="mk-pn">${num[k]}</span>` : ''}</span><span><b>${esc(P[k].label.replace(' (default)', ''))}</b><small>${esc(P[k].block)}</small></span>${gradBadge(k)}</button>`));
        b.append(c);
      }
      w.append(sg);
      return body(w);
    }
    const w = document.createElement('div');
    w.append(h(`<section class="sg"><h3 class="sgh"><button type="button" aria-expanded="true">Theme</button></h3><div class="sgb">
      <div class="mk-theme"><b>${esc(cur.name)} ${tier(cur.tier)}</b><button class="chip" type="button">Change…</button>${themeStrip(cur)}</div></div></section>`));
    const sg = h(`<section class="sg"><h3 class="sgh"><button type="button" aria-expanded="true">Parts</button></h3><div class="sgb"></div></section>`);
    const b = sg.querySelector('.sgb');
    b.append(h(`<p class="hint" style="margin:0">Click a part of the picture, or an icon below, to change its block.</p>`), cut);
    const s = P[sel];
    const gs = (GRAD_OF[sel] || []).filter(g => G[g]);
    b.append(h(`<div class="mk-sel">${s.sw}<b>${esc(s.label)}</b><small>${esc(s.block)}</small><div class="mk-row"><button class="chip" type="button">Change block…</button>${gs.length ? '<button class="chip" type="button">Add gradient…</button>' : ''}</div></div>`));
    const others = D.parts.map(p => p.key);
    const ic = h(`<div class="mk-icons" style="margin-top:10px"></div>`);
    for (const k of others) ic.append(h(`<button class="mk-ic${k === sel ? ' on' : ''}" type="button" title="${esc(P[k].label)}">${P[k].sw}<span>${esc(P[k].label.replace(' (default)', '').split(/,| and /)[0])}</span>${num[k] ? `<span class="mk-n">${num[k]}</span>` : ''}</button>`));
    b.append(h(`<div class="mk-lh">All parts</div>`), ic);
    w.append(sg);
    return body(w);
  };
  const Dh = sel => C(sel, true);
  return { A, B, C, D: Dh };
};
