// Monthly calendar and travel countdown checks against the built, unchanged app.
const {chromium}=require('playwright');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const key='sign-korean-design-v02',out=path.join(__dirname,'qa/expanded-calendar');
const now='2026-11-04T03:00:00Z',today='2026-11-04',arrival='2026-11-18';
const locales=['en','ja','zh-CN','zh-TW','zh-HK'];
fs.mkdirSync(out,{recursive:true});
const base=(date=arrival)=>({schema:1,onboardingDone:true,autoAudio:false,learning:{},events:[],session:null,pass:true,daily:{[today]:{studyCompleted:true}},turtle:{food:2,fed:31},travel:date?{version:1,status:'planned',arrivalDate:date,interests:['shopping'],updatedAt:now}:undefined,coachVersion:2,coachProgress:{home:3,learn:3,reward:2,review:1,dismissed:true}});
const click=(p,action)=>p.locator(`#app [data-action="${action}"]`).first().click();
const state=p=>p.evaluate(()=>SignKorean.getState());
const cell=(p,date)=>p.locator(`.calendar-day[data-date="${date}"]`);
const countdown=p=>p.locator('.trip-countdown-value').innerText();
async function ready(p){await p.waitForFunction(()=>window.SignKorean&&!document.getElementById('launch-splash'));}
async function assertMonth(p,month){
 const [y,m]=month.split('-').map(Number),days=new Date(Date.UTC(y,m,0)).getUTCDate();
 assert.equal(await p.locator('.calendar-day').count(),days,'all month dates must be visible without expanding');
 assert.equal(await p.locator('.calendar-day').first().getAttribute('data-date'),month+'-01');
 assert.equal(await p.locator('.calendar-day').last().getAttribute('data-date'),month+'-'+days);
 assert.equal(await p.locator('[data-action="calendar-toggle"]').count(),0,'the obsolete collapse control must be removed');
 assert.equal(await p.locator('.calendar-toggle').count(),0,'month heading must not present a collapse affordance');
}
async function assertFit(p){
 const metrics=await p.evaluate(()=>{
  const rect=e=>{const r=e.getBoundingClientRect();return {top:r.top,bottom:r.bottom,left:r.left,right:r.right,width:r.width,height:r.height}};
  const calendar=document.querySelector('.study-calendar'),overview=document.querySelector('.home-overview'),app=document.querySelector('#app');
  return {calendar:rect(calendar),overview:rect(overview),card:rect(document.querySelector('.turtle-home-card')),footer:[...document.querySelectorAll('.calendar-turtle-row,.calendar-turtle,.calendar-turtle>span,.calendar-feed,.calendar-feed>.btn')].map(e=>({class:e.className,...rect(e)})),hasPlannedDate:!!document.querySelector('.calendar-arrival-summary'),appWidth:app.clientWidth,appScrollWidth:app.scrollWidth,overviewScroll:overview.scrollTop,gridWidth:document.querySelector('.calendar-grid').scrollWidth,gridClient:document.querySelector('.calendar-grid').clientWidth};
 });
 assert(metrics.appScrollWidth<=metrics.appWidth+1,'app has horizontal overflow: '+JSON.stringify(metrics));
 assert(metrics.gridWidth<=metrics.gridClient+1,'calendar grid has horizontal overflow: '+JSON.stringify(metrics));
 assert(metrics.calendar.top>=metrics.overview.top-1&&metrics.calendar.bottom<=metrics.overview.bottom+1,'entire month must fit inside the home overview: '+JSON.stringify(metrics));
 assert(metrics.calendar.left>=metrics.overview.left-1&&metrics.calendar.right<=metrics.overview.right+1,'calendar extends past the home width: '+JSON.stringify(metrics));
 if(metrics.hasPlannedDate)assert(metrics.card.top>=metrics.overview.top-1&&metrics.card.bottom<=metrics.overview.bottom+1,'planned-trip calendar and turtle footer must both fit inside the home overview: '+JSON.stringify(metrics));
}
async function jump(p){
 await click(p,'calendar-arrival');
 assert.equal(await p.locator('.calendar-day.is-arrival').count(),1);
 assert(await p.locator('.calendar-day.is-arrival').evaluate(e=>{const r=e.getBoundingClientRect(),v=e.closest('.home-overview').getBoundingClientRect();return r.top>=v.top-1&&r.bottom<=v.bottom+1}),'arrival shortcut must reveal the actual date');
}
async function edit(p,status,date){
 await click(p,'settings');await click(p,'travel-open');
 await p.locator(`[name="travel-status"][value="${status}"]`).check();
 if(status==='planned')await p.locator('#arrival-date').fill(date);
 await click(p,'travel-next');await click(p,'travel-next');await click(p,'travel-save');
 assert.equal(await p.evaluate(()=>SignKorean.getScreen()),'home');
}
(async()=>{
 const browser=await chromium.launch({channel:'chrome'}),failures=[],passed=[];
 async function open({locale='en',record=base(),time=now,timezone='Asia/Seoul',width=320,height=740}={}){
  const p=await browser.newPage({viewport:{width,height},reducedMotion:'reduce',timezoneId:timezone});p.errors=[];
  p.on('pageerror',e=>p.errors.push(e.message));await p.clock.setFixedTime(new Date(time));
  await p.addInitScript(({key,record,locale})=>{if(!localStorage.getItem(key)){localStorage.setItem(key,JSON.stringify(record));localStorage.setItem('nubigo-ui-language',locale)}},{key,record,locale});
  await p.goto('file://'+path.resolve('design.html')+'?expanded-calendar-qa='+Date.now());await ready(p);return p;
 }
 async function test(name,options,run){
  if(process.env.CALENDAR_QA_CASE&&!name.includes(process.env.CALENDAR_QA_CASE))return;
  const p=await open(options);
  try{await run(p);assert.deepEqual(p.errors,[],'browser errors');await p.screenshot({path:path.join(out,name+'.png')});passed.push(name);console.log('PASS',name);}
  catch(e){failures.push({name,error:e.message});await p.screenshot({path:path.join(out,name+'-FAIL.png')}).catch(()=>{});console.error('FAIL',name,e.message);}
  finally{await p.close();}
 }
 try{
  for(const locale of locales)for(const [width,height] of [[320,740],[360,780]]){
   await test(`${locale}-${width}x${height}`,{locale,width,height},async p=>{
    const before=await state(p);await assertMonth(p,'2026-11');await assertFit(p);
    assert.equal((await countdown(p)).trim(),'D-14');
    assert.equal(await p.locator('svg.trip-countdown-shell, .trip-countdown-shell svg').count(),1,'countdown should use a turtle-shell SVG');
    assert(await p.locator('.trip-countdown').evaluate(e=>{const s=e.querySelector('.trip-countdown-shell').getBoundingClientRect(),v=e.querySelector('.trip-countdown-value').getBoundingClientRect();return Math.abs((s.left+s.right)/2-(v.left+v.right)/2)<=1&&v.left>=s.left&&v.right<=s.right}),'D-day value must be centered inside its shell');
    const label=await p.locator('.calendar-arrival-summary').innerText();assert(label.trim());if(locale!=='en')assert(!label.includes('Arrival in Korea'),'arrival summary must be localized');
    assert.equal(await cell(p,arrival).locator('.arrival-marker').count(),1);await jump(p);await assertFit(p);
    await click(p,'calendar-prev');await assertMonth(p,'2026-10');await click(p,'calendar-today');await assertMonth(p,'2026-11');
    await p.reload();await ready(p);await assertMonth(p,'2026-11');await assertFit(p);assert.deepEqual(await state(p),before,'calendar navigation must preserve learning and travel data');
   });
  }
  for(const locale of locales)await test(`${locale}-six-row-month`,{locale,record:base('2027-01-31')},async p=>{
   await jump(p);await assertMonth(p,'2027-01');await assertFit(p);
   const rowCount=await p.locator('.calendar-day').evaluateAll(es=>new Set(es.map(e=>Math.round(e.getBoundingClientRect().top))).size);
   assert.equal(rowCount,6,'January 2027 exercises a six-row month');
   assert.equal(await cell(p,'2027-01-31').locator('.arrival-marker').count(),1);
  });
  for(const pass of [false,true])for(const [width,height] of [[320,740],[360,780]])await test(`${pass?'pass':'free'}-no-food-${width}x${height}`,{width,height,record:{...base('2027-01-31'),pass,daily:{},turtle:{food:0,fed:0}}},async p=>{
   await assertMonth(p,'2026-11');await assertFit(p);await jump(p);await assertMonth(p,'2027-01');await assertFit(p);
   assert(await p.locator('.home-action-dock').isVisible(),'recommended learning action stays available');
  });
  await test('ja-egg-first-leaf-six-row',{locale:'ja',record:{...base('2027-01-31'),turtle:{food:1,fed:0}}},async p=>{
   const before=await state(p);await assertMonth(p,'2026-11');await assertFit(p);await jump(p);await assertMonth(p,'2027-01');await assertFit(p);
   await p.reload();await ready(p);await assertMonth(p,'2026-11');await assertFit(p);await jump(p);await assertFit(p);assert.deepEqual(await state(p),before);
   assert.equal(await p.locator('.calendar-turtle .turtle-egg').count(),1);
   assert.equal(await p.locator('.calendar-feed [data-action="feed"]').count(),1);
  });
  const legacyRecord={...base(),daily:{},session:{id:'legacy-calendar-completion',mode:'normal',origin:'home',referenceDate:'2026-11-02',access:'pass',status:'completed',queue:[{id:'exp_009',status:'rated',rating:'know'}],cursor:1,undo:null,studyCompletedDate:'2026-11-02'}};
  await test('legacy-session-completion-stamp',{record:legacyRecord},async p=>{
   const before=await state(p),raw=await p.evaluate(key=>localStorage.getItem(key),key);assert.deepEqual(before.daily,{});
   assert.equal(await cell(p,'2026-11-02').locator('.shell-stamp').count(),1,'legacy session completion still creates its visual stamp without daily records');
   await click(p,'calendar-prev');await click(p,'calendar-today');assert.equal(await cell(p,'2026-11-02').locator('.shell-stamp').count(),1);
   await p.reload();await ready(p);assert.equal(await cell(p,'2026-11-02').locator('.shell-stamp').count(),1);assert.deepEqual(await state(p),before);assert.equal(await p.evaluate(key=>localStorage.getItem(key),key),raw,'calendar rendering must not rewrite legacy saved records');
  });
  await test('arrival-today-and-completed-study',{record:base(today)},async p=>{
   const before=await state(p);assert.equal((await countdown(p)).trim(),'D-Day');await assertMonth(p,'2026-11');await assertFit(p);
   const c=cell(p,today);assert.equal(await c.locator('.arrival-marker').count(),1);assert.equal(await c.locator('.shell-stamp').count(),1);assert.equal(await c.getAttribute('aria-current'),'date');
   assert(await c.evaluate(e=>e.classList.contains('is-arrival')&&e.classList.contains('is-complete')));
   const marksFit=await c.evaluate(e=>{const r=e.getBoundingClientRect(),marks=[...e.querySelectorAll('.shell-stamp,.arrival-marker')].map(el=>el.getBoundingClientRect());return marks.every(m=>m.left>=r.left-1&&m.right<=r.right+1&&m.bottom<=r.bottom+1)&&!(Math.min(marks[0].right,marks[1].right)-Math.max(marks[0].left,marks[1].left)>1&&Math.min(marks[0].bottom,marks[1].bottom)-Math.max(marks[0].top,marks[1].top)>1)});
   assert(marksFit,'arrival and learning stamps must both fit without overlapping');await jump(p);assert.deepEqual(await state(p),before);
  });
  await test('past-arrival',{record:base('2026-11-03')},async p=>{assert.equal((await countdown(p)).trim(),'D+1');await jump(p);await assertMonth(p,'2026-11');await assertFit(p);});
  await test('travel-date-edits-and-reload',{},async p=>{
   const before=await state(p);await edit(p,'planned','2026-11-20');assert.equal((await countdown(p)).trim(),'D-16');assert.equal(await cell(p,arrival).locator('.arrival-marker').count(),0);assert.equal(await cell(p,'2026-11-20').locator('.arrival-marker').count(),1);
   await p.reload();await ready(p);assert.equal((await countdown(p)).trim(),'D-16');await assertMonth(p,'2026-11');
   await edit(p,'undecided');assert.equal(await p.locator('.calendar-arrival-summary').count(),0);assert.equal(await p.locator('.trip-countdown-value').count(),0);await assertMonth(p,'2026-11');await assertFit(p);
   await edit(p,'planned','2026-11-18');await edit(p,'in-korea');assert.equal(await p.locator('.trip-countdown-value').count(),0);assert.equal(await p.locator('.calendar-day.is-arrival').count(),0);
   const after=await state(p);delete before.travel;delete after.travel;assert.deepEqual(after,before,'editing travel must not change study or rewards');
  });
  await test('no-trip',{record:base(null)},async p=>{assert.equal(await p.locator('.trip-countdown-value').count(),0);assert.equal(await p.locator('.calendar-arrival-summary').count(),0);await assertMonth(p,'2026-11');await assertFit(p);});
  await test('korea-midnight-on-overseas-device',{record:base('2026-11-05'),time:'2026-11-03T14:59:59Z',timezone:'America/Los_Angeles'},async p=>{
   assert.equal((await countdown(p)).trim(),'D-2');assert.equal(await cell(p,'2026-11-03').getAttribute('aria-current'),'date');
   await p.clock.setFixedTime(new Date('2026-11-03T15:00:00Z'));await p.reload();await ready(p);
   assert.equal((await countdown(p)).trim(),'D-1','Korea midnight must reduce countdown independently of device date');assert.equal(await cell(p,today).getAttribute('aria-current'),'date');await assertMonth(p,'2026-11');
  });
  await test('small-height-scroll-access',{height:480,record:base('2027-01-31')},async p=>{
   await assertMonth(p,'2026-11');await jump(p);await assertMonth(p,'2027-01');await cell(p,'2027-01-31').scrollIntoViewIfNeeded();
   assert(await cell(p,'2027-01-31').evaluate(e=>{const r=e.getBoundingClientRect(),v=e.closest('.home-overview').getBoundingClientRect();return r.top>=v.top-1&&r.bottom<=v.bottom+1}),'short screens must retain scroll access to last date');
   assert(await p.evaluate(()=>document.querySelector('#app').scrollWidth<=document.querySelector('#app').clientWidth+1));
  });
  fs.writeFileSync(path.join(out,'results.json'),JSON.stringify({filter:process.env.CALENDAR_QA_CASE||null,passed,failures},null,2));assert.equal(failures.length,0,`${failures.length} expanded-calendar checks failed; see ${out}/results.json`);
  console.log('All expanded-calendar checks passed. Evidence:',out);
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1)});
