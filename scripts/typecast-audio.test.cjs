const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const os=require('node:os');
const path=require('node:path');
const {TypecastClient}=require('@neosapience/typecast-js');
const {generate,ATTRIBUTION}=require('./typecast-audio.cjs');
test('SDK attribution, Korean request, caching, invalidation and partial failure recovery',async()=>{
 const folder=await fs.mkdtemp(path.join(os.tmpdir(),'typecast-test-'));
 const original=global.fetch, requests=[];
 let failSecond=false;
 global.fetch=async(url,options)=>{
  requests.push({url:String(url),...options});
  if(String(url).includes('/v3/voices/'))return Response.json({models:[{version:'ssfm-v31'}]});
  const request=JSON.parse(options.body);
  if(failSecond&&request.text==='공항')return Response.json({detail:'test quota error'},{status:402});
  // Synthetic bytes exercise the pipeline, not speech generation or listening quality.
  return new Response(Buffer.from('ID3mock-mp3'),{headers:{'Content-Type':'audio/mpeg'}});
 };
 try{
  const client=new TypecastClient({apiKey:'test-only',...ATTRIBUTION});
  const cards=[{id:'exp_001',korean:'약국'},{id:'exp_002',korean:'공항'}];
  const run=()=>generate({client,cards,voice:'tc_test',folder,report:()=>{}});
  failSecond=true;await assert.rejects(run(),e=>e.statusCode===402);
  let saved=JSON.parse(await fs.readFile(path.join(folder,'manifest.json')));
  assert(saved.clips.exp_001);assert(!saved.clips.exp_002);
  failSecond=false;assert.equal(await run(),1);assert.equal(await run(),0);
  cards[0].korean='약국입니다';assert.equal(await run(),1);
  saved=JSON.parse(await fs.readFile(path.join(folder,'manifest.json')));
  await fs.writeFile(path.join(folder,saved.clips.exp_001.file),'corrupt');assert.equal(await run(),1);
  for(const r of requests){const h=new Headers(r.headers);assert.match(h.get('User-Agent'),/source=api-page; generated_by=codex/);}
  const body=JSON.parse(requests.find(r=>r.method==='POST').body);
  assert.equal(body.language,'kor');assert.equal(body.model,'ssfm-v31');assert.equal(body.text,'약국');
  assert.equal(saved.clips.exp_001.source,'api-page');assert.equal(saved.clips.exp_001.generated_by,'codex');
 }finally{global.fetch=original;await fs.rm(folder,{recursive:true,force:true});}
});
test('selected 은경 voice resolves exactly and never falls back to another voice',async()=>{
 const {resolveVoice}=require('./typecast-audio.cjs');
 const selected={voice_id:'tc_eunkyoung',voice_name:{kor:'은경',eng:'Eunkyoung'}};
 const other={voice_id:'tc_other',voice_name:{kor:'다른 목소리',eng:'Other'}};
 assert.equal(await resolveVoice({getVoicesV3:async()=>[other,selected]},'은경'),'tc_eunkyoung');
 await assert.rejects(resolveVoice({getVoicesV3:async()=>[other]},'은경'),/found 0/);
 await assert.rejects(resolveVoice({getVoicesV3:async()=>[selected,selected]},'은경'),/found 2/);
 await assert.rejects(resolveVoice({getVoiceV3:async()=>other},'은경','tc_other'),/does not match/);
 assert.equal(await resolveVoice({getVoiceV3:async()=>selected},'은경','tc_eunkyoung'),'tc_eunkyoung');
});
