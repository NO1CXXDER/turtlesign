// Opt-in, read-only navigation checks against the selected Android debug app.
const {chromium}=require('playwright'),{execFileSync}=require('node:child_process');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
(async()=>{
 const {TS_CDP_URL:url,TS_ANDROID_SERIAL:serial,TS_ADB:adb,TS_BACKUP_FILE:backup}=process.env;
 if(!url||!serial||!adb||!backup)throw Error('Set TS_CDP_URL, TS_ANDROID_SERIAL, TS_ADB and TS_BACKUP_FILE to the authorized device and its pre-install backup.');
 const expectedVersion=require('../package.json').version;
 const out=path.resolve(process.argv[2]||'prototype/qa/device-ui-simplification');fs.mkdirSync(out+'/screenshots',{recursive:true});
 const original=fs.readFileSync(backup,'utf8'),b=await chromium.connectOverCDP(url),report={passed:false,checks:[]};let p;
 const run=args=>execFileSync(adb,['-s',serial,...args]);
 try{
  p=b.contexts()[0].pages().find(p=>/^https?:\/\/localhost/.test(p.url()));assert.ok(p);p.setDefaultTimeout(8000);await p.waitForFunction(()=>window.SignKorean);
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  const unchanged=async()=>assert.equal(await p.evaluate(()=>localStorage.getItem('sign-korean-design-v02')),original);
  const shot=name=>fs.writeFileSync(`${out}/screenshots/device-${name}.png`,run(['exec-out','screencap','-p']));
  const click=a=>p.locator(`#app [data-action="${a}"]:visible:not(:disabled)`).first().click();
  const screen=s=>p.waitForFunction(s=>SignKorean.getScreen()===s,s);
  const back=()=>run(['shell','input','keyevent','KEYCODE_BACK']);
  const noOverflow=async()=>assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await unchanged();report.version=await p.evaluate(()=>JSON.parse(document.getElementById('content-data').textContent).appVersion);assert.equal(report.version,expectedVersion);assert.equal(await p.evaluate(()=>SignKorean.getScreen()),'home');
  report.model=run(['shell','getprop','ro.product.model']).toString().trim();report.turtle=JSON.parse(original).turtle;
  const old=JSON.parse(original),today=await p.evaluate(()=>SignKorean.dateKey());assert.equal(await p.locator('.due-card').count(),old.pass&&Object.values(old.learning).some(c=>c.dueDate<=today||c.lastRating==='learn')?1:0);await noOverflow();shot('home');report.checks.push(`${expectedVersion} and original progress present on Home; no duplicate timer visit.`);assert.equal(await p.locator('.study-time [data-time-feed]').count(),0);
  await p.locator('.tab[data-action="turtle"]').click();await screen('turtle');await noOverflow();shot('turtle');
  if(old.pass){
   assert.equal(await p.locator('.turtle-feeding button').count(),old.turtle.food?old.turtle.food===1?1:2:0);assert.equal(await p.locator('[data-time-feed]').count(),0);assert.equal(await p.locator('[data-action="compare-growth"]').count(),0);
   await click('turtle-zoom');assert.equal(await p.locator('.growth-detail-dialog').count(),1);shot('growth-details');
   if(old.turtle.fed>0){await p.locator('.growth-history summary').click();await p.locator('.growth-detail-body').evaluate(n=>n.scrollTo({top:n.scrollHeight,behavior:'instant'}));shot('growth-comparison')}
   const box=await p.locator('.growth-detail-dialog [data-action="cancel"]').boundingBox(),vp=await p.evaluate(()=>({width:innerWidth,height:innerHeight}));assert.ok(box.x>=0&&box.y>=0&&box.x+box.width<=vp.width+1&&box.y+box.height<=vp.height+1);
   back();await p.waitForFunction(()=>!document.querySelector('#overlay-root .dialog'));assert.equal(await p.evaluate(()=>document.activeElement.dataset.action),'turtle-zoom');await unchanged();
   report.checks.push('Current food count shows conditional actions; unified comparison expands, Close stays visible, native Back restores its trigger without writes.');
  }
  back();await screen('home');await click('settings');await screen('settings');assert.match(await p.locator('.version-row').first().innerText(),/0\.10\.8/);await click('credits');await screen('credits');back();await screen('settings');back();await screen('home');
  await p.locator('.tab[data-action="review"]').click();await screen('review');back();await screen('home');await unchanged();
  await p.locator('.tab[data-action="turtle"]').click();await screen('turtle');shot('final-turtle');await unchanged();assert.deepEqual(errors,[]);
  report.checks.push('Native Back through My turtle, Settings/credits and Review returns Home; original raw progress is unchanged.');report.storagePreserved=true;report.feedingPerformed=false;report.passed=true;
 }finally{
  if(p)report.storagePreserved=await p.evaluate(()=>localStorage.getItem('sign-korean-design-v02')).then(raw=>raw===original).catch(()=>false);
  report.passed=report.passed&&report.storagePreserved===true;fs.writeFileSync(out+'/device-results.json',JSON.stringify(report,null,2)+'\n');await b.close();
 }
 assert.ok(report.passed);console.log(JSON.stringify(report,null,2));
})().catch(e=>{console.error(e);process.exit(1)});
