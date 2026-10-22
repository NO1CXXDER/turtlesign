// Browser regression for Android bridge races; actual engine playback is checked on-device.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path');
(async()=>{const b=await chromium.launch({headless:true,channel:'chrome'});
try{
 const p=await b.newPage({viewport:{width:360,height:780},reducedMotion:'reduce'});const errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.addInitScript(()=>{
  const qa=window.mockNative={calls:[],stops:[],settings:0};
  const audio={
   addListener:(name,listener)=>{qa.listener=listener;const handle={remove:async()=>{}};return window.qaUseSyncListener?handle:new Promise(r=>qa.ready=()=>r(handle));},
   speak:options=>new Promise((resolve,reject)=>qa.calls.push({...options,resolve,reject})),
   stop:async({requestId})=>{qa.stops.push(requestId);qa.calls.find(c=>c.requestId===requestId)?.resolve({canceled:true});},
   openSettings:async()=>{qa.settings++;}
  };
  window.Capacitor={isNativePlatform:()=>true,Plugins:{KoreanAudio:audio}};
 });
 await p.goto('file://'+path.resolve('www/index.html'));
 const click=a=>p.locator(`[data-action="${a}"]:not(:disabled)`).first().click(),label=()=>p.locator('[data-action="audio"]').getAttribute('aria-label');
 await click('practice');await p.locator('.meaning-handle').press('ArrowUp');const raw=await p.evaluate(()=>localStorage.getItem('sign-korean-design-v02'));
 await click('audio');assert.equal(await label(),'Cancel audio preparation');await click('audio');await p.evaluate(()=>mockNative.ready());await p.waitForTimeout(40);assert.equal(await p.evaluate(()=>mockNative.calls.length),0,'Cancel before listener registration must never speak');
 await click('audio');await p.waitForFunction(()=>mockNative.calls.length===1);await p.evaluate(()=>mockNative.listener({requestId:mockNative.calls[0].requestId}));assert.equal(await label(),'Stop pronunciation');
 await click('audio');assert.equal(await label(),'Play pronunciation');await p.evaluate(()=>mockNative.listener({requestId:mockNative.calls[0].requestId}));assert.equal(await label(),'Play pronunciation','Stale start must not resurrect playback');
 await click('audio');await p.waitForFunction(()=>mockNative.calls.length===2);await p.evaluate(()=>mockNative.calls[1].resolve());await p.waitForTimeout(30);assert.equal(await label(),'Play pronunciation');assert.equal(await p.locator('[data-audio-status]').isHidden(),true);
 await click('audio');await p.waitForFunction(()=>mockNative.calls.length===3);await p.evaluate(()=>mockNative.calls[2].reject({code:'AUDIO_SETUP_REQUIRED'}));await p.waitForTimeout(30);assert.match(await p.locator('[data-audio-status]').innerText(),/Install or enable a Korean voice/);assert.equal(await p.locator('[data-audio-setup]').isVisible(),true);await click('audio-settings');assert.equal(await p.evaluate(()=>mockNative.settings),1);
 await click('audio');await p.waitForFunction(()=>mockNative.calls.length===4);await p.evaluate(()=>mockNative.calls[3].reject({code:'AUDIO_ERROR'}));await p.waitForTimeout(30);assert.equal(await p.locator('[data-audio-setup]').isHidden(),true);assert.match(await p.locator('[data-audio-status]').innerText(),/Try again/);
 await click('audio');await p.waitForFunction(()=>mockNative.calls.length===5);await click('welcome');await p.evaluate(()=>{mockNative.listener({requestId:mockNative.calls[4].requestId});mockNative.calls[4].reject({code:'AUDIO_ERROR'});});await p.waitForTimeout(30);assert.equal(await p.evaluate(()=>SignKorean.getScreen()),'welcome');assert.equal(await p.locator('[data-audio-status]').count(),0);assert.equal(await p.evaluate(()=>localStorage.getItem('sign-korean-design-v02')),raw);assert.deepEqual(errors,[]);
 await p.addInitScript(()=>window.qaUseSyncListener=true);await p.reload();await click('practice');await p.locator('.meaning-handle').press('ArrowUp');await click('audio');await p.waitForFunction(()=>mockNative.calls.length===1);await p.evaluate(()=>mockNative.listener({requestId:mockNative.calls[0].requestId}));assert.equal(await label(),'Stop pronunciation');await p.evaluate(()=>mockNative.calls[0].resolve());await p.waitForTimeout(30);assert.equal(await label(),'Play pronunciation');assert.deepEqual(errors,[]);
 console.log('PASS native audio bridge (sync and async listener handles): cancel before listener readiness, start/finish/stop, stale callbacks, missing Korean data/settings, retryable error, navigation cancellation, no learning writes.');
}finally{await b.close();}})().catch(e=>{console.error(e);process.exit(1)});
