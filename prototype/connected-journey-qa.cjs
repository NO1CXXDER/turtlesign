const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url');
(async()=>{const browser=await chromium.launch({channel:'chrome',headless:true});try{
for(const lang of ['en','ja','zh-CN','zh-TW','zh-HK']){
 const page=await browser.newPage({viewport:{width:360,height:800},reducedMotion:'reduce'}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(pathToFileURL(path.resolve('www/index.html')).href);
 await page.evaluate(lang=>{localStorage.setItem('nubigo-ui-language',lang);localStorage.setItem('sign-korean-design-v02',JSON.stringify({schema:1,onboardingDone:true,autoAudio:false,learning:{},events:[],session:null,pass:lang!=='en',daily:{},turtle:{food:0,fed:0},coachVersion:2,coachProgress:{home:3,learn:3,reward:2,review:1,dismissed:true}}));},lang);
 await page.reload();await page.locator('#launch-splash').waitFor({state:'hidden'});
 const act=async a=>page.locator(`#app [data-action="${a}"]`).first().click(),state=()=>page.evaluate(()=>SignKorean.getState());
 await page.locator('[data-home-panel="2"]').click();await page.locator('.journey-entry [data-action="mission-outline"]').click();assert.equal(await page.locator('.journey-chapters li').count(),3);await act('mission-start');
 let s=await state();assert.equal(s.missionSession.snapshot.steps.length,6);const quota=JSON.stringify(s.studyQuota),run=s.missionSession.id;
 for(let i=0;i<6;i++){
  await page.locator('.mission-option:enabled').first().waitFor();s=await state();const step=s.missionSession.snapshot.steps[i];
  assert.equal(await page.locator('.journey-chapters [aria-current="step"]').count(),1);
  if(i===0){const wrong=step.options.find(o=>o.id!==step.correctOptionId).id;await page.locator(`[data-choice="${wrong}"]`).click();assert.equal(await page.locator('.mission-mover').evaluate(el=>el.style.left),'0%');assert.equal(await page.locator('[data-action="mission-next"]').count(),0);}
  await page.locator(`[data-choice="${step.correctOptionId}"]:enabled`).click();assert(Math.abs(parseFloat(await page.locator('.mission-mover').evaluate(el=>el.style.left))-(i+1)/6*100)<.01);
  if(i===1||i===3){assert.equal(await page.locator('.journey-transition').count(),1);await page.locator('.journey-transition').scrollIntoViewIfNeeded();await page.screenshot({path:`/tmp/journey-${lang}-${i}.png`});}
  assert(await page.locator('.page').evaluate(el=>el.scrollWidth<=el.clientWidth));
  if(i===2){await act('mission-exit');await page.reload();await page.locator('#launch-splash').waitFor({state:'hidden'});await act('mission-resume');assert.equal((await state()).missionSession.id,run);assert.equal((await state()).missionSession.cursor,2);}
  await act(i===5?'mission-finish':'mission-next');
 }
 s=await state();assert.equal(s.missionSession.status,'completed');assert.equal(s.turtle.food,lang==='en'?0:1);assert.equal(JSON.stringify(s.studyQuota),quota);assert.equal(Object.keys(s.missionResults).length,1);assert.equal(await page.locator('.journey-chapters .done').count(),3);
 if(lang!=='en'){
  await act('mission-review');assert.equal((await state()).missionSession.snapshot.steps.length,1);await page.locator('.mission-option:enabled').first().waitFor();s=await state();await page.locator(`[data-choice="${s.missionSession.snapshot.steps[0].correctOptionId}"]:enabled`).click();await act('mission-finish');assert.equal((await state()).turtle.food,1);
 }
 assert.deepEqual(errors,[]);await page.close();
}
console.log('PASS connected journey: five languages, wrong/correct motion, chapter transitions, reload/resume, free quota, one daily reward and filtered review');
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exit(1)});
