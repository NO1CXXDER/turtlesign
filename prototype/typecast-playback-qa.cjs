const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs/promises'),path=require('node:path'),os=require('node:os'),{pathToFileURL}=require('node:url');
(async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'typecast-player-'));
 const html=(await fs.readFile('www/index.html','utf8')).replace('cards.forEach(c=>c.photo=pack.photos[c.photoIndex].data);',`cards.forEach(c=>{c.photo=pack.photos[c.photoIndex].data;c.audio={provider:'typecast',data:'data:audio/mpeg;base64,SUQz'};});`);
 const file=path.join(dir,'index.html');await fs.writeFile(file,html);
 const b=await chromium.launch({channel:'chrome',headless:true});
 try{
  const p=await b.newPage({viewport:{width:390,height:844},reducedMotion:'reduce'}),errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.addInitScript(()=>{window.players=[];window.Audio=class{constructor(src){this.src=src;players.push(this);}play(){if(window.rejectAudio)return Promise.reject(Error('test'));this.onplaying?.();return Promise.resolve();}pause(){this.paused=true;}removeAttribute(){this.src='';}load(){}};});
  await p.goto(pathToFileURL(file).href);await p.locator('.coach-note').waitFor();await p.locator('[data-coach="skip"]').click();
  const click=a=>p.locator(`[data-action="${a}"]`).first().click();
  await click('start-suggested');await p.waitForFunction(()=>document.querySelector('.image-frame img')?.naturalWidth>0);await click('toggle-meaning');await click('audio');
  assert.equal(await p.locator('[data-action="audio"]').getAttribute('aria-label'),'Stop pronunciation');
  await click('audio');assert(await p.evaluate(()=>players[0].paused));
  await click('audio');await p.evaluate(()=>window.staleEnd=players.at(-1).onended);await click('know');
  assert(await p.evaluate(()=>players.at(-1).paused));await p.evaluate(()=>staleEnd());
  await p.waitForFunction(()=>document.querySelector('.image-frame img')?.naturalWidth>0);await click('toggle-meaning');
  await p.evaluate(()=>window.rejectAudio=true);await click('audio');assert.match(await p.locator('[data-audio-status]').innerText(),/Recorded pronunciation could not play/);
  await p.evaluate(()=>window.rejectAudio=false);await click('audio');await p.evaluate(()=>players.at(-1).onended());assert.equal(await p.locator('[data-action="audio"]').getAttribute('aria-label'),'Play pronunciation');
  assert.deepEqual(errors,[]);console.log('PASS recorded player start/stop/end/error, card-change cancellation and stale callback guard (mock Audio; no real speech quality claim)');
 }finally{await b.close();await fs.rm(dir,{recursive:true,force:true});}
})().catch(e=>{console.error(e);process.exitCode=1;});
