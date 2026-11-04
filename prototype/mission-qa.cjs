const {chromium}=require('playwright'), assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
(async()=>{const browser=await chromium.launch({channel:'chrome'});const out=path.join(__dirname,'qa/mission-stage-two');fs.mkdirSync(out,{recursive:true});try{
for(const width of [320,390])for(const locale of ['en','ja','zh-CN','zh-TW','zh-HK']){
 const p=await browser.newPage({viewport:{width,height:844}}),errors=[],requests=[];
 p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>{if(/^https?:/.test(r.url()))requests.push(r.url())});
 await p.goto('file://'+path.join(__dirname,'mission-preview.html'));await p.locator('#locale').selectOption(locale);
 const baseline=await p.evaluate(()=>JSON.stringify(localStorage));
 for(let i=0;i<5;i++){
  const step=await p.evaluate(()=>mission.steps[index]);assert.equal(await p.locator('h2').textContent(),step.question[locale]);
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await p.locator('details').first().locator('summary').click();await p.locator('details').nth(1).locator('summary').click();
  await p.locator(`[data-id="${step.options.find(o=>o.id!==step.correctOptionId).id}"]`).click();
  assert.notEqual(await p.locator('.feedback').textContent(),await p.evaluate(()=>labels[locale][3]));
  await p.locator(`[data-id="${step.correctOptionId}"]`).click();
  assert.equal(await p.locator('.feedback').textContent(),await p.evaluate(()=>labels[locale][3]));
  await p.locator('details').first().locator('summary').click();await p.locator('details').nth(1).locator('summary').click();
  await p.screenshot({path:`${out}/${locale}-${width}-${i+1}.png`,fullPage:true});
  await p.locator('#photo').click();assert.equal(await p.evaluate(()=>full),true);await p.locator('#photo').click();
  if(i<4)await p.locator('#next').click();
 }
 assert(await p.locator('#next').isDisabled());await p.locator('#prev').click();assert.equal(await p.evaluate(()=>index),3);
 assert.equal(await p.evaluate(()=>JSON.stringify(localStorage)),baseline);assert.deepEqual(errors,[]);assert.deepEqual(requests,[]);
 console.log('PASS',locale,width,'5 steps, choices, hints, photos, navigation, no writes/network');await p.close();
}
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exit(1)});
