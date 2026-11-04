const{chromium}=require('playwright'),path=require('path'),{pathToFileURL}=require('url'),assert=require('assert/strict');
(async()=>{const b=await chromium.launch({channel:'chrome',headless:true});try{
for(const viewport of [{width:320,height:568},{width:568,height:320},{width:390,height:844},{width:1357,height:1347}]){
 const p=await b.newPage({viewport,reducedMotion:'reduce'}),errors=[];p.on('pageerror',e=>errors.push(e.message));
 // Existing users bypass first-run travel setup and still receive the home guide.
 await p.addInitScript(()=>{if(!localStorage.getItem('sign-korean-design-v02'))localStorage.setItem('sign-korean-design-v02',JSON.stringify({schema:1,onboardingDone:true,learning:{},events:[],session:null}));});
 await p.goto(pathToFileURL(path.resolve('design.html')).href);await p.locator('.coach-note').waitFor();
 for(let step=0;step<3;step++){
  await p.waitForTimeout(150);
  const geometry=await p.evaluate(()=>{const n=document.querySelector('.coach-note').getBoundingClientRect(),r=document.querySelector('.coach-mask rect').getBoundingClientRect();return{overlap:Math.max(0,Math.min(n.right,r.right)-Math.max(n.left,r.left))*Math.max(0,Math.min(n.bottom,r.bottom)-Math.max(n.top,r.top)),bottom:n.bottom,top:n.top,height:innerHeight}});
  assert.equal(geometry.overlap,0,`${viewport.width} step ${step}: overlap`);assert(geometry.top>=0&&geometry.bottom<=geometry.height);
  await p.locator('[data-coach="next"]').focus();await p.evaluate(()=>window.dispatchEvent(new Event('resize')));await p.waitForTimeout(100);
  assert.equal(await p.evaluate(()=>document.activeElement.dataset.coach),'next','Focus survives layout update');
  if(step<2)await p.locator('[data-coach="next"]').click();
 }
 await p.screenshot({path:`/tmp/coach-qa-fixed-${viewport.width}.png`});
 assert.equal(await p.evaluate(()=>SignKorean.handleBack()),true);assert(await p.locator('#coach-root').isHidden());
 assert.equal(await p.evaluate(()=>SignKorean.handleBack()),false,'Home can exit after guide closes');
 assert.equal(await p.locator('body.coach-calendar-compact').count(),0);assert.deepEqual(errors,[]);await p.close();
}
console.log('PASS 4 viewport layouts, focus after resize, native Back consumes guide then permits home exit, compact layout restored');
}finally{await b.close()}})().catch(e=>{console.error(e);process.exit(1)});
