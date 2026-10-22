// Opt-in, read-only navigation on an already connected Android debug WebView.
// Never seeds, resets, restores, or prints learning records. Start on Home.
const {chromium}=require('playwright');
const {execFileSync}=require('node:child_process');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');

(async()=>{
 const url=process.env.TS_CDP_URL,serial=process.env.TS_ANDROID_SERIAL,adb=process.env.TS_ADB;
 if(!url||!serial||!adb)throw Error('Set TS_CDP_URL, TS_ANDROID_SERIAL and TS_ADB. This runs against the selected phone.');
 const output=path.resolve(process.argv[2]||'prototype/qa/mobile-device');fs.mkdirSync(path.join(output,'screenshots'),{recursive:true});
 const run=a=>execFileSync(adb,['-s',serial,...a],{encoding:'utf8'});
 const ime=()=>/mInputShown=true/.test(run(['shell','dumpsys','input_method']));
 const browser=await chromium.connectOverCDP(url);
 const report={checks:[]};
 try{
  const page=browser.contexts()[0].pages().find(p=>p.url().includes('localhost'));
  assert.ok(page,'TurtleSign debug WebView');page.setDefaultTimeout(8000);await page.waitForFunction(()=>window.SignKorean);
  const original=await page.evaluate(()=>localStorage.getItem('sign-korean-design-v02'));
  assert.equal(await page.evaluate(()=>SignKorean.getScreen()),'home','Start on Home; no automatic state reset is performed');
  report.device={model:run(['shell','getprop','ro.product.model']).trim(),android:run(['shell','getprop','ro.build.version.release']).trim(),webview:browser.version(),app:await page.evaluate(()=>JSON.parse(document.getElementById('content-data').textContent).appVersion)};
  const waitIme=async expected=>{for(let i=0;i<15;i++){if(ime()===expected)return;await page.waitForTimeout(200);}assert.equal(ime(),expected,'Actual IME visibility');};
  const click=a=>page.locator(`#app [data-action="${a}"]`).first().click();
  const shot=name=>fs.writeFileSync(path.join(output,'screenshots',name+'.png'),execFileSync(adb,['-s',serial,'exec-out','screencap','-p']));
  const metrics=()=>page.evaluate(()=>({screen:SignKorean.getScreen(),width:innerWidth,height:innerHeight,visualHeight:visualViewport.height,query:document.getElementById('pack-search')?.value,focus:document.activeElement.id,search:document.getElementById('pack-search')?.getBoundingClientRect().toJSON(),first:document.querySelector('.bundle-tile')?.getBoundingClientRect().toJSON(),scroll:document.querySelector('.scroll')?.scrollTop}));
  await page.getByRole('button',{name:/View all \d+ learning packs/}).click();const search=page.locator('#pack-search');
  await search.click();await waitIme(true);run(['shell','input','text','coffee']);await page.waitForTimeout(300);
  report.open=await metrics();assert.ok(report.open.first.bottom<=report.open.height,'First match must fit above the actual keyboard');shot('after-keyboard');
  run(['shell','input','keyevent','KEYCODE_BACK']);await waitIme(false);
  assert.equal(await page.evaluate(()=>SignKorean.getScreen()),'packs');assert.equal(await search.inputValue(),'coffee');
  run(['shell','input','keyevent','KEYCODE_BACK']);await page.waitForFunction(()=>SignKorean.getScreen()==='home');
  report.checks.push('System Back closes the real IME first; a second Back returns Home.');
  await page.getByRole('button',{name:/View all \d+ learning packs/}).click();await search.click();await waitIme(true);
  run(['shell','input','text','train']);await click('finish-pack-search');await waitIme(false);assert.equal(await search.inputValue(),'train');
  report.checks.push('On-screen Done closes the real IME without clearing the query.');
  await search.click();await waitIme(true);await click('clear-pack-search');await waitIme(true);assert.equal(await search.inputValue(),'');
  run(['shell','input','text','zzzznomatch']);await page.waitForFunction(()=>!!document.querySelector('.pack-search-empty'));
  await page.locator('.pack-search-empty [data-action="clear-pack-search"]').click();await waitIme(true);assert.equal(await search.inputValue(),'');
  report.checks.push('Clear and empty-state recovery keep the actual IME open and restore all packs.');
  run(['shell','input','text','coffee']);run(['shell','input','keyevent','KEYCODE_ENTER']);await waitIme(false);assert.equal(await search.inputValue(),'coffee');
  report.checks.push('Phone search/Enter action closes the IME and preserves matching text.');
  await search.click();await waitIme(true);await click('clear-pack-search');run(['shell','input','text','a']);await click('finish-pack-search');await waitIme(false);
  const last=page.locator('.bundle-tile').last(),id=await last.getAttribute('data-bundle');await last.scrollIntoViewIfNeeded();const top=await page.locator('.scroll').evaluate(n=>n.scrollTop);
  await last.click();await page.waitForFunction(()=>SignKorean.getScreen()==='bundle');assert.equal(ime(),false);
  run(['shell','input','keyevent','KEYCODE_BACK']);await page.waitForFunction(()=>SignKorean.getScreen()==='packs');assert.equal(await search.inputValue(),'a');assert.equal(ime(),false);
  assert.ok(Math.abs((await page.locator('.scroll').evaluate(n=>n.scrollTop))-top)<=1);assert.equal(await page.evaluate(()=>document.activeElement.dataset.bundle),id);shot('after-detail-return');
  report.checks.push('Real system Back restores filtered list, scroll and selected pack without reopening the IME.');
  // App switching must preserve the filtered list; it must not recreate the input.
  await page.evaluate(()=>window.deviceSearchNode=document.getElementById('pack-search'));
  run(['shell','input','keyevent','KEYCODE_HOME']);await page.waitForTimeout(300);run(['shell','am','start','-n','com.turtlesign.app/.MainActivity']);await page.waitForTimeout(400);
  assert.equal(await search.inputValue(),'a');assert.equal(await page.evaluate(()=>document.getElementById('pack-search')===deviceSearchNode),true);
  report.checks.push('Background/foreground keeps the input DOM and query.');
  run(['shell','input','keyevent','KEYCODE_BACK']);await page.waitForFunction(()=>SignKorean.getScreen()==='home');
  assert.equal(await page.evaluate(()=>localStorage.getItem('sign-korean-design-v02')),original);
  report.storagePreserved=true;console.log(JSON.stringify(report,null,2));
 }finally{fs.writeFileSync(path.join(output,'device-results.json'),JSON.stringify(report,null,2)+'\n');await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
