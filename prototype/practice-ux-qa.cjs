const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {pathToFileURL}=require('node:url');

(async()=>{
 fs.mkdirSync('prototype/qa',{recursive:true});
 const browser=await chromium.launch({headless:true,channel:'chrome'});
 try {
  for(const [entry,width,height] of [['www/index.html',320,568],['www/index.html',360,640],['www/index.html',390,844],['design.html',1280,900]]){
   const mobile=entry==='www/index.html';
   const page=await browser.newPage({viewport:{width,height},reducedMotion:'reduce',timezoneId:'Asia/Seoul',isMobile:mobile,hasTouch:mobile});
   page.setDefaultTimeout(8000);
   const errors=[],requests=[],key='sign-korean-design-v02';
   page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(/^https?:/.test(r.url()))requests.push(r.url());});
   await page.goto(pathToFileURL(path.resolve(entry)).href);
   const raw=()=>page.evaluate(key=>localStorage.getItem(key),key);
   const click=a=>page.locator(`#app [data-action="${a}"]:not(:disabled)`).first().click();
   const visible=async locator=>assert.equal(await locator.evaluate(n=>{
    const r=n.getBoundingClientRect();let left=0,top=0,right=innerWidth,bottom=innerHeight;
    for(let p=n.parentElement;p;p=p.parentElement){const s=getComputedStyle(p),b=p.getBoundingClientRect();if(/auto|scroll|hidden|clip/.test(s.overflowX)){left=Math.max(left,b.left+p.clientLeft);right=Math.min(right,b.left+p.clientLeft+p.clientWidth);}if(/auto|scroll|hidden|clip/.test(s.overflowY)){top=Math.max(top,b.top+p.clientTop);bottom=Math.min(bottom,b.top+p.clientTop+p.clientHeight);}}
    return r.width>=48&&r.height>=48&&r.left>=left-.5&&r.right<=right+.5&&r.top>=top-.5&&r.bottom<=bottom+.5;
   }),true,`${width}: control must be reachable at first view`);
   await click('practice');const original=await raw();
   const toggle=page.locator('[data-action="toggle-meaning"]');
   await visible(toggle);await visible(page.locator('[data-action="learn"]'));await visible(page.locator('[data-action="know"]'));await visible(page.locator('[data-action="choose-packs"]'));
   assert.equal(await page.locator('.btn[data-action="choose-packs"]').count(),0,'Show the primary pack CTA after practice');
   assert.equal(await page.locator('.practice .scroll').evaluate(n=>n.scrollTop),0);
   await page.locator('.device').screenshot({path:`prototype/qa/practice-start-${width}.png`});
   await toggle.click();assert.equal(await toggle.getAttribute('aria-expanded'),'true');await visible(page.locator('[data-action="learn"]'));
   assert.ok((await page.locator('.learning-deck').boundingBox()).height>=140);
   // Large meaning text stays inside the panel while actions remain reachable.
   await page.addStyleTag({content:'.practice .meaning .korean{font-size:54px!important}.practice .meaning .english{font-size:36px!important}.practice .meaning p{font-size:26px!important}'});
   const meaning=page.locator('#meaning-content');await meaning.focus();await page.keyboard.press('End');
   await page.waitForFunction(()=>{const n=document.getElementById('meaning-content');return n.scrollTop+n.clientHeight>=n.scrollHeight-2;});
   await visible(page.locator('[data-action="know"]'));
   await toggle.click();assert.equal(await raw(),original);
   await page.locator('[data-action="learn"]').focus();await page.keyboard.press('Enter');
   assert.equal(await page.locator('.practice-complete').count(),1);
   assert.equal(await page.locator('[data-action="learn"]').count(),0);
   const next=page.locator('.btn[data-action="choose-packs"]');await visible(next);
   assert.equal(await page.evaluate(()=>document.activeElement.dataset.action),'choose-packs');
   assert.equal(await raw(),original,'Demo completion must not save ratings, time or quota');
   await page.locator('.device').screenshot({path:`prototype/qa/practice-done-${width}.png`});
   await click('practice');assert.equal(await page.locator('.practice-complete').count(),0);await visible(toggle);
   await page.locator('.image-frame img').evaluate(n=>n.dispatchEvent(new Event('error')));
   assert.equal(await page.locator('.photo-error').count(),1);
   await page.locator('.device').screenshot({path:`prototype/qa/practice-photo-error-${width}.png`});
   assert.equal(await page.locator('[data-action="skip"]').count(),0,'Do not expose a study-only Skip action in the demo');
   await visible(page.locator('[data-action="retry-photo"]'));await visible(page.locator('[data-action="choose-packs"]'));
   assert.equal(await page.locator('[data-action="learn"]').isDisabled(),true);
   await click('retry-photo');await page.waitForFunction(()=>!document.querySelector('.photo-error'));await visible(toggle);
   await toggle.click();await page.goBack();
   assert.equal(await page.evaluate(()=>SignKorean.getScreen()),'practice');
   assert.equal(await toggle.getAttribute('aria-expanded'),'false');
   await toggle.click();await page.evaluate(()=>SignKorean.handleBack());assert.equal(await toggle.getAttribute('aria-expanded'),'false');
   assert.equal(await raw(),original);
   // Skipping remains available and never starts a real learning session.
   await click('choose-packs');const skipped=await page.evaluate(()=>SignKorean.getState());
   assert.equal(skipped.onboardingDone,true);assert.equal(skipped.session,null);assert.deepEqual(skipped.events,[]);assert.deepEqual(skipped.daily,{});assert.deepEqual(skipped.learning,{});
   // Existing paid progress also survives the demonstration unchanged.
   await page.evaluate(key=>{const s=SignKorean.getState();s.pass=true;s.daily[SignKorean.dateKey()]={activeMs:120000};s.turtle={food:2,fed:4};localStorage.setItem(key,JSON.stringify(s));},key);
   await page.reload();const paid=await raw();
   await page.evaluate(()=>{const p=document.getElementById('screen-picker');p.value='practice';p.dispatchEvent(new Event('change'));});
   if(mobile){
    const cdp=await page.context().newCDPSession(page),b=await page.locator('#swipe-card').boundingBox(),y=b.y+b.height*.3;
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:b.x+b.width*.75,y}]});
    for(let i=1;i<=8;i++)await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:b.x+b.width*(.75-i*.5/8),y}]});
    await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
   }else await click('know');
   assert.equal(await raw(),paid);await visible(page.locator('.btn[data-action="choose-packs"]'));
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   assert.deepEqual(errors,[]);assert.deepEqual(requests,[]);await page.close();
  }
  console.log('PASS: practice controls visible at 320x568/360x640/390x844/desktop; initial/completed/retry/skip flows; large meaning scroll, keyboard focus and Back; no demo ratings/time/quota or paid progress writes; offline.');
 } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
