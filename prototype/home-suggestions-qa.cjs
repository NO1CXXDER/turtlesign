// Home now links to categories rather than rendering recommendation cards inline.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
(async()=>{
 const b=await chromium.launch({headless:true,channel:'chrome'});fs.mkdirSync('prototype/qa/home-pack-entry-2026-11-02',{recursive:true});
 try{
  for(const [width,height] of [[320,568],[390,844]]){
   const p=await b.newPage({viewport:{width,height},reducedMotion:'reduce',timezoneId:'Asia/Seoul'});p.setDefaultTimeout(7000);await p.clock.install({time:new Date('2026-11-02T12:00:00+09:00')});
   const errors=[],requests=[],key='sign-korean-design-v02';p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>{if(/^https?:/.test(r.url()))requests.push(r.url())});await p.goto('file://'+path.resolve('www/index.html'));
   const raw=()=>p.evaluate(k=>localStorage.getItem(k),key),click=a=>p.locator(`#app [data-action="${a}"]:visible:not(:disabled)`).first().click();
   const view=()=>p.locator('.home-suggestions [data-action="packs"]').click();
   const seed=async changes=>{await p.evaluate(({key,changes})=>{const s=SignKorean.getState();Object.assign(s,{onboardingDone:true,pass:false,learning:{},events:[],daily:{},session:null,turtle:{food:0,fed:0}},changes);localStorage.setItem(key,JSON.stringify(s));},{key,changes});await p.reload()};
   const homeEntry=async()=>{assert.equal(await p.locator('.home-suggestions .bundle-tile,.home-suggestions .packs-intro').count(),0);assert.equal(await p.locator('.home-suggestions h3').innerText(),'Suggested packs');const button=p.locator('.home-suggestions button');assert.equal(await button.count(),1);const r=await button.boundingBox();assert.ok(r.width>=48&&r.height>=48)};
   const browseOnly=async()=>{const before=await raw();await homeEntry();await view();assert.equal(await p.evaluate(()=>SignKorean.getScreen()),'packs');assert.equal(await p.locator('.bundle-tile').count(),12);assert.equal(await p.locator('#pack-search').inputValue(),'');assert.equal(await raw(),before);await p.evaluate(()=>SignKorean.handleBack());assert.equal(await p.evaluate(()=>SignKorean.getScreen()),'home');assert.equal(await raw(),before)};
   await seed({});await browseOnly();await homeEntry();await p.screenshot({path:`prototype/qa/home-pack-entry-2026-11-02/home-${width}.png`});
   await view();await p.screenshot({path:`prototype/qa/home-pack-entry-2026-11-02/categories-${width}.png`});const before=await raw();const tile=p.locator('[data-bundle="day-out"]');await tile.scrollIntoViewIfNeeded();const scroll=await p.locator('.scroll').evaluate(n=>n.scrollTop);await tile.click();assert.equal(await p.evaluate(()=>SignKorean.getScreen()),'bundle');await p.evaluate(()=>SignKorean.handleBack());assert.equal(await p.evaluate(()=>SignKorean.getScreen()),'packs');assert.ok(Math.abs(await p.locator('.scroll').evaluate(n=>n.scrollTop)-scroll)<=1);assert.equal(await p.evaluate(()=>document.activeElement.dataset.bundle),'day-out');assert.equal(await raw(),before);
   await p.locator('#pack-search').fill('coffee');assert.ok(await p.locator('.bundle-tile').count()<12);await p.evaluate(()=>SignKorean.handleBack());await view();assert.equal(await p.locator('#pack-search').inputValue(),'');assert.equal(await p.locator('.bundle-tile').count(),12);assert.equal(await raw(),before);
   await p.locator('[data-bundle="first-meal"]').click();await click('start-bundle');const active=await p.evaluate(()=>SignKorean.getState());await click('close-session');assert.equal(await p.locator('[data-home-focus]').getAttribute('data-home-focus'),'resume');await browseOnly();
   await seed({...active,pass:true,turtle:{food:2,fed:3}});assert.equal(await p.locator('[data-home-focus]').getAttribute('data-home-focus'),'resume');await browseOnly();
   await seed({pass:true,turtle:{food:2,fed:3}});assert.equal(await p.locator('[data-home-focus]').getAttribute('data-home-focus'),'feed');await browseOnly();
   await seed({daily:{'2026-11-02':{freeSessionId:'used'}}});assert.equal(await p.locator('[data-home-focus]').getAttribute('data-home-focus'),'free-done');await browseOnly();await view();await p.locator('[data-bundle="airport"]').click();assert.equal(await p.locator('[data-action="start-bundle"]').count(),0);await p.evaluate(()=>SignKorean.handleBack());await p.evaluate(()=>SignKorean.handleBack());
   const learning=await p.evaluate(()=>Object.fromEntries(JSON.parse(document.getElementById('content-data').textContent).cards.map(c=>[c.id,{lastRating:'know',knownStreak:1,dueDate:'2026-11-05',lastRatedAt:'2026-11-01T00:00:00Z'}])));
   await seed({learning});await browseOnly();await view();await p.locator('[data-bundle="airport"]').click();assert.equal(await p.locator('[data-action="start-bundle"]').count(),0);await p.evaluate(()=>SignKorean.handleBack());await p.evaluate(()=>SignKorean.handleBack());await seed({learning,pass:true});await browseOnly();
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));assert.deepEqual(errors,[]);assert.deepEqual(requests,[]);await p.close();
  }
  console.log('PASS: Home header/View all only; full 12 categories, search reset, preview/list Back scroll and focus, active/free-used/pass/food/all-seen states, no browsing writes or quota use, 320/390px and offline.');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exit(1)});
