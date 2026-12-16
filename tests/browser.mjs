// Drives the Reveal page in real browser engines and takes screenshots.
// Run: PLAYWRIGHT_BROWSERS_PATH=.playwright-browsers node tests/browser.mjs [outDir] [--live]
// Uses a fake-name test link only; never a real Draw.
import { webkit, chromium, devices } from 'playwright';
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';

const require = createRequire(import.meta.url);
const LinkCode = require('../site/link-code.js');

const outDir = resolve(process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : 'test-results');
const live = process.argv.includes('--live');
mkdirSync(outDir, { recursive: true });

const fragment = LinkCode.encode('TST', {
  giver: { nickname: 'Ξωτικό', name: 'Άλκηστις' },
  recipient: { nickname: 'Τάρανδος', name: 'Βασίλης' },
  budget: '10€', date: '2026-12-31'
});
const base = live ? 'https://nchatzi.github.io/secret-santa/' : 'file://' + resolve('site/index.html');
const url = base + '#' + fragment;

const targets = [
  { name: 'iphone', engine: webkit, ctx: devices['iPhone 13'], fullGame: true },
  { name: 'iphone-se', engine: webkit, ctx: devices['iPhone SE'] },
  { name: 'android', engine: chromium, ctx: devices['Pixel 7'] },
  { name: 'desktop', engine: chromium, ctx: { viewport: { width: 1440, height: 900 } } }
];

const problems = [];
function check(target, ok, msg) {
  console.log(`  ${ok ? '✓' : '✗'} ${msg}`);
  if (!ok) problems.push(`[${target}] ${msg}`);
}

async function noHorizontalOverflow(page) {
  return page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
}

async function inViewport(page, selector) {
  return page.evaluate(sel => {
    const r = document.querySelector(sel).getBoundingClientRect();
    return r.width > 0 && r.height > 0 && r.left >= -1 && r.right <= window.innerWidth + 1 &&
      r.top >= -1 && r.bottom <= window.innerHeight + 1;
  }, selector);
}

for (const t of targets) {
  console.log(`\n▶ ${t.name}`);
  const browser = await t.engine.launch();
  const context = await browser.newContext({ ...t.ctx, locale: 'el-GR' });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error' && !/fonts\.g/.test(m.text())) errors.push(m.text()); });

  await page.goto(url, { waitUntil: 'load' });
  await page.waitForTimeout(800);
  await page.screenshot({ path: `${outDir}/${t.name}-1-intro.png` });
  check(t.name, await page.locator('#giver-name').textContent() === 'Άλκηστις', 'intro shows the Giver');
  check(t.name, await noHorizontalOverflow(page), 'intro: page no wider than screen');
  check(t.name, await inViewport(page, '#gift'), 'intro: gift fully on screen');
  const land = await page.evaluate(() => [...document.querySelectorAll('.landscape svg')].map(s => {
    const r = s.getBoundingClientRect(); return r.width > 2 && r.height > 2 && r.bottom <= innerHeight + 1;
  }));
  check(t.name, land.length === 10 && land.every(Boolean), `landscape: all ${land.length} pieces visible`);

  if (t.ctx.hasTouch) await page.locator('#gift').tap(); else await page.locator('#gift').click();
  await page.waitForTimeout(600);
  await page.screenshot({ path: `${outDir}/${t.name}-2-shaking.png` });
  await page.waitForTimeout(2600);
  await page.screenshot({ path: `${outDir}/${t.name}-3-reveal.png` });
  check(t.name, await page.locator('#reveal').isVisible(), 'reveal screen shown after tap');
  check(t.name, await page.locator('#rec-name').textContent() === 'Βασίλης', 'reveal shows the Recipient');
  check(t.name, await noHorizontalOverflow(page), 'reveal: page no wider than screen');
  await page.screenshot({ path: `${outDir}/${t.name}-4-reveal-full.png`, fullPage: true });

  // Game
  await page.locator('#play').click();
  await page.waitForTimeout(400);
  await page.screenshot({ path: `${outDir}/${t.name}-5-game-start.png` });
  check(t.name, await inViewport(page, '#g-panel'), 'game: start panel centered on screen');
  check(t.name, await inViewport(page, '#g-close'), 'game: close button on screen');
  check(t.name, await inViewport(page, '#sound'), 'game: sound button on screen');
  await page.locator('#g-start').click();

  // Sweep the sleigh left and right like a player would.
  const vp = page.viewportSize();
  const y = vp.height - 60;
  const seconds = t.fullGame ? 31 : 6;
  const start = Date.now();
  let shot = false;
  while (Date.now() - start < seconds * 1000) {
    for (const fx of [0.15, 0.5, 0.85, 0.5]) {
      await page.mouse.move(vp.width * fx, y, { steps: 6 });
      await page.waitForTimeout(120);
    }
    if (!shot && Date.now() - start > 3000) {
      await page.screenshot({ path: `${outDir}/${t.name}-6-game-playing.png` });
      shot = true;
    }
  }
  const time = Number(await page.locator('#g-time').textContent());
  const score = Number(await page.locator('#g-score').textContent());
  console.log(`    (after ${seconds}s: timer ${time}, score ${score})`);
  check(t.name, time < 30, 'game: timer counts down');
  if (t.fullGame) {
    await page.waitForTimeout(800);
    await page.screenshot({ path: `${outDir}/${t.name}-7-game-over.png` });
    check(t.name, await page.locator('#g-panel').isVisible(), 'game: end panel after 30s');
    check(t.name, Number(await page.locator('#g-best').textContent()) === score, 'game: best score saved');
  }
  await page.locator('#g-close').click();
  check(t.name, await page.locator('#game').isHidden(), 'game closes');

  // Replay
  await page.locator('#again').click();
  check(t.name, await page.locator('#intro').isVisible(), '"Δες ξανά" returns to the gift');

  check(t.name, errors.length === 0, 'no JavaScript errors' + (errors.length ? ': ' + errors.join(' | ') : ''));

  // Broken link
  await page.goto(base + '#d=TST&x=broken', { waitUntil: 'load' });
  await page.reload();
  await page.waitForTimeout(300);
  check(t.name, await page.locator('#broken').isVisible(), 'broken link shows the friendly error');
  await page.screenshot({ path: `${outDir}/${t.name}-8-broken.png` });

  await browser.close();
}

console.log(problems.length ? `\n✗ ${problems.length} problem(s):\n` + problems.join('\n') : '\n✓ all checks passed');
console.log('screenshots in ' + outDir);
process.exit(problems.length ? 1 : 0);
