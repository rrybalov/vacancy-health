// WCAG 2.2 AA scan: axe on every scripted state at four widths, plus checks axe can't do.
const { chromium } = require('playwright');
// On a phone the level of care and facility dropdowns are behind "More filters".
const showPickers = async (page) => {
  if (!(await page.locator('.filter-group .picker > button').count()))
    await page.getByRole('button', { name: /More filters/ }).click();
};
// On a phone the filter box is folded to one row when the page opens with a search set.
const openFilters = async (page) => {
  if (await page.locator('.filters-fold').count()) await page.locator('.filters-fold').click();
};
const base = process.argv[2] || 'http://localhost:4181';
const onlyVp = process.argv[3];
const AXE = require.resolve('axe-core/axe.min.js');
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];
const VPS = [
  ['desktop', 1360, 900],
  ['tablet', 800, 1000],
  ['phone', 390, 844],
  ['small', 320, 640],
];
const BOARD = '/?type=detox,residential&sort=open';
const found = new Map(); // issue -> [states]
const note = (key, where) => found.set(key, [...(found.get(key) ?? []), where]);

async function check(page, vp, name) {
  await page.waitForTimeout(150);
  const where = `${vp}:${name}`;
  await page.addStyleTag({ content: '.card{content-visibility:visible !important}' });
  await page.waitForTimeout(100);
  await page.addScriptTag({ path: AXE });
  const r = await page.evaluate(
    (tags) => axe.run(document, { runOnly: tags, resultTypes: ['violations', 'incomplete'] }),
    TAGS,
  );
  for (const v of r.violations)
    for (const n of v.nodes)
      note(
        `AXE ${v.id}: ${n.target.join(' ')} | ${(n.any[0]?.message || n.all[0]?.message || n.none[0]?.message || '').slice(0, 160)}`,
        where,
      );
  for (const v of r.incomplete)
    for (const n of v.nodes)
      note(
        `REVIEW ${v.id}: ${n.target.join(' ')} | ${(n.any[0]?.message || '').slice(0, 120)}`,
        where,
      );
  const custom = await page.evaluate(() => {
    const out = [];
    const vis = (el) => {
      const r = el.getBoundingClientRect();
      const s = getComputedStyle(el);
      return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none';
    };
    const sel = (el) => {
      let s = el.tagName.toLowerCase();
      if (el.id) s += '#' + el.id;
      const c = [...el.classList].slice(0, 2).join('.');
      if (c) s += '.' + c;
      const p = el.parentElement;
      if (p && p !== document.body) {
        const pc = [...p.classList][0];
        s = p.tagName.toLowerCase() + (pc ? '.' + pc : '') + ' > ' + s;
      }
      return s;
    };
    // 1.4.3 text contrast, worked out from the styles, for the text axe can't judge because something overlaps it
    {
      const rgba = (c) => {
        const m = c.match(/rgba?\(([^)]+)\)/);
        if (!m) return null;
        const p = m[1].split(/[ ,/]+/).map(Number);
        return [p[0], p[1], p[2], p[3] ?? 1];
      };
      const over = (top, under) => {
        const a = top[3];
        return [0, 1, 2].map((i) => top[i] * a + under[i] * (1 - a)).concat(1);
      };
      const lum = (c) => {
        const f = (v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
        return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]);
      };
      const behind = (el) => {
        const layers = [];
        for (let e = el; e; e = e.parentElement) {
          const cs = getComputedStyle(e);
          if (cs.backgroundImage !== 'none') return null;
          const bg = rgba(cs.backgroundColor);
          if (bg && bg[3] > 0) layers.push(bg);
          if (bg && bg[3] === 1) break;
        }
        let c = [255, 255, 255, 1];
        for (const l of layers.reverse()) c = over(l, c);
        return c;
      };
      const seen = new Set();
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      for (let n = walker.nextNode(); n; n = walker.nextNode()) {
        const el = n.parentElement;
        if (!n.textContent.trim() || seen.has(el) || !vis(el)) continue;
        seen.add(el);
        // Not checked: words only a screen reader gets, MapLibre's credit line, and options
        // that can't be picked (1.4.3 leaves out inactive controls).
        if (
          el.closest(
            '.sr, .skip:not(:focus), [disabled], [aria-disabled=true], label:has(:disabled), .maplibregl-ctrl, script, style',
          )
        )
          continue;
        const cs = getComputedStyle(el);
        let hidden = false;
        for (let e = el; e && !hidden; e = e.parentElement)
          hidden = +getComputedStyle(e).opacity === 0;
        if (hidden) continue;
        const bg = behind(el);
        const fg = rgba(cs.color);
        if (!bg || !fg) {
          out.push(`CONTRAST could not work out the colors: ${sel(el)}`);
          continue;
        }
        const ink = over(fg, bg);
        const [hi, lo] = [lum(ink), lum(bg)].sort((x, y) => y - x);
        const ratio = (hi + 0.05) / (lo + 0.05);
        const px = parseFloat(cs.fontSize);
        const large = px >= 24 || (px >= 18.66 && +cs.fontWeight >= 700);
        if (ratio < (large ? 3 : 4.5))
          out.push(
            `CONTRAST ${ratio.toFixed(2)}:1 (${cs.color} on rgb(${bg.slice(0, 3).map(Math.round).join(', ')}), ${px}px): ${sel(el)} "${n.textContent.trim().slice(0, 24)}"`,
          );
      }
    }
    // 1.4.10 reflow
    if (document.documentElement.scrollWidth > innerWidth + 1)
      out.push(
        `REFLOW page is ${document.documentElement.scrollWidth}px wide in a ${innerWidth}px window`,
      );
    // 2.5.8 target size, simple list (axe applies the spacing exception)
    const targets = [
      ...document.querySelectorAll(
        'a[href], button, input, select, textarea, [role=button], [role=option], [tabindex]:not([tabindex="-1"])',
      ),
    ].filter(vis);
    for (const el of targets) {
      const r = (
        el.tagName === 'INPUT' && el.closest('label') ? el.closest('label') : el
      ).getBoundingClientRect();
      // a pseudo-element can enlarge the hit area; measure by hit testing around the center
      if (r.width < 24 || r.height < 24) {
        const inline =
          el.tagName === 'A' &&
          getComputedStyle(el).display === 'inline' &&
          [...el.parentElement.childNodes].some(
            (n) => n.nodeType === 3 && n.textContent.trim().length > 1,
          );
        const cx = r.left + r.width / 2,
          cy = r.top + r.height / 2;
        const hit = (dx, dy) => {
          const e = document.elementFromPoint(cx + dx, cy + dy);
          return e && (e === el || el.contains(e));
        };
        const big = hit(-11.5, 0) && hit(11.5, 0) && hit(0, -11.5) && hit(0, 11.5);
        // spacing exception: a 24px circle on this target must not touch another target or its circle
        const clash = targets.some((o) => {
          if (o === el || el.contains(o) || o.contains(el)) return false;
          const q = o.getBoundingClientRect();
          const small = q.width < 24 || q.height < 24;
          if (small) {
            const ox = q.left + q.width / 2,
              oy = q.top + q.height / 2;
            return Math.hypot(ox - cx, oy - cy) < 24;
          }
          const nx = Math.max(q.left, Math.min(cx, q.right)),
            ny = Math.max(q.top, Math.min(cy, q.bottom));
          return Math.hypot(nx - cx, ny - cy) < 12;
        });
        if (!big && !inline && clash)
          out.push(
            `TARGET ${Math.round(r.width)}x${Math.round(r.height)} too small and too close: ${sel(el)} "${(el.innerText || el.getAttribute('aria-label') || '').slice(0, 30)}"`,
          );
        else if (!big && !inline)
          out.push(
            `target-info ${Math.round(r.width)}x${Math.round(r.height)} (passes by spacing): ${sel(el)}`,
          );
      }
    }
    // 2.5.3 label in name
    for (const el of document.querySelectorAll('[aria-label]')) {
      if (!vis(el)) continue;
      const text = (el.innerText || '')
        .replace(/[×✓]/g, '')
        .replace(/\s+/g, ' ')
        .trim()
        .toLowerCase();
      const label = el.getAttribute('aria-label').toLowerCase();
      if (
        text.length > 1 &&
        !/^(input|select|ul|div|nav|section)$/i.test(el.tagName) &&
        !label.includes(text)
      )
        out.push(
          `LABEL-IN-NAME "${text.slice(0, 40)}" not in aria-label "${label.slice(0, 50)}": ${sel(el)}`,
        );
    }
    // 1.4.11 the outline of a field
    const lum = (c) => {
      const m = c.match(/[\d.]+/g).map(Number);
      const f = (v) => {
        v /= 255;
        return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
      };
      return 0.2126 * f(m[0]) + 0.7152 * f(m[1]) + 0.0722 * f(m[2]);
    };
    const ratio = (a, b) => {
      const x = lum(a),
        y = lum(b);
      return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
    };
    const bgOf = (el) => {
      for (let e = el; e; e = e.parentElement) {
        const b = getComputedStyle(e).backgroundColor;
        if (b && !/rgba\(0, 0, 0, 0\)|transparent/.test(b)) return b;
      }
      return 'rgb(255,255,255)';
    };
    for (const el of document.querySelectorAll(
      'input:not([type=checkbox]):not([type=radio]), select, textarea',
    )) {
      if (!vis(el)) continue;
      const s = getComputedStyle(el);
      const outside = bgOf(el.parentElement);
      const edge =
        parseFloat(s.borderTopWidth) > 0
          ? ratio(s.borderTopColor, outside)
          : ratio(s.backgroundColor, outside);
      if (edge < 3) out.push(`NON-TEXT-CONTRAST field outline ${edge.toFixed(2)}:1: ${sel(el)}`);
    }
    return out;
  });
  for (const c of custom) note(c, where);
  // 2.4.2 page title
  note(`title "${await page.title()}"`, where);
}

async function spacing(page, vp, name) {
  // 1.4.12 text spacing: nothing may be cut off or overlap when spacing is increased.
  const res = await page.evaluate(() => {
    const st = document.createElement('style');
    st.textContent =
      '* { line-height: 1.5 !important; letter-spacing: 0.12em !important; word-spacing: 0.16em !important; } p { margin-bottom: 2em !important; }';
    document.head.append(st);
    const out = [];
    const sel = (el) => el.tagName.toLowerCase() + '.' + [...el.classList].join('.');
    if (document.documentElement.scrollWidth > innerWidth + 1)
      out.push(
        `SPACING page scrolls sideways: ${document.documentElement.scrollWidth} > ${innerWidth}`,
      );
    for (const el of document.querySelectorAll('body *')) {
      const r = el.getBoundingClientRect();
      if (
        !r.width ||
        !r.height ||
        el.closest('.maplibregl-map') ||
        el.matches('.facility-types') ||
        el.closest('.sr') ||
        el.classList.contains('sr') ||
        // A label left to screen readers on phones, hidden the same way .sr does it.
        getComputedStyle(el).clipPath === 'inset(50%)' ||
        el.classList.contains('skip')
      )
        continue;
      const s = getComputedStyle(el);
      if (s.overflowX === 'auto' || s.overflowX === 'scroll' || s.overflowY === 'auto') continue;
      if (el.scrollWidth > el.clientWidth + 2 && el.clientWidth > 0 && s.display !== 'inline')
        out.push(
          `SPACING text wider than its box (${el.scrollWidth} > ${el.clientWidth}): ${sel(el)} "${(el.innerText || '').slice(0, 30)}"`,
        );
      else if (
        el.scrollHeight > el.clientHeight + 2 &&
        el.clientHeight > 0 &&
        s.display !== 'inline' &&
        s.height !== 'auto' &&
        /px/.test(s.height) &&
        el.children.length < 4 &&
        (s.overflowY !== 'visible' || el.matches('.open-count, .pill, button, .control'))
      )
        out.push(
          `SPACING text taller than its box (${el.scrollHeight} > ${el.clientHeight}): ${sel(el)} "${(el.innerText || '').slice(0, 30)}"`,
        );
    }
    st.remove();
    return [...new Set(out)];
  });
  for (const c of res) note(c, `${vp}:${name}`);
}

(async () => {
  const browser = await chromium.launch({
    args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'],
  });
  for (const [vp, w, h] of VPS) {
    if (onlyVp && onlyVp !== vp) continue;
    const ctx = await browser.newContext({
      viewport: { width: w, height: h },
      deviceScaleFactor: 1,
      hasTouch: vp === 'phone' || vp === 'small',
    });
    await ctx.addInitScript(() => {
      let s = 42;
      Math.random = () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296;
    });
    const page = await ctx.newPage();
    page.on('pageerror', (e) => note('PAGEERROR ' + e.message, vp));
    page.on(
      'console',
      (m) => m.type() === 'error' && note('CONSOLE ' + m.text().slice(0, 200), vp),
    );
    const go = async (path, wait) => {
      await page.goto(base + path);
      await page.waitForSelector(wait);
    };
    const run = async (name, fn) => {
      try {
        await fn();
      } catch (e) {
        note(`SCRIPT FAILED ${name}: ${e.message.split('\n')[0]}`, vp);
      }
    };
    const card = () => page.locator('article').first();

    await run('board', async () => {
      await go('/', 'article');
      await check(page, vp, 'board');
      await spacing(page, vp, 'board');
    });
    await run('filtered', async () => {
      await go('/?type=detox&sex=f', 'article');
      // As a phone shows it on arrival: the filter box folded to one row.
      await check(page, vp, 'board filtered');
      await spacing(page, vp, 'board filtered');
      await openFilters(page);
      await check(page, vp, 'board filtered, filters open');
    });
    await run('more filters', async () => {
      await page.getByRole('button', { name: /More filters/ }).click();
      await check(page, vp, 'more filters');
      await spacing(page, vp, 'more filters');
    });
    await run('level picker', async () => {
      await go(BOARD, 'article');
      await openFilters(page);
      await showPickers(page);
      await page.locator('.filter-group .picker > button').first().click();
      await check(page, vp, 'level picker');
    });
    await run('facility picker', async () => {
      await page.keyboard.press('Escape');
      await page.getByRole('button', { name: /^Facilities/ }).click();
      await check(page, vp, 'facility picker');
      await page.keyboard.press('Escape');
    });
    await run('info', async () => {
      await page.getByRole('button', { name: 'What the statuses mean' }).click();
      await check(page, vp, 'info open');
      await page.keyboard.press('Escape');
    });
    await run('suggest', async () => {
      await page.getByRole('combobox', { name: 'Address or ZIP code' }).click();
      await page.keyboard.type('435 shady');
      await page.waitForSelector('.suggestions li');
      await check(page, vp, 'address suggestions');
    });
    await run('address error', async () => {
      await page.getByRole('combobox', { name: 'Address or ZIP code' }).fill('zzzz qq');
      await page.getByRole('button', { name: 'Set', exact: true }).click();
      await page.waitForSelector('.place-note:not(:empty)');
      await check(page, vp, 'address error');
    });
    await run('place set', async () => {
      await page.getByRole('combobox', { name: 'Address or ZIP code' }).fill('15222');
      await page.getByRole('button', { name: 'Set', exact: true }).click();
      await page.waitForSelector('.distance-limit');
      await check(page, vp, 'place set');
      await spacing(page, vp, 'place set');
    });
    await run('map', async () => {
      await page.getByRole('button', { name: 'Map', exact: true }).click();
      await page.waitForSelector('.maplibregl-canvas');
      await page.waitForTimeout(1200);
      await check(page, vp, 'map view');
    });
    await run('empty', async () => {
      await go('/?type=shelter&sex=m&open=1&pops=veterans', 'main');
      await page.waitForTimeout(300);
      await check(page, vp, 'empty results');
    });
    await run('card rules', async () => {
      await go(BOARD, 'article');
      await card().locator('.program-name button').first().click();
      await check(page, vp, 'card rules open');
      await spacing(page, vp, 'card rules open');
    });
    await run('log referral', async () => {
      await go(BOARD, 'article');
      await card()
        .getByRole('button', { name: /^Log referral/ })
        .click();
      await check(page, vp, 'log referral form');
    });
    await run('log decline', async () => {
      await card()
        .getByRole('button', { name: /^Log decline/ })
        .click();
      await check(page, vp, 'log decline form');
      await card()
        .getByRole('button', { name: /type of client/ })
        .click();
      await check(page, vp, 'decline which rule');
    });
    await run('report count', async () => {
      await card()
        .getByRole('button', { name: /^Report a count/ })
        .click();
      await check(page, vp, 'report count form');
      await spacing(page, vp, 'report count form');
    });
    await run('toast', async () => {
      await card()
        .getByRole('button', { name: /^Log referral/ })
        .click();
      await card().getByRole('button', { name: 'Save referral' }).click();
      await page
        .locator('.toast')
        .getByText(/^Referral logged/)
        .waitFor();
      await check(page, vp, 'toast');
      for (let i = 0; i < 4; i++) {
        await card()
          .getByRole('button', { name: /^Log referral/ })
          .click();
        await card().getByRole('button', { name: 'Save referral' }).click();
        await page.waitForTimeout(120);
      }
    });
    await run('referrals', async () => {
      await page.getByRole('link', { name: 'Referrals', exact: true }).first().click();
      await page.getByRole('heading', { name: 'Referrals', exact: true }).waitFor();
      const rows = page.locator('.table > li');
      await rows.nth(0).getByRole('button', { name: 'Mark outcome' }).click();
      await rows.nth(0).getByRole('button', { name: 'Admitted' }).click();
      await rows.nth(1).getByRole('button', { name: 'Mark outcome' }).click();
      await rows.nth(1).getByRole('button', { name: 'Program declined' }).click();
      await check(page, vp, 'referral decline reasons');
      await rows
        .nth(1)
        .getByRole('button', { name: /insurance/ })
        .click();
      await rows.nth(2).getByRole('button', { name: 'Mark outcome' }).click();
      await rows.nth(2).getByRole('button', { name: 'No-show' }).click();
      await rows.nth(3).getByRole('button', { name: 'Cancel referral' }).click();
      await rows.nth(4).getByRole('button', { name: 'Mark outcome' }).click();
      await check(page, vp, 'referrals');
      await spacing(page, vp, 'referrals');
    });
    await run('possible matches', async () => {
      await go('/?transport=1&pay=medicare', '.possible-matches');
      await check(page, vp, 'possible matches');
      await spacing(page, vp, 'possible matches');
    });
    await run('activity', async () => {
      await go('/activity', '.table-row');
      await check(page, vp, 'activity');
      await spacing(page, vp, 'activity');
    });
    await run('help', async () => {
      await go('/help', '.help');
      await check(page, vp, 'help');
    });
    await run('facility', async () => {
      await go('/facility/alg-rca-9922c615', '.facility h1');
      await page.waitForTimeout(1000);
      await check(page, vp, 'facility');
      await page.locator('.program-name button').first().click();
      await check(page, vp, 'facility rules open');
      await spacing(page, vp, 'facility rules open');
    });
    await run('shelter', async () => {
      await go('/?type=shelter', 'article');
      await page.locator('article h2 a').first().click();
      await page.waitForSelector('.facility h1');
      await page.waitForTimeout(600);
      await check(page, vp, 'shelter page');
    });
    await run('empty referrals', async () => {
      // A fresh page has colleagues' referrals and none of the person's own.
      await go('/referrals', '.table-row');
      await page.locator('.search-time .info button').click();
      await check(page, vp, 'referrals, search time info');
      await page.keyboard.press('Escape');
      await page.getByRole('button', { name: /^Me \(0\)/ }).click();
      await check(page, vp, 'referrals empty');
    });
    await run('not found', async () => {
      await go('/nope', 'main');
      await page.waitForTimeout(200);
      await check(page, vp, 'not found');
      await go('/facility/nope', 'main');
      await page.waitForTimeout(200);
      await check(page, vp, 'facility not found');
    });
    await ctx.close();
  }
  await browser.close();
  const rows = [...found].sort(([a], [b]) => a.localeCompare(b));
  const titles = rows.filter(([k]) => k.startsWith('title'));
  const info = rows.filter(([k]) => k.startsWith('target-info'));
  const main = rows.filter(([k]) => !k.startsWith('title') && !k.startsWith('target-info'));
  const fails = main.filter(([k]) => !k.startsWith('REVIEW'));
  console.log(
    `\n=== ${fails.length} failures, ${main.length - fails.length} for a person to review`,
  );
  process.exitCode = fails.length ? 1 : 0;
  for (const [k, w] of main)
    console.log(
      `- ${k}\n    in ${w.length} states: ${[...new Set(w)].slice(0, 6).join(', ')}${w.length > 6 ? ', …' : ''}`,
    );
  console.log(`\n=== page titles`);
  for (const [k, w] of titles)
    console.log(`- ${k}: ${[...new Set(w.map((x) => x.split(':')[1]))].join(', ')}`);
  console.log(`\n=== small targets that pass by spacing (${info.length})`);
  for (const [k, w] of info)
    console.log(`- ${k} (${[...new Set(w.map((x) => x.split(':')[0]))].join(',')})`);
})();
