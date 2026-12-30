// Keyboard-only run through every flow, checking where focus goes and that it can be seen.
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
const out = [];
const ok = (name, pass, detail = '') =>
  out.push(`${pass ? 'PASS' : 'FAIL'}  ${name}${detail ? '  [' + detail + ']' : ''}`);
(async () => {
  const browser = await chromium.launch({
    args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'],
  });
  for (const [vp, w, h] of [
    ['desktop', 1360, 900],
    ['phone', 390, 844],
  ]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h } });
    await ctx.addInitScript(() => {
      let s = 42;
      Math.random = () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296;
    });
    const page = await ctx.newPage();
    page.on('pageerror', (e) => ok(`${vp} page error`, false, e.message));
    const T = (n) => `${vp}: ${n}`;
    const focus = () =>
      page.evaluate(() => {
        const e = document.activeElement;
        if (!e || e === document.body) return 'BODY';
        return (
          (
            e.getAttribute('aria-label') ||
            e.innerText ||
            e.getAttribute('placeholder') ||
            e.tagName
          )
            .replace(/\s+/g, ' ')
            .trim()
            .slice(0, 60) +
          ' <' +
          e.tagName.toLowerCase() +
          (e.className && typeof e.className === 'string' ? '.' + e.className.split(' ')[0] : '') +
          '>'
        );
      });
    const ring = () =>
      page.evaluate(() => {
        const e = document.activeElement;
        const s = getComputedStyle(e);
        const r = e.getBoundingClientRect();
        const seen = r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth;
        const cx = Math.min(Math.max(r.left + r.width / 2, 1), innerWidth - 1),
          cy = Math.min(Math.max(r.top + r.height / 2, 1), innerHeight - 1);
        const top = document.elementFromPoint(cx, cy);
        const covered = !(
          top &&
          (top === e || e.contains(top) || top.contains(e) || top.closest('label')?.contains(e))
        );
        return {
          outline: s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) >= 2,
          seen,
          covered,
          top: top ? top.tagName + '.' + top.className : '',
        };
      });
    const press = (k) => page.keyboard.press(k);

    // 1. Skip links and the tab order on the board
    await page.goto(base + '/?type=detox,residential&sort=open');
    await page.waitForSelector('article');
    await press('Tab');
    ok(
      T('first Tab is the skip link, and it shows'),
      /Skip to the main content/.test(await focus()) && (await ring()).seen,
      await focus(),
    );
    await press('Enter');
    ok(T('skip link lands on main'), /<main/.test(await focus()), await focus());
    await press('Tab');
    ok(T('next Tab is "skip the filters"'), /Skip the filters/.test(await focus()), await focus());
    await press('Enter');
    ok(T('it lands on the results'), /<div.cards/.test(await focus()), await focus());
    await press('Tab');
    ok(T('then Tab is the first facility name'), /<a>/.test(await focus()), await focus());

    // 2. Every stop on the board shows a focus ring and isn't covered
    await page.goto(base + '/?type=detox&sex=f');
    await page.waitForSelector('article');
    let bad = [],
      count = 0,
      seenText = [];
    for (let i = 0; i < 70; i++) {
      await press('Tab');
      const f = await focus();
      if (f === 'BODY') break;
      const r = await ring();
      count++;
      seenText.push(f);
      if (!r.outline || !r.seen || r.covered) bad.push(`${f} ${JSON.stringify(r)}`);
    }
    ok(
      T(`first ${count} Tab stops all show a ring, on screen, not covered`),
      bad.length === 0,
      bad.slice(0, 4).join(' | '),
    );

    // 2b. A phone's folded filter box: opens from its one row, and folds again from "Show facilities"
    if (await page.locator('.filters-fold').count()) {
      await page.locator('.filters-fold').focus();
      ok(T('the folded filter row shows a focus ring'), (await ring()).outline, await focus());
      await press('Enter');
      ok(
        T('Enter opens the filter box and focus goes to its first filter'),
        /^Any type/.test(await focus()),
        await focus(),
      );
      await page.locator('.show-results').focus();
      await press('Enter');
      ok(
        T('"Show facilities" folds the box and focus goes to its one row'),
        /filters-fold/.test(await focus()),
        await focus(),
      );
    }

    // 3. Dropdown: opens, Escape closes and returns focus
    await openFilters(page);
    await showPickers(page);
    await page.locator('.filter-group .picker > button').first().focus();
    const name = await focus();
    await press('Enter');
    ok(T('dropdown opens with Enter'), await page.locator('.panel[role=group]').isVisible());
    await press('Tab');
    ok(T('Tab goes into its options'), /<input/.test(await focus()), await focus());
    await press('Space');
    await press('Escape');
    ok(
      T('Escape closes it and focus returns to its button'),
      !(await page.locator('.panel[role=group]').count()) &&
        (await focus()).startsWith(name.slice(0, 12)),
      await focus(),
    );

    // 4. Chips: removing keeps focus in the row, then on the count
    const chips = page.locator('.chips button');
    const n = await chips.count();
    await chips.first().focus();
    await press('Enter');
    ok(
      T('removing a chip moves focus to the next chip'),
      /<button/.test(await focus()) && (await chips.count()) === n - 1,
      await focus(),
    );
    await page.getByRole('button', { name: 'Clear all, new client' }).focus();
    await press('Enter');
    // This comes a few milliseconds after the chip was removed, faster than a person could, while the
    // page address is still catching up. Give the focus a moment to settle before reading it.
    await page
      .waitForFunction(() => document.activeElement?.matches('.results-total'), null, {
        timeout: 2000,
      })
      .catch(() => {});
    ok(
      T('clearing all moves focus to the result count'),
      /results-total/.test(await focus()),
      await focus(),
    );
    // Clearing a whole search by mistake is one key away from being put back.
    await page.locator('.toast').getByText('Filters cleared.').waitFor();
    await press('Control+z');
    await page.locator('.toast').getByText('Filters put back.').waitFor();
    ok(
      T('Ctrl+Z after Clear all puts the filters back'),
      (await chips.count()) === n - 1 && /results-total/.test(await focus()),
      `${await chips.count()} chips, focus ${await focus()}`,
    );
    await page.getByRole('button', { name: 'Clear all, new client' }).click();
    await page.locator('.toast').getByText('Filters cleared.').waitFor();

    // 5. Info: Enter opens, panel on screen, Escape closes and returns
    await page.getByRole('button', { name: 'What the statuses mean' }).focus();
    await press('Enter');
    const box = await page.locator('.info-panel').boundingBox();
    ok(
      T('info panel is fully on screen'),
      box && box.x >= 0 && box.x + box.width <= w,
      JSON.stringify(box),
    );
    await press('Escape');
    ok(
      T('Escape closes info and returns focus'),
      /What the statuses mean/.test(await focus()) && !(await page.locator('.info-panel').count()),
      await focus(),
    );
    for (const label of ['How results are ordered', 'About these counts']) {
      const b = page.getByRole('button', { name: label });
      if (!(await b.count())) continue;
      await b.first().click();
      const bb = await page.locator('.info-panel').boundingBox();
      ok(
        T(`info "${label}" panel on screen`),
        bb && bb.x >= 0 && bb.x + bb.width <= w + 0.5,
        JSON.stringify(bb),
      );
      await press('Escape');
    }

    // 6. Address: type, arrow, Enter; focus stays in the bar; clear returns to the box
    const addr = page.getByRole('combobox', { name: 'Address or ZIP code' });
    await addr.focus();
    await page.keyboard.type('435 shady');
    await page.waitForSelector('.suggestions li');
    await press('ArrowDown');
    await press('Enter');
    await page.waitForSelector('.distance-limit');
    ok(
      T('after picking an address, focus is on the distance menu'),
      /<select/.test(await focus()),
      await focus(),
    );
    await page.getByRole('button', { name: 'Clear location' }).focus();
    await press('Enter');
    await page.waitForSelector('#place');
    ok(
      T('after clearing, focus is back in the address box'),
      /<input/.test(await focus()),
      await focus(),
    );
    await addr.fill('zzzz qq');
    await press('Enter');
    await page.waitForSelector('.place-note:not(:empty)');
    ok(
      T('a bad address is marked invalid and explained'),
      (await addr.getAttribute('aria-invalid')) === 'true' &&
        (await page.locator('#place-note').innerText()).length > 10,
      await page.locator('#place-note').innerText(),
    );
    await addr.fill('');

    // 7. Log a referral with the keyboard
    const card = page.locator('article').first();
    const logBtn = card.getByRole('button', { name: /^Log referral/ });
    await logBtn.focus();
    await press('Enter');
    await card.getByRole('button', { name: 'Save referral' }).focus();
    await press('Enter');
    await page
      .locator('.toast')
      .getByText(/^Referral logged/)
      .waitFor();
    ok(
      T('after Save referral, focus is back on Log referral'),
      /^Log referral/.test(await focus()),
      await focus(),
    );

    // 7b. Undo: Ctrl+Z from the card, then the Undo button in the message
    const toast = page.locator('.toast');
    ok(
      T('the saved message offers Undo'),
      (await toast.getByRole('button', { name: 'Undo' }).count()) === 1,
    );
    await press('Control+z');
    await page.getByText(/^Referral taken back/).waitFor();
    ok(
      T('Ctrl+Z takes the referral back and focus stays on Log referral'),
      /^Log referral/.test(await focus()) && !(await toast.getByRole('button').count()),
      await focus(),
    );
    await press('Enter');
    await card.getByRole('button', { name: 'Save referral' }).focus();
    await press('Enter');
    await page
      .locator('.toast')
      .getByText(/^Referral logged/)
      .waitFor();
    await press('Tab');
    await toast.getByRole('button', { name: 'Undo' }).focus();
    ok(T('Undo in the message shows a focus ring'), (await ring()).outline, await focus());
    await press('Enter');
    await page.getByText(/^Referral taken back/).waitFor();
    ok(
      T('after Undo in the message, focus goes back to where it came from'),
      /^Log decline/.test(await focus()),
      await focus(),
    );

    // 7c. The message covers the bottom of the screen and goes away by itself.
    // Nothing the keyboard reaches may sit under it, and Undo has to outlast it (WCAG 2.4.11, 2.2.1).
    await logBtn.focus();
    await press('Enter');
    await card.getByRole('button', { name: 'Save referral' }).focus();
    await press('Enter');
    await toast.getByText(/^Referral logged/).waitFor();
    // Find the card by its saved line, wherever it is in the list.
    const mine = page.locator('article').filter({ has: page.locator('.log-saved') });
    await toast.hover(); // keeps the message up while the keyboard moves on
    let under = '';
    for (let i = 0; i < 40 && !under; i++) {
      await press('Tab');
      under = await page.evaluate(() => {
        const at = document.activeElement;
        const message = document.querySelector('.toast p');
        if (!at || !message || at.closest('.toast')) return '';
        const a = at.getBoundingClientRect();
        const m = message.getBoundingClientRect();
        const covered =
          a.top >= m.top - 1 &&
          a.bottom <= m.bottom + 1 &&
          a.left >= m.left - 1 &&
          a.right <= m.right + 1;
        return covered || a.top >= innerHeight ? at.outerHTML.slice(0, 80) : '';
      });
    }
    ok(T('40 Tabs with the message up never land under it'), !under, under);
    await page.mouse.move(2, 2);
    await mine.getByRole('button', { name: /^Log referral/ }).focus();
    await press('Tab');
    await press('Tab');
    await press('Tab');
    ok(
      T('the card keeps its own Undo, three Tabs after Log referral'),
      /^Undo, /.test(await focus()),
      await focus(),
    );
    await toast.locator('p').waitFor({ state: 'detached', timeout: 12000 });
    await press('Enter');
    await page.getByText(/^Referral taken back/).waitFor();
    ok(
      T('after the message is gone, Undo on the card still works and focus goes to Log referral'),
      /^Log referral/.test(await focus()) && !(await page.locator('.log-saved').count()),
      await focus(),
    );
    await logBtn.focus();
    await press('Enter');
    await card.getByRole('button', { name: 'Close' }).focus();
    await press('Enter');
    ok(
      T('after Close, focus is back on Log referral'),
      /^Log referral/.test(await focus()),
      await focus(),
    );
    await card.getByRole('button', { name: /^Log decline/ }).focus();
    await press('Enter');
    await card.getByRole('button', { name: /type of client/ }).focus();
    await press('Enter');
    ok(
      T('"which rule" takes focus to its first choice'),
      /^Age/.test(await focus()),
      await focus(),
    );
    await press('Enter');
    await page
      .locator('.toast')
      .getByText(/^Decline logged/)
      .waitFor();
    ok(
      T('after the decline saves, focus is back on Log decline'),
      /^Log decline/.test(await focus()),
      await focus(),
    );

    // 8. Program rules open from the name
    const prog = card.locator('.program-name button').first();
    await prog.focus();
    await press('Enter');
    ok(
      T('program name opens its rules'),
      (await prog.getAttribute('aria-expanded')) === 'true' &&
        (await card.locator('.admission-rules').count()) === 1,
    );

    // 9. Open a facility, come back
    const link = card.locator('h2 a');
    const facName = await link.innerText();
    await link.focus();
    await press('Enter');
    await page.waitForSelector('.facility h1');
    ok(
      T('facility page: focus on its heading, tab title names it'),
      /<h1/.test(await focus()) && (await page.title()).startsWith(facName),
      `${await focus()} | ${await page.title()}`,
    );
    await page.goBack();
    await page.waitForSelector('article');
    await page.waitForTimeout(300);
    ok(
      T('Back: focus returns to that facility on the board'),
      (await focus()).startsWith(facName.slice(0, 20)),
      await focus(),
    );

    // 9b. A card that fills stays where it is until the person asks for the list again (WCAG 3.2.2)
    await page.goto(base + '/?type=detox&open=1');
    await page.waitForSelector('article');
    const titles = () =>
      page
        .locator('article')
        .evaluateAll((cards) => cards.map((c) => c.querySelector('h2, h3').textContent.trim()));
    const listed = await titles();
    const third = page.locator('article').nth(2);
    const report = third.getByRole('button', { name: /^Report a count/ });
    await report.focus();
    await press('Enter');
    const programs = await third.locator('.log-panel select').first().locator('option').count();
    for (let i = 0; i < programs; i++) {
      if (i) {
        await report.focus();
        await press('Enter');
      }
      await third.locator('.log-panel select').first().selectOption({ index: i });
      const boxes = third.locator('.log-panel input[type=number]');
      for (let b = 0; b < (await boxes.count()); b++) await boxes.nth(b).fill('0');
      await third.getByRole('button', { name: 'Save count' }).focus();
      await press('Enter');
      await page.locator('.log-panel').waitFor({ state: 'detached' });
    }
    const update = page.getByRole('button', { name: 'Update list' });
    ok(
      T('a facility that just filled keeps its place, and the page says the list is out of date'),
      (await titles()).join('|') === listed.join('|') && (await update.count()) === 1,
      `${(await titles()).indexOf(listed[2])} of ${(await titles()).length}`,
    );
    ok(
      T('focus is still on its Report a count button'),
      /^Report a count/.test(await focus()),
      await focus(),
    );
    await update.focus();
    ok(T('Update list shows a focus ring'), (await ring()).outline, await focus());
    await press('Enter');
    await page.waitForFunction(() => document.activeElement?.matches('.results-total'), null, {
      timeout: 2000,
    });
    ok(
      T('Update list runs the search again and focus goes to the result count'),
      !(await titles()).includes(listed[2]) && /results-total/.test(await focus()),
      await focus(),
    );

    // 10. Referrals
    await page.goto(base + '/?type=detox,residential&sort=open');
    await page.waitForSelector('article');
    for (let i = 0; i < 3; i++) {
      await page
        .locator('article')
        .first()
        .getByRole('button', { name: /^Log referral/ })
        .click();
      await page.locator('article').first().getByRole('button', { name: 'Save referral' }).click();
      await page.waitForTimeout(150);
    }
    await page.getByRole('link', { name: 'Referrals', exact: true }).first().focus();
    await press('Enter');
    await page.getByRole('heading', { name: 'Referrals', exact: true }).waitFor();
    // The heading takes the focus a moment after it appears, so wait for that instead of reading at once.
    await page
      .waitForFunction(() => document.activeElement?.tagName === 'H1', null, { timeout: 2000 })
      .catch(() => {});
    ok(T('Referrals: focus on the heading'), /^Referrals <h1/.test(await focus()), await focus());
    const rows = page.locator('.table > li');
    const everyone = await rows.count();
    await page.getByRole('button', { name: /^Me \(3\)/ }).focus();
    await press('Enter');
    ok(
      T('Referrals: "Me" shows only mine and keeps the focus'),
      (await rows.count()) === 3 && everyone > 3 && /^Me \(3\)/.test(await focus()),
      `${everyone} then ${await rows.count()}, ${await focus()}`,
    );
    await page.getByRole('button', { name: /^Everyone at/ }).focus();
    await press('Enter');
    ok(
      T('Referrals: each row says who logged it'),
      / by you/.test(await rows.nth(0).innerText()) &&
        / by (?!you)\w/.test(await rows.last().innerText()),
      `${(await rows.nth(0).innerText()).replace(/\n/g, ' / ')} ... ${(await rows.last().innerText()).replace(/\n/g, ' / ')}`,
    );
    await rows.nth(0).getByRole('button', { name: 'Mark outcome' }).focus();
    await press('Enter');
    await rows.nth(0).getByRole('button', { name: 'Admitted' }).focus();
    await press('Enter');
    await page.getByText(/^Marked admitted/).waitFor();
    ok(T('after Admitted, focus is on Undo'), /^Undo/.test(await focus()), await focus());
    await press('Enter');
    await page.getByText(/^Outcome removed/).waitFor();
    ok(
      T('after Undo, focus is on Mark outcome'),
      /^Mark outcome/.test(await focus()),
      await focus(),
    );
    await press('Enter');
    await rows.nth(0).getByRole('button', { name: 'Program declined' }).focus();
    await press('Enter');
    ok(
      T('Program declined takes focus to the first reason'),
      /^Full/.test(await focus()),
      await focus(),
    );
    await press('Enter');
    await page.getByText(/^Marked declined/).waitFor();
    ok(
      T('after a decline, focus is on Undo and the row says Declined with its reason'),
      /^Undo/.test(await focus()) &&
        /Declined\s*Full, count updated/.test((await rows.nth(0).innerText()).replace(/\n/g, ' ')),
      (await rows.nth(0).innerText()).replace(/\n/g, ' / '),
    );
    await rows.nth(1).getByRole('button', { name: 'Cancel referral' }).focus();
    await press('Enter');
    await page.getByText(/^Referral cancelled/).waitFor();
    ok(T('after Cancel, focus is on Undo'), /^Undo/.test(await focus()), await focus());

    // 11. Toast stays while pointed at
    if (vp === 'desktop') {
      await rows.nth(2).getByRole('button', { name: 'Mark outcome' }).click();
      await rows.nth(2).getByRole('button', { name: 'No-show' }).click();
      await page.locator('.toast p').waitFor();
      await page.locator('.toast p').hover();
      await page.waitForTimeout(9500);
      ok(
        T('toast stays while the pointer is on it (9.5s)'),
        (await page.locator('.toast p').count()) === 1,
      );
      await page.mouse.move(5, 5);
      await page.waitForTimeout(8600);
      ok(T('and goes 8s after the pointer leaves'), (await page.locator('.toast p').count()) === 0);
    }

    // 12. Other pages get focus and a title
    for (const [path, title] of [
      ['/help', 'Help'],
      ['/activity', 'Activity log'],
      ['/nope', 'Page not found'],
    ]) {
      await page.goto(base + '/');
      await page.waitForSelector('article');
      await page
        .evaluate((p) => {
          history.pushState({}, '', p);
          dispatchEvent(new PopStateEvent('popstate'));
        }, path)
        .catch(() => {});
      await page.waitForTimeout(300);
      ok(T(`${path} title`), (await page.title()).startsWith(title), await page.title());
    }

    // 13. Map: hover name can be dismissed and pointed at; an empty click centers
    if (vp === 'desktop') {
      await page.goto(base + '/?view=map&type=detox');
      await page.waitForSelector('.maplibregl-canvas');
      await page.waitForTimeout(2500);
      const m = await page.locator('.maplibregl-canvas').boundingBox();
      let hit = null;
      for (let y = m.y + 40; y < m.y + m.height - 40 && !hit; y += 14)
        for (let x = m.x + 40; x < m.x + m.width - 60 && !hit; x += 14) {
          await page.mouse.move(x, y);
          if (await page.locator('.maplibregl-popup').count()) hit = [x, y];
        }
      ok(
        T('pointing at a pin shows its name'),
        !!hit,
        hit ? await page.locator('.maplibregl-popup').innerText() : 'no pin found',
      );
      if (hit) {
        await press('Escape');
        ok(
          T('Escape hides the name without moving the pointer'),
          (await page.locator('.maplibregl-popup').count()) === 0,
        );
        await page.mouse.move(hit[0] + 3, hit[1] + 60);
        await page.mouse.move(hit[0], hit[1]);
        await page.waitForTimeout(100);
        const pb = await page.locator('.maplibregl-popup-content').boundingBox();
        if (pb) {
          await page.mouse.move(pb.x + pb.width / 2, pb.y + pb.height / 2, { steps: 4 });
          await page.waitForTimeout(700);
          ok(
            T('the name stays while the pointer is on it'),
            (await page.locator('.maplibregl-popup').count()) === 1,
          );
          await page.mouse.move(m.x + 20, m.y + m.height - 20, { steps: 3 });
          await page.waitForTimeout(500);
          ok(
            T('and goes when the pointer leaves'),
            (await page.locator('.maplibregl-popup').count()) === 0,
          );
        } else ok(T('popup came back on re-hover'), false);
      }
    }
    await ctx.close();
  }
  await browser.close();
  console.log(out.join('\n'));
  const failed = out.filter((l) => l.startsWith('FAIL')).length;
  console.log(`\n${failed} failed of ${out.length}`);
  process.exitCode = failed ? 1 : 0;
})();
