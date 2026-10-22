const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {pathToFileURL}=require('node:url');

(async()=>{
 fs.mkdirSync('prototype/qa',{recursive:true});
 const browser=await chromium.launch({headless:true,channel:'chrome'});
 try {
  for(const [width,height] of [[320,568],[390,844]]){
   const page=await browser.newPage({viewport:{width,height},reducedMotion:'reduce',timezoneId:'Asia/Seoul'});
   page.setDefaultTimeout(8000);
   const errors=[],requests=[],key='sign-korean-design-v02';
   page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(/^https?:/.test(r.url()))requests.push(r.url());});
   await page.goto(pathToFileURL(path.resolve('www/index.html')).href);
   const click=a=>page.locator(`#app [data-action="${a}"]:not(:disabled)`).first().click();
   const raw=()=>page.evaluate(key=>localStorage.getItem(key),key);
   const ids=()=>page.locator('.home-suggestions .bundle-tile').evaluateAll(nodes=>nodes.map(n=>n.dataset.bundle));
   const seed=async changes=>{await page.evaluate(({key,changes})=>{const s=SignKorean.getState();Object.assign(s,{onboardingDone:true,pass:false,learning:{},events:[],daily:{},session:null,turtle:{food:0,fed:0}},changes);localStorage.setItem(key,JSON.stringify(s));},{key,changes});await page.reload();};
   await seed({});const fresh=await raw();
   assert.deepEqual(await ids(),['airport','getting-around','first-meal']);
   assert.equal(await page.locator('.home-page .bundle-tile').count(),3);
   if(width<=360)assert.equal(await page.locator('.home-focus .feature-decoration').isVisible(),false,'Narrow Home decoration must not cover copy');
   const all=page.getByRole('button',{name:'View all 12 learning packs'});
   const box=await all.boundingBox();assert.ok(box.width>=48&&box.height>=48);
   const tile=page.locator('.home-suggestions [data-bundle="first-meal"]');
   await tile.scrollIntoViewIfNeeded();const top=await page.locator('.scroll').evaluate(n=>n.scrollTop);
   await tile.click();assert.equal(await page.evaluate(()=>SignKorean.getScreen()),'bundle');
   await click('home');
   assert.equal(await page.evaluate(()=>SignKorean.getScreen()),'home');
   assert.ok(Math.abs((await page.locator('.scroll').evaluate(n=>n.scrollTop))-top)<=1);
   assert.equal(await page.evaluate(()=>document.activeElement.dataset.bundle),'first-meal');
   await tile.click();await page.evaluate(()=>SignKorean.handleBack());
   assert.equal(await page.evaluate(()=>document.activeElement.dataset.bundle),'first-meal');
   assert.equal(await raw(),fresh);
   await all.click();assert.equal(await page.locator('.bundle-tile').count(),12);
   const search=page.getByRole('searchbox',{name:'Find a learning pack'});
   await search.fill('커피');await click('home');assert.equal(await page.locator('.bundle-tile').count(),3);
   await all.click();assert.equal(await search.inputValue(),'');assert.equal(await page.locator('.bundle-tile').count(),12);
   await page.locator('[data-bundle="day-out"]').scrollIntoViewIfNeeded();
   const listTop=await page.locator('.scroll').evaluate(n=>n.scrollTop);
   await page.locator('[data-bundle="day-out"]').click();await page.evaluate(()=>SignKorean.handleBack());
   assert.equal(await page.evaluate(()=>SignKorean.getScreen()),'packs');
   assert.ok(Math.abs((await page.locator('.scroll').evaluate(n=>n.scrollTop))-listTop)<=1);
   assert.equal(await page.evaluate(()=>document.activeElement.dataset.bundle),'day-out');
   assert.equal(await raw(),fresh);

   await seed({});await all.click();await page.locator('[data-bundle="first-meal"]').click();await click('start-bundle');
   await click('know');await page.waitForFunction(()=>SignKorean.getState().session.cursor===1);await click('close-session');
   const active=await page.evaluate(()=>SignKorean.getState());
   assert.equal(await page.locator('[data-home-focus]').getAttribute('data-home-focus'),'resume');
   assert.ok(!(await ids()).includes('first-meal'));
   const activeRaw=await raw();await page.locator('.home-suggestions .bundle-tile').first().click();await click('home');assert.equal(await raw(),activeRaw);
   await click('resume');await click('know');await page.waitForFunction(()=>SignKorean.getScreen()==='result');await click('result-home');
   assert.equal(await page.locator('[data-home-focus]').getAttribute('data-home-focus'),'free-done');
   const complete=await raw();await page.locator('.home-suggestions .bundle-tile').first().click();
   assert.equal(await page.locator('[data-action="start-bundle"]').count(),0);await click('home');assert.equal(await raw(),complete);

   await seed({pass:true,turtle:{food:2,fed:3}});
   assert.equal(await page.locator('[data-home-focus]').getAttribute('data-home-focus'),'feed');
   const paid=await raw();await page.locator('.home-suggestions .bundle-tile').first().click();await click('home');assert.equal(await raw(),paid);
   await seed({...active,pass:true,turtle:{food:2,fed:3}});
   assert.equal(await page.locator('[data-home-focus]').getAttribute('data-home-focus'),'resume');
   await seed({pass:true,turtle:{food:2,fed:3},session:{id:'failed-photos',access:'free',mode:'normal',origin:'home',referenceDate:'2026-10-22',bundleId:'first-meal',queue:[{id:'exp_009',status:'skipped',skipReason:'photo_error'}],cursor:1,status:'completed',undo:null}});
   assert.equal(await page.locator('[data-home-focus]').getAttribute('data-home-focus'),'retry-photos');

   const startersSeen=await page.evaluate(()=>{const pack=JSON.parse(document.getElementById('content-data').textContent);return Object.fromEntries([...new Set(pack.bundles.slice(0,3).flatMap(b=>b.expressions))].map(id=>[id,{lastRating:'know',knownStreak:1,dueDate:'2026-10-25',lastRatedAt:'2026-10-22T00:00:00Z'}]));});
   await seed({learning:startersSeen});
   assert.deepEqual(await ids(),['everyday-essentials','eating-out','cafe-break'],'Fully seen starter packs must give way to new situations');

   // When everything is familiar, browsing remains available without promising free review.
   const learning=await page.evaluate(()=>Object.fromEntries(JSON.parse(document.getElementById('content-data').textContent).cards.map(c=>[c.id,{lastRating:'know',knownStreak:1,dueDate:'2026-10-25',lastRatedAt:'2026-10-22T00:00:00Z'}])));
   await seed({learning});assert.equal((await ids()).length,3);
   assert.match(await page.locator('.home-suggestions .packs-intro').innerText(),/Turtle Pass/);
   const seen=await raw();await page.locator('.home-suggestions .bundle-tile').first().click();assert.equal(await page.locator('[data-action="start-bundle"]').count(),0);await click('home');assert.equal(await raw(),seen);
   await seed({learning,pass:true});assert.equal((await ids()).length,3);
   assert.match(await page.locator('.home-suggestions .packs-intro').innerText(),/Revisit/);
   await seed({});await page.locator('.scroll').evaluate(n=>n.scrollTop=0);
   await page.screenshot({path:`prototype/qa/home-suggestions-${width}.png`});
   await page.locator('.home-suggestions').scrollIntoViewIfNeeded();
   await page.screenshot({path:`prototype/qa/home-suggestions-list-${width}.png`});
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   assert.deepEqual(errors,[]);assert.deepEqual(requests,[]);await page.close();
  }
  console.log('PASS: three Home suggestions; new/active/completed/paid/all-seen states; resume/retry/feed priority; full unfiltered 12-pack list; Home and list Back scroll/focus; no browsing writes/quota changes; 320px/offline.');
 } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
