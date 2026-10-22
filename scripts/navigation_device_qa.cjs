// Opt-in Android navigation verification. Start on an onboarded Home screen.
// Uses the selected device's existing records without seeding or restoring them.
const {chromium}=require('playwright');
const {execFileSync}=require('node:child_process');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');

(async()=>{
 const {TS_CDP_URL:url,TS_ANDROID_SERIAL:serial,TS_ADB:adb}=process.env;
 if(!url||!serial||!adb)throw Error('Set TS_CDP_URL, TS_ANDROID_SERIAL and TS_ADB for the authorized phone.');
 const output=path.resolve(process.argv[2]||'prototype/qa/device-navigation');
 fs.mkdirSync(path.join(output,'screenshots'),{recursive:true});
 const run=args=>execFileSync(adb,['-s',serial,...args],{encoding:'utf8'});
 const browser=await chromium.connectOverCDP(url);
 const report={checks:[],passed:false};
 let page,original;
 try{
  page=browser.contexts()[0].pages().find(p=>p.url().includes('localhost'));
  assert.ok(page,'TurtleSign debug WebView');page.setDefaultTimeout(8000);
  await page.waitForFunction(()=>window.SignKorean);
  original=await page.evaluate(()=>localStorage.getItem('sign-korean-design-v02'));
  assert.equal(await page.evaluate(()=>SignKorean.getScreen()),'home','Start on Home; no automatic reset is performed');
  assert.ok(!/mInputShown=true/.test(run(['shell','dumpsys','input_method'])),'Start with the keyboard closed');
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  report.device={model:run(['shell','getprop','ro.product.model']).trim(),android:run(['shell','getprop','ro.build.version.release']).trim(),webview:browser.version()};
  report.content=await page.evaluate(()=>{
   const p=JSON.parse(document.getElementById('content-data').textContent);
   return {appVersion:p.appVersion,contentVersion:p.version,expressions:p.cards.length,photos:p.photos.length,packs:p.bundles.length};
  });
  const screen=expected=>page.waitForFunction(s=>SignKorean.getScreen()===s,expected);
  const click=action=>page.locator(`#app [data-action="${action}"]:not(:disabled)`).first().click();
  const back=async expected=>{run(['shell','input','keyevent','KEYCODE_BACK']);await screen(expected);};
  const noOverflow=async()=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'No horizontal overflow');
  const unchanged=async()=>assert.equal(await page.evaluate(()=>localStorage.getItem('sign-korean-design-v02')),original,'Navigation must preserve stored records');
  const shot=name=>fs.writeFileSync(path.join(output,'screenshots',name+'.png'),execFileSync(adb,['-s',serial,'exec-out','screencap','-p']));

  assert.equal(await page.locator('.home-suggestions .bundle-tile').count(),3);
  await noOverflow();shot('home');
  const tile=page.locator('.home-suggestions .bundle-tile').last();
  const id=await tile.getAttribute('data-bundle');await tile.scrollIntoViewIfNeeded();
  const top=await page.locator('.scroll').evaluate(n=>n.scrollTop);
  await tile.click();await screen('bundle');await noOverflow();await back('home');
  assert.ok(Math.abs(await page.locator('.scroll').evaluate(n=>n.scrollTop)-top)<=1);
  assert.equal(await page.evaluate(()=>document.activeElement.dataset.bundle),id);await unchanged();
  report.checks.push('Three Home recommendations; native Back restores the selected pack and Home scroll.');

  await page.getByRole('button',{name:/View all \d+ learning packs/}).click();await screen('packs');
  assert.equal(await page.locator('.bundle-tile').count(),12);
  assert.equal(await page.locator('#pack-search').inputValue(),'');await noOverflow();await back('home');await unchanged();
  report.checks.push('View all opens all 12 packs with an empty query; native Back returns Home.');

  await click('settings');await screen('settings');
  assert.ok(await page.locator('.version-row').filter({hasText:'App version'}).innerText().then(t=>t.includes(report.content.appVersion)));
  await click('credits');await screen('credits');
  assert.equal(await page.locator('.credit-item').count(),report.content.photos);
  await noOverflow();await back('settings');await back('home');await unchanged();
  report.checks.push('Settings version and 25 photo credits; native Back returns through Settings to Home.');

  await click('review');await screen('review');await noOverflow();await back('home');await unchanged();
  await click('turtle');await screen('turtle');await noOverflow();await back('home');await unchanged();
  report.checks.push('Review and My turtle open and return Home with native Back; no study or feeding is performed.');
  const daily=page.locator('#app [data-action="daily-practice"]:not(:disabled)');
  if(await daily.count()){
   await daily.first().click();await screen('daily-practice');await noOverflow();await back('home');await unchanged();
   report.checks.push('Daily practice planning opens and returns Home without starting a session.');
  }else report.dailyPracticeSkipped='No available daily practice action in the existing account state.';

  assert.deepEqual(errors,[]);await unchanged();report.runtimeErrors=errors;report.finalScreen=await page.evaluate(()=>SignKorean.getScreen());
  report.storagePreserved=true;report.passed=true;
 }finally{
  if(page&&original!==undefined)report.storagePreserved=await page.evaluate(()=>localStorage.getItem('sign-korean-design-v02')).then(raw=>raw===original).catch(()=>false);
  report.passed=report.passed&&report.storagePreserved===true;
  fs.writeFileSync(path.join(output,'navigation-results.json'),JSON.stringify(report,null,2)+'\n');
  await browser.close();
 }
 assert.equal(report.passed,true,'Navigation and final record preservation must pass');
 console.log(JSON.stringify(report,null,2));
})().catch(e=>{console.error(e);process.exit(1);});
