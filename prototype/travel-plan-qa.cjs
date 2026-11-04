const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),T=require('./travel.js');
const catalog=JSON.parse(fs.readFileSync(path.join(__dirname,'content/catalog.json'))),now=new Date('2026-11-03T10:00:00Z');
const trip=(date,interests=[])=>({version:1,status:'planned',arrivalDate:date,interests,updatedAt:now.toISOString()});
const recommend=(date,interests,pass=true,learning={})=>T.recommendations({trip:trip(date,interests),bundles:catalog.bundles,learning,pass,now});
assert.equal(recommend('2026-11-05',['food'])[0].id,'airport');assert.equal(recommend('2026-12-10',['food'])[0].id,'first-meal');
assert(recommend('2026-12-10',['food'],false).every(b=>b.basic));assert.equal(Object.values(T.packPolicy).filter(b=>b.basic).length,4);
assert(catalog.bundles.every(b=>T.packPolicy[b.id]));assert.equal(T.preparation(trip('2026-11-02'),now).mode,'confirm-arrival');
assert.equal(T.preparation(trip('2026-11-03'),now).days,0);assert.equal(T.preparation(null,now).mode,'not-set');assert.equal(T.preparation({status:'undecided'},now).mode,'undecided');assert.equal(T.recommendations({trip:{status:'in-korea',interests:[]},bundles:catalog.bundles,now})[0].id,'everyday-essentials');
const allLearned=Object.fromEntries(catalog.cards.map(c=>[c.id,{}]));assert.equal(recommend('2026-11-05',[],false,allLearned).length,0);
const q=T.quota({daily:{'2026-11-03':{freeSessionId:'legacy'}}},now);assert.equal(q.used['2026-11-03'],'legacy');
assert.equal(T.koreaDay(new Date('2026-11-03T14:59:59Z')),'2026-11-03');assert.equal(T.koreaDay(new Date('2026-11-03T15:00:00Z')),'2026-11-04');
assert(!T.access({operation:'start',basic:false}));assert(!T.access({operation:'review'}));assert(T.access({operation:'reference',freeUsed:true}));assert(T.access({operation:'resume',startedAccess:'pass'}));
assert(!T.hasPass({status:'active',expiresAt:now.toISOString()},now));
const base=()=>({schema:1,onboardingDone:true,autoAudio:false,learning:{exp_013:{lastRating:'learn',knownStreak:0,dueDate:'2026-11-03',lastRatedAt:now.toISOString()}},events:[],session:null,pass:false,daily:{},turtle:{food:2,fed:31},travel:trip('2099-01-02',['food']),coachVersion:2,coachProgress:{home:3,learn:3,reward:2,review:1,dismissed:true}});
const key='sign-korean-design-v02';
(async()=>{const browser=await chromium.launch({channel:'chrome'}),out=path.join(__dirname,'qa/travel-stage-three');fs.mkdirSync(out,{recursive:true});
async function pageFor(locale='en',width=390,record=base()){
 const p=await browser.newPage({viewport:{width,height:844},reducedMotion:'reduce'});p.errors=[];p.on('pageerror',e=>p.errors.push(e.message));
 await p.addInitScript(({locale,record,key})=>{if(!localStorage.getItem(key)){localStorage.setItem(key,JSON.stringify(record));localStorage.setItem('nubigo-ui-language',locale)}},{locale,record,key});
 await p.goto('file://'+path.resolve('design.html'));await p.waitForFunction(()=>window.SignKorean&& !document.getElementById('launch-splash'));return p;
}
const click=(p,a)=>p.locator(`#app [data-action="${a}"]`).first().click();
async function snap(p,name){await p.waitForTimeout(60);assert(await p.evaluate(()=>document.querySelector('#app').scrollWidth<=document.querySelector('#app').clientWidth+1));await p.screenshot({path:path.join(out,name+'.png')});}
try{
 for(const locale of process.env.QA_STATE_ONLY?[]:['en','ja','zh-CN','zh-TW','zh-HK'])for(const width of [320,390]){
  const p=await pageFor(locale,width);const before=await p.evaluate(()=>SignKorean.getState());
  await snap(p,`${locale}-${width}-home`);await click(p,'travel-plan');await snap(p,`${locale}-${width}-plan`);
  assert.equal(await p.locator('.travel-plan-page [data-bundle]').first().getAttribute('data-bundle'),'first-meal');
  await click(p,'reference');assert.equal(await p.locator('.learned-sign').count(),1);await p.locator('.learned-sign summary').click();await snap(p,`${locale}-${width}-reference`);await click(p,'reference-back');
  await click(p,'mission-outline');assert.equal(await p.locator('.mission-outline-step').count(),5);await p.locator('.mission-outline-step summary').first().click();await snap(p,`${locale}-${width}-outline`);await p.evaluate(()=>SignKorean.handleBack());
  await click(p,'packs');await p.locator('[data-action=open-bundle][data-bundle=cafe-break]').click();assert.equal(await p.locator('[data-action=start-bundle]').count(),0);await snap(p,`${locale}-${width}-locked-pack`);
  assert.deepEqual(await p.evaluate(()=>SignKorean.getState()),before);await click(p,'pass');await click(p,'activate-pass');assert.equal(await p.evaluate(()=>SignKorean.getScreen()),'bundle');await click(p,'start-bundle');assert.equal(await p.evaluate(()=>SignKorean.getScreen()),'study');
  await click(p,'close-session');await click(p,'settings');await click(p,'end-pass');await click(p,'settings-origin');await click(p,'resume');assert.equal(await p.evaluate(()=>SignKorean.getScreen()),'study');
  const after=await p.evaluate(()=>SignKorean.getState());assert.deepEqual(after.learning,before.learning);assert.deepEqual(after.turtle,before.turtle);assert(!after.studyQuota.used[T.koreaDay()]);assert.deepEqual(p.errors,[]);
  console.log('PASS locale/width',locale,width);await p.close();
 }
 // Free quota is consumed once on start; browse/reference/reload/resume leave it intact.
 const p=await pageFor();await click(p,'travel-plan');await p.locator('[data-bundle=first-meal]').click();await click(p,'start-bundle');
 let s=await p.evaluate(()=>SignKorean.getState());assert.equal(s.studyQuota.used[T.koreaDay()],s.session.id);const id=s.session.id;
 await click(p,'close-session');await p.reload();await p.waitForFunction(()=>window.SignKorean&&!document.getElementById('launch-splash'));await click(p,'resume');assert.equal(await p.evaluate(()=>SignKorean.getState().session.id),id);
 await click(p,'close-session');await click(p,'travel-plan');await click(p,'reference');assert.equal(await p.evaluate(()=>SignKorean.getState().session.id),id);assert.deepEqual(p.errors,[]);await p.close();
 // A used free day cannot start another pack; no session or learning data is discarded.
 const used=base();used.studyQuota={version:1,timezone:'Asia/Seoul',used:{[T.koreaDay()]:'prior-session'}};
 const r=await pageFor('en',320,used);await click(r,'travel-plan');await r.locator('[data-bundle=airport]').click();assert.equal(await r.locator('[data-action=start-bundle]').count(),0);assert.equal(await r.evaluate(()=>SignKorean.getState().session),null);await r.close();
 // Finish a saved pass session after preview ends, including quiz; no new leaf when free.
 const paid=base();paid.pass=true;const a=await pageFor('en',390,paid);
 await click(a,'start-suggested');await click(a,'close-session');await click(a,'settings');await click(a,'end-pass');await click(a,'settings-origin');await click(a,'resume');
 const length=await a.evaluate(()=>SignKorean.getState().session.queue.length);
 for(let i=0;i<length;i++){await a.waitForFunction(()=>document.querySelector('.image-frame img')?.naturalWidth>0);await click(a,'know')}
 await a.waitForFunction(()=>SignKorean.getScreen()==='quiz');
 for(let i=0;i<length;i++){const answer=await a.evaluate(()=>SignKorean.getState().session.quiz.questions[SignKorean.getState().session.quiz.index].id);await a.locator(`[data-choice="${answer}"]`).click();await click(a,'quiz-next')}
 assert.equal(await a.evaluate(()=>SignKorean.getScreen()),'result');assert.equal(await a.evaluate(()=>SignKorean.getState().turtle.food),2);await a.close();
 // Failed persistence must not consume quota or replace state.
 const f=await pageFor();const initial=await f.evaluate(()=>SignKorean.getState());
 await f.evaluate(()=>{window.originalSetItem=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(k==='sign-korean-design-v02')throw new Error('test write failure');return originalSetItem.call(this,k,v)}});
 await click(f,'start-suggested');assert.deepEqual(await f.evaluate(()=>SignKorean.getState()),initial);
 await f.evaluate(()=>Storage.prototype.setItem=originalSetItem);await f.locator('[data-action=retry-write]').click();assert.equal(await f.evaluate(()=>SignKorean.getScreen()),'study');await f.close();
 console.log('PASS free quota, reload/resume, reference isolation, pass-ended quiz, failed save, domain rules');
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exit(1)});
