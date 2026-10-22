const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const { pathToFileURL } = require('node:url');
const path = require('node:path');
const fs = require('node:fs');

(async () => {
  fs.mkdirSync('prototype/qa', { recursive: true });
  const browser = await chromium.launch({ headless: true, channel: 'chrome' });
  try {
    const page = await browser.newPage({ viewport: { width: 320, height: 700 }, reducedMotion: 'reduce' });
    await page.clock.install();
    await page.addInitScript(() => {
      const synth = new EventTarget();
      const listeners = new Set(), add = synth.addEventListener.bind(synth), remove = synth.removeEventListener.bind(synth);
      synth.addEventListener = (name, callback) => { if (name === 'voiceschanged') listeners.add(callback); add(name, callback); };
      synth.removeEventListener = (name, callback) => { if (name === 'voiceschanged') listeners.delete(callback); remove(name, callback); };
      synth.voices = []; synth.played = []; synth.listeners = listeners;
      synth.getVoices = () => synth.voices;
      synth.speak = u => { if (synth.failSpeak) throw Error('engine failure'); synth.played.push(u); };
      // Deliberately emit a non-cancellation error from cancel to test stale callbacks.
      synth.cancel = () => synth.played.at(-1)?.onerror?.({ error: 'network' });
      Object.defineProperty(window, 'speechSynthesis', { value: synth, configurable: true });
      window.SpeechSynthesisUtterance = class { constructor(text) { this.text = text; } };
      window.mockSpeech = synth;
    });
    const errors = [], requests = [], key = 'sign-korean-design-v02';
    page.on('pageerror', e => errors.push(e.message));
    page.on('request', r => { if (/^https?:/.test(r.url())) requests.push(r.url()); });
    const click = action => page.locator(`[data-action="${action}"]:not(:disabled)`).first().click();
    const raw = () => page.evaluate(key => localStorage.getItem(key), key);
    const played = () => page.evaluate(() => mockSpeech.played.length);
    const busy = () => page.locator('[data-action="audio"]').getAttribute('aria-busy');
    const status = page.locator('[data-audio-status]');
    await page.goto(pathToFileURL(path.resolve('www/index.html')).href);
    await page.evaluate(key => {
      const s = SignKorean.getState();
      Object.assign(s, { onboardingDone: true, pass: false, learning: {}, events: [], daily: {}, session: {
        id: 'audio-session', mode: 'normal', origin: 'home', access: 'free', referenceDate: SignKorean.dateKey(),
        queue: [{ id: 'exp_033', status: 'pending' }], cursor: 0, status: 'active', undo: null
      }});
      localStorage.setItem(key, JSON.stringify(s));
    }, key);
    await page.reload();
    await click('resume');
    await page.locator('.meaning-handle').press('ArrowUp');
    await page.addStyleTag({ content: '#meaning-content .meaning p{font-size:26px}' });
    const snapshot = await raw();
    await page.evaluate(() => {
      window.meaningRef = document.getElementById('meaning-content');
      window.audioRef = document.querySelector('[data-action="audio"]');
      meaningRef.scrollTop = 45;
    });
    const top = await page.locator('#meaning-content').evaluate(n => n.scrollTop);
    // After starting/stopping audio, the learner scrolls back into the explanation.
    const clickAudio = async () => { await click('audio'); await page.locator('#meaning-content').evaluate(n => n.scrollTop = 45); };
    const unchanged = async () => {
      assert.equal(await raw(), snapshot);
      assert.equal(await page.evaluate(() => meaningRef === document.getElementById('meaning-content') && audioRef === document.querySelector('[data-action="audio"]')), true);
      assert.equal(await page.locator('#meaning-content').evaluate(n => n.scrollTop), top);
    };

    // A delayed Korean engine becomes available without another tap or a rerender.
    await clickAudio();
    assert.equal(await busy(), 'true');
    assert.match(await status.innerText(), /Preparing/);
    assert.equal(await played(), 0);
    await page.clock.runFor(500);
    await page.evaluate(() => {
      mockSpeech.voices = [{ lang: 'en-US' }, { lang: 'kok-IN' }, { lang: 'ko-KR' }];
      mockSpeech.dispatchEvent(new Event('voiceschanged'));
    });
    assert.equal(await played(), 1);
    assert.equal(await page.evaluate(() => mockSpeech.played[0].voice.lang), 'ko-KR');
    assert.equal(await busy(), 'false');
    assert.equal(await page.evaluate(() => mockSpeech.listeners.size), 0);
    await unchanged();
    await page.evaluate(() => mockSpeech.played[0].onend());
    assert.equal(await status.isHidden(), true);

    // Playback failure and retry preserve the node, focus and long-meaning position.
    await clickAudio();
    await page.evaluate(() => mockSpeech.played.at(-1).onerror({ error: 'network' }));
    assert.match(await status.innerText(), /written meaning/);
    assert.equal(await page.evaluate(() => document.activeElement === audioRef), true);
    await unchanged();
    await page.locator('#meaning-content').evaluate(n => n.scrollTop = 0);
    await page.locator('.device').screenshot({ path: 'prototype/qa/audio-ux-error.png' });
    await clickAudio();
    assert.equal(await played(), 3);
    assert.equal(await status.isHidden(), true);
    await clickAudio();
    assert.equal(await page.locator('[data-action="audio"]').getAttribute('aria-label'), 'Play pronunciation');
    assert.equal(await status.isHidden(), true);
    await unchanged();

    // Timeout, repeated taps/cancel, and a late voice must never trigger ghost playback.
    await page.evaluate(() => mockSpeech.voices = []);
    await clickAudio();
    await clickAudio();
    assert.equal(await busy(), 'false');
    assert.equal(await page.evaluate(() => mockSpeech.listeners.size), 0);
    await page.clock.runFor(2000);
    assert.equal(await played(), 3);
    assert.equal(await status.isHidden(), true);
    await clickAudio();
    await page.clock.runFor(1801);
    assert.equal(await busy(), 'false');
    assert.match(await status.innerText(), /unavailable/);
    assert.equal(await page.evaluate(() => mockSpeech.listeners.size), 0);
    await unchanged();

    // Navigation cancels preparation; old errors cannot re-render another screen.
    await clickAudio();
    await click('close-session');
    await page.evaluate(() => {
      window.homeRef = document.querySelector('.home-page');
      mockSpeech.voices = [{ lang: 'ko_KR' }];
      mockSpeech.dispatchEvent(new Event('voiceschanged'));
      mockSpeech.played[0].onerror({ error: 'network' });
    });
    await page.clock.runFor(2000);
    assert.equal(await played(), 3);
    assert.equal(await page.evaluate(() => homeRef === document.querySelector('.home-page')), true);
    assert.equal(await page.evaluate(() => mockSpeech.listeners.size), 0);
    assert.equal(await raw(), snapshot);

    // Thrown engine errors and a missing API also recover locally.
    await click('resume');
    await page.locator('.meaning-handle').press('ArrowUp');
    await page.evaluate(() => mockSpeech.failSpeak = true);
    await clickAudio();
    assert.match(await status.innerText(), /unavailable/);
    await page.evaluate(() => Object.defineProperty(window, 'speechSynthesis', { value: undefined, configurable: true }));
    await clickAudio();
    assert.equal(await busy(), 'false');
    assert.match(await status.innerText(), /written meaning/);
    assert.equal(await raw(), snapshot);
    await click('close-session');
    assert.equal(await page.evaluate(() => SignKorean.getScreen()), 'home');
    // Tutorial ratings and failed photos also cancel a pending pronunciation.
    await page.evaluate(key => {
      const s = SignKorean.getState();
      Object.assign(s, { onboardingDone: false, pass: false, autoAudio: false, session: null, learning: {}, events: [], daily: {} });
      localStorage.setItem(key, JSON.stringify(s));
    }, key);
    await page.reload();
    await click('practice');
    await page.locator('.meaning-handle').press('ArrowUp');
    const practiceRaw = await raw();
    await click('audio');
    assert.equal(await busy(), 'true');
    await click('know');
    await page.evaluate(() => { mockSpeech.voices = [{ lang: 'ko-KR' }]; mockSpeech.dispatchEvent(new Event('voiceschanged')); });
    await page.clock.runFor(2000);
    assert.equal(await played(), 0);
    assert.equal(await raw(), practiceRaw);
    assert.equal(await page.evaluate(() => mockSpeech.listeners.size), 0);
    await click('choose-packs');
    await page.locator('[data-bundle="first-meal"]').click();
    await click('start-bundle');
    await page.locator('.meaning-handle').press('ArrowUp');
    await page.evaluate(() => mockSpeech.voices = []);
    await click('audio');
    const photoRaw = await raw();
    await page.locator('.image-frame img').evaluate(n => n.dispatchEvent(new Event('error')));
    await page.evaluate(() => { mockSpeech.voices = [{ lang: 'ko-KR' }]; mockSpeech.dispatchEvent(new Event('voiceschanged')); });
    await page.clock.runFor(2000);
    assert.equal(await played(), 0);
    assert.equal(await page.locator('.photo-error').count(), 1);
    assert.equal(await page.evaluate(() => mockSpeech.listeners.size), 0);
    assert.equal(await raw(), photoRaw);
    assert.deepEqual(errors, []);
    assert.deepEqual(requests, []);
    console.log('PASS: delayed Korean voices, language filtering, in-place error/retry, reading position/focus/raw preservation, preparation cancellation/timeout/listener cleanup, no late playback or stale screen updates, thrown/missing engine fallback, 320px/offline. Speech engine is mocked; device pronunciation quality is not verified.');
  } finally {
    await browser.close();
  }
})().catch(e => { console.error(e); process.exit(1); });
