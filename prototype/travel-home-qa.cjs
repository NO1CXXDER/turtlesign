// Travel setup returns to a useful Home without starting or replacing learning.
const {chromium}=require('playwright');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),T=require('./travel.js');
const key='sign-korean-design-v02',out=path.join(__dirname,'qa/travel-home');fs.mkdirSync(out,{recursive:true});
const base=(pass=true)=>({schema:1,onboardingDone:true,autoAudio:false,learning:{},events:[],session:null,pass,daily:{},turtle:{food:2,fed:31},coachVersion:2,coachProgress:{home:3,learn:3,reward:2,review:1,dismissed:true}});
const click=(p,a)=>p.locator(`#app [data-action="${a}"]`).first().click();
const state=p=>p.evaluate(()=>SignKorean.getState());
const screen=p=>p.evaluate(()=>SignKorean.getScreen());
function unchangedLearning(before,after){for(const k of ['travel','onboardingDone']){delete before[k];delete after[k];}assert.deepEqual(after,before);}
(async()=>{const browser=await chromium.launch({channel:'chrome'});
async function open(locale='en',record=base()){
 const p=await browser.newPage({viewport:{width:320,height:740},reducedMotion:'reduce'});p.errors=[];p.on('pageerror',e=>p.errors.push(e.message));
 await p.addInitScript(({key,record,locale})=>{if(!localStorage.getItem(key)){if(record)localStorage.setItem(key,JSON.stringify(record));localStorage.setItem('nubigo-ui-language',locale)}},{key,record,locale});
 await p.goto('file://'+path.resolve('design.html')+'?travel-home-qa='+Date.now());await p.waitForFunction(()=>window.SignKorean&&!document.getElementById('launch-splash'));return p;
}
async function enter(p,origin){if(origin==='initial'){assert.equal(await screen(p),'travel');await click(p,'travel-next');return;}if(origin==='settings')await click(p,'settings');else if(origin==='travel-plan')await click(p,'travel-plan');await click(p,'travel-open');}
async function details(p,{status='planned',date='2099-01-02',interest='shopping'}={}){
 await p.locator(`[name=travel-status][value="${status}"]`).check();if(status==='planned')await p.locator('#arrival-date').fill(date);await click(p,'travel-next');
 for(const input of await p.locator('[name=travel-interest]:checked').all())await input.uncheck();if(interest)await p.locator(`[name=travel-interest][value="${interest}"]`).check();await click(p,'travel-next');
}
async function save(p){await click(p,'travel-save');assert.equal(await screen(p),'home');assert.equal(await p.locator('.home-page').count(),1);}
async function snap(p,name){assert(await p.evaluate(()=>document.querySelector('#app').scrollWidth<=document.querySelector('#app').clientWidth+1));await p.screenshot({path:path.join(out,name+'.png')});}
try{
 for(const locale of ['en','ja','zh-CN','zh-TW','zh-HK']){
  const fresh=await open(locale,null);const freshBefore=await state(fresh);await enter(fresh,'initial');await details(fresh,{interest:'food'});await save(fresh);
  for(const k of ['learning','events','session','daily','studyQuota','turtle'])assert.deepEqual((await state(fresh))[k],freshBefore[k]);
  if(await fresh.locator('[data-coach=skip]:visible').count())await fresh.locator('[data-coach=skip]').click();assert.equal(await fresh.locator('[data-action=start-suggested]').getAttribute('data-bundle'),'first-meal');await snap(fresh,locale+'-initial-home');await fresh.close();
  const p=await open(locale);let before=await state(p);await enter(p,'settings');await details(p);await save(p);unchangedLearning(before,await state(p));assert.equal(await p.locator('[data-home-focus=recommendation] [data-action=start-suggested]').getAttribute('data-bundle'),'beauty-shopping');await snap(p,locale+'-shopping-home');
  // Editing via Settings leads straight to refreshed Home; arrival urgency outranks shopping.
  before=await state(p);await enter(p,'settings');await details(p,{date:T.koreaDay()});await save(p);unchangedLearning(before,await state(p));assert.equal(await p.locator('[data-action=start-suggested]').getAttribute('data-bundle'),'airport');await snap(p,locale+'-arrival-home');
  before=await state(p);await enter(p,'travel-plan');await details(p,{interest:'food'});await save(p);unchangedLearning(before,await state(p));assert.equal(await p.locator('[data-action=start-suggested]').getAttribute('data-bundle'),'first-meal');await snap(p,locale+'-food-home');
  // A single recommendation button starts exactly that bundle; setup itself never starts it.
  assert.equal((await state(p)).session,null);await click(p,'start-suggested');assert.equal(await screen(p),'study');assert.equal((await state(p)).session.bundleId,'first-meal');assert.deepEqual(p.errors,[]);await p.close();console.log('PASS',locale,'initial/settings/plan saves, localized Home, urgency/interests, direct start');
 }
 // Preserve an active ordinary session, and later its unfinished quiz, through travel edits.
 const ordinary=await open();await enter(ordinary,'settings');await details(ordinary,{interest:'food'});await save(ordinary);await click(ordinary,'start-suggested');await click(ordinary,'close-session');let before=await state(ordinary);
 await enter(ordinary,'settings');await details(ordinary);await save(ordinary);unchangedLearning(before,await state(ordinary));assert.equal(await ordinary.locator('.home-focus [data-action=resume]').count(),1);assert.equal(await ordinary.locator('[data-action=start-suggested]').count(),0);await click(ordinary,'resume');
 const n=(await state(ordinary)).session.queue.length;for(let i=0;i<n;i++){await ordinary.waitForFunction(()=>document.querySelector('.image-frame img')?.naturalWidth>0);await click(ordinary,'know');}await ordinary.waitForFunction(()=>SignKorean.getScreen()==='quiz');await ordinary.evaluate(()=>SignKorean.handleBack());assert.equal(await screen(ordinary),'home');before=await state(ordinary);
 await enter(ordinary,'settings');await details(ordinary,{status:'undecided',interest:'food'});await save(ordinary);unchangedLearning(before,await state(ordinary));assert.equal(await ordinary.locator('.home-focus [data-action=quiz-resume]').count(),1);assert.equal(await ordinary.locator('[data-action=start-suggested]').count(),0);await click(ordinary,'quiz-resume');assert.equal(await screen(ordinary),'quiz');await ordinary.close();
 // An active scenario remains the main continuation even when travel interests change.
 const mission=await open();await click(mission,'travel-plan');await mission.locator('[data-action=mission-outline][data-mission=airport-rail-prep]').click();await click(mission,'mission-start');await click(mission,'mission-exit');before=await state(mission);await click(mission,'travel-open');await details(mission);await save(mission);unchangedLearning(before,await state(mission));assert.equal(await mission.locator('.home-focus [data-action=mission-resume]').count(),1);assert.equal(await mission.locator('[data-action=start-suggested]').count(),0);await click(mission,'mission-resume');assert.equal(await screen(mission),'mission');await mission.close();
 // Free travellers receive basic packs, and saving must never consume or reset quota.
 const free=await open('en',base(false));before=await state(free);await enter(free,'settings');await details(free);await save(free);unchangedLearning(before,await state(free));const suggested=await free.locator('[data-action=start-suggested]').getAttribute('data-bundle');assert(T.basicPack(suggested));await click(free,'start-suggested');assert.equal((await state(free)).studyQuota.used[T.koreaDay()],(await state(free)).session.id);await free.close();
 const used=base(false);used.studyQuota={version:1,timezone:'Asia/Seoul',used:{[T.koreaDay()]:'earlier'}};const u=await open('en',used);before=await state(u);await enter(u,'travel-plan');await details(u);await save(u);unchangedLearning(before,await state(u));assert.equal(await u.locator('[data-action=start-suggested]').count(),0);await snap(u,'free-limit-home');await u.close();
 // Cancelled drafts still return to their entry screen; a failed save does not navigate away.
 const f=await open();await enter(f,'settings');await f.locator('[name=travel-status][value=in-korea]').check();await f.evaluate(()=>SignKorean.handleBack());assert.equal(await screen(f),'settings');assert.equal((await state(f)).travel,undefined);await click(f,'travel-open');await details(f);before=await state(f);await f.evaluate(()=>{window.originalSet=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(k==='sign-korean-design-v02')throw Error('QA write failure');return originalSet.call(this,k,v)}});await click(f,'travel-save');assert.equal(await screen(f),'travel');assert.deepEqual(await state(f),before);await f.evaluate(()=>Storage.prototype.setItem=originalSet);await f.locator('[data-action=retry-write]').click();assert.equal(await screen(f),'home');assert.deepEqual(f.errors,[]);await f.close();
 console.log('PASS active session/quiz/mission preservation, free gating/quota, cancel and failed-save recovery');
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exit(1)});
