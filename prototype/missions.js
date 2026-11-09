'use strict';
const NubigoMissions=(()=>{
 const day=(now=new Date())=>new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit'}).format(now);
 const solved=(s,i=s.cursor)=>s.answers[i].attempts.at(-1)===s.snapshot.steps[i].correctOptionId;
 const progress=s=>s.answers.filter((_,i)=>solved(s,i)).length;
 function create(m,access,mode='normal',now=new Date(),random=Math.random){
  return {version:1,id:crypto.randomUUID(),missionId:m.id,contentVersion:m.version,access,mode,status:'active',startedAt:now.toISOString(),cursor:0,snapshot:structuredClone(m),answers:m.steps.map(step=>{const order=step.options.map(o=>o.id);for(let i=order.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[order[i],order[j]]=[order[j],order[i]];}return {order,attempts:[],hintUsed:false};})};
 }
 function answer(s,id){if(s.status!=='active'||solved(s))return false;const a=s.answers[s.cursor];if(!a.order.includes(id)||a.attempts.includes(id))return false;a.attempts.push(id);return true;}
 function hint(s){if(s.status!=='active'||solved(s))return false;s.answers[s.cursor].hintUsed=true;return true;}
 function next(s){if(s.status!=='active'||!solved(s)||s.cursor>=s.answers.length-1)return false;s.cursor++;return true;}
 function summary(s){return {total:s.answers.length,firstCorrect:s.answers.filter((a,i)=>a.attempts[0]===s.snapshot.steps[i].correctOptionId).length,hints:s.answers.filter(a=>a.hintUsed).length};}
 function rewards(state,now=new Date()){
  if(state.leafLedger)return {...state.leafLedger};
  const ledger=Object.fromEntries(Object.entries(state.daily||{}).filter(([,v])=>v.foodGranted).map(([k])=>[k,'legacy']));
  const local=`${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')}`;
  if(ledger[local])ledger[day(now)]='legacy';return ledger;
 }
 function awardLeaf(state,id,now=new Date()){
  state.leafLedger=rewards(state,now);const today=day(now);
  if(!state.pass||state.leafLedger[today])return false;
  state.leafLedger[today]=id;state.turtle.food++;(state.daily[today]||(state.daily[today]={})).foodGranted=true;return true;
 }
 function complete(state,now=new Date()){
  const s=state.missionSession;if(!s||s.status!=='active'||progress(s)!==s.answers.length||s.cursor!==s.answers.length-1)return false;
  s.status='completed';s.completedAt=now.toISOString();s.completedDay=day(now);s.rewardGranted=awardLeaf(state,s.id,now);
  (state.daily[s.completedDay]||(state.daily[s.completedDay]={})).studyCompleted=true;
  state.missionResults=state.missionResults||{};state.missionResults[s.id]=structuredClone(s);return true;
 }
 // Compact only on disk. Runtime consumers keep the same snapshot interface.
 function storageRecord(state){
  const out=structuredClone(state),runs=[out.missionSession,...Object.values(out.missionResults||{})].filter(Boolean);
  if(!runs.length)return out;
  const snapshots={},keys=new Map();
  for(const run of runs){const text=JSON.stringify(run.snapshot);let key=keys.get(text);if(key===undefined){key='s'+keys.size;keys.set(text,key);snapshots[key]=run.snapshot;}run.snapshotKey=key;delete run.snapshot;}
  out.missionSnapshots=snapshots;return out;
 }
 function hydrate(record){
  const runs=[record?.missionSession,...Object.values(record?.missionResults||{})].filter(Boolean);
  for(const run of runs){if(Object.hasOwn(run,'snapshotKey')){const all=record.missionSnapshots;if(run.snapshot!==undefined||!all||Array.isArray(all)||typeof all!=='object'||typeof run.snapshotKey!=='string'||!Object.hasOwn(all,run.snapshotKey))throw Error('Missing mission snapshot');run.snapshot=all[run.snapshotKey];delete run.snapshotKey;}}
  delete record.missionSnapshots;return record;
 }
 function validate(state,knownIds,expressionImages){
  const check=(v)=>{if(!v)throw Error('Invalid mission progress');},obj=v=>v&&typeof v==='object'&&!Array.isArray(v),date=v=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v;
  if(state.leafLedger!==undefined){check(obj(state.leafLedger));for(const [d,id] of Object.entries(state.leafLedger))check(date(d)&&typeof id==='string'&&id.length>0);}
  function run(s){
   check(obj(s)&&s.version===1&&typeof s.id==='string'&&s.id.length>0&&['free','pass'].includes(s.access)&&['normal','review'].includes(s.mode)&&['active','completed'].includes(s.status)&&Number.isFinite(Date.parse(s.startedAt)));
   const m=s.snapshot;check(obj(m)&&m.id===s.missionId&&m.version===s.contentVersion&&Array.isArray(m.steps)&&m.steps.length>0&&m.steps.length<=20);
   const localized=v=>check(obj(v)&&['en','ja','zh-CN','zh-TW','zh-HK'].every(l=>typeof v[l]==='string'&&v[l].length>0));
   for(const k of ['title','scopeNote','completion','goal'])localized(m[k]);
   check(Array.isArray(s.answers)&&s.answers.length===m.steps.length&&Number.isInteger(s.cursor)&&s.cursor>=0&&s.cursor<s.answers.length);
   if(m.chapters!==undefined){
    check(Array.isArray(m.chapters)&&m.chapters.length>0&&m.chapters.length<=6);
    const ids=m.chapters.map(c=>c.id);check(ids.every(id=>typeof id==='string'&&id.length>0)&&new Set(ids).size===ids.length);m.chapters.forEach(c=>localized(c.title));
    const positions=m.steps.map(step=>ids.indexOf(step.chapterId));check(positions.every((v,i)=>v>=0&&(i===0||v>=positions[i-1])));
   }
   const ids=new Set();m.steps.forEach((step,i)=>{check(obj(step)&&typeof step.id==='string'&&!ids.has(step.id));ids.add(step.id);check(knownIds.has(step.expressionId)&&expressionImages?.get(step.expressionId)?.has(step.imageId));
    for(const k of ['photoContext','situation','question','hint','explanation'])localized(step[k]);
    check(Array.isArray(step.target)&&step.target.length===4&&step.target.every(v=>typeof v==='number'&&Number.isFinite(v)));const [x,y,w,h]=step.target;check(x>=0&&y>=0&&w>0&&h>0&&x+w<=1&&y+h<=1);
    check(Array.isArray(step.options)&&step.options.length===3);step.options.forEach(o=>{check(typeof o.id==='string');localized(o.text)});const opts=step.options.map(o=>o.id);check(new Set(opts).size===3&&opts.includes(step.correctOptionId));
    const a=s.answers[i];check(obj(a)&&Array.isArray(a.order)&&a.order.length===3&&new Set(a.order).size===3&&a.order.every(id=>opts.includes(id))&&Array.isArray(a.attempts)&&a.attempts.length<=3&&new Set(a.attempts).size===a.attempts.length&&a.attempts.every(id=>opts.includes(id))&&typeof a.hintUsed==='boolean');
    check(!a.attempts.includes(step.correctOptionId)||a.attempts.at(-1)===step.correctOptionId);check(i>=s.cursor||solved(s,i));if(i>s.cursor)check(!a.attempts.length&&!a.hintUsed);
   });
   if(s.status==='completed')check(progress(s)===s.answers.length&&s.cursor===s.answers.length-1&&Number.isFinite(Date.parse(s.completedAt))&&date(s.completedDay)&&typeof s.rewardGranted==='boolean');
   else check(s.completedAt===undefined&&s.rewardGranted===undefined);
  }
  if(state.missionSession!=null)run(state.missionSession);
  if(state.missionResults!==undefined){check(obj(state.missionResults));for(const [id,s] of Object.entries(state.missionResults)){run(s);check(s.id===id&&s.status==='completed');}}
 }
 return {day,create,answer,hint,next,solved,progress,summary,rewards,awardLeaf,complete,storageRecord,hydrate,validate};
})();
if(typeof module!=='undefined')module.exports=NubigoMissions;
