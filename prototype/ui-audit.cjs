// Capture a baseline audit; observations are not assertions that the UX is good.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {execFileSync}=require('node:child_process');

(async()=>{
 const output=path.resolve(process.argv[2]||'prototype/qa/ui-audit');
 fs.mkdirSync(path.join(output,'screenshots'),{recursive:true});
 const browser=await chromium.launch({headless:true,channel:'chrome'});
 const report={appVersion:require('../package.json').version,sourceCommit:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),browser:browser.version(),timezone:'Asia/Seoul',entry:'www/index.html',fixtureNote:'Isolated browser contexts. Free sessions created through UI; pass/food states seeded locally. No user device data. Captures wait for transient toasts to dismiss.',captures:[],checks:[]};
 try {
  for(const [width,height] of [[320,568],[360,640],[390,844]]){
   const page=await browser.newPage({viewport:{width,height},timezoneId:'Asia/Seoul',reducedMotion:'reduce',isMobile:true,hasTouch:true});
   page.setDefaultTimeout(8000);
   const errors=[],requests=[],key='sign-korean-design-v02';
   page.on('pageerror',e=>errors.push(e.message));
   page.on('request',r=>{if(/^https?:/.test(r.url()))requests.push(r.url());});
   await page.goto(pathToFileURL(path.resolve('www/index.html')).href);
   const click=action=>page.locator(`#app [data-action="${action}"]:not(:disabled)`).first().click();
   const stored=()=>page.evaluate(key=>localStorage.getItem(key),key);
   const capture=async name=>{
    await page.waitForFunction(()=>!document.getElementById('toast').classList.contains('visible'));
    const before=await stored();
    // All captures except the explicitly named scrolled example start at the top.
    if(name!=='practice-controls')await page.locator('#app .scroll,#app .study-body').evaluateAll(nodes=>nodes.forEach(n=>n.scrollTop=0));
    const metrics=await page.evaluate(()=>{
     const round=n=>Math.round(n*10)/10;
     const box=n=>{const r=n.getBoundingClientRect();return {x:round(r.x),y:round(r.y),width:round(r.width),height:round(r.height)};};
     const visibility=n=>{
      const r=n.getBoundingClientRect();let left=Math.max(0,r.left),top=Math.max(0,r.top),right=Math.min(innerWidth,r.right),bottom=Math.min(innerHeight,r.bottom);
      for(let parent=n.parentElement;parent;parent=parent.parentElement){const style=getComputedStyle(parent),clip=parent.getBoundingClientRect();if(/auto|scroll|hidden|clip/.test(style.overflowX)){left=Math.max(left,clip.left+parent.clientLeft);right=Math.min(right,clip.left+parent.clientLeft+parent.clientWidth);}if(/auto|scroll|hidden|clip/.test(style.overflowY)){top=Math.max(top,clip.top+parent.clientTop);bottom=Math.min(bottom,clip.top+parent.clientTop+parent.clientHeight);}}
      const visibleWidth=Math.max(0,right-left),visibleHeight=Math.max(0,bottom-top);
      return {visible:visibleWidth>0&&visibleHeight>0,fullyVisible:visibleWidth>=r.width-.5&&visibleHeight>=r.height-.5};
     };
     return {screen:SignKorean.getScreen(),horizontalOverflow:document.documentElement.scrollWidth>innerWidth,homeFocus:document.querySelector('[data-home-focus]')?.dataset.homeFocus||null,packCount:document.querySelectorAll('#app .bundle-tile').length,scrollAreas:[...document.querySelectorAll('#app .scroll,#app .study-body')].map(n=>({className:n.className,clientHeight:n.clientHeight,scrollHeight:n.scrollHeight,scrollTop:round(n.scrollTop),remainingScroll:round(n.scrollHeight-n.clientHeight-n.scrollTop)})),controls:[...document.querySelectorAll('#app button,#app input,#app .meaning-handle')].filter(n=>n.getClientRects().length&&!n.closest('[hidden],[inert]')).map(n=>({action:n.dataset.action||n.id||n.className,bundle:n.dataset.bundle||null,label:n.getAttribute('aria-label')||n.innerText.trim(),disabled:!!n.disabled,box:box(n),...visibility(n)}))};
    });
    const screenshot=`screenshots/${width}-${name}.png`;
    await page.screenshot({path:path.join(output,screenshot),animations:'disabled'});
    assert.equal(await stored(),before,`Capture must not write learning state: ${width}/${name}`);
    report.captures.push({viewport:{width,height},name,screenshot,...metrics});
    assert.equal(metrics.horizontalOverflow,false,`Horizontal overflow: ${width}/${name}`);
   };
   await capture('welcome');
   await click('practice');await capture('practice-top');
   await page.locator('.practice .rating-buttons').scrollIntoViewIfNeeded();await capture('practice-controls');
   await click('choose-packs');await capture('packs-top');await click('home');await capture('home-new');
   const fresh=await stored();
   await click('packs');await page.locator('[data-bundle="first-meal"]').click();
   assert.equal(await stored(),fresh,'Pack preview must preserve allowance');
   await click('start-bundle');await capture('study-top');await click('toggle-meaning');await capture('study-meaning');
   await click('learn');await page.waitForFunction(()=>SignKorean.getState().session.cursor===1);
   await click('close-session');await capture('home-active');
   const active=await stored();await click('resume');assert.equal(await stored(),active,'Resume must preserve progress');
   await click('know');await page.waitForFunction(()=>SignKorean.getScreen()==='result');await capture('free-result');
   await click('result-home');await capture('home-free-completed');
   const completed=await page.evaluate(()=>SignKorean.getState());
   assert.equal(completed.session.status,'completed');assert.equal(completed.session.undo,null);assert.equal(completed.events.length,2);
   await page.evaluate(key=>{const s=SignKorean.getState();s.pass=true;s.turtle={food:0,fed:2};localStorage.setItem(key,JSON.stringify(s));},key);
   await page.reload();await capture('home-pass-no-food');
   await page.evaluate(key=>{const s=SignKorean.getState();s.turtle.food=2;localStorage.setItem(key,JSON.stringify(s));},key);
   await page.reload();await capture('home-pass-food');
   const paid=await stored();await click('turtle');await capture('turtle-pass-food');assert.equal(await stored(),paid,'Browsing turtle must not feed');
   await click('daily-practice');await capture('daily-practice');assert.equal(await stored(),paid,'Browsing daily practice must preserve progress');
   await page.evaluate(()=>SignKorean.handleBack());await click('home');await click('packs');
   await page.locator('[data-bundle="first-meal"]').click();await click('start-bundle');await click('close-session');await capture('home-pass-active');
   assert.equal(await page.locator('[data-home-focus]').getAttribute('data-home-focus'),'resume');
   assert.equal((await page.evaluate(()=>SignKorean.getState())).turtle.food,2);
   assert.deepEqual(errors,[]);assert.deepEqual(requests,[]);
   report.checks.push({viewport:{width,height},runtimeErrors:errors,externalRequests:requests,horizontalOverflow:false,capturesPreserveStorage:true,previewAndResumePreserveStorage:true,completedFreeSession:true,paidBrowsingPreservesStorage:true,resumeOutranksFood:true});
   console.log(`PASS ${width}x${height}: 15 captures; navigation/storage/offline checks.`);
   await page.close();
  }
 } finally {
  fs.writeFileSync(path.join(output,'metrics.json'),JSON.stringify(report,null,2)+'\n');
  await browser.close();
 }
 console.log(`Audit saved: ${output}`);
})().catch(e=>{console.error(e);process.exit(1);});
