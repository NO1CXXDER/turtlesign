// Verify the selected branding while keeping the existing storage/identity contract.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
(async()=>{
 const out=process.env.TS_QA_OUTPUT||'qa-reports/2026-11-02-checkpoint/brand',b=await chromium.launch({channel:'chrome',headless:true}),results=[];
 fs.mkdirSync(out+'/screenshots',{recursive:true});
 try{
  for(const [width,height] of [[320,568],[390,844]]){
   const p=await b.newPage({viewport:{width,height},reducedMotion:'reduce'}),errors=[],requests=[];
   p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>{if(/^https?:/.test(r.url()))requests.push(r.url())});
   await p.goto('file://'+path.resolve('www/index.html'));assert.equal(await p.title(),'nubigo');assert.equal(await p.locator('#app .wordmark').innerText(),'nubigo');
   const img=p.locator('#app .wordmark img'),expected=fs.readFileSync('prototype/assets/nubigo-logo.png').toString('base64');assert.equal(await img.getAttribute('src'),'data:image/png;base64,'+expected);
   assert.ok(await img.evaluate(n=>n.complete&&n.naturalWidth===512));assert.equal(await p.locator('link[rel="icon"]').getAttribute('type'),'image/png');
   await p.screenshot({path:`${out}/screenshots/welcome-${width}.png`});
   // A valid schema-1 record from the previous app name, with no migration/reset.
   const saved=await p.evaluate(()=>{const s=SignKorean.getState();Object.assign(s,{onboardingDone:true,pass:true,autoAudio:false,turtle:{food:3,fed:30},learning:{exp_009:{lastRating:'learn',knownStreak:0,dueDate:SignKorean.dateKey(),lastRatedAt:'2026-10-31T00:00:00.000Z'}}});const raw=JSON.stringify(s);localStorage.setItem('sign-korean-design-v02',raw);return raw});
   await p.reload();assert.equal(await p.locator('#app .home-title').innerText(),'Home');assert.equal(await p.locator('#app .topbar img').count(),0);
   const actions=await p.locator('.topbar button').evaluateAll(ns=>ns.map(n=>n.getAttribute('aria-label')));assert.ok(actions.includes('Settings'));
   await p.screenshot({path:`${out}/screenshots/home-${width}.png`});
   for(const tab of ['review','turtle']){await p.locator(`.tab[data-action="${tab}"]`).click();assert.equal(await p.evaluate(()=>localStorage.getItem('sign-korean-design-v02')),saved)}
   assert.deepEqual(await p.evaluate(()=>SignKorean.getState().turtle),{food:3,fed:30});
   await p.locator('[data-action="turtle-zoom"]').click();await p.locator('#overlay-root [data-action="cancel"]').click();await p.locator('.tab[data-action="home"]').click();
   await p.locator('[data-action="settings"]').click();assert.match(await p.locator('.version-row').first().innerText(),/0\.10\.9/);await p.evaluate(()=>SignKorean.handleBack());
   assert.equal(await p.evaluate(()=>localStorage.getItem('sign-korean-design-v02')),saved);assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));assert.equal(await p.locator('body').innerText().then(t=>t.includes('TurtleSign')),false);assert.deepEqual(errors,[]);assert.deepEqual(requests,[]);
   results.push({width,height,brand:'nubigo',sourceMatches:true,oldRecordPreserved:true,offline:true});await p.close();
  }
  const p=await b.newPage({viewport:{width:1200,height:720},deviceScaleFactor:2});
  const source='data:image/png;base64,'+fs.readFileSync('prototype/assets/nubigo-logo.png').toString('base64'),mono='data:image/png;base64,'+fs.readFileSync('android/app/src/main/res/drawable-nodpi/nubigo_monochrome.png').toString('base64');
  await p.setContent(`<style>*{box-sizing:border-box}body{margin:0;padding:44px 60px;background:#f6f7f2;color:#293b25;font:14px -apple-system,BlinkMacSystemFont,Arial,sans-serif}h1{font-size:28px;margin:0 0 10px}.sub{color:#738368;margin:0 0 30px}.row{display:flex;gap:32px;justify-content:space-between}.card{background:white;border:1px solid #e1e7da;border-radius:24px;padding:26px;text-align:center;flex:1}.icon{width:216px;height:216px;position:relative;margin:0 auto 22px;overflow:hidden;background:#3bcc10}.square{border-radius:26%}.circle{border-radius:50%}.layer{position:absolute;width:324px;height:324px;left:-54px;top:-54px}.layer img{position:absolute;width:192px;height:192px;left:66px;top:66px}.themed{background:#e7d9f4}.themed img{filter:brightness(0) saturate(100%) invert(23%) sepia(12%) saturate(1500%) hue-rotate(225deg)}h2{font-size:17px}small{color:#758268}.full{width:116px;height:116px;display:block;margin:26px auto 10px}.note{margin-top:24px;color:#758268;font-size:12px}</style><h1>nubigo · app branding</h1><p class="sub">Approved artwork · adaptive launcher mask previews</p><div class="row"><section class="card"><div class="icon square"><div class="layer"><img src="${source}"></div></div><h2>Rounded square</h2><small>Android adaptive icon</small></section><section class="card"><div class="icon circle"><div class="layer"><img src="${source}"></div></div><h2>Circle</h2><small>Android adaptive icon</small></section><section class="card"><div class="icon circle themed"><div class="layer"><img src="${mono}"></div></div><h2>Themed</h2><small>Android 13+ monochrome layer</small></section></div><img class="full" src="${source}"><p class="note">Asset previews, not device screenshots. The original app identifier and saved-progress key are preserved.</p>`);
  await p.screenshot({path:out+'/screenshots/icon-masks.png',fullPage:true});
  fs.writeFileSync(out+'/browser-results.json',JSON.stringify(results,null,2)+'\n');console.log('PASS: nubigo title/wordmark/approved PNG/favicon, 320/390px, old schema-1 learning/food/growth preserved across tabs/details/settings, offline, no errors.');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exit(1)});
