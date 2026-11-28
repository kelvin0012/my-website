// Browser smoke test of the built site. Run `npm run build && npx vite preview`, then `npm run smoke`.
// Drives the real site in headless Edge (or BROWSER=<path to Chrome/Edge>); exits 1 if any check fails.
const puppeteer = require('puppeteer-core');
const base = process.argv[2] || 'http://localhost:4173/my-website/';
const EDGE = process.env.BROWSER || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
let failed = 0;
const check = (ok, msg, extra = '') => { console.log(`${ok ? 'PASS' : 'FAIL'}  ${msg}${extra ? '  ' + extra : ''}`); if (!ok) failed++; };
const sleep = (ms) => new Promise(r => setTimeout(r, ms));

(async () => {
  const browser = await puppeteer.launch({ executablePath: EDGE, headless: true, args: ['--window-size=1280,900'] });
  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 900 });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });

  // ---------- Work site ----------
  await page.goto(base + '#/', { waitUntil: 'networkidle0' });
  const roles = await page.$eval('.hero__role', el => ({ sr: el.querySelector('.sr-only')?.textContent, hidden: el.querySelector('.hero__role-window')?.getAttribute('aria-hidden'), live: el.getAttribute('aria-live') }));
  check(roles.sr?.includes('Platform Engineer') && roles.hidden === 'true' && roles.live === null, 'hero roles: one sr-only line, rotating words aria-hidden, no aria-live', JSON.stringify(roles));

  const pBefore = await page.$eval('.exp__list', el => el.style.getPropertyValue('--p'));
  await page.evaluate(() => document.getElementById('experience').scrollIntoView({ behavior: 'instant' }));
  await sleep(300);
  const pAfter = await page.$eval('.exp__list', el => el.style.getPropertyValue('--p'));
  const nav = await page.evaluate(() => ({ scrolled: document.querySelector('.pro-nav').classList.contains('is-scrolled'), active: document.querySelector('.pro-nav__links .active')?.textContent, bar: document.querySelector('.pro-nav__progress').style.transform }));
  check(pBefore === '0.0000' && parseFloat(pAfter) > 0, 'experience rail --p is written on mount and moves on scroll (useScrollProgress)', `${pBefore} -> ${pAfter}`);
  check(nav.scrolled && /Experience/.test(nav.active || '') && /scaleX\(0\.\d+/.test(nav.bar), 'pro nav: is-scrolled, active section, progress bar (useScrollSpy)', JSON.stringify(nav));

  // ---------- Play site (skip boot screen) ----------
  await page.evaluate(() => sessionStorage.setItem('kg-booted', '1'));
  await page.goto(base + '#/play', { waitUntil: 'networkidle0' });
  await page.waitForSelector('.journey');
  check(!(await page.$('#roster')) && (await page.$$eval('.hud__nav button', b => b.map(x => x.textContent))).join() === 'The Run,Keep Going', 'roster removed and HUD nav has only The Run, Keep Going');
  check((await page.$$('.stop__media, .montage')).length === 0, 'no scene/montage markup left');

  const g1 = await page.$eval('#journey', el => ({ game: el.dataset.game, w: el.style.getPropertyValue('--w-rift') }));
  await page.evaluate(() => [...document.querySelectorAll('.stop--facility')].at(-1).scrollIntoView({ block: 'center', behavior: 'instant' }));
  await sleep(300);
  const g2 = await page.$eval('#journey', el => ({ game: el.dataset.game, w: el.style.getPropertyValue('--w-facility'), p: el.querySelector('.journey__list').style.getPropertyValue('--p') }));
  const lvl = await page.$eval('.hud__lvl', el => el.textContent);
  check(g1.w !== '' && g2.game === 'facility' && parseFloat(g2.w) > 0.5 && parseFloat(g2.p) > 0, 'journey blend weights, data-game and spine --p update on scroll (useScrollFrame)', `${JSON.stringify(g1)} -> ${JSON.stringify(g2)}`);
  check(Number(lvl) > 24, 'HUD level grows with scroll (inline onProgress, no useCallback)', `lvl=${lvl}`);

  // ---------- Intent terminal: runs only while on screen ----------
  const termText = () => page.$eval('.term__body', el => el.textContent);
  await page.evaluate(() => document.querySelector('.term').scrollIntoView({ block: 'center', behavior: 'instant' }));
  await sleep(150); const a = await termText(); await sleep(400); const b = await termText();
  check(a !== b, 'terminal animates while visible', JSON.stringify([a.slice(0, 30), b.slice(0, 30)]));
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  await sleep(300); const c = await termText(); await sleep(1500); const d = await termText();
  check(c === d, 'terminal is paused while scrolled away', JSON.stringify(c.slice(0, 40)));
  await page.evaluate(() => document.querySelector('.term').scrollIntoView({ block: 'center', behavior: 'instant' }));
  await sleep(500); const e = await termText();
  check(e !== d, 'terminal resumes when scrolled back');

  // ---------- Lightbox ----------
  await page.evaluate(() => document.querySelector('.wall').scrollIntoView({ behavior: 'instant' }));
  await sleep(300);
  const opener = await page.$('.wall__cell button');
  await opener.focus();
  await page.keyboard.press('Enter');
  await sleep(200);
  const open = await page.evaluate(() => {
    const d = document.querySelector('dialog.lightbox');
    return { open: d?.open, modal: d?.matches(':modal'), focus: document.activeElement?.className, overflow: getComputedStyle(document.documentElement).overflow,
      cursor: getComputedStyle(d.querySelector('.lightbox__close')).cursor, count: d.querySelector('.lightbox__count').textContent,
      pad: getComputedStyle(d).paddingLeft, inside: d.parentElement.closest('.play') !== null,
      ring: getComputedStyle(document.querySelector('.cursor-ring')).display };
  });
  check(open.open && open.modal, 'lightbox opens as a modal dialog', JSON.stringify(open));
  check(open.focus === 'lightbox__close', 'focus moves to the close button');
  check(open.overflow === 'hidden', 'page scroll is locked while open');
  check(open.inside && open.pad === '70px', 'dialog stays inside .play (inherits vars) and keeps its padding');
  check(open.cursor === 'pointer' && open.ring === 'none', 'native pointer inside the dialog, custom cursor ring hidden', `cursor=${open.cursor} ring=${open.ring}`);

  for (let i = 0; i < 6; i++) await page.keyboard.press('Tab');
  check(await page.evaluate(() => document.querySelector('dialog.lightbox').contains(document.activeElement)), 'Tab x6 keeps focus inside the dialog');
  await page.keyboard.press('ArrowRight');
  await sleep(100);
  check((await page.$eval('.lightbox__count', el => el.textContent)) === '02 / ' + open.count.split(' / ')[1], 'ArrowRight steps to the next item');
  await page.click('.lightbox__stage');
  check(!!(await page.$('dialog.lightbox[open]')), 'clicking the image does not close');
  await page.keyboard.press('Escape');
  await sleep(200);
  const closed = await page.evaluate(() => ({ gone: !document.querySelector('dialog.lightbox'), focusBack: document.activeElement === document.querySelector('.wall__cell button'),
    overflow: getComputedStyle(document.documentElement).overflow, inert: [...document.querySelectorAll('*')].filter(el => el.inert).length }));
  check(closed.gone, 'Escape closes and unmounts the dialog');
  check(closed.focusBack, 'focus returns to the card that opened it', `active=${await page.evaluate(() => document.activeElement?.className)}`);
  check(closed.overflow !== 'hidden' && closed.inert === 0, 'no scroll lock or inert elements left behind', JSON.stringify(closed));

  await opener.click();
  await sleep(200);
  await page.mouse.click(40, 120); // dialog padding, clear of the nav buttons = backdrop area
  await sleep(200);
  check(!(await page.$('dialog.lightbox')), 'clicking outside the image closes');

  await opener.click();
  await sleep(200);
  await page.click('.lightbox__nav--next');
  await sleep(100);
  check((await page.$eval('.lightbox__count', el => el.textContent)).startsWith('02'), 'Next button steps without closing');
  await page.click('.lightbox__close');
  await sleep(200);
  check(!(await page.$('dialog.lightbox')), 'close button closes');

  // ModeSwitch still works after a lightbox round-trip (nothing left inert)
  await page.click('.mode-switch button:first-child');
  await sleep(2200);
  check(await page.evaluate(() => location.hash === '#/' && !!document.querySelector('.pro')), 'Work/Play switch still works afterwards');

  // ---------- Reduced motion terminal ----------
  await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
  await page.goto(base + '#/play', { waitUntil: 'networkidle0' });
  await page.reload({ waitUntil: 'networkidle0' }); // a hash-only goto would not remount
  await page.evaluate(() => document.querySelector('.term').scrollIntoView({ block: 'center', behavior: 'instant' }));
  await sleep(300); const r1 = await termText(); await sleep(1500); const r2 = await termText();
  check(r1 === r2 && r1.includes('routed → ROAMING AGENT'), 'reduced motion: terminal shows one finished routing and stays still', JSON.stringify(r1.slice(0, 80)));

  check(errors.length === 0, 'no console or page errors', errors.slice(0, 5).join(' | '));
  await browser.close();
  console.log(failed ? `\n${failed} FAILED` : '\nALL PASSED');
  process.exit(failed ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
