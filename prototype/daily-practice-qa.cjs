const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
(async()=>{
 fs.mkdirSync('prototype/qa',{recursive:true});const browser=await chromium.launch({headless:true,channel:'chrome'});
 try{
  const p=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce',timezoneId:'Asia/Seoul'});p.setDefaultTimeout(8000);
  await p.clock.install({time:new Date('2026-10-21T12:00:00+09:00')});
  const key='sign-korean-design-v02',errors=[],network=[];p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>{if(/^https?:/.test(r.url()))network.push(r.url());});
  const click=a=>p.locator(`[data-action="${a}"]:not(:disabled)`).first().click(),get=()=>p.evaluate(()=>SignKorean.getState()),screen=()=>p.evaluate(()=>SignKorean.getScreen());
  const seed=async changes=>{await p.evaluate(({key,changes})=>localStorage.setItem(key,JSON.stringify({schema:1,onboardingDone:true,autoAudio:false,pass:true,learning:{},session:null,events:[],daily:{},turtle:{food:0,fed:0},...changes})),{key,changes});await p.reload();};
  await p.goto(pathToFileURL(path.resolve('www/index.html')).href);
  const today=await p.evaluate(()=>SignKorean.dateKey());
  await seed({pass:false});assert.equal(await p.locator('[data-action="daily-practice"]').count(),0);const free=await get();
  await p.evaluate(()=>{const b=document.createElement('button');b.dataset.action='daily-practice';document.querySelector('#app').append(b);b.click();});
  assert.equal(await screen(),'pass');assert.deepEqual(await get(),free);

  await seed({daily:{[today]:{activeMs:120000}}});const before=await get();await click('daily-practice');
  assert.equal(await screen(),'daily-practice');assert.match(await p.locator('[data-time-elapsed]').innerText(),/2:00/);assert.match(await p.locator('[data-time-detail]').innerText(),/3 min 1 sec more/);
  await p.clock.runFor(10000);assert.deepEqual(await get(),before,'Reading the plan does not count study time or start a session');
  assert.equal(await p.locator('.practice-recommendation [data-action="practice-bundle"]').getAttribute('data-bundle'),'everyday-essentials');
  await p.locator('.device').screenshot({path:'prototype/qa/daily-practice-start.png'});
  await click('practice-bundle');assert.equal(await screen(),'bundle');assert.deepEqual(await get(),before);
  await p.evaluate(()=>SignKorean.handleBack());assert.equal(await screen(),'daily-practice');
  await click('practice-bundle');await click('practice-return');assert.equal(await screen(),'daily-practice');
  await p.evaluate(()=>SignKorean.handleBack());assert.equal(await screen(),'home');assert.equal(await p.evaluate(()=>SignKorean.handleBack()),false);

  const active={id:'saved-plan-session',mode:'normal',origin:'home',bundleId:'first-meal',referenceDate:today,access:'pass',queue:[{id:'exp_009',status:'pending'},{id:'exp_003',status:'pending'}],cursor:0,status:'active',undo:null};
  const oldLearn={lastRating:'know',knownStreak:1,dueDate:'2026-10-20',lastRatedAt:'2026-10-19T00:00:00Z'};
  await seed({session:active,learning:{exp_001:oldLearn}});await click('daily-practice');assert.equal(await p.locator('.practice-recommendation .btn').getAttribute('data-action'),'resume');await click('resume');assert.deepEqual((await get()).session,active);
  await click('close-session');await seed({learning:{exp_001:oldLearn},daily:{[today]:{activeMs:120000}}});await click('daily-practice');
  assert.equal(await p.locator('.practice-recommendation .btn').getAttribute('data-action'),'due');await click('due');assert.equal((await get()).session.mode,'review_due');assert.equal((await get()).daily[today].activeMs,120000);

  const completed={...active,status:'completed',cursor:2,queue:[{id:'exp_009',status:'rated',rating:'learn'},{id:'exp_003',status:'skipped',skipReason:'photo_error'}]};
  await seed({session:completed,learning:{exp_009:{...oldLearn,lastRating:'learn',knownStreak:0}}});await p.selectOption('#screen-picker','result',{force:true});const result=await get();
  await click('daily-practice');assert.equal(await p.locator('.practice-recommendation .btn').getAttribute('data-action'),'retry-unavailable');
  await click('practice-origin');assert.equal(await screen(),'result');await click('daily-practice');await click('begin-recall');assert.equal(await screen(),'recall');assert.deepEqual((await get()).session,result.session);
  await click('exit-recall');await click('daily-practice');await click('retry-unavailable');assert.equal((await get()).session.id,result.session.id);assert.deepEqual((await get()).learning,result.learning);

  await seed({daily:{[today]:{activeMs:300001,foodGranted:true}},turtle:{food:1,fed:0}});await click('daily-practice');
  assert.match(await p.locator('.practice-goal').innerText(),/Extra practice is optional/);assert.equal(await p.locator('.practice-recommendation .btn').getAttribute('data-action'),'turtle');
  const earned=await get();await p.clock.runFor(15000);assert.deepEqual(await get(),earned);await click('turtle');assert.equal(await screen(),'turtle');assert.deepEqual((await get()).turtle,{food:1,fed:0});
  await seed({daily:{[today]:{activeMs:300001,foodGranted:true}},turtle:{food:0,fed:1}});await click('daily-practice');
  assert.notEqual(await p.locator('.practice-recommendation .btn').getAttribute('data-action'),'turtle');
  assert.match(await p.locator('[data-time-detail]').innerText(),/No leaves are waiting/);
  await p.setViewportSize({width:320,height:700});await p.locator('.device').screenshot({path:'prototype/qa/daily-practice-earned-small.png'});assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  const yesterday=await get();await p.clock.setSystemTime(new Date('2026-10-22T12:00:00+09:00'));await p.clock.runFor(1100);
  assert.match(await p.locator('.practice-goal').innerText(),/More than 5 minutes/);assert.equal(await p.locator('[data-time-elapsed]').innerText(),'0:00');assert.deepEqual(await get(),yesterday);
  assert.deepEqual(errors,[]);assert.deepEqual(network,[]);
  console.log('PASS: paid-only daily practice, actual cumulative/remaining time, no browsing time/quota/session writes, suggested unseen pack, preview Back, resume/retry/due priorities, optional recall and Result return, earned/spent leaf states, next-day refresh, 320px/offline. No duration or learning-effect estimate is claimed.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
