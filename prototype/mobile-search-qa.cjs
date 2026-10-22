// Web regression only. Actual IME and Android Back are tested on the device separately.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');

(async()=>{
 const browser=await chromium.launch({headless:true,channel:'chrome'});
 try {
  const page=await browser.newPage({viewport:{width:360,height:780},isMobile:true,hasTouch:true,reducedMotion:'reduce',timezoneId:'Asia/Seoul'});
  page.setDefaultTimeout(8000);await page.clock.install({time:new Date('2026-10-22T23:59:50+09:00')});
  const errors=[],requests=[],key='sign-korean-design-v02';page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(/^https?:/.test(r.url()))requests.push(r.url());});
  await page.goto(pathToFileURL(path.resolve('www/index.html')).href);
  await page.evaluate(key=>{const s=SignKorean.getState();s.onboardingDone=true;s.daily[SignKorean.dateKey()]={freeSessionId:'already-used'};localStorage.setItem(key,JSON.stringify(s));},key);await page.reload();
  const raw=await page.evaluate(key=>localStorage.getItem(key),key),click=a=>page.locator(`#app [data-action="${a}"]`).first().click();
  await click('packs');const search=page.getByRole('searchbox',{name:'Find a learning pack'});
  assert.match(await page.locator('.pack-allowance').innerText(),/used/);
  await search.click();await page.setViewportSize({width:360,height:466});await search.fill('coffee');
  assert.equal(await page.locator('.pack-browse-intro').isVisible(),false);
  const first=await page.locator('.bundle-tile').first().boundingBox();assert.ok(first.y+first.height<=466);
  assert.equal(await search.getAttribute('enterkeyhint'),'search');
  await page.evaluate(()=>window.searchNode=document.getElementById('pack-search'));
  await page.locator('[data-action="clear-pack-search"]').tap();assert.equal(await search.inputValue(),'');
  assert.equal(await page.evaluate(()=>document.activeElement===searchNode),true);
  // Composition updates must preserve the input node and not treat composing Enter as Done.
  await page.evaluate(()=>{
   const n=searchNode;n.dispatchEvent(new CompositionEvent('compositionstart',{bubbles:true}));
   for(const text of ['ㅋ','커','커피']){n.value=text;n.dispatchEvent(new InputEvent('input',{bubbles:true,inputType:'insertCompositionText',data:text,isComposing:true}));}
   n.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',isComposing:true,bubbles:true}));
  });
  assert.equal(await page.evaluate(()=>document.activeElement===searchNode&&document.getElementById('pack-search')===searchNode),true);
  assert.ok(await page.locator('.bundle-tile').count()>0);
  await page.evaluate(()=>searchNode.dispatchEvent(new CompositionEvent('compositionend',{data:'커피',bubbles:true})));
  await page.keyboard.press('Enter');assert.equal(await search.inputValue(),'커피');
  assert.equal(await page.evaluate(()=>document.activeElement===searchNode),false);
  await search.click();await page.evaluate(()=>{searchNode.setSelectionRange(0,1);document.dispatchEvent(new Event('visibilitychange'));});
  assert.equal(await page.evaluate(()=>document.activeElement===searchNode&&document.getElementById('pack-search')===searchNode&&searchNode.selectionStart===0&&searchNode.selectionEnd===1),true);
  await page.clock.setSystemTime(new Date('2026-10-23T00:01:00+09:00'));await page.clock.runFor(1100);
  assert.equal(await page.evaluate(()=>document.activeElement===searchNode&&document.getElementById('pack-search')===searchNode),true);
  assert.match(await page.locator('.pack-allowance').innerText(),/one learning session/);
  await search.fill('a');await click('finish-pack-search');await page.setViewportSize({width:360,height:780});
  const last=page.locator('.bundle-tile').last(),id=await last.getAttribute('data-bundle');await last.scrollIntoViewIfNeeded();
  const top=await page.locator('.scroll').evaluate(n=>n.scrollTop);await last.click();
  assert.equal(await page.evaluate(()=>SignKorean.getScreen()),'bundle');await page.evaluate(()=>SignKorean.handleBack());
  assert.equal(await search.inputValue(),'a');assert.equal(await page.evaluate(()=>document.activeElement.dataset.bundle),id);
  assert.ok(Math.abs((await page.locator('.scroll').evaluate(n=>n.scrollTop))-top)<=1);
  await search.fill('no match here');assert.equal(await page.locator('.bundle-tile').count(),0);
  await page.locator('.pack-search-empty [data-action="clear-pack-search"]').click();assert.equal(await search.inputValue(),'');assert.equal(await page.locator('.bundle-tile').count(),12);
  await click('finish-pack-search');assert.equal(await page.locator('.pack-browse-intro').isVisible(),true);
  assert.equal(await page.evaluate(key=>localStorage.getItem(key),key),raw);
  assert.deepEqual(errors,[]);assert.deepEqual(requests,[]);
  console.log('PASS: compact search at 360x466, Done/IME Search action, clear focus, composition-safe input identity, foreground/date refresh, filtered Back context and no storage writes. Actual Android IME requires the device test.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
