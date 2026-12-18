// Screenshots of the Blocks panel as it is and of the mockups in mockups.js.
// Run with the planner served on localhost:8765:  node mockups/ui-rework/blocks/capture.cjs
const { chromium } = require('playwright');
const path = require('path');
const OUT = __dirname;
(async () => {
  const { ROLES } = await import(path.join(__dirname, '../../../docs/js/build.js'));
  const KEY = Object.fromEntries(ROLES.map(r => [r.label, r.key]));
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1440, height: 2800 }, deviceScaleFactor: 1 });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8765/'); await p.evaluate(() => localStorage.clear()); await p.reload(); await p.waitForTimeout(1500);
  await p.click('[data-theme="dark"]');
  await p.click('#rail [data-go="blocks"]'); await p.waitForTimeout(300);
  // each theme's colours
  const STRIP = ['wall', 'base', 'pillar', 'accent', 'floor', 'aisle', 'ceiling', 'light'];
  const themes = [];
  for (const name of await p.$$eval('#presets .chip', a => a.map(c => c.dataset.name))) {
    await p.click(`#presets .chip[data-name="${name}"]`); await p.waitForTimeout(120);
    themes.push(await p.evaluate(([name, KEY, STRIP]) => {
      const c = document.querySelector(`#presets .chip[data-name="${name}"]`);
      const sw = {}; for (const r of document.querySelectorAll('#roles .sbtn')) sw[KEY[r.querySelector('b').textContent]] = r.querySelector('.sw').outerHTML;
      return { name, tier: c.querySelector('.tier').textContent, sw: STRIP.map(k => sw[k]).filter(Boolean) };
    }, [name, KEY, STRIP]));
  }
  // a random base with plenty of parts
  let best = 0;
  for (let i = 0; i < 25 && best < 26; i++) { await p.click('#bRandom'); await p.waitForTimeout(900); best = await p.locator('#roles .sbtn').count(); }
  await p.click('#rail [data-go="blocks"]'); await p.waitForTimeout(300);
  if (await p.locator('.pnl[data-pnl="blocks"]').isHidden()) { await p.click('#rail [data-go="blocks"]'); await p.waitForTimeout(300); }
  const data = await p.evaluate((KEY) => {
    const sb = b => ({ label: b.querySelector('b').textContent, block: b.querySelector('small').textContent, title: b.title });
    const parts = [...document.querySelectorAll('#roles .sbtn')].map(b => ({ key: KEY[b.querySelector('b').textContent], ...sb(b), sw: b.querySelector('.sw').outerHTML }));
    const GK = { Walls: 'wall', 'Tower walls': 'towerWall', Floors: 'floor', 'Ceilings and roofs': 'ceiling', Domes: 'dome', 'Tower roofs': 'spire' };
    const grads = [...document.querySelectorAll('#grads .sbtn')].map(b => ({ key: GK[b.querySelector('b').textContent], ...sb(b), on: b.classList.contains('on'), sw: (b.querySelector('.gsw') || b.querySelector('.sw')).outerHTML }));
    const cur = document.querySelector('#presets .chip[aria-pressed="true"]');
    return { parts, grads, current: cur ? cur.dataset.name : null, progress: document.querySelector('#progress').selectedOptions[0].textContent };
  }, KEY);
  data.themes = themes;
  if (!data.current) data.current = themes[0].name;
  console.log(`${data.parts.length} parts, ${data.grads.length} gradients, ${themes.length} themes, theme ${data.current}`);
  const shot = async (file) => {
    await p.evaluate(() => document.querySelector('#pbody').scrollTop = 0);
    const box = await p.locator('#ctl').boundingBox();
    const h = await p.evaluate(() => document.querySelector('.pnl[data-pnl="blocks"]').getBoundingClientRect().bottom + 10);
    await p.screenshot({ path: path.join(OUT, file), clip: { x: 0, y: 0, width: box.x + box.width, height: Math.min(2800, Math.ceil(h)) } });
  };
  // the panel's own height stops at the window; let it grow so the whole panel shows
  await p.addStyleTag({ content: '.ctl,#pbody{height:auto!important;max-height:none!important;overflow:visible!important}' });
  await shot('0-current.png');
  await p.addScriptTag({ path: path.join(__dirname, 'mockups.js') });
  const run = async (fn, arg, file) => { await p.evaluate(([fn, arg, D]) => window.blockMockups(D)[fn](arg), [fn, arg, data]); await p.waitForTimeout(150); await shot(file); };
  await run('A', undefined, '1-grouped.png');
  await run('A', ['Walls', 'Floors and ceilings', 'Lights and glass', 'Stairs and basement', 'Slopes and supports', 'Outdoors', 'Castle'], '1-grouped-open.png');
  await run('B', 'theme', '2-tabs-theme.png');
  await run('B', 'parts', '2-tabs-parts.png');
  await run('C', 'wall', '3-cutaway.png');
  await run('D', 'wall', '4-cutaway-grouped.png');
  await run('D', 'floor', '4-cutaway-grouped-floor.png');
  await run('D', 'light', '4-cutaway-grouped-light.png');
  console.log('errors', errs);
  await b.close();
})();
