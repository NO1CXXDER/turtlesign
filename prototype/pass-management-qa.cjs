const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url');
(async()=>{const b=await chromium.launch({channel:'chrome',headless:true});try{for(const lang of ['en','ja','zh-CN','zh-TW','zh-HK']){
 const p=await b.newPage({viewport:{width:320,height:740},reducedMotion:'reduce'}),errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto(pathToFileURL(path.resolve('www/index.html')).href);
 await p.evaluate(lang=>{localStorage.setItem('nubigo-ui-language',lang);localStorage.setItem('sign-korean-design-v02',JSON.stringify({schema:1,onboardingDone:true,autoAudio:false,learning:{},events:[],session:null,pass:false,daily:{},turtle:{food:3,fed:9},coachVersion:2,coachProgress:{home:3,learn:3,reward:2,review:1,dismissed:true}}));},lang);
 await p.reload();await p.locator('#launch-splash').waitFor({state:'hidden'});
 const act=a=>p.locator(`#app [data-action="${a}"]`).first().click();
 await p.locator('button.plan-badge').click();assert.equal(await p.evaluate(()=>SignKorean.getScreen()),'pass');assert.equal(await p.locator('tbody tr').count(),5);
 await act('activate-pass');assert.equal(await p.evaluate(()=>SignKorean.getState().pass),true);assert.equal(await p.evaluate(()=>SignKorean.getScreen()),'pass');assert(await p.locator('[data-action="end-pass"]').isEnabled());
 await p.screenshot({path:`/tmp/nubigo-pass-${lang}.png`});
 assert(await p.locator('.pass-comparison').evaluate(el=>el.scrollWidth<=el.clientWidth));assert(await p.locator('.page').evaluate(el=>el.scrollWidth<=el.clientWidth));
 await act('end-pass');let s=await p.evaluate(()=>SignKorean.getState());assert.equal(s.pass,false);assert.deepEqual(s.turtle,{food:3,fed:9});assert.deepEqual(s.learning,{});assert(await p.locator('[data-action="activate-pass"]').isEnabled());
 await p.reload();await p.locator('#launch-splash').waitFor({state:'hidden'});assert.equal(await p.evaluate(()=>SignKorean.getState().pass),false);
 await p.locator('button.plan-badge').click();await act('activate-pass');await act('home');await act('settings');await act('pass');await act('end-pass');await act('settings');assert.equal(await p.evaluate(()=>SignKorean.getScreen()),'settings');
 assert.deepEqual(errors,[]);await p.close();
}console.log('PASS 5 locales: badge, comparison, activation, ending, restart, saved growth/leaves, settings return, 320px layout');}finally{await b.close();}})().catch(e=>{console.error(e);process.exit(1)});
