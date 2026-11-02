// Behavioral checks for conditional actions, progressive disclosure, focus and preserved records.
const {chromium}=require('playwright');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
(async()=>{
 const b=await chromium.launch({channel:'chrome',headless:true}),out=process.env.TS_QA_OUTPUT||'qa-reports/2026-10-31-ui-simplification',results=[];
 fs.mkdirSync(out+'/screenshots',{recursive:true});
 try{
  for(const [width,height] of [[320,568],[390,844]]){
   const p=await b.newPage({viewport:{width,height},reducedMotion:'reduce',timezoneId:'Asia/Seoul'});p.setDefaultTimeout(7000);
   await p.clock.install({time:new Date('2026-10-31T12:00:00+09:00')});await p.clock.pauseAt(new Date('2026-10-31T12:00:01+09:00'));
   const errors=[],requests=[];p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>{if(/^https?:/.test(r.url()))requests.push(r.url())});
   await p.goto('file://'+path.resolve('www/index.html'));
   const key='sign-korean-design-v02',raw=()=>p.evaluate(k=>localStorage.getItem(k),key),get=()=>p.evaluate(()=>SignKorean.getState());
   const click=a=>p.locator(`[data-action="${a}"]:visible:not(:disabled)`).first().click();
   const seed=async patch=>{await p.evaluate(({key,patch})=>{const s={schema:1,onboardingDone:true,autoAudio:false,learning:{},session:null,events:[],pass:true,daily:{},turtle:{food:0,fed:29}};Object.assign(s,patch);localStorage.setItem(key,JSON.stringify(s));},{key,patch});await p.reload()};
   const shot=name=>p.locator('.device').screenshot({path:`${out}/screenshots/${width}-${name}.png`});
   const fits=async locator=>{const a=await locator.boundingBox(),d=await p.locator('.device').boundingBox();assert.ok(a&&a.x>=d.x-1&&a.y>=d.y-1&&a.x+a.width<=d.x+d.width+1&&a.y+a.height<=d.y+d.height+1,'Control stays inside the screen')};
   const check=[];
   await seed({pass:false});const freeRaw=await raw();assert.equal(await p.locator('.due-card').count(),0);
   for(const tab of ['review','turtle']){await p.locator(`.tab[data-action="${tab}"]`).click();assert.equal(await p.locator('.pass-lock [data-action="pass"]').count(),1);await p.evaluate(()=>SignKorean.handleBack())}
   await click('settings');await p.evaluate(()=>SignKorean.handleBack());assert.equal(await raw(),freeRaw);check.push('Free locks, tabs, Settings and Back remain available without writes');
   await seed({});assert.equal(await p.locator('.due-card').count(),0);assert.equal(await p.locator('.tab[data-action="review"]').count(),1);
   await seed({learning:{exp_009:{lastRating:'learn',knownStreak:0,dueDate:'2026-10-30',lastRatedAt:'2026-10-29T12:00:00.000Z'}}});assert.equal(await p.locator('.due-card').count(),1);await p.locator('.due-card').click();assert.equal(await p.evaluate(()=>SignKorean.getScreen()),'review');check.push('Empty review shortcut removed; relevant review shortcut retained');
   for(const food of [0,1,2,3]){
    await seed({turtle:{food,fed:30},daily:{'2026-10-31':{activeMs:300001,foodGranted:true}}});const before=await raw();
    assert.equal(await p.locator('.home-focus [data-action="turtle"]').count(),food?1:0);assert.equal(await p.locator('.study-time [data-time-feed]').count(),0);
    await p.locator('.tab[data-action="turtle"]').click();assert.equal(await p.locator('[data-time-feed]').count(),0);assert.equal(await p.locator('[data-action="compare-growth"]').count(),0);
    assert.equal(await p.locator('.turtle-feeding button').count(),food?food===1?1:2:0);
    if(!food)assert.match(await p.locator('[data-feed-status]').innerText(),/next one is available tomorrow/);
    for(const node of await p.locator('.turtle-feeding button,[data-action="turtle-zoom"]').all()){const r=await node.boundingBox();assert.ok(r.width>=48&&r.height>=48)}
    await click('turtle-zoom');assert.equal(await p.locator('.growth-detail-dialog h2').evaluate(n=>document.activeElement===n),true);
    await fits(p.locator('.growth-detail-dialog [data-action="cancel"]'));await p.locator('.growth-history summary').focus();await p.keyboard.press('Enter');assert.equal(await p.locator('.growth-history').getAttribute('open'),'');
    await p.locator('.growth-detail-body').evaluate(n=>n.focus({preventScroll:true}));await p.keyboard.press('End');await p.clock.runFor(300);await p.waitForFunction(()=>{const n=document.querySelector('.growth-detail-body');return n.scrollTop+n.clientHeight>=n.scrollHeight-2},null,{polling:50,timeout:3000});await fits(p.locator('.growth-detail-dialog [data-action="cancel"]'));
    if(food===1)await shot('growth-comparison');
    await p.evaluate(()=>SignKorean.handleBack());assert.equal(await p.locator('#overlay-root .dialog').count(),0);assert.equal(await p.evaluate(()=>document.activeElement.dataset.action),'turtle-zoom');assert.equal(await raw(),before);
   }
   check.push('0/1/2/3 leaves show only meaningful feeding controls; unified growth details, keyboard disclosure, fixed close and Back preserve records');
   await seed({turtle:{food:0,fed:0}});await p.locator('.tab[data-action="turtle"]').click();assert.match(await p.locator('[data-feed-status]').innerText(),/5 minutes/);await click('turtle-zoom');assert.equal(await p.locator('.growth-history').count(),0);await click('cancel');
   for(const [food,all] of [[1,false],[2,false],[3,true]]){
    await seed({turtle:{food,fed:29}});await p.locator('.tab[data-action="turtle"]').click();const before=await get();await click(all?'feed-all':'feed');await p.clock.runFor(800);
    assert.equal(await p.locator('#overlay-root button').count(),1);assert.equal(await p.locator('#overlay-root [data-action="cancel"]').innerText(),'Done');await shot(`reward-${food}-${all}`);
    const saved=await raw();await click('cancel');const left=all?0:food-1;assert.equal(await p.evaluate(()=>document.activeElement.matches('[data-feed-status],[data-action="feed"]')),true);assert.deepEqual((await get()).turtle,{food:left,fed:29+(all?food:1)});assert.deepEqual((await get()).daily,before.daily);assert.deepEqual((await get()).learning,before.learning);assert.equal(await raw(),saved);
    assert.equal(await p.locator('.turtle-feeding button').count(),left?left===1?1:2:0);
   }
   check.push('Feeding 1→0, 2→1 and all→0 saves exactly once, shows Done, and restores focus to a real control/status');
   await seed({turtle:{food:1,fed:29}});await p.locator('.tab[data-action="turtle"]').click();const failed=await raw();await p.evaluate(()=>{window.restoreWrite=Storage.prototype.setItem;Storage.prototype.setItem=()=>{throw Error('full')}});await click('feed');assert.equal(await raw(),failed);assert.equal(await p.locator('[data-action="retry-write"]').count(),1);await p.evaluate(()=>Storage.prototype.setItem=window.restoreWrite);await click('retry-write');await p.clock.runFor(800);await click('cancel');assert.deepEqual((await get()).turtle,{food:0,fed:30});check.push('Save failure/retry keeps food atomic despite conditional controls');
   for(const pass of [false,true]){
    await seed({pass,turtle:{food:0,fed:0}});await click('packs');await p.locator('[data-bundle="first-meal"]').click();await click('start-bundle');
    for(let i=0;i<2;i++){await click('toggle-meaning');assert.equal(await p.locator('.meaning-sheet.open').count(),1);await click('know');await p.clock.runFor(300);await p.waitForFunction(i=>SignKorean.getState().session.cursor>i,i)}
    const result=await get();assert.equal(await p.locator('.bottom-cta button').count(),1);assert.equal(await p.locator('.topbar [aria-label="Back to home"]').count(),1);await fits(p.locator('.bottom-cta .btn'));
    assert.equal(await p.locator('[data-action="undo"]').count(),1);if(pass)assert.equal(await p.locator('[data-action="begin-recall"]').count(),1);
    await shot(pass?'result-pass':'result-free');await click('undo');assert.equal(await p.evaluate(()=>SignKorean.getScreen()),'study');await click('know');await p.clock.runFor(300);await p.waitForFunction(()=>SignKorean.getScreen()==='result');await p.locator('.topbar [data-action="result-home"]').click();assert.equal(await p.evaluate(()=>SignKorean.getScreen()),'home');assert.deepEqual((await get()).daily,result.daily);
   }
   check.push('Free/Pass results keep one footer action; meaning, rating, Undo, recall and explicit Home return stay available');
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));assert.deepEqual(errors,[]);assert.deepEqual(requests,[]);results.push({width,height,checks:check,passed:true});await p.close();
  }
  fs.writeFileSync(out+'/flow-results.json',JSON.stringify(results,null,2)+'\n');console.log('PASS: 320/390px conditional actions, free/pass navigation, growth disclosure and fixed close, focus after food depletion, atomic retry, meaning/Undo/recall, result exits and offline records.');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exit(1)});
