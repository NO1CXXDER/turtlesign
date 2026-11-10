const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url');
(async()=>{const b=await chromium.launch({channel:'chrome',headless:true});try{for(const lang of ['en','ja','zh-CN','zh-TW','zh-HK']){
 const p=await b.newPage({viewport:{width:360,height:800},hasTouch:true,reducedMotion:'reduce'}),errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto(pathToFileURL(path.resolve('www/index.html')).href);
 await p.evaluate(lang=>{localStorage.setItem('nubigo-ui-language',lang);localStorage.setItem('sign-korean-design-v02',JSON.stringify({schema:1,onboardingDone:true,autoAudio:true,learning:{},events:[],session:null,pass:true,daily:{},turtle:{food:2,fed:9},coachVersion:2,coachProgress:{home:3,learn:3,reward:2,review:1,dismissed:true}}));},lang);await p.reload();await p.locator('#launch-splash').waitFor({state:'hidden'});
 const tab=i=>p.locator(`[data-home-panel="${i}"]`),active=async i=>{await p.waitForFunction(i=>document.querySelector(`[data-home-panel="${i}"]`)?.getAttribute('aria-selected')==='true',i);await p.waitForFunction(i=>{const el=document.querySelector('.home-deck-track');return Math.abs(el.children[i].getBoundingClientRect().left-el.getBoundingClientRect().left)<2;},i);assert.equal(await p.locator(`#home-panel-${i}`).evaluate(el=>el.inert),false);};
 await active(0);await p.locator('[data-action="calendar-prev"]').click();await active(0);
 if(lang==='en'){
  const cdp=await p.context().newCDPSession(p),box=await p.locator('.home-deck-track').boundingBox(),y=box.y+60;
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:box.x+box.width-25,y}]});
  for(let i=1;i<=12;i++){await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:box.x+box.width-25-(box.width-50)*i/12,y}]});await p.waitForTimeout(16);}
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await active(1);
 }
 await tab(1).click();await active(1);await p.screenshot({path:`/tmp/home-deck-${lang}.png`});
 await tab(1).press('ArrowRight');await active(2);
 const trackH=await p.locator('.home-deck-track').evaluate(el=>el.clientHeight),panelH=await p.locator('#home-panel-2').evaluate(el=>el.clientHeight);assert(trackH>=panelH-1);
 if(lang==='en'){
  const cdp=await p.context().newCDPSession(p),box=await p.locator('.home-deck-track').boundingBox(),card=await p.locator('#home-panel-2 .journey-entry').boundingBox(),y=card.y+card.height+35;assert(y<box.y+box.height-10,'Blank space is part of track');
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:box.x+25,y}]});
  for(let i=1;i<=12;i++){await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:box.x+25+(box.width-50)*i/12,y}]});await p.waitForTimeout(16);}
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await active(1);await tab(2).click();await active(2);
  await p.setViewportSize({width:1455,height:1648});await active(2);await p.screenshot({path:'/tmp/home-deck-blank-desktop.png'});
  await p.setViewportSize({width:360,height:800});await active(2);
 }
 await p.locator('#home-panel-2 [data-action="mission-outline"]').click();assert.equal(await p.evaluate(()=>SignKorean.getScreen()),'mission-outline');await p.locator('[data-action="home"]').first().click();await active(2);
 await tab(1).click();await p.locator('#home-panel-1 .readiness-row').first().click();assert.equal(await p.evaluate(()=>SignKorean.getScreen()),'bundle');await p.locator('[data-action="home"]').first().click();await active(1);
 // UI back, Android back and browser back all retain the departure panel.
 await p.locator('#home-panel-1 .readiness-row').first().click();await p.evaluate(()=>SignKorean.handleBack());await active(1);
 await p.locator('#home-panel-1 .readiness-row').first().click();await p.goBack();await active(1);
 await p.locator('#home-panel-1 [data-action="travel-plan"]').click();await p.evaluate(()=>SignKorean.handleBack());await active(1);
 await p.reload();await p.locator('#launch-splash').waitFor({state:'hidden'});await active(0);
 await p.setViewportSize({width:320,height:568});await tab(2).click();await active(2);assert(await p.locator('.home-deck').evaluate(el=>el.scrollWidth<=el.clientWidth));await tab(0).click();await p.screenshot({path:`/tmp/home-calendar-${lang}.png`});
 assert.deepEqual(errors,[]);await p.close();
}console.log('PASS calendar default, native touch swipe, tabs/keyboard, responsive height, links/retained back position, fresh-start calendar, 5 locales and 320px layout');}finally{await b.close();}})().catch(e=>{console.error(e);process.exit(1)});
