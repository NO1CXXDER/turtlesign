// Category coverage, scenario discoverability and real interaction contracts.
const {chromium}=require('playwright');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const catalog=JSON.parse(fs.readFileSync(path.join(__dirname,'content/catalog.json')));
const missions=JSON.parse(fs.readFileSync(path.join(__dirname,'content/missions.json'))).missions;
const locales=['en','ja','zh-CN','zh-TW','zh-HK'];
const added=['train-ticket-trip','cafe-ordering','everyday-stops','restaurant-ordering'];
const packCounts={travel:5,food:5,daily:2,shopping:1,sightseeing:2};
const scenarioCounts={travel:2,food:2,daily:1,shopping:1};
const key='sign-korean-design-v02',out=path.join(__dirname,'qa/session-expansion');fs.mkdirSync(out,{recursive:true});
assert.equal(missions.length,6);assert.equal(missions.reduce((n,m)=>n+m.steps.length,0),32);
assert.equal(catalog.bundles.length,15);
for(const [category,count] of Object.entries(packCounts))assert.equal(catalog.bundles.filter(b=>b.category===category).length,count,category);
for(const m of missions){assert(Object.hasOwn(scenarioCounts,m.category));assert(m.sourceBundleIds.length>0);for(const id of m.sourceBundleIds)assert(catalog.bundles.some(b=>b.id===id));for(const step of m.steps)for(const field of ['photoContext','situation','question','hint','explanation'])assert.deepEqual(Object.keys(step[field]).sort(),locales.slice().sort());}
const base=pass=>({schema:1,onboardingDone:true,autoAudio:false,learning:{},events:[],session:null,pass,daily:{},turtle:{food:0,fed:0},coachVersion:2,coachProgress:{home:3,learn:3,reward:2,review:1,dismissed:true}});
const click=(p,a)=>p.locator(`#app [data-action="${a}"]`).first().click();
const state=p=>p.evaluate(()=>SignKorean.getState());
const currentStep=p=>p.evaluate(()=>{const s=SignKorean.getState().missionSession;return s.snapshot.steps[s.cursor]});
(async()=>{const browser=await chromium.launch({channel:'chrome'});
async function open(locale='en',pass=true){const p=await browser.newPage({viewport:{width:320,height:740},reducedMotion:'reduce'});p.errors=[];p.on('pageerror',e=>p.errors.push(e.message));await p.addInitScript(({key,locale,record})=>{if(!localStorage.getItem(key)){localStorage.setItem(key,JSON.stringify(record));localStorage.setItem('nubigo-ui-language',locale)}},{key,locale,record:base(pass)});await p.goto('file://'+path.resolve('design.html')+'?session-categories-qa='+Date.now());await p.waitForFunction(()=>window.SignKorean&&!document.getElementById('launch-splash'));return p;}
async function snap(p,name){assert(await p.evaluate(()=>document.querySelector('#app').scrollWidth<=document.querySelector('#app').clientWidth+1),'horizontal overflow: '+name);await p.screenshot({path:path.join(out,name+'.png')});}
async function plan(p){if(await p.evaluate(()=>SignKorean.getScreen())!=='travel-plan')await click(p,'travel-plan');await p.locator('[data-action=mission-category][data-category=all]').click();}
async function choose(p,id){await plan(p);await p.locator(`[data-action=mission-outline][data-mission="${id}"]`).click();assert.equal(await p.locator('.mission-outline-step').count(),missions.find(m=>m.id===id).steps.length);await click(p,'mission-start');}
async function answer(p,wrong=false){const q=await currentStep(p),id=wrong?q.options.find(o=>o.id!==q.correctOptionId).id:q.correctOptionId;await p.locator(`[data-action=mission-answer][data-choice="${id}"]`).click();}
async function finish(p){const count=(await state(p)).missionSession.answers.length;for(let i=0;i<count;i++){await answer(p);await click(p,i===count-1?'mission-finish':'mission-next');}}
try{
for(const locale of locales){
 const p=await open(locale);await click(p,'travel-plan');await click(p,'packs');
 for(const [category,count] of Object.entries(packCounts)){await p.locator(`[data-action=pack-category][data-category="${category}"]`).click();assert.equal(await p.locator('[data-action=open-bundle]').count(),count);await snap(p,`${locale}-packs-${category}`);}
 await p.locator('[data-action=pack-category][data-category=all]').click();
 if(locale==='ja'){await p.locator('#pack-search').fill('観光施設');const ids=await p.locator('[data-action=open-bundle]').evaluateAll(nodes=>nodes.map(n=>n.dataset.bundle).sort());assert.deepEqual(ids,['day-out','park-visit']);await snap(p,'ja-localized-description-search');await click(p,'clear-pack-search');await click(p,'finish-pack-search');}
 // Related scenario links return to the same pack through both on-screen and native Back.
 const train=missions.find(m=>m.id==='train-ticket-trip'),bundleId=train.sourceBundleIds[0];await p.locator(`[data-action=open-bundle][data-bundle="${bundleId}"]`).click();
 for(const native of [false,true]){await p.locator('[data-action=mission-outline][data-mission=train-ticket-trip]').click();assert.equal(await p.evaluate(()=>SignKorean.getScreen()),'mission-outline');if(native)await p.evaluate(()=>SignKorean.handleBack());else await p.locator('.topbar [data-action=bundle]').click();assert.equal(await p.evaluate(()=>SignKorean.getScreen()),'bundle');}
 await p.evaluate(()=>SignKorean.handleBack());await p.evaluate(()=>SignKorean.handleBack());await plan(p);
 for(const [category,count] of Object.entries(scenarioCounts)){await p.locator(`[data-action=mission-category][data-category="${category}"]`).click();assert.equal(await p.locator('[data-mission-card]').count(),count);await snap(p,`${locale}-missions-${category}`);}
 for(const id of added){
  await choose(p,id);assert.equal((await state(p)).missionSession.snapshot.id,id);const count=(await state(p)).missionSession.answers.length;
  for(let i=0;i<count;i++){
   await p.waitForFunction(()=>document.querySelector('.mission-option:not(:disabled)'));const q=await currentStep(p);assert.equal(await p.locator('.mission-page h2').innerText(),q.question[locale]);const crop=await p.locator('.mission-photo').getAttribute('viewBox');
   if(i===0){await click(p,'mission-photo');const full=await p.locator('.mission-photo').evaluate(e=>({box:e.getAttribute('viewBox').split(' ').map(Number),w:Number(e.querySelector('image').getAttribute('width')),h:Number(e.querySelector('image').getAttribute('height'))}));assert.deepEqual(full.box,[0,0,full.w,full.h]);await click(p,'mission-photo');assert.equal(await p.locator('.mission-photo').getAttribute('viewBox'),crop);}
   await snap(p,`${locale}-${id}-q${i+1}`);
   if(i===0){await answer(p,true);assert.equal(await p.locator('.mission-mover').evaluate(e=>e.style.left),'0%');await click(p,'mission-hint');assert((await p.locator('.mission-page .info-box').innerText()).includes(q.hint[locale]));}
   await answer(p);assert.equal(await p.locator('.mission-feedback p').innerText(),q.explanation[locale]);assert(Math.abs(parseFloat(await p.locator('.mission-mover').evaluate(e=>e.style.left))-(i+1)/count*100)<.001);await snap(p,`${locale}-${id}-a${i+1}`);
   if(i===1){const saved=(await state(p)).missionSession;await p.reload();await p.waitForFunction(()=>window.SignKorean&&!document.getElementById('launch-splash'));await click(p,'mission-resume');assert.deepEqual((await state(p)).missionSession,saved);}
   await click(p,i===count-1?'mission-finish':'mission-next');
  }
  const done=await state(p);assert.equal(done.missionSession.status,'completed');assert.equal(done.turtle.food,1);assert.deepEqual(done.learning,{});assert.equal(done.events.length,0);await snap(p,`${locale}-${id}-result`);
 }
 assert.equal(Object.keys((await state(p)).missionResults).length,4);assert.deepEqual(p.errors,[]);await p.close();console.log('PASS',locale,'categories, source-pack roundtrip, four missions, localized text, photos, wrong/hint, reload, daily reward cap');
}
// Basic daily mission is free once per Korea day; premium starts preserve the record.
for(const id of added.filter(id=>id!=='everyday-stops')){const p=await open('en',false),before=await state(p);await choose(p,id);assert.equal(await p.evaluate(()=>SignKorean.getScreen()),'pass');assert.deepEqual(await state(p),before);await p.close();}
const free=await open('en',false);await choose(free,'everyday-stops');assert.equal((await state(free)).missionSession.access,'free');await finish(free);const done=await state(free);assert.equal(done.turtle.food,0);await choose(free,'airport-rail-prep');assert.equal(await free.evaluate(()=>SignKorean.getScreen()),'pass');assert.deepEqual(await state(free),done);await free.close();
const old=await open();await choose(old,'airport-rail-prep');await answer(old,true);const saved=(await state(old)).missionSession;await click(old,'mission-exit');await choose(old,'cafe-ordering');assert.deepEqual((await state(old)).missionSession,saved);assert.equal(await old.evaluate(()=>SignKorean.getScreen()),'mission');await old.close();
console.log('PASS free daily mission, premium gate, shared daily quota and active airport session preservation');
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exit(1)});
