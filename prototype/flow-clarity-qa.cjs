const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const { pathToFileURL } = require('node:url');
const path = require('node:path');
const fs = require('node:fs');

(async () => {
  fs.mkdirSync('prototype/qa', { recursive: true });
  const browser = await chromium.launch({ headless: true, channel: 'chrome' });
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce', timezoneId: 'Asia/Seoul' });
    page.setDefaultTimeout(8000);
    await page.clock.install({ time: new Date('2026-10-20T12:00:00+09:00') });
    const errors = [], requests = [], key = 'sign-korean-design-v02';
    page.on('pageerror', e => errors.push(e.message));
    page.on('request', r => { if (/^https?:/.test(r.url())) requests.push(r.url()); });
    const click = action => page.locator(`[data-action="${action}"]:not(:disabled)`).first().click();
    const state = () => page.evaluate(() => SignKorean.getState());
    const screen = () => page.evaluate(() => SignKorean.getScreen());
    const raw = () => page.evaluate(key => localStorage.getItem(key), key);
    const seed = async changes => {
      await page.evaluate(({ key, changes }) => {
        const s = SignKorean.getState();
        Object.assign(s, { onboardingDone: true, pass: false, learning: {}, session: null, events: [], daily: {}, turtle: { food: 0, fed: 0 } }, changes);
        localStorage.setItem(key, JSON.stringify(s));
      }, { key, changes });
      await page.reload();
    };
    const pack = async id => { await click('packs'); await page.locator(`[data-bundle="${id}"]`).click(); };
    const shot = name => page.locator('.device').screenshot({ path: `prototype/qa/flow-clarity-${name}.png` });
    await page.goto(pathToFileURL(path.resolve('www/index.html')).href);

    // A free session resumes from its own pack even after the daily allowance is used.
    await seed({});
    await pack('first-meal');
    await click('start-bundle');
    await click('know');
    await page.waitForFunction(() => SignKorean.getState().session.cursor === 1);
    await click('close-session');
    const partial = await state(), savedRaw = await raw();
    await pack('first-meal');
    assert.equal(await page.locator('.bottom-cta [data-action="resume"]').count(), 1);
    assert.equal(await page.locator('.bottom-cta [data-action="start-bundle"]').count(), 0);
    assert.match(await page.locator('.pack-saved-note').innerText(), /1 reviewed · 1 remaining/);
    await shot('free-resume');
    assert.equal(await raw(), savedRaw);
    await click('resume');
    assert.equal(await screen(), 'study');
    assert.deepEqual(await state(), partial);
    await click('close-session');
    await pack('airport');
    assert.match(await page.locator('.saved-session-strip').innerText(), /first meal/i);
    await click('resume');
    assert.deepEqual(await state(), partial);

    // Completed free sessions must not promise an unavailable resume action.
    await click('know');
    await page.waitForFunction(() => SignKorean.getScreen() === 'result');
    const done = await state();
    await click('result-home');
    await pack('first-meal');
    assert.equal(await page.locator('[data-action="resume"]').count(), 0);
    await click('packs');
    await page.locator('[data-bundle="airport"]').click();
    assert.match(await page.locator('[data-pack-availability]').innerText(), /tomorrow/);
    assert.doesNotMatch(await page.locator('[data-pack-availability]').innerText(), /continue/i);

    // Seen status must not hide an unfinished paid practice session.
    await seed({ pass: true, learning: done.learning });
    await pack('first-meal');
    await click('start-bundle');
    await click('close-session');
    const repeat = await raw();
    await pack('first-meal');
    assert.equal(await page.locator('.bottom-cta [data-action="resume"]').count(), 1);
    await click('resume');
    assert.equal(await raw(), repeat);

    // A locked paid session keeps its pack and choices through pass/back/activation.
    await seed({ ...partial, pass: false, session: { ...partial.session, access: 'pass' } });
    const locked = await state();
    await pack('first-meal');
    assert.match(await page.locator('.bottom-cta [data-action="resume"]').innerText(), /Turtle Pass/);
    await click('resume');
    assert.equal(await screen(), 'pass');
    await page.evaluate(() => SignKorean.handleBack());
    assert.equal(await screen(), 'bundle');
    assert.deepEqual(await state(), locked);
    await click('resume');
    await click('activate-pass');
    assert.equal(await screen(), 'bundle');
    await click('resume');
    assert.equal(await screen(), 'study');
    assert.deepEqual((await state()).session, locked.session);
    assert.deepEqual((await state()).daily, locked.daily);

    // Fresh and scheduled-empty review states give a route forward without writes.
    await seed({ pass: true });
    let snapshot = await raw();
    await click('review');
    assert.equal(await page.locator('.review-card').count(), 0);
    assert.match(await page.locator('.review-empty h3').innerText(), /starts here/);
    assert.equal(await page.locator('.next-review-date').count(), 0);
    await shot('review-first');
    await page.locator('.review-empty [data-action="packs"]').click();
    assert.equal(await screen(), 'packs');
    assert.equal(await raw(), snapshot);
    const learning = { exp_001: { lastRating: 'know', knownStreak: 1, dueDate: '2026-10-21', lastRatedAt: '2026-10-20T02:00:00Z' } };
    await seed({ pass: true, learning });
    snapshot = await raw();
    await click('review');
    assert.match(await page.locator('.next-review-date').innerText(), /Tomorrow/);
    assert.equal(await page.locator('[data-action="due"]').count(), 0);
    await shot('review-scheduled');
    assert.equal(await raw(), snapshot);
    // Advancing the date refreshes to the normal actionable due-review cards.
    await page.clock.setSystemTime(new Date('2026-10-21T12:00:00+09:00'));
    await page.clock.runFor(1100);
    assert.equal(await page.locator('.review-empty').count(), 0);
    assert.equal(await page.locator('[data-action="due"]').count(), 1);
    assert.equal(await raw(), snapshot);
    await click('due');
    assert.equal((await state()).session.mode, 'review_due');

    // An unfinished paid session has priority over browsing from empty Review.
    await seed({ pass: true, session: { ...partial.session, access: 'pass', undo: null }, learning: {}, events: [] });
    snapshot = await raw();
    await click('review');
    assert.equal(await page.locator('.review-empty .saved-session-strip').count(), 1);
    await page.setViewportSize({ width: 320, height: 700 });
    await shot('review-resume-small');
    await page.locator('.review-empty [data-action="packs"]').click();
    await page.locator('[data-bundle="airport"]').click();
    assert.equal(await raw(), snapshot);
    await click('start-bundle');
    assert.match(await page.locator('[role="dialog"]').innerText(), /session in progress/);
    await click('cancel');
    assert.equal(await raw(), snapshot);
    await page.locator('.saved-session-strip').click();
    assert.equal(await screen(), 'study');
    assert.equal((await state()).session.id, partial.session.id);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    assert.deepEqual(errors, []);
    assert.deepEqual(requests, []);
    console.log('PASS: free same-pack resume after quota, other-pack resume strip, locked pass return/activation without session loss, fresh/scheduled empty Review, date refresh to due review, unfinished-session priority, replacement confirmation, 320px/offline/storage preservation.');
  } finally {
    await browser.close();
  }
})().catch(e => { console.error(e); process.exit(1); });
