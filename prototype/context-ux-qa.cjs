const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const { pathToFileURL } = require('node:url');
const path = require('node:path');
const fs = require('node:fs');

(async () => {
  fs.mkdirSync('prototype/qa', { recursive: true });
  const browser = await chromium.launch({ headless: true, channel: 'chrome' });
  try {
    const page = await browser.newPage({ viewport: { width: 320, height: 600 }, reducedMotion: 'reduce' });
    const errors = [], requests = [], key = 'sign-korean-design-v02';
    page.on('pageerror', e => errors.push(e.message));
    page.on('request', r => { if (/^https?:/.test(r.url())) requests.push(r.url()); });
    const click = action => page.locator(`[data-action="${action}"]:not(:disabled)`).first().click();
    const tab = action => page.locator(`.tab[data-action="${action}"]`).click();
    const get = () => page.evaluate(() => SignKorean.getState());
    const raw = () => page.evaluate(key => localStorage.getItem(key), key);
    const top = () => page.locator('.scroll').evaluate(n => n.scrollTop);
    const scroll = amount => page.locator('.scroll').evaluate((n, amount) => n.scrollTop = amount, amount);
    await page.goto(pathToFileURL(path.resolve('www/index.html')).href);
    await page.evaluate(key => {
      const s = SignKorean.getState();
      Object.assign(s, { onboardingDone: true, pass: true });
      const date = SignKorean.plusDays(SignKorean.dateKey(), -1);
      s.learning.exp_001 = { lastRating: 'learn', knownStreak: 0, dueDate: date, lastRatedAt: new Date().toISOString() };
      localStorage.setItem(key, JSON.stringify(s));
    }, key);
    await page.reload();
    const original = await raw();

    // Tab switching remembers each page independently; repeat selection is a no-op.
    await scroll(600); const homeTop = await top();
    assert.ok(homeTop > 0);
    await tab('turtle'); await scroll(250); const turtleTop = await top();
    assert.ok(turtleTop > 0);
    await tab('review'); await scroll(140); const reviewTop = await top();
    assert.ok(reviewTop > 0);
    await tab('home'); assert.equal(await top(), homeTop);
    await page.evaluate(() => { window.homeRef = document.querySelector('.home-page'); window.historyBefore = history.length; });
    await tab('home');
    assert.equal(await top(), homeTop);
    assert.equal(await page.evaluate(() => homeRef === document.querySelector('.home-page') && historyBefore === history.length), true);
    await tab('review'); assert.equal(await top(), reviewTop);
    assert.equal(await page.evaluate(() => document.activeElement.dataset.action), 'review');
    await tab('turtle'); assert.equal(await top(), turtleTop);
    await tab('home'); assert.equal(await top(), homeTop);
    assert.equal(await raw(), original);
    assert.equal(await page.evaluate(() => SignKorean.handleBack()), false);

    // A switch update preserves the actual node, position and focus.
    await click('settings');
    const control = page.locator('[data-action="toggle-audio"]');
    await control.scrollIntoViewIfNeeded();
    const settingsTop = await top(), beforeToggle = await get();
    await page.evaluate(() => window.controlRef = document.querySelector('[data-action="toggle-audio"]'));
    await control.click();
    assert.equal(await control.getAttribute('aria-checked'), 'true');
    assert.equal(await page.evaluate(() => controlRef === document.querySelector('[data-action="toggle-audio"]') && document.activeElement === controlRef), true);
    assert.equal(await top(), settingsTop);
    assert.deepEqual(await get(), { ...beforeToggle, autoAudio: true });
    await page.locator('.device').screenshot({ path: 'prototype/qa/context-ux-settings.png' });

    // Failed persistence leaves the switch unchanged; cancel and retry keep context.
    await page.evaluate(() => { window.oldWrite = Storage.prototype.setItem; Storage.prototype.setItem = () => { throw Error('full'); }; });
    await control.click();
    assert.equal(await control.getAttribute('aria-checked'), 'true');
    await click('cancel');
    assert.equal(await top(), settingsTop);
    assert.equal(await page.evaluate(() => document.activeElement === controlRef), true);
    await control.click();
    await page.evaluate(() => Storage.prototype.setItem = oldWrite);
    await click('retry-write');
    assert.equal(await control.getAttribute('aria-checked'), 'false');
    assert.equal(await top(), settingsTop);
    assert.equal(await page.evaluate(() => controlRef === document.querySelector('[data-action="toggle-audio"]')), true);

    // Report choices update in place and form a keyboard-operable radio group.
    await click('home'); await click('packs');
    await page.locator('[data-bundle="first-meal"]').click();
    await click('start-bundle');
    await page.locator('.meaning-handle').press('ArrowUp');
    await click('issue');
    const study = await raw();
    const options = page.locator('[role="radiogroup"] [role="radio"]');
    assert.equal(await options.count(), 5);
    assert.equal(await page.locator('[role="radio"][tabindex="0"]').count(), 1);
    assert.equal(await page.locator('[data-action="copy"]').isDisabled(), true);
    const other = page.locator('[data-value="Other"]');
    await other.scrollIntoViewIfNeeded();
    const issueTop = await top();
    await page.evaluate(() => window.optionRef = document.querySelector('[data-value="Other"]'));
    await other.click();
    assert.equal(await top(), issueTop);
    assert.equal(await page.evaluate(() => optionRef === document.querySelector('[data-value="Other"]') && document.activeElement === optionRef), true);
    assert.equal(await other.getAttribute('aria-checked'), 'true');
    assert.equal(await page.locator('[data-action="copy"]').isDisabled(), false);
    await other.press('ArrowDown');
    assert.equal(await page.locator('[data-value="Photo"]').getAttribute('aria-checked'), 'true');
    await page.keyboard.press('End');
    assert.equal(await other.getAttribute('aria-checked'), 'true');
    await page.keyboard.press('ArrowLeft');
    assert.equal(await page.locator('[data-value="Audio"]').getAttribute('aria-checked'), 'true');
    assert.equal(await page.locator('[role="radio"][aria-checked="true"]').count(), 1);
    assert.equal(await page.locator('[role="radio"][tabindex="0"]').count(), 1);
    assert.equal(await top(), issueTop);
    await page.evaluate(() => Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async text => { window.copiedIssue = text; } } }));
    await click('copy');
    assert.match(await page.evaluate(() => copiedIssue), /^Issue: Audio \/ Korean:/);
    await page.locator('.device').screenshot({ path: 'prototype/qa/context-ux-issue.png' });
    assert.equal(await raw(), study);
    await page.setViewportSize({ width: 320, height: 420 });
    await page.locator('[data-value="Other"]').focus();
    await page.keyboard.press('Home');
    assert.equal(await page.evaluate(() => document.activeElement.dataset.value), 'Photo');
    assert.ok(await page.locator('[data-value="Photo"]').evaluate(n => { const r=n.getBoundingClientRect(), box=n.closest('.scroll').getBoundingClientRect(); return r.top>=box.top && r.bottom<=box.bottom; }));
    await page.evaluate(() => SignKorean.handleBack());
    assert.equal(await page.evaluate(() => SignKorean.getScreen()), 'study');
    assert.equal(await page.locator('.meaning-sheet.open').count(), 1);
    assert.equal(await raw(), study);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    assert.deepEqual(errors, []); assert.deepEqual(requests, []);
    console.log('PASS: independent tab scroll/focus, active-tab no-op/history, Home Back exit, settings node/scroll/focus and save failure/cancel/retry, issue in-place selection/radio keyboard wrap/copy/Back, 320px/offline/progress preservation.');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
