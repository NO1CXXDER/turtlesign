// Repeatable screen/button inventory using isolated browser records, never a phone account.
const {chromium}=require('playwright');
const fs=require('node:fs'),path=require('node:path');
(async()=>{
 const phase=process.argv[2]||'after',out=path.resolve('qa-reports/2026-10-31-ui-simplification');
 fs.mkdirSync(path.join(out,'screenshots'),{recursive:true});
 const b=await chromium.launch({channel:'chrome',headless:true});
 try{
  const p=await b.newPage({viewport:{width:390,height:844},reducedMotion:'reduce',timezoneId:'Asia/Seoul'});
  await p.clock.install({time:new Date('2026-10-31T12:00:00+09:00')});
  await p.goto('file://'+path.resolve('www/index.html'));
  const key='sign-korean-design-v02',rows=[];
  const click=a=>p.locator(`[data-action="${a}"]:visible:not(:disabled)`).first().click();
  const seed=async patch=>{await p.evaluate(({key,patch})=>{const s={schema:1,onboardingDone:true,autoAudio:false,learning:{},session:null,events:[],pass:false,daily:{},turtle:{food:0,fed:0}};Object.assign(s,patch);localStorage.setItem(key,JSON.stringify(s));},{key,patch});await p.reload()};
  const shot=async name=>{
   const layer=await p.locator('#overlay-root .dialog').count()?'#overlay-root':'#app';
   const buttons=await p.locator(layer+' button').evaluateAll(ns=>ns.filter(n=>{const r=n.getBoundingClientRect(),s=getComputedStyle(n);return r.width&&r.height&&s.visibility!=='hidden'&&s.display!=='none'}).map(n=>({action:n.dataset.action,label:n.getAttribute('aria-label')||n.textContent.trim(),disabled:n.disabled})));
   rows.push({screen:name,buttons:buttons.length,disabled:buttons.filter(n=>n.disabled).length,actions:buttons});
   await p.locator('.device').screenshot({path:path.join(out,'screenshots',`${phase}-${name}.png`)});
  };
  await seed({});await shot('home-free');
  await seed({pass:true});await shot('home-pass-empty');
  await seed({pass:true,learning:{exp_009:{lastRating:'learn',knownStreak:0,dueDate:'2026-10-30',lastRatedAt:'2026-10-29T12:00:00.000Z'}}});await shot('home-review-due');
  for(const food of [0,1,3]){
   await seed({pass:true,turtle:{food,fed:30},daily:{'2026-10-31':{activeMs:300001,foodGranted:true}}});await shot(`home-food-${food}`);await p.locator('.tab[data-action="turtle"]').click();await shot(`turtle-food-${food}`);
   if(food===3){await click('turtle-zoom');await shot('growth-details');if(phase==='after'){await p.locator('.growth-history summary').click();await shot('growth-comparison')}await click('cancel')}
  }
  for(const pass of [false,true]){
   await seed({pass});await click('packs');await p.locator('[data-bundle="first-meal"]').click();await click('start-bundle');
   for(let i=0;i<2;i++){await click('know');await p.waitForFunction(i=>SignKorean.getState().session.cursor>i,i)}
   await shot(pass?'result-pass':'result-free');
  }
  await seed({pass:true,turtle:{food:1,fed:29}});await p.locator('.tab[data-action="turtle"]').click();await click('feed');await p.clock.runFor(800);await shot('feed-reward');
  fs.writeFileSync(path.join(out,`${phase}-buttons.json`),JSON.stringify(rows,null,2)+'\n');console.log(`${phase}: ${rows.length} states captured`);
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exit(1)});
