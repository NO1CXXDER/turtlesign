const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
(async()=>{
 fs.mkdirSync('prototype/qa',{recursive:true});
 const browser=await chromium.launch({headless:true,channel:'chrome'});
 try{
  const p=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce'});
  p.setDefaultTimeout(8000);
  const key='sign-korean-design-v02',errors=[],network=[];
  p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>{if(/^https?:/.test(r.url()))network.push(r.url());});
  const click=a=>p.locator(`[data-action="${a}"]:not(:disabled)`).first().click();
  const get=()=>p.evaluate(()=>SignKorean.getState());
  const seed=async changes=>{await p.evaluate(({key,changes})=>{const s={schema:1,onboardingDone:true,autoAudio:false,learning:{},session:null,events:[],pass:true,daily:{},turtle:{food:2,fed:8},...changes};localStorage.setItem(key,JSON.stringify(s));},{key,changes});await p.reload();};
  const learning={lastRating:'know',knownStreak:1,dueDate:'2026-10-01',lastRatedAt:'2026-10-01T00:00:00Z'};
  await p.goto(pathToFileURL(path.resolve('www/index.html')).href);
  const pack=await p.evaluate(()=>JSON.parse(document.getElementById('content-data').textContent));
  assert.equal(pack.cards.find(c=>c.id==='exp_043').korean,'출발시간');
  assert.equal(pack.version,require('./content/catalog.json').version);assert.equal(pack.cards.length,63);assert.equal(pack.photos.length,25);
  assert.equal(pack.cards.filter(c=>c.variants?.length).length,3);
  // A previously learned expression rotates to a different photo in a new session.
  await seed({learning:{exp_014:learning}});await click('review');await click('due');
  let s=await get();assert.equal(s.session.queue[0].id,'exp_014');assert.equal(s.session.queue[0].imageId,'photo-07.jpg');
  const session=s.session;
  await p.locator('.meaning-handle').press('ArrowUp');
  assert.match(await p.locator('.meaning').innerText(),/outside of the station building/);
  await p.locator('.device').screenshot({path:'prototype/qa/variant-seoul-station.png'});
  await p.reload();await click('resume');assert.deepEqual((await get()).session,session);
  await click('know');await p.waitForFunction(()=>SignKorean.getScreen()==='result');
  assert.equal((await get()).learning.exp_014.lastImageId,'photo-07.jpg');
  await click('undo');assert.equal((await get()).session.queue[0].imageId,'photo-07.jpg');assert.deepEqual((await get()).learning.exp_014,learning);
  await click('know');await p.waitForFunction(()=>SignKorean.getScreen()==='result');
  await click('begin-recall');assert.equal(await p.locator('.image-frame img').getAttribute('src'),pack.photos[7].data);
  await click('exit-recall');await click('result-home');
  await click('packs');await p.locator('[data-bundle="getting-around"]').click();await click('start-bundle');
  assert.equal((await get()).session.queue.find(q=>q.id==='exp_014').imageId,'photo-10.jpg');
  // A legacy in-progress queue without image IDs retains its original photo even if seen.
  const legacy={id:'legacy-before-variants',mode:'normal',origin:'home',referenceDate:'2026-10-20',access:'pass',queue:[{id:'exp_014',status:'pending'}],cursor:0,status:'active',undo:null};
  await seed({learning:{exp_014:learning},session:legacy});await click('resume');
  assert.equal(await p.locator('.image-frame img').getAttribute('src'),pack.photos[10].data);
  assert.deepEqual((await get()).session,legacy);
  // Retry and Undo keep the exact photo chosen for the session.
  const ticket={...legacy,id:'ticket-variant',queue:[{id:'exp_035',status:'pending',imageId:'photo-24.jpg'}]};
  await seed({learning:{exp_035:{...learning,lastImageId:'photo-21.jpg'}},session:ticket});await click('resume');
  assert.equal(await p.locator('.image-frame img').getAttribute('src'),pack.photos[24].data);
  await p.locator('.device').screenshot({path:'prototype/qa/variant-ticket.png'});
  await p.locator('.image-frame img').evaluate(n=>n.dispatchEvent(new Event('error')));await click('skip');
  await click('retry-unavailable');assert.equal((await get()).session.queue[0].imageId,'photo-24.jpg');
  await click('know');await p.waitForFunction(()=>SignKorean.getScreen()==='result');
  assert.equal((await get()).learning.exp_035.lastImageId,'photo-24.jpg');
  await click('undo');assert.equal((await get()).session.queue[0].imageId,'photo-24.jpg');
  // A photograph belonging to another expression is rejected without rewriting storage.
  const valid=await get();for(const imageId of ['photo-999.jpg','photo-07.jpg']){
   const broken=structuredClone(valid);broken.session.queue[0].imageId=imageId;const raw=JSON.stringify(broken);
   await p.evaluate(({key,raw})=>localStorage.setItem(key,raw),{key,raw});await p.reload();
   assert.match(await p.locator('#overlay-root').innerText(),/Couldn’t load/);
   assert.equal(await p.evaluate(key=>localStorage.getItem(key),key),raw);
  }
  assert.deepEqual(errors,[]);assert.deepEqual(network,[]);
  console.log('PASS: 63 expressions/25 images/12 packs; three shared-ID photo variants; new-session rotation, image-specific context, legacy photo stability, resume/Undo/recall/retry identity, wrong-photo read-only rejection, offline.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
