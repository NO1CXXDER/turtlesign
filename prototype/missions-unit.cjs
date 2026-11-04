const assert=require('node:assert/strict'),M=require('./missions.js'),C=require('./content/missions.json'),catalog=require('./content/catalog.json');
const m=C.missions[0],ids=new Set(catalog.cards.map(c=>c.id)),images=new Map(catalog.cards.map(c=>[c.id,new Set([c.imageId,...(c.variants||[]).map(v=>v.imageId)])]));
const now=new Date('2026-11-03T14:59:00Z');
const base=()=>({pass:true,turtle:{food:0,fed:5},daily:{},missionSession:M.create(m,'pass','normal',now)});
function finish(state,date=now){const s=state.missionSession;while(true){M.answer(s,s.snapshot.steps[s.cursor].correctOptionId);if(!M.next(s))break}assert(M.complete(state,date));M.validate(state,ids,images)}
const state=base(),s=state.missionSession,wrong=s.snapshot.steps[0].options.find(o=>o.id!==s.snapshot.steps[0].correctOptionId).id;
assert(!M.next(s));assert(!M.answer(s,'missing'));M.answer(s,wrong);assert(!M.answer(s,wrong));M.hint(s);assert.equal(M.progress(s),0);M.validate(state,ids,images);
finish(state);assert.equal(state.turtle.food,1);assert.deepEqual(M.summary(s),{total:5,firstCorrect:4,hints:1});assert(!M.complete(state));assert.equal(state.turtle.food,1);
state.missionSession=M.create(m,'pass','normal',now);finish(state);assert.equal(state.turtle.food,1);
state.missionSession=M.create(m,'pass','normal',now);finish(state,new Date('2026-11-03T15:01:00Z'));assert.equal(state.turtle.food,2);assert(state.daily['2026-11-04'].studyCompleted);
const free=base();free.pass=false;finish(free);assert.equal(free.turtle.food,0);assert.equal(free.missionSession.rewardGranted,false);free.pass=true;assert(!M.complete(free));assert.equal(free.turtle.food,0);
const legacy=base();legacy.daily={'2026-11-03':{foodGranted:true}};finish(legacy);assert.equal(legacy.turtle.food,0);
for(const corrupt of [s=>s.cursor=2,s=>s.answers[0].order=['bad','bad','bad'],s=>s.snapshot.steps[0].imageId='missing',s=>s.answers[0].hintUsed='yes']){const d=base();corrupt(d.missionSession);assert.throws(()=>M.validate(d,ids,images));}
const source=structuredClone(m),pin=M.create(source,'pass');source.steps[0].question.en='changed';assert.notEqual(pin.snapshot.steps[0].question.en,'changed');
console.log('PASS attempts, hint, checkpoint gating, snapshots, validation, midnight reward, daily cap and idempotency');
