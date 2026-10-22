const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const path=require('node:path');

(async()=>{
 const browser=await chromium.launch({headless:true,channel:'chrome'});
 try {
  for(const [entry,width,height] of [['design.html',1280,900],['www/index.html',320,700]]){
  const page=await browser.newPage({viewport:{width,height},reducedMotion:'reduce'});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(pathToFileURL(path.resolve(entry)).href);
  await page.evaluate(()=>{
   const s=SignKorean.getState();s.onboardingDone=true;
   localStorage.setItem('sign-korean-design-v02',JSON.stringify(s));
  });
  await page.reload();
  const click=action=>page.locator(`#app [data-action="${action}"]`).first().click();
  await click('packs');
  await page.locator('[data-bundle="first-meal"]').first().click();
  await click('start-bundle');
  const saved=await page.evaluate(()=>SignKorean.getState());
  const handle=page.locator('.meaning-handle');
  await handle.press('ArrowUp');await page.keyboard.press('Tab');
  await page.keyboard.press('Escape');
  assert.equal(await page.evaluate(()=>document.activeElement.className),'meaning-handle','Closing meaning must retain keyboard focus');
  assert.equal(await page.locator('#meaning-content').getAttribute('aria-hidden'),'true');
  assert.deepEqual(await page.evaluate(()=>SignKorean.getState()),saved);

  await click('zoom');
  const overlay=page.locator('#overlay-root');
  assert.equal(await page.locator('.inspector').evaluate(n=>n.inert),true,'Preview tools must be inert behind a dialog');
  await page.keyboard.press('Shift+Tab');
  assert.equal(await page.evaluate(()=>document.activeElement.tagName),'A','Source link is last in zoom dialog');
  await page.keyboard.press('Tab');
  assert.equal(await page.evaluate(()=>document.activeElement.dataset.action),'cancel');
  const plus=overlay.locator('[data-action="zoom-in"]');
  for(let i=0;i<6;i++){await plus.focus();await page.keyboard.press('Enter');}
  assert.equal(await plus.isDisabled(),true);
  assert.equal(await page.evaluate(()=>document.activeElement.dataset.action),'zoom-out','Zoom limit must move focus to an enabled control');
  await page.keyboard.press('Tab');
  assert.equal(await page.evaluate(()=>document.activeElement.tagName),'A');
  const minus=overlay.locator('[data-action="zoom-out"]');
  for(let i=0;i<6;i++){await minus.focus();await page.keyboard.press('Enter');}
  assert.equal(await minus.isDisabled(),true);
  assert.equal(await page.evaluate(()=>document.activeElement.dataset.action),'zoom-in');
  // Recover even if focus is lost to the document by browser or assistive tooling.
  await page.evaluate(()=>document.activeElement.blur());await page.keyboard.press('Tab');
  assert.equal(await page.evaluate(()=>document.activeElement.dataset.action),'cancel');
  await page.keyboard.press('Escape');
  assert.equal(await page.locator('.inspector').evaluate(n=>n.inert),false);
  assert.equal(await page.evaluate(()=>document.activeElement.dataset.action),'zoom');
  assert.deepEqual(await page.evaluate(()=>SignKorean.getState()),saved);

  await page.locator('[data-action="know"]').focus();
  await page.keyboard.press('Enter');
  await page.waitForFunction(()=>SignKorean.getState().session.cursor===1);
  assert.equal(await page.evaluate(()=>document.activeElement.className),'meaning-handle','Next card must be reachable without restarting the tab order');
  await handle.press('ArrowUp');
  assert.equal(await page.locator('.meaning-sheet.open').count(),1);
  await page.locator('[data-action="know"]').focus();await page.keyboard.press('Enter');
  await page.waitForFunction(()=>SignKorean.getScreen()==='result');
  assert.ok(await page.evaluate(()=>document.activeElement.closest('#app')!==null),'Result must keep keyboard focus');
  assert.equal((await page.evaluate(()=>SignKorean.getState())).events.length,2);
  await page.locator('.device').screenshot({path:`prototype/qa/focus-result-${width}.png`});
  await page.evaluate(()=>{const picker=document.getElementById('screen-picker');picker.value='practice';picker.dispatchEvent(new Event('change'));});
  const beforePractice=await page.evaluate(()=>SignKorean.getState());
  await page.locator('[data-action="learn"]').focus();await page.keyboard.press('Enter');
  assert.equal(await page.evaluate(()=>document.activeElement.dataset.action),'choose-packs');
  assert.deepEqual(await page.evaluate(()=>SignKorean.getState()),beforePractice);
  assert.deepEqual(errors,[]);
  await page.close();
  }
  console.log('PASS: desktop preview and 320px Android entry; meaning collapse focus, modal isolation/Tab recovery, both zoom limits, dialog return, keyboard ratings/results/practice, progress preservation.');
 } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exit(1)});
