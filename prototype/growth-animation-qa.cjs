// End-to-end feeding motion: user-visible frames, interruption, persistence and small-screen fit.
const {chromium}=require('playwright');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
(async()=>{
 const browser=await chromium.launch({headless:true,channel:'chrome'}),out='prototype/qa/growth-motion-2026-10-31';fs.mkdirSync(out+'/frames',{recursive:true});
 const results=[];
 try{
  for(const [width,height] of [[320,568],[390,844]]){
   const p=await browser.newPage({viewport:{width,height},reducedMotion:'no-preference'});p.setDefaultTimeout(7000);await p.clock.install({time:new Date('2026-10-31T12:00:00+09:00')});await p.clock.pauseAt(new Date('2026-10-31T12:00:01+09:00'));const errors=[];p.on('pageerror',e=>errors.push(e.message));
   await p.goto('file://'+path.resolve('www/index.html'));
   const seed=async(fed,food)=>{await p.evaluate(({fed,food})=>{const s=SignKorean.getState();s.onboardingDone=true;s.pass=true;s.turtle={fed,food};localStorage.setItem('sign-korean-design-v02',JSON.stringify(s));},{fed,food});await p.reload();await p.locator('.tab[data-action="turtle"]').click();await p.locator('.scroll').evaluate(n=>n.scrollTop=n.scrollHeight);};
   const raw=()=>p.evaluate(()=>localStorage.getItem('sign-korean-design-v02'));
   for(const [from,food,all] of [[0,2,false],[1,2,false],[29,2,false],[0,30,true],[60,2,false],[365,30,true]]){
    await seed(from,food);const before=await p.evaluate(()=>SignKorean.getState()),amount=all?food:1,to=from+amount;
    await p.evaluate(()=>{document.addEventListener('pointerdown',e=>{if(e.target.closest('[data-action="feed"],[data-action="feed-all"]'))window.feedScroll=document.querySelector('.scroll').scrollTop;},true);window.savedWrites=0;const old=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(k==='sign-korean-design-v02')savedWrites++;return old.call(this,k,v)};});
    await p.locator(`[data-action="${all?'feed-all':'feed'}"]`).click();
    const scroll=await p.evaluate(()=>window.feedScroll);assert.equal(await p.locator('.reward-art').count(),1,'Feed must show the enlarged animation immediately');
    assert.equal(await p.locator('.scroll').evaluate(n=>n.scrollTop),scroll,'Feeding keeps the underlying reading position');
    const saved=await raw();assert.deepEqual((await p.evaluate(()=>SignKorean.getState())).turtle,{food:food-amount,fed:to});
    // A second dispatched click must not consume more food, even before animation ends.
    const remainingFeed=p.locator('#app [data-action="feed"]');if(await remainingFeed.count())await remainingFeed.dispatchEvent('click');assert.equal(await raw(),saved);
    let previous=-1,lastTime=0;const frames=[];
    for(const time of [0,120,260,440,620,760]){
     if(time>lastTime)await p.clock.runFor(time-lastTime);lastTime=time;
     const geometry=await p.locator('.reward-art .growth-art').evaluate(art=>{
      const box=art.closest('.growing-turtle').getBoundingClientRect(),stage=art.closest('.growth-stage').getBoundingClientRect(),head=art.querySelector('[data-turtle-head]'),body=art.querySelector('[data-turtle-body]'),ctm=head.getScreenCTM();
      return {extension:Number(art.dataset.extension),headTransform:head.getAttribute('transform'),bodyTransform:body.getAttribute('transform'),scaleX:Math.hypot(ctm.a,ctm.b),scaleY:Math.hypot(ctm.c,ctm.d),order:[...art.children].filter(n=>n.tagName==='g').map(n=>n.hasAttribute('data-turtle-neck')?'neck':n.hasAttribute('data-turtle-body')?'body':'head'),fits:box.top>=stage.top-1&&box.bottom<=stage.bottom+1&&box.left>=stage.left-1&&box.right<=stage.right+1,imageSizes:[...art.querySelectorAll('image')].map(n=>[n.getAttribute('width'),n.getAttribute('height')])};
     });
     assert.ok(Number.isFinite(geometry.extension)&&geometry.extension>=previous,'The neck must never retract or produce invalid geometry');previous=geometry.extension;
     assert.equal(geometry.headTransform,null);assert.match(geometry.bodyTransform,/^translate\(0 /);assert.ok(Math.abs(geometry.scaleX-geometry.scaleY)<1e-6,'Head and body must use uniform scaling');assert.deepEqual(geometry.order,['neck','body','head'],'Original artwork covers both join caps');assert.ok(geometry.imageSizes.every(([w,h])=>w==='1246'&&h==='1262'));assert.equal(geometry.fits,true);frames.push({time,...geometry});
     if(width===390&&from===0&&all)await p.locator('.dialog').screenshot({path:`${out}/frames/all-0-30-${time}.png`});
    }
    assert.equal(await p.locator('[data-growth-status]').innerText(),'Your turtle has grown.');assert.equal(await p.evaluate(()=>savedWrites),1);assert.equal(await raw(),saved);const after=await p.evaluate(()=>SignKorean.getState());assert.deepEqual(after.learning,before.learning);assert.deepEqual(after.daily,before.daily);
    await p.locator('#overlay-root [data-action="cancel"]').click();assert.equal(await p.locator('.scroll').evaluate(n=>n.scrollTop),scroll);assert.equal(await raw(),saved);results.push({width,from,to,frames});
   }
   // Real back handling can interrupt the visual without undoing growth or leaving delayed dialogs.
   await seed(29,2);await p.locator('[data-action="feed"]').click();await p.clock.runFor(180);const committed=await raw();await p.evaluate(()=>SignKorean.handleBack());assert.equal(await p.locator('.reward-art').count(),0);await p.locator('.tab[data-action="home"]').click();await p.clock.runFor(1500);assert.equal(await p.evaluate(()=>SignKorean.getScreen()),'home');assert.equal(await p.locator('#overlay-root').innerText(),'');assert.equal(await raw(),committed);
   await p.locator('.tab[data-action="turtle"]').click();assert.equal(await p.locator('[data-growing="true"]').count(),0);assert.deepEqual((await p.evaluate(()=>SignKorean.getState())).turtle,{food:1,fed:30});
   // Reload during motion preserves the saved result; no animation or reward is replayed.
   await p.locator('[data-action="feed"]').click();await p.clock.runFor(150);const savedReload=await raw();await p.reload();assert.equal(await raw(),savedReload);assert.equal(await p.locator('#overlay-root').innerText(),'');assert.deepEqual((await p.evaluate(()=>SignKorean.getState())).turtle,{food:0,fed:31});assert.deepEqual(errors,[]);await p.close();
  }
  const reduce=await browser.newPage({viewport:{width:320,height:568},reducedMotion:'reduce'});await reduce.goto('file://'+path.resolve('www/index.html'));await reduce.evaluate(()=>{const s=SignKorean.getState();s.pass=true;s.onboardingDone=true;s.turtle={food:1,fed:29};localStorage.setItem('sign-korean-design-v02',JSON.stringify(s));});await reduce.reload();await reduce.locator('.tab[data-action="turtle"]').click();await reduce.locator('[data-action="feed"]').click();assert.equal(await reduce.locator('.reward-art .growth-art').getAttribute('data-extension'),'600');assert.equal(await reduce.locator('[data-growing="true"]').count(),0);assert.equal(await reduce.locator('.reward-leaf').evaluate(n=>getComputedStyle(n).animationName),'none');await reduce.close();
  fs.writeFileSync(out+'/motion-results.json',JSON.stringify(results,null,2)+'\n');console.log('PASS: visible close-up; 12 single/multiple feeding scenarios at 320/390px; monotonic neck frames; uniform head/body scale; join layer order; no crop/duplicate writes; scroll preserved; Back/navigation/reload interruptions; reduced motion.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1)});
